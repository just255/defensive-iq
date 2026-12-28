import { handleRadius } from './bat.mjs';
import { copying, grip, moving } from './bat_hold.mjs';

// How the hand closes, in degrees. The fingers slant toward the little finger as they leave the palm, to lie across the handle, and
// then each part curls until it touches. The thumb is laid around the handle by turns about x, y and z at its three joints; its
// end then bends, either way, by the little it takes to rest on what is under it, and its middle only if it would be inside that.
export const CLOSED = { slant: 20, thumb: [[25,1,-6],[5,9,-16],[-4,10,-24]] };

// First `turn` about a joint's center, then `before`, the turns of what the joint hangs from. Like both, it moves the point it is given.
const aroundJoint = ([x,y,z], turn, before) => p => {
  p[0] -= x; p[1] -= y; p[2] -= z;
  turn(p);
  p[0] += x; p[1] += y; p[2] += z;
  return before(p);
};

const apart = (p, q) => Math.hypot(p[0]-q[0], p[1]-q[1], p[2]-q[2]);
// Points all over the faces, close enough together that nothing gets in between them: x, y and z of each, one after the other.
export function samples(faces, step = .003) {
  const points = [];
  for (const face of faces) for (let k = 2; k < face.length; k++) {
    const a = face[0], b = face[k-1], c = face[k], n = Math.ceil(Math.max(apart(a,b), apart(b,c), apart(c,a))/step);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n-i; j++) for (let m = 0; m < 3; m++) points.push(a[m] + (b[m]-a[m])*i/n + (c[m]-a[m])*j/n);
  }
  return Float64Array.from(points);
}

// How far a point is off the handle, below 0 inside it.
export function offBat({ knob, along }) {
  const [kx,ky,kz] = knob, [ax,ay,az] = along;
  return p => {
    const x = p[0]-kx, y = p[1]-ky, z = p[2]-kz, far = x*ax + y*ay + z*az;
    return Math.hypot(x-far*ax, y-far*ay, z-far*az) - handleRadius(far);
  };
}

// The same for a closed part of the hand, which has no hollows: the farthest any of its faces' planes is behind the point. Outside, the
// first plane that the point is in front of says enough, so there it is at least this far off.
export function offPart(faces) {
  const planes = Float64Array.from(faces.flatMap(([a,b,c]) => {
    const [u,v] = [b,c].map(q => q.map((x,i) => x-a[i])), n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const long = Math.hypot(...n), out = n.map(x => x/long);
    return [...out, out.reduce((s,x,i) => s + x*a[i], 0)];
  }));
  return p => {
    let most = -Infinity;
    for (let k = 0; k < planes.length && most < 0; k += 4) most = Math.max(most, planes[k]*p[0]+planes[k+1]*p[1]+planes[k+2]*p[2]-planes[k+3]);
    return most;
  };
}

// The largest angle before `gap` closes.
function touching(gap, from, to) {
  let open = from;
  while (gap(open+2) > 0 && open < to) open += 2;
  let shut = open+2;
  for (let i = 0; i < 12; i++) {
    const half = (open+shut)/2;
    if (gap(half) > 0) open = half; else shut = half;
  }
  return open;
}

// The smallest turn, [about x, about z], that brings something from inside or off to just touching; none if 30 degrees do not,
// or if it is off and `onlyOut`.
function resting(gap, onlyOut) {
  const inside = gap([0,0]) < 0;
  if (onlyOut && !inside) return [0,0];
  for (let far = 1; far <= 30; far++) for (const way of [[0,1],[0,-1],[1,0],[-1,0]]) {
    const turned = angle => gap(way.map(v => v*angle));
    if (turned(far) < 0 === inside) continue;
    let [clear, shut] = inside ? [far, far-1] : [far-1, far];
    for (let i = 0; i < 10; i++) {
      const half = (clear+shut)/2;
      if (turned(half) < 0) shut = half; else clear = half;
    }
    return way.map(v => v*clear);
  }
  return [0,0];
}

// `hold` says where the bat lies in the hand and `how` the fingers close: at ease with one hand, unless told otherwise.
export function closeHand(body, joints, palm, digits, hold = grip(body, joints), how = CLOSED) {
  const bat = offBat(hold);
  // How near the closest of the points comes to the things; one that is inside is enough, since only that is asked for then.
  // The point of the part that was inside the last time is asked first: it often is again.
  const spot = new Float64Array(3);
  const nearest = (part, turn, things) => {
    const { points } = part;
    let least = Infinity;
    for (let k = -3; k < points.length; k += 3) {
      const at = k < 0 ? part.inside : k;
      spot[0] = points[at]; spot[1] = points[at+1]; spot[2] = points[at+2];
      turn(spot);
      for (let i = 0; i < things.length; i++) if ((least = Math.min(least,things[i](spot))) < 0) { part.inside = at; return least; }
    }
    return least;
  };
  // The ring where the hand meets the forearm stays, so that the wrist bends without a gap.
  const closed = [palm.map(face => face.map(p => p[1] < -1e-6 ? hold.wrist(p) : p))];
  const parts = Object.fromEntries(Object.entries(digits).map(([digit, { centers, parts }]) => [digit, parts.map((faces, i) => {
    const inHand = faces.map(face => face.map(p => p.map((v,k) => v+centers[i][k])));
    return { center: centers[i], faces: inHand, points: samples(inHand), inside: 0 };
  })]));
  const place = (part, turn) => { closed.push(part.faces.map(face => face.map(copying(turn)))); return turn; };

  const { thumb, ...fingers } = parts;
  for (const [root, middle, end] of Object.values(fingers)) {
    const slanted = moving.x(how.slant), curl = (part, before, angle) => {
      const bend = moving.z(-angle);
      return aroundJoint(part.center, part === root ? p => slanted(bend(p)) : bend, before);
    };
    let angle = touching(a => nearest(root, curl(root, hold.moveWrist, a), [bat]), 0, 100), turn;
    // A root closed so far that the next part starts out inside the handle opens again.
    do turn = curl(root, hold.moveWrist, angle--); while (angle > 0 && nearest(middle, turn, [bat]) < 0);
    place(root, turn);
    for (const part of [middle, end]) {
      const before = turn;
      turn = place(part, curl(part, before, touching(a => nearest(part, curl(part, before, a), [bat]), 0, 110)));
    }
  }

  const things = [bat, ...closed.slice(1).map(offPart)];
  let before = hold.moveWrist;
  for (const [i, part] of thumb.entries()) {
    const [x,y,z] = how.thumb[i];
    const middle = moving.y(y), laid = ([more,bend]) => {
      const first = moving.z(z-bend), last = moving.x(x+more);
      return aroundJoint(part.center, p => last(middle(first(p))), before);
    };
    before = place(part, laid(i ? resting(a => nearest(part, laid(a), things), i === 1) : [0,0]));
  }
  return closed;
}
