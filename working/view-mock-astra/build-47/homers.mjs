// What makes homers easy: the hitter's power or the swing help? node build-47/homers.mjs  (same pitches and taps in every row)
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], 'index.html'), { Contact, PitchPath, Swing, Vec2, Vec3, PlayCount, Regulation } = TL, N = 4000;
const KINDS = [['four-seam', 94, .5], ['slider', 86, .75], ['changeup', 86, .88], ['curveball', 79, 1]];
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
for (const [ST, SA] of [[30, 3], [45, 5]]) for (const [tap, slide] of [[1 / 3, .5], [1, 1]]) for (const power of [99, 75, 50]) {
  const rnd = mulberry32(5), g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()), n = {}, ev = [];
  for (let i = 0; i < N; i++) {
    const r = rnd(), [kind, mph] = KINDS.find((k) => r < k[2]), p = PitchPath.make('R', PitchPath.kind_row(kind), mph, 1, new Vec2(g() * .17, .78 + g() * .2), new Vec3(-.6, 1.8, -16.6)), at = Contact.at_plate(p), dt = g() * ST / 1000;
    const c = Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + dt - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x + g() * SA * .0254, at.p.y + g() * SA * .0254), zone: { bottom: .46, top: 1.07 }, tap_scale: tap, slide_scale: slide }, { bats: 'R', power });
    let k = !c.contact ? 'miss' : c.kind !== 'in_play' ? 'foul' : 0;
    if (!k) { const x = PlayCount.simulate({ launch: c.state, t_contact: .45, rng: mulberry32(i + 1), bases: Regulation.EMPTY_BASES, outs: 0 }); k = x.ruling === 'foul' ? 'foul' : x.outs ? 'out' : x.scoring; if (k !== 'foul') ev.push(c.exit_mph); }
    n[k] = (n[k] || 0) + 1;
  }
  const p = (v, d) => (100 * (v || 0) / d).toFixed(1).padStart(5) + '%';
  console.log(`taps off ${ST} ms ${SA} in | help ${slide === 1 ? 'off' : 'on '} | power ${power} | miss ${p(n.miss, N)} foul ${p(n.foul, N)} | HR per fair ball ${p(n.home_run, ev.length)} per swing ${p(n.home_run, N)} | exit ${mean(ev).toFixed(1)} mph, hard ${p(ev.filter((v) => v >= 95).length, ev.length)}`);
}
