// node export.mjs  builds every piece listed in pieces.mjs for every body in body.mjs, checks them, and writes out/parts.json
// for view.py. Run in this folder.
import { mkdirSync, writeFileSync } from 'node:fs';
import { BODIES, joints } from './body.mjs';
import { PIECES } from './pieces.mjs';

const out = {}, problems = [];
for (const [name, body] of Object.entries(BODIES)) {
  const j = joints(body), known = { ...j.at }, parent = { ...j.parent }, pieces = {};
  for (const piece of PIECES) {
    // A piece may bring joints of its own (fingers): { name: { at: [x, y, z], parent } }.
    for (const [joint, { at, parent: p }] of Object.entries(piece.joints?.(body, j) ?? {})) { known[joint] = at; parent[joint] = p; }
  }
  for (const piece of PIECES) {
    const surfaces = piece.build(body, { at: known, parent });
    let triangles = 0;
    for (const { color, points, faces } of surfaces) {
      if (typeof color !== 'string') problems.push(`${piece.name}: a surface has no color`);
      if (points.some(p => p.length !== 3 || !p.every(Number.isFinite))) problems.push(`${name} ${piece.name}: a point is not three numbers`);
      const edges = new Map();
      for (const f of faces) {
        triangles += f.length - 2;
        if (f.some(i => !points[i])) problems.push(`${name} ${piece.name}: a face names a point that is not there`);
        f.forEach((a, i) => { const b = f[(i + 1) % f.length], key = a < b ? a + '_' + b : b + '_' + a, way = a < b ? 1 : -1; edges.set(key, [...(edges.get(key) ?? []), way]); });
      }
      const twisted = [...edges.values()].filter(e => e.length === 2 && e[0] === e[1]).length;
      if (twisted) problems.push(`${name} ${piece.name}: ${twisted} edges whose two faces point opposite ways`);
    }
    if (!known[piece.joint]) problems.push(`${piece.name}: no joint ${piece.joint}`);
    pieces[piece.name] = { joint: piece.joint, group: piece.group ?? 'both', slot: piece.slot, triangles, surfaces };
  }
  out[name] = { joints: known, parent, pieces };
}
mkdirSync('out', { recursive: true });
writeFileSync('out/parts.json', JSON.stringify(out));
const { pieces } = out.athlete;
for (const [name, { joint, group, triangles }] of Object.entries(pieces)) console.log(name.padEnd(22), joint.padEnd(12), group.padEnd(8), triangles);
for (const who of ['batter', 'pitcher']) console.log(who, Object.values(pieces).filter(p => p.group === 'both' || p.group === who).reduce((n, p) => n + p.triangles, 0), 'triangles');
console.log(problems.length ? 'PROBLEMS\n' + [...new Set(problems)].join('\n') : 'OK');
process.exitCode = problems.length ? 1 : 0;
