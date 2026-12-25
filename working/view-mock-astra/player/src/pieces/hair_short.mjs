import { head_square } from './head.mjs';
import { dressed, layHair, needsHead } from './lay.mjs';
import { fan, gatheredStrip, mirrored } from './shapes.mjs';

// One continuous cut from the middle of the forehead, around the sideburn
// and over the ear, to the low point at the back of the neck.
const EDGE = [
  [0, .762, .36], [.475, .752, .338], [.655, .71, .205],
  [.795, .625, .15], [.868, .575, .088], [.914, .455, .06],
  [.92, .455, -.022], [.925, .575, -.062], [.935, .6, -.11],
  [.905, .565, -.2], [.835, .42, -.268], [.655, .3, -.258],
  [.47, .27, -.312], [0, .27, -.322],
];
const BURN = [4, 5, 6, 7]; // the places of the sideburn, which widens with the jaw
// The back follows the skull: in toward the nape, out to the back of the head, and in again to the crown.
const taper = [[.5, .37, -.415], [0, .37, -.425]];
const swell = [[.83, .55, -.3], [.49, .56, -.445], [0, .56, -.455]];
const weight = [
  [0, .858, .35], [.5, .845, .31], [.76, .775, .19],
  [.89, .77, .055], [.94, .79, -.08], [.85, .78, -.265],
  [.5, .81, -.38], [0, .815, -.395],
];
const top = [
  [0, .974, .25], [.571, .95, .158], [.72, .935, -.1],
  [.5, .93, -.255], [0, .94, -.285],
];

export const hair_short = {
  name: 'hair_short', joint: 'head', group: 'both', slot: 'hair',
  build(body, joints, { head } = {}) {
    needsHead(this, head);
    return dressed('hair', this.lay(body, joints, head), joints);
  },
  // The cut on this head: see layHair().
  lay(body, joints, head, over) {
    const edge = EDGE.map(([x, y, z], i) => [BURN.includes(i) ? x * (1 + .3 * (body.jawGirth - 1)) : x, y, z]);
    const lower = [
      ...gatheredStrip(edge.slice(0, 10), weight, [0, 1, 2, 2, 3, 3, 3, 4, 4, 5]),
      [edge[9], edge[10], swell[0]], [edge[10], edge[11], swell[0]],
      ...gatheredStrip(edge.slice(11), taper, [0, 0, 1]),
      ...gatheredStrip([edge[11], ...taper], swell, [0, 1, 2]),
      ...gatheredStrip([edge[9], ...swell], weight.slice(5), [0, 0, 1, 2])];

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
    return layHair([...lower, ...mirrored(lower), ...sweep(1), ...sweep(-1)], [edge[5], edge[6]], head_square, head, body, joints, over);
  },
};
