import { head_square } from './head.mjs';
import { fan, headScale, panels, surface } from './shapes.mjs';
import { bill, dome, sections } from './head-shapes.mjs';
import { fitHat } from './wear.mjs';

// Eight upright panels: a broad front and back, a flat flank, and a corner between each two.
const PLAN = [[.61, 1], [1, .22], [1, -.52], [.61, -1]];
const CREST = [0, 1.19, -.04];
const rings = sections(PLAN, [
  [.662, 1.07, .452, .478, .03], [.9, 1.06, .429, .478], [1.06, .99, .412, .44, .01], [1.152, .62, .25, .3, .015],
]);

function crown() {
  // The hem turns under and closes inside the head.
  const under = rings[0].map(([x, y, z]) => [.965 * x, y - .013, .965 * z]);
  return [...dome(rings, CREST), ...panels(under, rings[0]), ...fan(under, [0, .65, 0]).map(face => face.reverse())];
}

// The brim from the middle outward: where its top leaves the crown, just inside the panels, and its edge.
// The two lines meet at the corner of the flank.
const BRIM = [
  [[0, .775, .432], [0, .742, .765]], [[.42, .771, .432], [.46, .739, .744]], [[.64, .76, .432], [.85, .728, .655]],
  [[.84, .733, .27], [1.1, .713, .49]], [[.98, .71, .15], [1.165, .701, .3]], [[1.06, .7, .06]],
];

function button() {
  const plan = [[.42, 1], [1, .42], [1, -.42], [.42, -1]];
  const [foot, edge, lid] = sections(plan, [[1.17, .17, .068, .068], [1.213, .17, .068, .068], [1.23, .11, .044, .044]])
    .map(ring => ring.map(([x, y, z]) => [x, y, z + CREST[2]]));
  return dome([foot, edge, lid], [0, 1.23, CREST[2]]);
}

export const cap = {
  name: 'cap', joint: 'head', group: 'pitcher', slot: 'headwear',
  size: { side: 1.07, front: .452, back: .478, wall: .0025, hem: .01, from: .7, rise: .55 },
  edge: rings[0].slice(0, PLAN.length),
  build(body, joints, { skull = head_square.skull } = {}) {
    const fit = fitHat(cap, skull, body);
    return [['green', crown()], ['navy', [...bill(BRIM, .05, z => .66 + .055 * z), ...button()]]]
      .map(([color, faces]) => surface(color, faces.map(face => face.map(fit)), headScale(body), joints.at.head));
  },
};
