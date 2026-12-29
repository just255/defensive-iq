import { head_long, head_square } from './head.mjs';
import { gatheredStrip, headScale, lerp, loopPanels, mirrored, panels, surface } from './shapes.mjs';
import { across, bill, dome, reach, sections } from './head-shapes.mjs';
import { fitHat } from './wear.mjs';

const other = ([x, y, z]) => [-x, y, z];

// The shell is eight upright planes: a front, a back, a flat side over each ear, and a corner between each two. On the guard's side
// that flat side runs on down over the ear and the cheek: shell and guard are one plane, with one rim around all of it.
const PLAN = [[.37, 1], [1, .12], [1, -.72], [.55, -1]], WALL = 1.22;   // WALL: the half-width, as drawn
const rings = sections(PLAN, [
  [.75, WALL, .41, .58], [.985, 1.06, .33, .505, .02], [1.112, .67, .205, .34], [1.166, .29, .045, .17],
]);
const CREST = [0, 1.166, -.06];   // level with the last ring: the top is one flat facet

// The lower edge, front to back. On the bare side: over the brow and the temple, over and behind the ear, and across the nape.
const BROW = [.45, .688, .405], NAPE = [.6, .38, -.56];
const bare = [BROW, [WALL, .66, .05], [WALL, .635, -.09], [WALL, .622, -.24], [WALL, .52, -.35], [WALL, .43, -.418], [1, .38, -.484], NAPE];
const BARE_ON = [0, 1, 1, 2, 2, 2, 2, 3];   // the corner of the shell above each of them
// On the other side the guard, between the brow and the nape: from the temple down over the cheek, below the ear and up to the shell's
// back corner. Each is [height, forward] on the side wall, and how far its rim stands out past it.
const GUARD = [
  [.66, -.02, .03], [.535, .03, .03], [.41, .08, .035], [.33, .075, .045], [.295, .04, .08], [.285, -.03, .092], [.285, -.125, .085],
  [.305, -.27, .08], [.34, -.418, .035],
];
const BEHIND = [[.97, .338, -.493], [.8, .38, -.543]];   // the guard's back edge, upright from the shell's back corner to the level nape
// The ear hole is round and stands over the ear, `fromEar` before its outermost place: its corners about its middle, from the back of
// the top, going forward, and the place of the wall's outline beside each.
const HOLE = { up: .45, fromEar: .09, high: .088, long: .1, inner: .76, deep: .05 };
const HOLE_ON = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 10, 10], HOLE_START = -13;
const hole = size => HOLE_ON.map((_, i) => {
  const angle = (HOLE_START + 360 * i / HOLE_ON.length) * Math.PI / 180;
  return [HOLE.high * size * Math.cos(angle), HOLE.long * size * Math.sin(angle)];
});

// The brim runs back along the side and dies out in the wall over the temple.
const BILL = [
  [[0, .848, .37], [0, .752, .62]], [[.45, .834, .37], [.5, .74, .595]], [[.8, .797, .235], [.98, .711, .43]],
  [[1.2, .735, -.03], [1.235, .686, .11]], [[1.217, .672, -.22]],
];
const hem = z => .662 + .05 * z;

const EAR_ROOM = .04, SKIN_ROOM = .08, THICK = .1, DEEP = .66;   // from the ear to the wall, from the skin to the rim, and the least and the most depth of the rim
const BEND = { out: .62, in: .22 };                    // where the rim bends: its share of the way out, and of the way in
const AXIS = [.1, -.22];                              // the rim turns in toward the head's middle, between these two places

// The parts of the helmet on this skull. The side wall stands clear of the ear, and of the jaw where that is wider; the whole shell
// widens with it. The rim turns in to the skin.
function fitted(skull, body) {
  const head = [head_square, head_long].find(one => one.skull === skull);
  if (!head) throw new Error('the helmet was asked to fit a skull that is no head of head.mjs');
  const fit = fitHat(helmet, skull, body), scale = headScale(body), skin = head.skin(body), metric = p => p.map((v, k) => v * scale[k]);
  const axis = ([, y, z]) => [0, y, Math.min(AXIS[0], Math.max(AXIS[1], z))];
  // The share of the way out from the head's middle to a place that its skin takes up, and some room.
  const taken = p => {
    const from = metric(axis(p)), d = metric(p).map((v, k) => v - from[k]), far = Math.hypot(...d);
    return reach(from, d.map(v => v / far), skin) / far + SKIN_ROOM / p[0];
  };
  // From a place in to the skin beside it, and beside the places in `near`; but no nearer than the rim is deep at least, and no farther than at most.
  const toSkin = (p, near = []) => lerp(axis(p), p, Math.max(1 - DEEP / WALL, Math.min(Math.max(...[p, ...near].map(taken)), 1 - THICK / WALL)));
  const beside = ([y, z]) => fit([0, y, z]), rimOf = GUARD.map(([y, z, out], i) => {
    const [a, b] = [GUARD[Math.max(0, i - 1)], GUARD[Math.min(GUARD.length - 1, i + 1)]], dy = b[0] - a[0], dz = b[1] - a[1], far = Math.hypot(dy, dz);
    return [y + out * dz / far, z - out * dy / far];
  });
  const cheek = Math.max(...rimOf.map(p => { const [, y, z] = metric(beside(p)); return reach([0, y, z], [1, 0, 0], skin) / scale[0]; }));
  const wall = Math.max(skull.ear[0] + EAR_ROOM, cheek + SKIN_ROOM + THICK), wide = wall / WALL;
  const all = points => points.map(p => { const [, y, z] = fit(p); return [p[0] * wide, y, z]; });
  const onWall = points => points.map(p => { const [, y, z] = beside(p); return [wall, y, z]; });
  const inHole = (size, sunk) => hole(size).map(([y, z]) => [wall - sunk, HOLE.up + y, skull.ear[1] + HOLE.fromEar + z]);
  const edge = [...all([BROW]), ...onWall(GUARD), ...all([...BEHIND, NAPE]), ...all(bare).map(other).reverse()];
  const out = [edge[0], ...onWall(rimOf), ...edge.slice(GUARD.length + 1)];
  // Under the ear the skin is measured between the corners of the rim too: the corner of the jaw lies between two of them.
  const between = i => [-1, 1].flatMap(way => [.25, .5, .75].map(f => lerp(out[i], out[i + way], f)));
  const rim = out.map((p, i) => p[0] < 0 ? other(toSkin(other(p))) : toSkin(p, JAW.includes(i) ? between(i) : []));
  // Seen from behind, the guard's inner edge stands upright: its back part is all as far out as its farthest place has to be.
  const back = rim.slice(UPRIGHT, GUARD.length + BEHIND.length + 1), upright = Math.max(...back.map(p => p[0]));
  for (const p of back) p[0] = upright;
  const bend = edge.map((p, i) => [0, 1, 2].map(k => p[k] + BEND.out * (out[i][k] - p[k]) + BEND.in * (rim[i][k] - out[i][k])));
  return { rings: Object.assign(rings.map(all), { crest: fit(CREST) }), bare: all(bare), edge, bend, rim, brim: bill(BILL, .034, hem).map(all),
    hole: inHole(1, 0), sunk: inHole(HOLE.inner, HOLE.deep), well: inHole(HOLE.inner, .4 * wall) };
}

const JAW = [6, 7], UPRIGHT = 8;   // places of the rim, counted from the brow: the two beside the corner of the jaw, and the first of the guard's back part

const inward = ([x, y, z]) => [.5 * x, y + .03, .7 * z];   // the lining, from the rim to inside the head

function build({ rings, bare, edge, bend, rim, brim, hole, sunk, well }) {
  const low = rings[0].slice(0, PLAN.length), [front, side, corner, back] = low, [brow, ...rest] = edge, guard = rest.slice(0, GUARD.length), behind = rest.slice(GUARD.length - 1, GUARD.length + BEHIND.length + 1), nape = behind.at(-1);
  const outline = [side, ...guard, corner], closed = ring => [...ring, ring[0]];
  const wall = gatheredStrip(closed(hole), closed(outline), [...HOLE_ON, outline.length]).map(face => face.reverse());
  return {
    navy: [...dome(rings, rings.crest), ...mirrored(gatheredStrip(bare, low, BARE_ON)), ...brim, ...wall,
      ...panels([brow, guard[0]], [front, side]), ...gatheredStrip(behind, [corner, back], [0, 0, 0, 1]), across(brow, front), across(other(nape), other(back)),
      ...loopPanels(bend, edge), ...loopPanels(rim, bend), ...loopPanels(hole, sunk)],
    trim: [...loopPanels(rim.map(inward), rim), ...loopPanels(sunk, well)],
  };
}

export const helmet = {
  name: 'helmet', joint: 'head', group: 'batter', slot: 'headwear',
  size: { side: .96, front: .4, back: .455, wall: .0045, deep: true, from: .72, rise: .6 },
  edge: bare.map(([x, y, z], i) => z > 0 ? [.8 * x, i ? y : y - .008, .95 * z] : [.8 * x, y + .04, .82 * z]), // where the rim meets the head, a little up inside it, on both sides: the hair goes on up to there, and under the guard. At the brow a little lower, so that no scrap of a forelock shows
  build(body, joints, { skull = head_square.skull, side = 'L' } = {}) {
    return Object.entries(build(fitted(skull, body)))
      .map(([color, faces]) => surface(color, side === 'R' ? mirrored(faces) : faces, headScale(body), joints.at.head));
  },
};
