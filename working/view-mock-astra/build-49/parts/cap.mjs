import { fan, headScale, mirrored, ringFromHalf, strip, surface } from './shapes.mjs';

// The front panels stand a little taller and straighter than the back panels.
const band = [
  [0, .686, .457], [.506, .682, .423], [.834, .665, .305],
  [.993, .639, .128], [1.017, .611, -.095], [.907, .597, -.29],
  [.557, .594, -.441], [0, .598, -.488],
];
const buttonCenter = [0, 1.079, -.041];

function crown() {
  const hem = ringFromHalf(band);
  const shoulder = hem.map(([x, , z]) => [x * .989, .842 + .065 * z, z * .992]);
  const dome = hem.map(([x, , z]) => [x * .714, 1.006 + .04 * z, .717 * z - .012]);
  return [...fan(hem, [0, .631, -.023]).map(f => f.reverse()), ...strip(hem, shoulder),
    ...strip(shoulder, dome), ...fan(dome, buttonCenter)];
}

function brim() {
  // Across each strip the crossfall is constant. Each broad face stays planar
  // while the whole bill arches over the eyes and pitches down toward its tip.
  const cuts = [[0, .32, .785, 0], [.52, .29, .752, .009],
    [.814, .205, .638, .031], [.942, .148, .427, .052]];
  const point = (x, z, drop) => [x, .699 - .092 * (z - .45) - drop, z];
  const root = cuts.map(([x, z, , drop]) => point(x, z, drop));
  const tip = cuts.map(([x, , z, drop]) => point(x, z, drop));
  const top = root.slice(1).map((p, i) => [tip[i], tip[i + 1], p, root[i]]);
  const bottom = ([x, y, z]) => [x, y - .012, z];
  const outline = [...tip, ...root.slice().reverse()];
  const lip = outline.slice(1).map((p, i) => [bottom(outline[i]), bottom(p), p, outline[i]]);
  const half = [...top, ...top.map(f => f.map(bottom).reverse()), ...lip];
  return [...half, ...mirrored(half)];
}

function button() {
  const foot = ringFromHalf([[0, 1.055, .002], [.092, 1.055, -.02],
    [.092, 1.055, -.062], [0, 1.055, -.084]]);
  const lid = foot.map(([x, , z]) => [.89 * x, 1.093, buttonCenter[2] + .89 * (z - buttonCenter[2])]);
  return [...strip(foot, lid), ...fan(lid, [0, 1.098, buttonCenter[2]])];
}

export const cap = {
  name: 'cap', joint: 'head', group: 'pitcher', slot: 'headwear',
  build(body, joints) {
    const scale = headScale(body);
    return [surface('green', crown(), scale, joints.at.head),
      surface('navy', [...brim(), ...button()], scale, joints.at.head)];
  },
};
