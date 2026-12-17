import { head } from './head.mjs';
import { neck } from './neck.mjs';
import { hair_short } from './hair_short.mjs';
import { cap } from './cap.mjs';
import { chest } from './chest.mjs';
import { abdomen } from './abdomen.mjs';
import { pelvis } from './pelvis.mjs';

// The pieces in the order they are built. (Test boxes; the modeler replaces these.)
const box = (c, w, h, d) => { const [x, y, z] = c, p = []; for (const sy of [0, 1]) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push([x + sx * w / 2, y - sy * h, z + sz * d / 2]); return { points: p, faces: [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] }; };
const limb = (name, joint, len, w, color) => ({ name, joint, build: (b, j) => [{ color, ...box(j.at[joint], w, len(b), w) }] });
export const PIECES = [
  head,
  neck,
  hair_short,
  cap,
  chest,
  abdomen,
  pelvis,
  ...['L', 'R'].flatMap(s => [limb('upper_arm.' + s, 'shoulder.' + s, b => b.upperArm, .09, 'cloth'), limb('forearm.' + s, 'elbow.' + s, b => b.forearm, .07, 'skin'), limb('thigh.' + s, 'hip.' + s, b => b.thigh, .14, 'ivory'), limb('shin.' + s, 'knee.' + s, b => b.shin, .1, 'green')]),
];
