// Each pitcher's season, simulated from his ratings and his plan: node build-50/season.mjs [page] [--write]
// He faces average hitters through the page's own makePitch; what happens to each pitch is what happened to a real one
// like it in MLB 2025 (build-50/tables.mjs): the same kind, near it in place and speed, with two strikes or not. No rate
// here is set by hand. SEASONS of IP innings each are averaged, so a lucky year is not on his card.
import { readFileSync, writeFileSync } from 'node:fs';
import { argPage, loadPage, pageDecl, mulberry32 } from '../tl-blocks.mjs';
import { pitches, bip } from './tables.mjs';
const PAGE = process.argv[2]?.startsWith('--') ? undefined : process.argv[2], P = PAGE ?? new URL('../index.html', import.meta.url);
const { TL, Staff } = loadPage(['tl-physics', 'tl-play', 'tl-pitching', 'staff'], P), d = (n, s) => pageDecl(P, n, s);
export const IP = 180, SEASONS = Number(process.env.SEASONS ?? 12), NEAR = 30;
const IN = d('IN'), ZONE_WIDTH_IN = d('ZONE_WIDTH_IN'), PLATE_W = d('PLATE_W', { ZONE_WIDTH_IN, IN }), ZONE = d('ZONE', { PLATE_W });
const cellOf = d('cellOf'), plateTarget = d('plateTarget', { TL, cellOf, ZONE }), inCallZone = d('inCallZone', { TL, plateTarget, ZONE });
const BATTER = { ...d('BATTER'), power: 50 }, mound = { arm: null }, habits = Staff.memory();
export const maker = (seed) => d('makePitch', { TL, seed, seededRandom: d('seededRandom'), ZONE, mound, habits, PITCHER_TIREDNESS: d('PITCHER_TIREDNESS'),
  METER_DIALS: d('METER_DIALS', { TL }), BATTER, pitchXY: d('pitchXY'), inCallZone, pitchLeverage: d('pitchLeverage', { TL }) });
const A = TL.AttackZones, IN_M = .0254;
// The real pitches by kind and strikes, in rings and mph; and the real balls in play, in inches and mph.
const shelf = {}; for (const p of pitches) (shelf[`${p.kind}|${p.s === 2}`] ??= []).push([p.g[0], p.g[1], p.mph, p.out]);
const hit = {}; for (const b of bip) (hit[b.kind] ??= []).push([b.x * 12, b.y * 12, b.mph, b.event]);
// One of the NEAR nearest, as [x, y, mph] over `scale`.
function like(rows, at, scale, u) {
  const best = [];
  for (const r of rows) {
    const q = ((r[0] - at[0]) / scale[0]) ** 2 + ((r[1] - at[1]) / scale[1]) ** 2 + ((r[2] - at[2]) / scale[2]) ** 2;
    if (best.length < NEAR || q < best[best.length - 1][0]) { let i = best.length; while (i && best[i - 1][0] > q) i--; best.splice(i, 0, [q, r[3]]); if (best.length > NEAR) best.pop(); }
  }
  return best[Math.floor(u * best.length)][1];
}
const E = TL.Regulation.EMPTY;
// A ball in play's bases, and the runners on the usual advance: a runner scores from second on 6 singles in 10 and from
// first on 4 doubles in 10, a fly or grounder out moves a man home from third half the time with fewer than two outs.
function advance(bases, n, u) {
  let runs = 0; const next = [E, E, E];
  for (let b = 2; b >= 0; b--) if (bases[b] !== E) { let to = b + 1 + n; if (n === 1 && b === 1 && u() < .6) to++; if (n === 1 && b === 0 && u() < .28) to++; if (n === 2 && b === 0 && u() < .4) to++; if (to > 3) runs++; else { while (next[to - 1] !== E) to--; next[to - 1] = 0; } }
  if (n > 3) runs++; else next[n - 1] = 0;
  return [next, runs];
}
export function season(man, seed) {
  mound.arm = Staff.arm(man); const make = maker(`season|${man.id}|${seed}`), u = mulberry32(seed * 7919 + man.no);
  const line = { outs: 0, h: 0, hr: 0, r: 0, bb: 0, so: 0, ab: 0, pitches: 0, inZone: 0, gb: 0, bip: 0 };
  let number = 0;
  while (line.outs < IP * 3) {
    let outs = 0, bases = [E, E, E];
    while (outs < 3) {
      let balls = 0, strikes = 0; const kinds = [];
      for (;;) {
        const p = make(balls, strikes, ++number, kinds, outs, bases); kinds.push(p.type.kind);
        line.pitches++; line.inZone += p.inZone;
        const at = plateTarget(p), g = A.to_rings(at, ZONE);
        let what = like(shelf[`${p.type.kind}|${strikes === 2}`], [g[0], g[1], p.speed], [.25, .25, 2], u());
        if (what === 'ball' && p.inZone) what = 'called'; else if (what === 'called' && !p.inZone) what = 'ball';
        if (what === 'play') {
          const event = like(hit[p.type.kind], [at.x / IN_M, at.y / IN_M, p.speed], [4, 4, 2], u()), n = { single: 1, double: 2, triple: 3, home_run: 4 }[event] ?? 0;
          line.bip++;
          if (n) { const [next, runs] = advance(bases, n, u); bases = next; line.r += runs; line.h++; line.hr += n === 4; line.ab++; }
          else {
            const two = /double_play/.test(event) && bases[0] !== E && outs < 2; outs += two ? 2 : 1; line.ab += !/^sac/.test(event);
            if (two) bases = [E, bases[1], bases[2]];
            if (outs < 3 && bases[2] !== E && (/^sac_fly/.test(event) || u() < .5)) { line.r++; bases = [bases[0], bases[1], E]; }
          }
          break;
        }
        if (what === 'ball') balls++; else if (strikes < 2 || what !== 'foul') strikes++;
        if (balls === 4) { line.bb++; const { bases: b, scored } = TL.Bases.award_first(bases, 0); bases = b; line.r += scored.length; break; }
        if (strikes === 3) { line.so++; line.ab++; outs++; break; }
      }
    }
    line.outs += 3;
  }
  return line;
}
export function average(man, seasons = SEASONS) {
  const sum = {}; for (let i = 1; i <= seasons; i++) for (const [k, n] of Object.entries(season(man, i))) sum[k] = (sum[k] ?? 0) + n;
  const per = k => Math.round(sum[k] * IP * 3 / sum.outs);
  return { raw: sum, card: { ip: IP, era: (27 * sum.r / sum.outs).toFixed(2), h: per('h'), hr: per('hr'), r: per('r'), bb: per('bb'), so: per('so'), avg: (sum.h / sum.ab).toFixed(3).replace(/^0/, '') } };
}
if (process.argv[1]?.endsWith('season.mjs')) {
  const cards = {};
  for (const man of Staff.PITCHERS) { const t = Date.now(), { raw, card } = average(man); cards[man.id] = card;
    console.log(man.type.padEnd(12), JSON.stringify(card), 'zone', (100 * raw.inZone / raw.pitches).toFixed(0) + '%', 'pitches/inning', (raw.pitches * 3 / raw.outs).toFixed(1), 'K/9', (27 * raw.so / raw.outs).toFixed(1), 'BB/9', (27 * raw.bb / raw.outs).toFixed(1), Math.round((Date.now() - t) / 1000) + ' s'); }
  if (process.argv.includes('--write')) { const { writeSeasons } = await import('./write-seasons.mjs'); writeSeasons(cards); }
}
