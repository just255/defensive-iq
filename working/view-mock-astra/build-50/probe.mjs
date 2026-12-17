// How each pitcher's aims and misses split, by band: is it the plan or the arm?
import { loadPage, pageDecl } from '../tl-blocks.mjs';
import { season, maker } from './season.mjs';
const P = new URL('../index.html', import.meta.url), { TL, Staff } = loadPage(['tl-physics', 'tl-play', 'tl-pitching', 'staff'], P), A = TL.AttackZones;
const ZONE = { half_width: 8.5 * .0254, bottom: .46, top: 1.07 };
import { pitches } from './tables.mjs';
const counts = ['0-0', '1-0', '2-0', '3-0', '0-2', '1-2', '3-2'];
for (const c of counts) { const P = pitches.filter(p => `${p.b}-${p.s}` === c); console.log('MLB', c, 'zone', (100 * P.filter(p => p.inZone).length / P.length).toFixed(0)); }
export { A };
const rng = s => { let x = s; return TL.PlayCount.Rng(() => { x = (x * 16807) % 2147483647; return x / 2147483647; }); };
for (const man of Staff.PITCHERS) { const arm = Staff.arm(man), out = [];
  for (const c of counts) { const [balls, strikes] = c.split('-').map(Number), r = rng(777), N = 3000; let aimed = 0, landed = 0, miss = 0, kinds = {};
    for (let i = 0; i < N; i++) { const spot = { count: { balls, strikes }, kinds: [], zone: ZONE, bases: TL.Regulation.EMPTY_BASES, outs: 0, bats_right: true, power: 50, known: Staff.memory() };
      const plan = arm.choose(spot, r), m = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, ZONE), t = TL.ComputerPitch.throw(arm.card, plan.kind, 0, 1, strikes, spot.bases, 90, TL.MeterLaw.dials(), r.randf);
      aimed += TL.Pitch.in_zone(new TL.Vec2(...m), ZONE); landed += TL.Pitch.in_zone(new TL.Vec2(m[0] + t.shift[0], m[1] + t.shift[1]), ZONE); miss += Math.hypot(...t.shift) / .0254; kinds[plan.kind] = (kinds[plan.kind] ?? 0) + 1; }
    out.push(`${c} aim ${(100 * aimed / N).toFixed(0)} land ${(100 * landed / N).toFixed(0)} miss ${(miss / N).toFixed(1)}in`); if (c === '3-0' || c === '0-2' || c === '0-0') out.push(Object.entries(kinds).map(([k, n]) => `${k} ${Math.round(100 * n / N)}`).join(' ')); }
  console.log(man.type, '\n  ' + out.join('\n  ')); }
