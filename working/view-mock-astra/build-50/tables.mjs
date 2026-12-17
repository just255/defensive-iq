// The numbers the five pitchers read, from MLB's 2025 pitches (build-48/mlb-pitches.csv) and balls in play
// (build-41/bip-2025.csv), both kept out of the repo: node build-50/tables.mjs
import { readFileSync } from 'node:fs';
import { loadPage } from '../tl-blocks.mjs';
const { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], new URL('../index.html', import.meta.url)), A = TL.AttackZones, M = .3048, HW = 8.5 * .0254;
export const KIND = { FF: 'four-seam', SI: 'sinker', FC: 'cutter', SL: 'slider', ST: 'sweeper', CH: 'changeup', FS: 'splitter', CU: 'curveball', KC: 'curveball' };
const table = file => { const [h, ...L] = readFileSync(file, 'utf8').trim().split('\n').map(l => l.split(',')); return L.map(c => Object.fromEntries(h.map((k, i) => [k, c[i]]))); };
export const LW = { single: .47, double: .78, triple: 1.09, home_run: 1.40 }, OUT = -.27, WALK = .32;
export const pitches = table('build-48/mlb-pitches.csv').filter(r => KIND[r.pitch_type] && r.plate_x !== '' && r.sz_top !== '' && +r.balls < 4 && !/bunt|automatic|pitchout/.test(r.description)).map(r => {
  const side = r.stand === 'R' ? 1 : -1, z = { half_width: HW, bottom: r.sz_bot * M, top: r.sz_top * M }, at = { x: r.plate_x * M * side, y: r.plate_z * M };
  const g = A.to_rings(at, z), how = r.description;
  return { kind: KIND[r.pitch_type], b: +r.balls, s: +r.strikes, mph: +r.release_speed, pitcher: r.pitcher, stand: r.stand, hand: r.p_throws, g, inZone: TL.Pitch.in_zone(at, z), band: A.band_of(at, z),
    out: /ball|hit_by/.test(how) ? 'ball' : how === 'called_strike' ? 'called' : /swinging|foul_tip/.test(how) ? 'whiff' : how === 'foul' ? 'foul' : 'play' };
});
export const bip = table('build-41/bip-2025.csv').filter(r => KIND[r.pitch_type] && r.plate_x !== '' && r.events).map(r => ({ kind: KIND[r.pitch_type], mph: +r.release_speed, x: r.plate_x * (r.stand === 'R' ? 1 : -1), y: +r.plate_z,
  event: r.events, bb: r.bb_type, runs: LW[r.events] ?? OUT }));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const playRuns = mean(bip.map(b => b.runs));
// The run value of each count: what the rest of the at-bat is worth from it, solved backward over the counts.
export const value = {};
for (let b = 3; b >= 0; b--) for (let s = 2; s >= 0; s--) {
  const P = pitches.filter(p => p.b === b && p.s === s), share = k => P.filter(p => p.out === k).length / P.length;
  const ball = b === 3 ? WALK : value[`${b + 1}-${s}`], strike = s === 2 ? OUT : value[`${b}-${s + 1}`];
  const whiff = share('whiff') + share('called'), foul = share('foul'), stay = s === 2 ? foul : 0;
  value[`${b}-${s}`] = (share('ball') * ball + whiff * strike + (s === 2 ? 0 : foul * strike) + share('play') * playRuns) / (1 - stay);
}
export const REGIONS = ['in', 'up', 'down', 'side'];
export const regionOf = p => p.inZone ? 'in' : Math.abs(p.g[0]) > Math.abs(p.g[1]) ? 'side' : p.g[1] > 0 ? 'up' : 'down';
export const classOf = (b, s) => b + s === 0 ? 'first' : s === 2 ? 'two' : b > s ? 'behind' : 'even';
if (process.argv[1]?.endsWith('tables.mjs')) {
  console.log('pitches', pitches.length, 'in play', bip.length, 'runs per ball in play', playRuns.toFixed(3));
  console.log('COUNT_RUNS', JSON.stringify(Object.fromEntries(Object.entries(value).sort().map(([k, v]) => [k, +(v - value['0-0']).toFixed(3)]))), 'at 0-0', value['0-0'].toFixed(3));
  console.log('SWING_PCT'); for (const c of ['first', 'even', 'behind', 'two']) console.log(' ', c, JSON.stringify(Object.fromEntries(REGIONS.map(r => { const P = pitches.filter(p => classOf(p.b, p.s) === c && regionOf(p) === r); return [r, Math.round(100 * P.filter(p => !['ball', 'called'].includes(p.out)).length / P.length)]; }))));
  // what a swing is worth, runs, in the zone and off it
  const worth = p => p.out === 'play' ? playRuns - value[`${p.b}-${p.s}`] : p.s === 2 ? (p.out === 'foul' ? 0 : OUT - value[`${p.b}-2`]) : value[`${p.b}-${p.s + 1}`] - value[`${p.b}-${p.s}`];
  for (const r of REGIONS) { const P = pitches.filter(p => regionOf(p) === r && !['ball', 'called'].includes(p.out)); console.log('  swing worth', r, P.length, mean(P.map(worth)).toFixed(4), 'whiff', (P.filter(p => p.out === 'whiff').length / P.length).toFixed(2)); }
  const ways = {}; for (const p of pitches) if (p.band > 0) (ways[p.kind] ??= Array(8).fill(0))[(Math.round(Math.atan2(p.g[1], p.g[0]) / (Math.PI / 4)) + 8) % 8]++;
  for (const [k, w] of Object.entries(ways)) { const n = w.reduce((a, b) => a + b); console.log('WAY', k, JSON.stringify(w.map(x => Math.round(100 * x / n))), n); }
  // right on right only
  const rr = {}; for (const p of pitches) if (p.band > 0 && p.stand === 'R' && p.hand === 'R') (rr[p.kind] ??= Array(8).fill(0))[(Math.round(Math.atan2(p.g[1], p.g[0]) / (Math.PI / 4)) + 8) % 8]++;
  for (const [k, w] of Object.entries(rr)) { const n = w.reduce((a, b) => a + b); console.log('WAY R-R', k, JSON.stringify(w.map(x => Math.round(100 * x / n))), n); }
  const by = {}; for (const p of pitches) ((by[p.pitcher] ??= {})[p.kind] ??= []).push(p.mph);
  for (const k of new Set(Object.values(KIND))) { const rs = Object.values(by).filter(x => x[k]?.length > 4 && x['four-seam']?.length > 4).map(x => mean(x[k]) / mean(x['four-seam'])); console.log('SPEED', k, mean(rs).toFixed(3), rs.length); }
}
