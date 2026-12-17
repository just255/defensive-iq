// What our pitcher throws at each count, and where, beside MLB's ten 2025 days (mlb-pitches.mjs): node build-48/by-count.mjs [page]
import { readFileSync } from 'node:fs';
import { argPage, loadPage, pageDecl } from '../tl-blocks.mjs';
const P = argPage(), { TL } = loadPage(['tl-physics', 'tl-play', 'tl-pitching'], P), d = (n, s) => pageDecl(P, n, s);
const IN = d('IN'), ZONE_WIDTH_IN = d('ZONE_WIDTH_IN'), PLATE_W = d('PLATE_W', { ZONE_WIDTH_IN, IN }), ZONE = d('ZONE', { PLATE_W }), PITCH_TYPES = d('PITCH_TYPES');
const cellOf = d('cellOf'), plateTarget = d('plateTarget', { TL, cellOf, ZONE }), inCallZone = d('inCallZone', { TL, plateTarget, ZONE });
const makePitch = d('makePitch', { TL, seed: 'by-count', seededRandom: d('seededRandom'), ZONE, FASTBALL_MPH: d('FASTBALL_MPH'),
  PITCHER_CARD: d('PITCHER_CARD', { TL, PITCH_TYPES, PITCHER_CONTROL: d('PITCHER_CONTROL') }), PITCHER_TIREDNESS: d('PITCHER_TIREDNESS'), METER_DIALS: d('METER_DIALS', { TL }),
  BATTER: d('BATTER'), PITCH_TYPES, pitchXY: d('pitchXY'), inCallZone, pitchLeverage: d('pitchLeverage', { TL }) });
const COUNTS = ['0-0', '0-1', '0-2', '1-0', '1-1', '1-2', '2-0', '2-1', '2-2', '3-0', '3-1', '3-2'];
// a pitch as { fam, loc } in metres on a zone
const ours = c => { const [b, s] = c.split('-').map(Number); return Array.from({ length: 4000 }, (_, i) => { const p = makePitch(b, s, i + 1); return { fam: p.type.kind === 'four-seam' ? 'fast' : 'other', loc: plateTarget(p), zone: ZONE }; }); };
const [h, ...L] = readFileSync('build-48/mlb-pitches.csv', 'utf8').trim().split('\n').map(l => l.split(','));
const FAST = new Set(['FF', 'SI', 'FC']), rows = L.map(c => Object.fromEntries(h.map((k, i) => [k, c[i]]))).filter(r => r.plate_x !== '' && r.sz_top !== '' && r.pitch_type && r.pitch_type !== 'PO');
const M = .3048, mlb = c => rows.filter(r => `${r.balls}-${r.strikes}` === c).map(r => ({ fam: FAST.has(r.pitch_type) ? 'fast' : 'other',
  loc: { x: +r.plate_x * M * (r.stand === 'R' ? 1 : -1), y: r.plate_z * M }, zone: { half_width: PLATE_W / 2, bottom: r.sz_bot * M, top: r.sz_top * M } }));
const pct = (a, f) => (100 * a.filter(f).length / a.length).toFixed(0).padStart(4);
const A = TL.AttackZones, band = b => p => A.band_of(p.loc, p.zone) === b;
// the middle ninth of the drawn zone
const mid = p => Math.abs(p.loc.x) <= p.zone.half_width / 3 && Math.abs((p.loc.y - p.zone.bottom) / (p.zone.top - p.zone.bottom) - .5) <= 1 / 6;
const line = a => [p => p.fam === 'fast', p => TL.Pitch.in_zone(p.loc, p.zone), band(0), band(1), band(2), band(3), mid, p => p.fam === 'fast' && band(0)(p), p => p.loc.x > 0].map(f => pct(a, f)).join(' ');
console.log('count        n  fast zone heart shad chase waste mid-ninth heartFB away-half');
for (const c of COUNTS) { const o = ours(c), m = mlb(c); console.log(c, 'ours', String(o.length).padStart(5), line(o)); console.log(c, 'MLB ', String(m.length).padStart(5), line(m)); }
