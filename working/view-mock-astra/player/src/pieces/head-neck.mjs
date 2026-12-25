// The surface the hair rests on, for lay.mjs; it is never drawn. On the neck that is drawn, in neck.mjs, hair would lie up to 14 mm elsewhere.
import { fan, panels, ringFromHalf, surface } from './shapes.mjs';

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
    const height = 1 + .32 * body.headHeight / body.neck;
    const taper = 1 + .2 * (girth - 1);
    const jaw = ringFromHalf(upper.map(([x, z]) => [x * taper, height, z * taper]));
    const sides = collar.slice(1).map((p, i) => [collar[i], p, jaw[i + 1], jaw[i]]);
    // Continue the throat into the shirt so the V stays filled when he throws.
    const root = collar.map(([x,,z]) => [1.16*x, -.73, z*(z > 0 ? 1.42 : 1.16)]);
    const faces = [...sides, ...panels(root, collar), ...fan(root, [0, -.73, -.04]).map(f => f.reverse()),
      ...fan(jaw, [0, height, -.04])];
    return [surface('skin', faces, scale, joints.at.neck)];
  },
};
