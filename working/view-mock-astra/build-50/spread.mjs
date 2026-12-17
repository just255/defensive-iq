// How much of where MLB's pitches land is an average pitcher's miss: the spread of PitchSpots' table and of Tin League's
// throw at control 50, composure 50, each way, metres: node build-50/spread.mjs
import { loadPage } from '../tl-blocks.mjs';
const { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], new URL('../index.html', import.meta.url)), ZONE = { half_width: 8.5 * .0254, bottom: .46, top: 1.07 };
let x = 12345; const r = TL.PlayCount.Rng(() => { x = (x * 16807) % 2147483647; return x / 2147483647; });
const spots = [], misses = [], card = { control: Object.fromEntries(TL.Pitch.kind_names().map(k => [k, 50])), composure: 50, tilt_deg: TL.PitchMiss.POOLED_TILT_DEG, reach_back: .5 };
for (const c of Object.keys(TL.PitchSpots.BAND_PCT)) for (const k of TL.Pitch.kind_names()) for (let i = 0; i < 1000; i++) { const [balls, strikes] = c.split('-').map(Number), s = TL.PitchSpots.aim(k, { balls, strikes }, ZONE, r, true);
  spots.push(TL.Pitch.zone_point(s.aim.x, s.aim.y, ZONE)); misses.push(TL.ComputerPitch.throw(card, k, 0, 1, strikes, TL.Regulation.EMPTY_BASES, 92, TL.MeterLaw.dials(), r.randf).shift); }
const varr = (a, i) => { const m = a.reduce((s, p) => s + p[i], 0) / a.length; return a.reduce((s, p) => s + (p[i] - m) ** 2, 0) / a.length; };
for (const [n, i] of [['across', 0], ['up', 1]]) console.log(n, 'table sd', Math.sqrt(varr(spots, i)).toFixed(3), 'miss sd', Math.sqrt(varr(misses, i)).toFixed(3), 'aim share', Math.sqrt(1 - varr(misses, i) / varr(spots, i)).toFixed(3));
