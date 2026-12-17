import { fan, ringFromHalf, surface } from './shapes.mjs';

export const neck = {
  name: 'neck', joint: 'neck', group: 'both', slot: 'body',
  build(body, joints) {
    const girth = body.neckGirth;
    const scale = [body.headWidth / 2, body.neck, body.headDepth];
    const base = [[0, .237], [.24, .224], [.564, .141], [.79, -.045], [.61, -.253], [0, -.337]];
    const collar = ringFromHalf(base.map(([x, z]) => [x * girth, -.24, z * girth]));

    // Parallel edges keep the throat and the two sweeping muscle planes flat.
    // The throat widens under the jaw while the side planes narrow.
    const widths = [1.72, .47, .45, 1.18];
    const upper = [[0, .208]];
    for (let i = 0; i < base.length - 1; i++) {
      const [x, z] = upper[i];
      const width = widths[i] ?? x / base[i][0];
      upper.push([x + width * (base[i + 1][0] - base[i][0]), z + width * (base[i + 1][1] - base[i][1])]);
    }
    const height = 1 + .22 * body.headHeight / body.neck;
    const taper = 1 + .2 * (girth - 1);
    const jaw = ringFromHalf(upper.map(([x, z]) => [x * taper, height, z * taper]));
    const sides = collar.slice(1).map((p, i) => [collar[i], p, jaw[i + 1], jaw[i]]);
    const faces = [...sides, ...fan(collar, [0, -.24, -.04]).map(f => f.reverse()),
      ...fan(jaw, [0, height, -.04])];
    return [surface('skin', faces, scale, joints.at.neck)];
  },
};
