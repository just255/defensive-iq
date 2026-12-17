// What a player's swings produce against MLB 2025: node build-41/swings.mjs [timing sd ms] [aim sd in] ; PAGE=
import { balls, TL, med, mean } from './lib.mjs';
import { mulberry32 } from '../tl-blocks.mjs';
const { Contact, PitchPath, Swing, Vec2, Vec3, Field } = TL;
const ST = +(process.argv[2] || 35), SA = +(process.argv[3] || 4), N = 20000, TAP = +(process.env.TAP || 1 / 3);
const rnd = mulberry32(5), g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
const ZONE = { bottom: .46, top: 1.07 }, BATTER = { bats: 'R', power: 99 };
const real = balls.filter(b => Number.isFinite(b.launch_speed + b.launch_angle + b.pull) && Math.abs(b.pull) < 45 && (!process.env.SLUG || (b.bat_speed >= 72 && b.bat_speed <= 76))).map(b => ({ ev: b.launch_speed, la: b.launch_angle, pull: b.pull }));
const KINDS = [['four-seam', 94, .5], ['slider', 86, .75], ['changeup', 86, .88], ['curveball', 79, 1]];
if (process.env.LPP) Contact.LAUNCH_PER_PHI = +process.env.LPP; if (process.env.ATT) Swing.TYPES.normal.attack_deg = +process.env.ATT;
const MU = +(process.env.MU || 0);
const ours = [], n = { miss: 0, foulback: 0, side: 0, fair: 0 };
for (let i = 0; i < N; i++) {
  const r = rnd(), [kind, mph] = KINDS.find(k => r < k[2]);
  const t = new Vec2(g() * .17, .78 + g() * .2);
  const p = PitchPath.make('R', PitchPath.kind_row(kind), mph, 1, t, new Vec3(-.6, 1.8, -16.6));
  const at = Contact.at_plate(p), dt = (MU + g() * ST) / 1000;
  const c = Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + dt - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x + g() * SA * .0254, at.p.y + g() * SA * .0254), zone: ZONE, tap_scale: TAP, slide_scale: 1 }, BATTER);
  if (!c.contact) n.miss++; else if (c.kind !== 'in_play') n.foulback++; else if (Math.abs(c.spray_deg) > 45) n.side++; else { n.fair++; ours.push({ ev: c.exit_mph, la: c.launch_deg, pull: -c.spray_deg, dt: dt * 1000, off: c.off_y }); }
}
const pct = (a, f) => Math.round(100 * a.filter(f).length / a.length);
const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * a.length)].toFixed(0);
const row = (name, a) => console.log(name.padEnd(6), `EV mean ${mean(a.map(b => b.ev)).toFixed(1)} p10/50/90 ${q(a.map(b => b.ev), .1)}/${q(a.map(b => b.ev), .5)}/${q(a.map(b => b.ev), .9)} hard ${pct(a, b => b.ev >= 95)}% | LA mean ${mean(a.map(b => b.la)).toFixed(1)} p10/50/90 ${q(a.map(b => b.la), .1)}/${q(a.map(b => b.la), .5)}/${q(a.map(b => b.la), .9)} GB/LD/FB/PU ${pct(a, b => b.la < 10)}/${pct(a, b => b.la >= 10 && b.la < 25)}/${pct(a, b => b.la >= 25 && b.la <= 50)}/${pct(a, b => b.la > 50)}`);
const dir = a => `${pct(a, b => b.pull > 15)}/${pct(a, b => Math.abs(b.pull) <= 15)}/${pct(a, b => b.pull < -15)}`;
console.log(`timing sd ${ST} ms, aim sd ${SA} in: miss ${pct([...Array(N)].map((_, i) => i), i => i < n.miss)}% foul ${(100 * (n.foulback + n.side) / (N - n.miss)).toFixed(0)}% of contact (back ${(100 * n.foulback / (N - n.miss)).toFixed(0)}, sides ${(100 * n.side / (N - n.miss)).toFixed(0)})`);
row('real', real); row('ours', ours);
for (const [name, f] of [['all', () => true], ['GB', b => b.la < 10], ['LD', b => b.la >= 10 && b.la < 25], ['FB', b => b.la >= 25 && b.la <= 50], ['hard', b => b.ev >= 95], ['95+ FB', b => b.ev >= 95 && b.la >= 25 && b.la <= 50]]) console.log(`pull/mid/oppo ${name}`.padEnd(22), 'real', dir(real.filter(f)), ' ours', dir(ours.filter(f)));
const evBy = (a, lo, hi) => { const c = a.filter(b => b.la >= lo && b.la < hi); return c.length > 20 ? mean(c.map(b => b.ev)).toFixed(0) : '-'; };
const L = [-60, -30, -15, 0, 10, 20, 30, 40, 50, 80]; console.log('mean EV by LA from', L.slice(0, -1).join('\t')); for (const [k, a] of [['real', real], ['ours', ours]]) console.log(k.padEnd(18), L.slice(0, -1).map((l, i) => evBy(a, l, L[i + 1])).join('\t'));
const evp = (a, lo, hi) => { const c = a.filter(b => b.pull >= lo && b.pull < hi); return mean(c.map(b => b.ev)).toFixed(0) + '/' + mean(c.map(b => b.la)).toFixed(0); };
const D = [-45, -30, -15, 0, 15, 30, 45]; console.log('EV/LA by pull deg', D.slice(0, -1).join('\t')); for (const [k, a] of [['real', real], ['ours', ours]]) console.log(k.padEnd(18), D.slice(0, -1).map((l, i) => evp(a, l, D[i + 1])).join('\t'));

console.log('real attack angle median', med(balls.filter(b=>!process.env.SLUG||(b.bat_speed >= 72 && b.bat_speed <= 76)).map(b=>b.attack_angle)).toFixed(1));
