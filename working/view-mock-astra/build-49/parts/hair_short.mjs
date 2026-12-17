import { fan, gatheredStrip, headScale, mirrored, strip, surface } from './shapes.mjs';

// One continuous cut from the middle of the forehead, around the sideburn
// and over the ear, to the low point at the back of the neck.
const edge = [
  [0, .762, .389], [.475, .752, .358], [.711, .718, .275],
  [.815, .62, .207], [.868, .584, .125], [.899, .422, .083],
  [.905, .426, .026], [.908, .549, .004], [.928, .585, -.084],
  [.906, .557, -.182], [.859, .425, -.242], [.758, .332, -.311],
  [.473, .268, -.36], [0, .246, -.369],
];
const nape = [[.871, .445, -.337], [.56, .366, -.42], [0, .327, -.453]];
const weight = [
  [0, .858, .358], [.497, .847, .319], [.815, .774, .222],
  [.925, .773, .093], [.952, .799, -.079], [.862, .805, -.262],
  [.581, .802, -.386], [0, .804, -.447],
];
const top = [
  [0, .974, .25], [.571, .95, .158], [.74, .95, -.096],
  [.52, .953, -.279], [0, .959, -.316],
];

export const hair_short = {
  name: 'hair_short', joint: 'head', group: 'both', slot: 'hair',
  build(body, joints) {
    const beneath = edge.map(([x, y, z]) => [x * .9, y + .018, z * .89]);
    const lower = [...strip(beneath, edge),
      ...gatheredStrip(edge.slice(0, 10), weight, [0, 1, 2, 2, 3, 3, 3, 4, 4, 5]),
      [edge[9], edge[10], nape[0]],
      ...gatheredStrip(edge.slice(10), nape, [0, 0, 1, 2]),
      ...gatheredStrip([edge[9], ...nape], weight.slice(5), [0, 0, 1, 2])];

    // A short sweep over the forehead carries into an off-center crown.
    const crest = [-.27, 1.026, .08];
    function sweep(side) {
      const upper = top.map(([x, y, z]) => [
        side * x - (.12 + .46 * z) * (1 - x), y - side * .017 * x, z + .01 * x,
      ]);
      const band = weight.map(([x, y, z]) => [side * x, y, z]);
      const faces = [...gatheredStrip(band, upper, [0, 1, 1, 2, 2, 3, 3, 4]), ...fan(upper, crest)];
      return side === 1 ? faces : faces.map(f => f.reverse());
    }
    return [surface('hair', [...lower, ...mirrored(lower), ...sweep(1), ...sweep(-1)],
      headScale(body), joints.at.head)];
  },
};
