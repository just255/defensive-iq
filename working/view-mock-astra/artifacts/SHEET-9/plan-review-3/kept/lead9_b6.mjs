// SHEET-9 plan v3 probe for B6: on the frozen page's TL_PARK, 2,000 steps drawn by mulberry32(9) in [-80, 80]^2:
// how many give a crossing, on how many edges, and on how many a "largest t" rule would pick another edge (M10).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync(new URL('../../../park-astra/base-index.html', import.meta.url), 'utf8');
const block = id => page.match(new RegExp(`<script id="${id}">\\n([\\s\\S]*?)\\n</script>`))[1];
const ctx = vm.createContext({ console });
vm.runInContext(block('tl-physics') + '\n' + block('tl-play') + '\nthis.__park = TL.PlayCount.TL_PARK; this.__Vec2 = TL.Vec2;', ctx);
const park = ctx.__park, Vec2 = ctx.__Vec2;
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// The largest-t variant (M10): every outward crossing, the last one.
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
const rand = mulberry32(9), v = () => -80 + 160 * rand();
let hits = 0, differ = 0;
const edges = new Set();
for (let i = 0; i < 2000; i++) {
  const a = new Vec2(v(), v()), b = new Vec2(v(), v());
  const h = park.foul_crossing(a, b);
  if (h) { hits++; edges.add(h.edge); }
  const m = largest(a, b);
  if (JSON.stringify(h) !== JSON.stringify(m)) differ++;
}
console.log(JSON.stringify({ steps: 2000, nonNull: hits, edges: [...edges].sort(), largestTDiffers: differ }));
