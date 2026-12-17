// Writes head.mjs from bake.py's out/baked.json: one half of the head as a table of points and triangles.
import { readFileSync, writeFileSync } from 'node:fs';
const doc = JSON.parse(readFileSync('out/baked.json', 'utf8')), points = [], at = new Map();
const point = p => { const q = p.map((x, i) => +(x / doc.scale[i]).toFixed(3)), k = q.join(); if (!at.has(k)) { at.set(k, points.length); points.push(q); } return at.get(k); };
const faces = tris => tris.map(t => t.map(point)).filter(f => new Set(f).size === 3);
const parts = [['skin', faces(doc.skin)], ['skin', faces(doc.ear)], ...['cloth', 'web', 'navy', 'hair', 'shadow'].map(c => [c, faces(doc.rest[c])])];
const wrap = (list, n) => list.reduce((rows, x, i) => (i % n ? rows[rows.length - 1].push(x) : rows.push([x]), rows), []).map(r => '  ' + r.map(x => `[${x.join(',')}]`).join(',') + ',').join('\n');
writeFileSync('head.mjs', `import { mirrored, surface } from './shapes.mjs';

// The left half of the head: Astra's sculpt with its facets halved, and a plain nose and mouth (bb-q1340; made by
// ../parts-run-1's resculpt.mjs, bake.py and write-head.mjs). Points are fractions of the half-width, the height and the
// full depth about the head joint.
const POINTS = [
${wrap(points, 5)}
];
// Color, then its triangles: the skull and nose, the ear, the white, the iris, the pupil, the eyebrow, the mouth.
const HALF = [
${parts.map(([c, f]) => `  ['${c}', [\n  ${wrap(f, 10).replaceAll('\n', '\n  ')}\n  ]],`).join('\n')}
];

export const head = {
  name: 'head', joint: 'head', group: 'both', slot: 'body',
  build(body, joints) {
    const scale = [body.headWidth / 2, body.headHeight, body.headDepth];
    return HALF.map(([color, faces]) => {
      const half = faces.map(face => face.map(i => POINTS[i]));
      return surface(color, [...half, ...mirrored(half)], scale, joints.at.head);
    });
  },
};
`);
console.log(points.length, 'points', parts.map(([c, f]) => c + ' ' + f.length).join(', '));
