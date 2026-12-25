import { handleRadius } from './bat.mjs';
import { degrees, grip } from './bat_hold.mjs';

// How the hand closes, in degrees. The fingers slant toward the little finger as they leave the palm, to lie across the handle, and
// then each part curls until it touches. The thumb is laid around the handle by turns about x, y and z at its three joints; its
// end then bends, either way, by the little it takes to rest on what is under it, and its middle only if it would be inside that.
export const CLOSED = { slant: 20, thumb: [[25,1,-6],[5,9,-16],[-4,10,-24]] };

const compose = (...turns) => p => turns.reduceRight((q, turn) => turn(q), p);
const aroundPoint = (center, turn) => p => turn(p.map((v,i) => v-center[i])).map((v,i) => v+center[i]);

// Points all over the faces, close enough together that nothing gets in between them.
export function samples(faces, step = .003) {
  return faces.flatMap(face => face.slice(2).flatMap((c, k) => {
    const a = face[0], b = face[k+1], long = Math.max(...[[a,b],[b,c],[c,a]].map(([p,q]) => Math.hypot(...p.map((v,i) => v-q[i]))));
    const n = Math.ceil(long/step);
    return Array.from({ length: n+1 }, (_, i) => Array.from({ length: n+1-i }, (_, j) => a.map((v,m) => v + (b[m]-v)*i/n + (c[m]-v)*j/n))).flat();
  }));
}

// How far a point is off the handle, below 0 inside it.
export function offBat({ knob, along }) {
  return p => {
    const q = p.map((v,i) => v-knob[i]), far = q.reduce((s,v,i) => s + v*along[i], 0);
    return Math.hypot(...q.map((v,i) => v-far*along[i])) - handleRadius(far);
  };
}

// The same for a closed part of the hand, which has no hollows: the farthest any of its faces' planes is behind the point.
export function offPart(faces) {
  const planes = faces.map(([a,b,c]) => {
    const [u,v] = [b,c].map(q => q.map((x,i) => x-a[i])), n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
    const long = Math.hypot(...n), out = n.map(x => x/long);
    return [out, out.reduce((s,x,i) => s + x*a[i], 0)];
  });
  return p => Math.max(...planes.map(([n,d]) => n[0]*p[0]+n[1]*p[1]+n[2]*p[2]-d));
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

// The smallest turn, [about x, about z], that brings something from inside or off to just touching; none if 30 degrees do not.
function resting(gap) {
  const inside = gap([0,0]) < 0;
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
  const nearest = (points, turn, things) => {
    let least = Infinity;
    for (const p of points) {
      const q = turn(p);
      for (const off of things) if ((least = Math.min(least,off(q))) < 0) return least;
    }
    return least;
  };
  // The ring where the hand meets the forearm stays, so that the wrist bends without a gap.
  const closed = [palm.map(face => face.map(p => p[1] < -1e-6 ? hold.wrist(p) : p))];
  const parts = Object.fromEntries(Object.entries(digits).map(([digit, { centers, parts }]) => [digit, parts.map((faces, i) => {
    const inHand = faces.map(face => face.map(p => p.map((v,k) => v+centers[i][k])));
    return { center: centers[i], faces: inHand, points: samples(inHand) };
  })]));
  const place = (part, turn) => { closed.push(part.faces.map(face => face.map(turn))); return turn; };

  const { thumb, ...fingers } = parts;
  for (const [root, middle, end] of Object.values(fingers)) {
    const curl = (part, before, angle, slant = 0) => compose(before, aroundPoint(part.center, compose(degrees.x(slant), degrees.z(-angle))));
    let angle = touching(a => nearest(root.points, curl(root, hold.wrist, a, how.slant), [bat]), 0, 100), turn;
    // A root closed so far that the next part starts out inside the handle opens again.
    do turn = curl(root, hold.wrist, angle--, how.slant); while (angle > 0 && nearest(middle.points, turn, [bat]) < 0);
    place(root, turn);
    for (const part of [middle, end]) {
      const before = turn;
      turn = place(part, curl(part, before, touching(a => nearest(part.points, curl(part, before, a), [bat]), 0, 110)));
    }
  }

  const things = [bat, ...closed.slice(1).map(offPart)];
  let before = hold.wrist;
  for (const [i, part] of thumb.entries()) {
    const [x,y,z] = how.thumb[i];
    const laid = ([more,bend]) => compose(before, aroundPoint(part.center, compose(degrees.x(x+more), degrees.y(y), degrees.z(z-bend))));
    const gap = a => nearest(part.points, laid(a), things);
    before = place(part, laid(i === 2 || (i === 1 && gap([0,0]) < 0) ? resting(gap) : [0,0]));
  }
  return closed;
}
