// Where MLB misses the heart, by pitch family and band: which way off the middle (rings), right side = away. node build-48/where.mjs
import { readFileSync } from 'node:fs';
import { loadPage, argPage, pageDecl } from '../tl-blocks.mjs';
const { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], 'index.html'), M = .3048, hw = 8.5 * .0254;
const [h, ...L] = readFileSync('build-48/mlb-pitches.csv', 'utf8').trim().split('\n').map(l => l.split(','));
const K = { FF: 'four-seam', CH: 'changeup', FS: 'changeup', CU: 'curveball', KC: 'curveball' }, A = TL.AttackZones, t = {};
for (const c of L) { const r = Object.fromEntries(h.map((k, i) => [k, c[i]])), k = K[r.pitch_type]; if (!k || r.plate_x === '' || r.sz_top === '') continue;
  if (r.stand !== r.p_throws && process.argv[2] === 'same') continue;
  const z = { half_width: hw, bottom: r.sz_bot * M, top: r.sz_top * M }, p = { x: r.plate_x * M * (r.stand === 'R' ? 1 : -1), y: r.plate_z * M }, g = A.to_rings(p, z), b = A.band_of(p, z);
  // the sector: 0 away, then counter-clockwise by 45 deg (1 up and away, 2 up, 3 up and in, 4 in, 5 low and in, 6 low, 7 low and away)
  const s = (Math.round(Math.atan2(g[1], g[0]) / (Math.PI / 4)) + 8) % 8; ((t[k] ??= [0, 1, 2, 3].map(() => Array(8).fill(0)))[b][s])++; }
console.log('kind band      n   away up-away up up-in in low-in low low-away');
for (const k in t) t[k].forEach((a, b) => { const n = a.reduce((x, y) => x + y); console.log(k.padEnd(10), A.band_name(b).padEnd(7), String(n).padStart(5), a.map(x => (100 * x / n).toFixed(0).padStart(4)).join(' ')); });
