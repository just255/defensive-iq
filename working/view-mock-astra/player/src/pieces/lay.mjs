// Laying hair and beards on a head. A cut is drawn once, on one head, its `home`, in that head's fractions. On any other
// head it is carried along by the places that mean the same on both, moved out until it clears the skin, and its edges are
// closed down into the skin it now lies on. Nothing here knows which cut or which head it is given.
import { neck } from './head-neck.mjs';
import { drape, headScale, mirrored, openEdges, panel, surface } from './shapes.mjs';
import { aroundAxis, clearOf, lastHit, nearest, reach, slab, triangles, warp } from './head-shapes.mjs';

const BURN = .0018; // meters from the skin out to the end of a sideburn, at least
const SUNK = .007; // meters from the skin in to where the edges end

// Hair or a beard under a hat: where it would come out through the hat, a pad or a bar, it is pressed down, at most onto the skin.
export function pressed(surfaces, hat, head, body, joints) {
  const at = joints.at.head, skin = head.skin(body);
  const shell = hat.flatMap(({ points, faces }) => triangles(faces.map(face => face.map(i => points[i].map((v, k) => v - at[k])))));
  const AXIS = -.01, TOP = .165, beside = aroundAxis(shell, AXIS, TOP);   // every ray goes out from this upright line, no higher than TOP
  const ray = ([x, y, z]) => {
    const low = Math.min(y, TOP), up = y - low, forward = z - AXIS, far = Math.hypot(x, up, forward);
    return { from: [0, low, AXIS], way: [x / far, up / far, forward / far], far };
  };
  const over = p => { // how far it stands out of the hat, if it does
    const { from, way, far } = ray(p), last = lastHit(from, way, beside(p));
    return last.far && far < last.far + .02 && last.facing > .35 ? Math.max(0, far + PRESS - last.far) : 0;
  };
  return surfaces.map(one => {
    const points = one.points.map(p => p.map((v, k) => v - at[k])), pull = points.map(over);
    // Between its corners too: places spread over the outer faces.
    for (const face of triangles(one.faces.slice(0, one.faces.length - (one.walls ?? 0)))) for (const shares of SPREAD) {
      const [i, j, m] = face, [s, t, u] = shares, [a, b, c] = [points[i], points[j], points[m]];
      const p = [s*a[0] + t*b[0] + u*c[0], s*a[1] + t*b[1] + u*c[1], s*a[2] + t*b[2] + u*c[2]];
      const more = over(p) - (s * pull[i] + t * pull[j] + u * pull[m]);
      if (more > 0) for (const i of face) pull[i] += more;
    }
    return { ...one, points: points.map((p, i) => {
      if (!pull[i]) return one.points[i];
      const { from, way, far } = ray(p), under = reach(from, way, skin);
      if (far < under) return one.points[i];
      const to = Math.min(far, Math.max(under + HAIR_ROOM, far - pull[i]));
      return at.map((v, k) => v + from[k] + to * way[k]);
    }) };
  });
}
const PRESS = .0008, SPREAD = Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 - i }, (_, j) => [i / 8, j / 8, 1 - (i + j) / 8])).flat();

// Every piece that has a shape only on a head asks for it here.
export function needsHead(piece, head) {
  if (!head?.skin) throw new Error(`${piece.name} has no shape of its own, only on a head: ` +
    `wear(body, joints, { head, ${piece.slot}: ${piece.name} }) in wear.mjs, or build(body, joints, { head })`);
}

const LIFT = .001; // meters from the skin to the first layer on it

// The outer ends of eyes and brows lie farther back, so a level line climbs outward when the camera looks down, and he scowls.
export const level = ([x, y]) => [x, y - .028 * (x - .2)];

// Flat shapes seen from the front, laid on the planes of a face `layer` times LIFT off them, with walls down into the skin.
export function laidFlat(color, outlines, planes, layer, body, joints, both = false) {
  const lift = LIFT / body.headDepth, tops = outlines.flatMap(outline => drape(outline, planes, layer * lift)), all = slab(tops, (layer + 1.5) * lift);
  const split = [all.slice(0, tops.length), all.slice(tops.length)].map(faces => both ? [...faces, ...mirrored(faces)] : faces);
  return { ...surface(color, split.flat(), headScale(body), joints.at.head), walls: split[1].length };
}
// Such shapes on his left, and the same on his right.
export const bothSides = (color, outlines, planes, layer, body, joints) => laidFlat(color, outlines, planes, layer, body, joints, true);

// The map from the home head to this one on this body, in meters about the head joint. With a `face`, { nose, mouth }, it goes
// by those too.
const maps = new Map();
export function carry(home, head, body, face) {
  if (home.name === head.name && (!face || (!face.nose?.shape && (face.mouth?.name ?? home.own.mouth) === home.own.mouth))) return p => p;
  const key = [home.name, head.name, face?.nose?.name, face?.mouth?.name, !!face, body.jawGirth, ...headScale(body)].join();
  if (!maps.has(key)) {
    if (maps.size > 40) maps.clear();
    maps.set(key, warp(home.guides(body, face && {}), head.guides(body, face)));
  }
  return maps.get(key);
}

// The head's skin with the top of the neck.
export function skinOf(head, body, joints) {
  const [{ points, faces }] = neck.build(body, joints), at = joints.at.head;
  return [...head.skin(body), ...triangles(faces.map(face => face.map(i => points[i].map((v, k) => v - at[k]))))];
}

// Outer faces, in meters, moved clear of the skin. Returns the map of their corners.
export function clearSkin(faces, skin, center, room, held) {
  return clearOf(triangles(faces), skin, center, room, held);
}

// Walls from the open edges of outer faces down into the skin.
export function closed(faces, skin) {
  const feet = new Map(), foot = p => {
    const key = p.join();
    if (!feet.has(key)) { 
      const { point, out } = nearest(p, skin), off = p.map((v, k) => v - point[k]), far = Math.hypot(...off);
      const outside = far > 1e-5 && off.reduce((sum, v, k) => sum + v * out[k], 0) > 0, way = outside ? off.map(v => v / far) : out;
      feet.set(key, point.map((v, k) => v - SUNK * way[k])); // straight on, so it stays inside at a corner too
    }
    return feet.get(key);
  };
  return openEdges(faces).flatMap(([a, b]) => panel(b, a, foot(a), foot(b)));
}

// The surface of such a cut. Its last `walls` faces are the walls, which end inside the skin.
export function dressed(color, { outer, walls }, joints) {
  return outer.length ? [{ ...surface(color, [...outer, ...walls], [1, 1, 1], joints.at.head), walls: walls.length }] : [];
}

export const HAIR_ROOM = .0005, HAIR_CENTER = [0, .12, -.01]; // meters; the center is a place all of the skull is seen from
// The end of a sideburn, no nearer the skin than leaves room for a beard under it.
function thick(p, skin) {
  const { point, out } = nearest(p, skin), more = BURN - p.reduce((sum, v, k) => sum + (v - point[k]) * out[k], 0);
  return more > 0 ? p.map((v, k) => v + more * out[k]) : p;
}

// A haircut, from its outer faces in its home head's fractions: its outer faces and the walls that close them, both in meters
// about the head joint, and the front and back end of its sideburn on his left. Every haircut has a `lay` that returns this.
// `over`, if given, is what else the hair has to clear besides the skin, as triangles: the brows.
export function layHair(faces, burn, home, head, body, joints, over = []) {
  const scale = headScale(body), way = carry(home, head, body), skin = skinOf(head, body, joints), seen = new Map();
  const [bare, there] = [home.skin(body), head.skin(body)];
  const depth = (p, skull) => { const d = p.map((v, k) => v - HAIR_CENTER[k]), far = Math.hypot(...d), to = d.map(v => v / far); return { to, far, skull: reach(HAIR_CENTER, to, skull) }; };
  const thin = (from, p) => { // no thicker over this skull than over its own
    const own = depth(from, bare), { to, far, skull } = depth(p, there), most = skull + Math.max(0, own.far - own.skull);
    return home.name === head.name || far <= most ? p : HAIR_CENTER.map((v, k) => v + most * to[k]);
  };
  const move = p => {
    const key = p.join();
    if (!seen.has(key)) { const from = p.map((v, k) => v * scale[k]); seen.set(key, thin(from, way(from))); }
    return seen.get(key);
  };
  const carried = triangles(faces.map(face => face.map(move)).flatMap(face => face.length === 4 ? panel(...face) : [face])), clear = clearSkin(carried, [...there, ...over], HAIR_CENTER, HAIR_ROOM);
  const outer = carried.map(face => face.map(clear));
  const ends = new Map(burn.flatMap(p => {
    const [x, y, z] = thick(clear(move(p)), skin);
    return [[clear(move(p)).join(), [x, y, z]], [clear(move([-p[0], p[1], p[2]])).join(), [-x, y, z]]];
  }));
  const full = outer.map(face => face.map(p => ends.get(p.join()) ?? p));
  return { outer: full, walls: closed(full, skin), burn: burn.map(p => ends.get(clear(move(p)).join())) };
}
