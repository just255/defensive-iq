// What a player's head is made of: the head with its nose, the features of the face, hair, beard and hat, each laid on that
// head and beside the others. The one way to get any of them:
//   const { head, eyes, brows, mouth, hair, beard, hat } = wear(body, joints, { head: head_long, nose, eyes, brows, mouth, hair, beard, hat, side: 'L' });
// `joints` is what every build takes. A nose, eyes, brows or mouth that is left out is the head's own; hair, beard and hat
// that are left out are none. `side` is the side of the helmet's ear flap. Each result is a list of surfaces.
import { brows as BROWS } from './brows.mjs';
import { eyes as EYES } from './eyes.mjs';
import { mouths as MOUTHS } from './mouth.mjs';
import { noses as NOSES } from './nose.mjs';
import { HAIR_CENTER, HAIR_ROOM, clearSkin, closed, dressed, pressed } from './lay.mjs';
import { headScale, panel } from './shapes.mjs';
import { solid, triangles } from './head-shapes.mjs';

const CLEARANCE = .0025; // meters between the skull and the inside of a hat
const TUCK = .005;      // how far the hair goes on up inside the hat, so no gap opens at the edge
const FLARE = .3 ;      // how fast the hair below the edge may stand out past it
const EASE = .02;       // where the hair, tucked in at the edge, has a corner to come back out to its own shape
const WISP = .018;      // hair that shows less than this below the edge is a loose scrap, and goes

const FEATURES = [...EYES, ...BROWS, ...MOUTHS, ...NOSES];
export function wear(body, joints, { head, nose, eyes, brows, mouth, hair, beard, hat, side = 'L' } = {}) {
  if (!head?.skin) throw new Error('wear() needs the head that everything else goes on: wear(body, joints, { head, nose, eyes, brows, mouth, hair, beard, hat })');
  const own = (slot, piece) => piece ?? FEATURES.find(({ name }) => name === head.own[slot]);
  const on = { head, hair, nose: own('nose', nose), eyes: own('eyes', eyes), brows: own('brows', brows), mouth: own('mouth', mouth) };
  const [skin, seen, ridge, line] = ['nose', 'eyes', 'brows', 'mouth'].map(slot => on[slot].build(body, joints, on));
  const at = joints.at.head, over = ridge.flatMap(({ points, faces, walls }) => triangles(faces.slice(0, faces.length - walls)))
    .map(face => face.map(i => ridge[0].points[i].map((v, k) => v - at[k])));
  const locks = hair ? hair.lay(body, joints, head, over) : { outer: [], walls: [] };
  const cover = hat ? hat.build(body, joints, { skull: head.skull, side }) : [], whiskers = beard ? beard.build(body, joints, on) : [];
  return {
    head: skin, eyes: seen, brows: ridge, mouth: line, hat: cover,
    hair: hat ? pressed(dressed('hair', cutHair(locks, hat, head, body), joints), cover, head, body, joints) : dressed('hair', locks, joints),
    beard: hat ? pressed(whiskers, cover, head, body, joints) : whiskers,
  };
}

// Where a place of a hat, in the fractions it was drawn in, goes on a skull. A hat states its `size`: the half-width, front
// and back of its outside where it grips the head, the thickness of its `wall` and, if its
// edge turns under, the height of that `hem`, both in meters, whether it is `deep`, reaching down
// over the back of the skull, and the height `from` which `rise` of the change of its size goes into its height too.
export function fitHat({ size }, skull, body) {
  const [across, , along] = headScale(body), room = CLEARANCE + size.wall;
  const front = skull.front + room / along, back = (size.deep ? skull.low : skull.back) + room / along;
  const x = (skull.side + room / across) / size.side, z = (front + back) / (size.front + size.back);
  const shift = front - z * size.front, y = 1 - size.rise * (1 - (x + z) / 2);
  return ([a, b, c]) => [x * a, b > size.from ? size.from + y * (b - size.from) : b, z * c + shift];
}

// The part of any hair below the edge of a hat. A hat states its `edge` in its own fractions: the left half, front to back.
function cutHair({ outer }, hat, head, body) {
  const scale = headScale(body), fit = fitHat(hat, head.skull, body);
  const half = hat.edge.map(p => fit(p).map((v, k) => v * scale[k]));
  const ring = [...half, ...half.map(([x, y, z]) => [-x, y, z]).reverse()]; // around from the front over his left
  const middle = (half[0][2] + half.at(-1)[2]) / 2, lowest = Math.min(...half.map(p => p[1]));
  // Sectors around the upright axis, one for each straight piece of the edge. Each is cut by the plane through its piece and
  // one place on the axis, low enough that hair standing outside the edge is never cut short of it.
  const beside = ([ax, , az], [x, , z]) => (az - middle) * x - ax * (z - middle); // positive farther around than a
  const sectors = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], whole = beside(a, b);
    // The shares of a and b in the place of p, seen from above; their sum is 1 on the edge itself.
    const shares = p => [-beside(b, p) / whole, beside(a, p) / whole];
    const below = p => { const [s, t] = shares(p); return s * a[1] + t * b[1] + (1 - s - t) * lowest - p[1]; };
    return { a, b, shares, below };
  });
  // Hair wider than the hat comes in under its wall at the edge, and out again on the way down.
  // It moves straight in at the sides, and toward the nearer end of a line through the head in front and behind.
  const spine = (half[0][2] - half.at(-1)[2]) / 5;
  const tucked = p => {
    const z = Math.min(middle + spine, Math.max(middle - spine, p[2])), dx = p[0], dz = p[2] - z, far = Math.hypot(dx, dz);
    if (far < 1e-6) return p;
    for (const { a, b } of sectors) { // where the way out from that line crosses the edge
      const ex = b[0] - a[0], ez = b[2] - a[2], det = dx * ez - dz * ex;
      const out = (a[0] * ez - (a[2] - z) * ex) / det, along = (a[0] * dz - (a[2] - z) * dx) / det;
      if (!(out > 0 && along >= -1e-9 && along <= 1 + 1e-9)) continue;
      const drop = a[1] + along * (b[1] - a[1]) - p[1];
      const most = out - (hat.size.wall + .0024 - FLARE * Math.max(0, drop - (hat.size.hem ?? 0))) / far;
      const k = most < 1 ? most + .04 * (1 - most) : 1; // not all to one depth, so no layer of the hair shows through another
      return [k * dx, p[1], z + k * dz];
    }
    return p;
  };
  // A face turned in to the head is never seen, but might come through once its neighbors are tucked in.
  const looksIn = ([a, b, c]) => {
    const n = normal(a, b, c), x = a[0] + b[0] + c[0], z = a[2] + b[2] + c[2] - 3 * middle;
    return n[0] * x + n[2] * z < -.6 * Math.hypot(...n) * Math.hypot(x, z);
  };
  const round = p => p.map(v => Math.round(v * 1e6) / 1e6 + 0);
  const parts = [];
  for (const whole of outer) {
    if (looksIn(whole)) continue;
    for (const sector of sectors) {
      let part = keep(whole, p => beside(sector.a, p));
      part = keep(part, p => -beside(sector.b, p));
      part = keep(part, p => sector.below(p) + TUCK);
      for (const way of [1, -1]) {
        const piece = keep(part, p => way * (sector.below(p) - EASE));
        if (piece.length > 2) parts.push({ face: piece.map(p => round(tucked(p))), below: piece.map(sector.below) });
      }
    }
  }
  const kept = withoutScraps(parts);
  // Tucked in, the hair may have gone under the skin: out again.
  // What is up inside the hat stays there.
  const held = new Set(kept.flatMap(({ face, below }) => face.filter((_, k) => below[k] < .001).map(p => p.join())));
  const cover = kept.flatMap(({ face }) => solid([face])).flatMap(flat), clear = clearSkin(cover, head.skin(body), HAIR_CENTER, HAIR_ROOM, held);
  // Its walls are made where it ends now, up inside the hat too, for whoever looks in under it or between its straps.
  const top = cover.map(face => face.map(clear)).flatMap(flat);
  return { outer: top, walls: closed(top, head.skin(body)).flatMap(flat) };
}

// The part of a convex face where `side` is not negative. Both faces along an edge get the very same new corner.
function keep(face, side) {
  return face.flatMap((p, i) => {
    const q = face[(i + 1) % face.length], s = side(p), t = side(q), here = s >= -1e-9 ? [p] : [];
    if ((s > 1e-9 && t < -1e-9) || (s < -1e-9 && t > 1e-9)) here.push(p.map((v, k) => v + (q[k] - v) * s / (s - t)));
    return here;
  });
}

// Faces that meet below the edge hang together; what hardly shows there is left out.
function withoutScraps(parts) {
  const up = parts.map((_, i) => i), top = i => up[i] === i ? i : (up[i] = top(up[i])), first = new Map();
  parts.forEach(({ face, below }, i) => face.forEach((p, k) => {
    if (below[k] < .0005) return;
    const key = p.join();
    if (first.has(key)) up[top(i)] = top(first.get(key)); else first.set(key, i);
  }));
  const shows = new Map();
  parts.forEach((part, i) => shows.set(top(i), Math.max(shows.get(top(i)) ?? 0, ...part.below)));
  return parts.filter((_, i) => shows.get(top(i)) > WISP);
}

// A face as triangles and flat quads, without the ones that have no width.
function flat(face) {
  const parts = face.length === 4 ? panel(...face) : face.slice(2).map((p, i) => [face[0], face[i + 1], p]);
  return parts.filter(([a, b, c, d]) => {
    const wide = (p, q, r) => Math.hypot(...normal(p, q, r)) > 1e-9;
    return wide(a, b, c) || (d && wide(a, c, d));
  });
}

function normal(a, b, c) {
  const u = b.map((v, k) => v - a[k]), v = c.map((w, k) => w - a[k]);
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}
