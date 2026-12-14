// SHEET-9 B6 (plan-9.md): TL_PARK.foul_crossing on a fixed grid of steps, so the phase-2 move of its body into
// ParkGeom can be shown to change nothing. Every step a -> b with a and b on an N x N lattice over [-80, 80]^2 (m).
//   node artifacts/SHEET-9/probes/lead9_b6.mjs [--page FILE] [--record JSON | --compare JSON]
// --page: the page whose <script id="tl-physics"> and <script id="tl-play"> are loaded (default: the frozen copy
// park-astra/base-index.html). --record writes every step's result; --compare FAILs on any step that differs.
// Also prints how many steps a "largest t" rule (M10) would answer differently. Exit 1 on a FAIL.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const arg = name => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : null; };
const pagePath = arg('--page') || new URL('../../../park-astra/base-index.html', import.meta.url);
const page = readFileSync(pagePath, 'utf8');
const block = id => page.match(new RegExp(`<script id="${id}">\\n([\\s\\S]*?)\\n</script>`))[1];
const ctx = vm.createContext({ console });
vm.runInContext(block('tl-physics') + '\n' + block('tl-play') + '\nthis.__TL = TL;', ctx);
const park = ctx.__TL.PlayCount.TL_PARK, Vec2 = ctx.__TL.Vec2;
// M10: every outward crossing, the LAST one.
function largest(a, b) {
  const w = park.FOUL_WALL, r = b.sub(a);
  let best = null;
  for (let k = 0; k < w.length - 1; k++) {
    const e = w[k], s = w[k + 1].sub(e), den = r.cross(s);
    if (den === 0 || r.dot(park.out_normal(k)) <= 0) continue;
    const t = e.sub(a).cross(s) / den, u = e.sub(a).cross(r) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    if (best === null || t > best.t) best = { edge: k, t };
  }
  return best;
}
const N = 13, lattice = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) lattice.push(new Vec2(-80 + 160 * i / (N - 1), -80 + 160 * j / (N - 1)));
const results = [];
let nonNull = 0, m10 = 0;
const edges = new Set();
for (const a of lattice) for (const b of lattice) {
  if (a.x === b.x && a.y === b.y) continue;
  const h = park.foul_crossing(a, b);
  results.push(h);
  if (h) { nonNull++; edges.add(h.edge); }
  if (JSON.stringify(h) !== JSON.stringify(largest(a, b))) m10++;
}
const out = { page: String(pagePath), steps: results.length, nonNull, edges: [...edges].sort((x, y) => x - y), largestTDiffers: m10 };
let fail = nonNull < 50 || edges.size < 5;
if (arg('--record')) writeFileSync(arg('--record'), JSON.stringify(results));
if (arg('--compare')) {
  const before = JSON.parse(readFileSync(arg('--compare'), 'utf8'));
  out.differFromRecord = before.length === results.length
    ? results.filter((r, i) => JSON.stringify(r) !== JSON.stringify(before[i])).length : 'length ' + before.length;
  fail ||= out.differFromRecord !== 0;
}
console.log(JSON.stringify(out));
console.log(fail ? '[FAIL] B6' : '[PASS] B6');
if (fail) process.exitCode = 1;
