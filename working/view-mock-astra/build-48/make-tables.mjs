// The two tables PitchSpots reads, from mlb-pitches.csv: BAND_PCT (count -> heart, shadow, chase, waste %) and WAY_PCT
// (kind -> which way off the middle outside the heart, %, from away counter-clockwise by 45 deg). node build-48/make-tables.mjs
import { readFileSync } from 'node:fs';
import { loadPage, argPage } from '../tl-blocks.mjs';
const { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], argPage()), A = TL.AttackZones, M = .3048, hw = 8.5 * .0254;
const [h, ...L] = readFileSync('build-48/mlb-pitches.csv', 'utf8').trim().split('\n').map(l => l.split(','));
const K = { FF: 'four-seam', CH: 'changeup', FS: 'changeup', CU: 'curveball', KC: 'curveball' }, bands = {}, ways = {};
for (const c of L) { const r = Object.fromEntries(h.map((k, i) => [k, c[i]])); if (r.plate_x === '' || r.sz_top === '' || !r.pitch_type || r.pitch_type === 'PO') continue;
  const z = { half_width: hw, bottom: r.sz_bot * M, top: r.sz_top * M }, p = { x: r.plate_x * M * (r.stand === 'R' ? 1 : -1), y: r.plate_z * M }, g = A.to_rings(p, z), b = A.band_of(p, z);
  (bands[`${r.balls}-${r.strikes}`] ??= [0, 0, 0, 0])[b]++;
  const k = K[r.pitch_type]; if (k && b > 0) (ways[k] ??= Array(8).fill(0))[(Math.round(Math.atan2(g[1], g[0]) / (Math.PI / 4)) + 8) % 8]++; }
const pct = a => { const n = a.reduce((x, y) => x + y); return `[${a.map(x => Math.round(100 * x / n)).join(', ')}], // of ${n}`; };
for (const c of Object.keys(bands).sort()) if (+c[0] < 4) console.log(`"${c}":`, pct(bands[c]));
for (const k in ways) console.log(`"${k}":`, pct(ways[k]));
