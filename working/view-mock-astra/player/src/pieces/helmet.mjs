import { head_square } from './head.mjs';
import { gatheredStrip, headScale, loopPanels, mirrored, panels, surface } from './shapes.mjs';
import { HAT_ROUND, across, bill, dome, sections, solid } from './head-shapes.mjs';
import { fitHat } from './wear.mjs';

const other = ([x, y, z]) => [-x, y, z];
const rings = sections(HAT_ROUND, [
  [.72, 1.13, .455, .495, .05], [.94, .98, .385, .425, .02], [1.07, .58, .215, .255],
]);

// The lower edge on the bare side, front to back: over the brow, over and behind the ear, and straight across the nape.
const bare = [
  [.45, .69, .455], [.905, .673, .3], [1.13, .64, .055], [1.12, .628, -.17],
  [1.09, .575, -.295], [1, .45, -.35], [.86, .385, -.4], [.42, .385, -.48],
];
const BILL = [
  [[0, .8, .435], [0, .735, .66]], [[.42, .8, .435], [.42, .727, .64]], [[.66, .785, .36], [.78, .703, .545]],
  [[.88, .755, .28], [1.06, .68, .4]], [[1.04, .715, .135], [1.18, .665, .21]], [[1.11, .68, .04]],
];

// The flap hangs from the temple to the back corner: its edge, and inside that a flat plane that stands clear of the ear.
const edge = [
  [1.04, .5, .14], [.98, .36, .165], [.94, .245, .11], [.94, .198, -.01], [.96, .202, -.125], [.98, .24, -.23], [1.02, .325, -.325],
];
const onPlane = ([y, z]) => [1.15 - .25 * z + .2 * (y - .5), y, z];
const plane = [
  [.61, .03], [.49, .1], [.365, .122], [.275, .075], [.238, -.02], [.243, -.115], [.28, -.21], [.36, -.295],
  [.6, -.32], [.66, -.2], [.66, 0],
].map(onPlane);
// The ear hole: a corner for each corner of the plane, by its angle from the back up and around over the front.
const TURNS = [128, 160, 192, 222, 250, 276, 303, 340, 20, 58, 94];
const hole = (size, sunk) => TURNS.map(turn => {
  const angle = turn * Math.PI / 180;
  const [x, y, z] = onPlane([.44 + .078 * size * Math.sin(angle), -.165 - .089 * size * Math.cos(angle)]);
  return [x - sunk, y, z];
});
// The hole's rim, its bevel, and its well: the lining carries the hole in to the ear, so nothing shows past it on a narrow head

const lining = ([x, y, z]) => [.94 * x, y + .004, .955 * z];

function shell({ rings, bare, edge, plane, rim, bevel }) {
  const low = rings[0].slice(0, HAT_ROUND.length), [front, brow, temple] = bare, [corner, nape] = bare.slice(-2);
  const half = gatheredStrip(bare, low, [0, 1, 2, 3, 3, 4, 4, 5]);
  const flap = [temple, ...edge, low[4], low[3], low[2]];
  return [...dome(rings, rings.crest), ...mirrored(half), ...panels(bare.slice(0, 3), low.slice(0, 3)),
    ...gatheredStrip([edge.at(-1), corner, nape], low, [4, 4, 5]),
    across(front, low[0]), across(other(nape), other(low[5])),
    ...loopPanels(flap, plane), ...loopPanels(plane, rim), ...loopPanels(rim, bevel)];
}

// The edge turns in to the lining, which closes inside the head.
function inside({ bare, edge, above, bevel, well }) {
  const [front, brow, temple] = bare, [corner, nape] = bare.slice(-2), right = bare.map(other).reverse();
  const outline = [...right, front, brow, temple, ...edge, corner, nape];
  const mouth = [...right, front, brow, temple, ...above, corner, nape].map(p => above.includes(p) ? p : lining(p));
  const back = [temple, ...edge].map(lining);
  return [...loopPanels(outline.map(lining), outline),
    ...loopPanels(mouth, mouth.map(([x, y, z]) => [.5 * x, y + .06, .5 * z])).map(face => face.reverse()),
    ...solid(loopPanels([...back, above[1], above[0], back[0]], well)).map(face => face.reverse()), ...loopPanels(bevel, well),
    [lining(corner), back.at(-1), above[1]]];
}

// The parts of the helmet on this skull. The flap follows the ear: its plane runs from the wall of the shell, in front of the
// ear, to just outside the ear's rim, and everything on the flap keeps its distance from that plane.
// Lower down it leans out, over the jaw and the beard, the more the wider the jaw.
const FLAP_FRONT = .1, EAR_ROOM = .05;
function fitted(skull, body) {
  const fit = fitHat(helmet, skull, body), all = points => points.map(fit);
  const wall = fit([1.13, 0, 0])[0], [ear, back] = skull.ear, slope = (ear + EAR_ROOM - wall) / (FLAP_FRONT - back);
  const lean = .13 + 1.2 * Math.max(0, body.jawGirth - 1);
  const onFlap = p => {
    const [x, y, z] = fit(p), off = p[0] - onPlane([p[1], p[2]])[0];
    return [wall + slope * (FLAP_FRONT - z) + lean * (.56 - y) + off * fit([1, 0, 0])[0], y, z];
  };
  const flap = points => points.map(onFlap);
  return {
    rings: Object.assign(rings.map(all), { crest: fit([0, 1.108, -.03]) }), bare: all(bare), above: all([[1.02, .64, -.2], [.86, .57, -.36]]),
    edge: flap(edge), plane: flap(plane), rim: flap(hole(1, 0)), bevel: flap(hole(.8, .045)), well: flap(hole(.8, .32)),
  };
}

export const helmet = {
  name: 'helmet', joint: 'head', group: 'batter', slot: 'headwear',
  size: { side: 1.13, front: .455, back: .495, wall: .0045, deep: true, from: .72, rise: .6 },
  edge: bare, // on both sides: the hair beside the ear stays under the flap, which hangs clear of it
  build(body, joints, { skull = head_square.skull, side = 'L' } = {}) {
    const parts = fitted(skull, body), fit = fitHat(helmet, skull, body);
    const peak = bill(BILL, .042, z => .64 + .11 * z).map(face => face.map(fit));
    return [['navy', [...shell(parts), ...peak]], ['trim', inside(parts)]]
      .map(([color, faces]) => surface(color, side === 'R' ? mirrored(faces) : faces, headScale(body), joints.at.head));
  },
};
