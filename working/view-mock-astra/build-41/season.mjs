// A player's swings, from tap errors to results: PAGE=... node build-41/season.mjs [timing sd ms] [aim sd in] [n]
import { TL } from './lib.mjs';
import { mulberry32 } from '../tl-blocks.mjs';
const { Contact, PitchPath, Swing, Vec2, Vec3, PlayCount, Regulation } = TL, [ST, SA, N] = [process.argv[2] || 30, process.argv[3] || 3, process.argv[4] || 2500].map(Number);
const rnd = mulberry32(5), g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd());
const KINDS = [['four-seam', 94, .5], ['slider', 86, .75], ['changeup', 86, .88], ['curveball', 79, 1]], n = {}, far = [];
for (let i = 0; i < N; i++) {
  const r = rnd(), [kind, mph] = KINDS.find(k => r < k[2]), p = PitchPath.make('R', PitchPath.kind_row(kind), mph, 1, new Vec2(g() * .17, .78 + g() * .2), new Vec3(-.6, 1.8, -16.6)), at = Contact.at_plate(p), dt = g() * ST / 1000;
  const c = Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + dt - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x + g() * SA * .0254, at.p.y + g() * SA * .0254), zone: { bottom: .46, top: 1.07 }, tap_scale: 1 / 3, slide_scale: 1 }, { bats: 'R', power: 99 });
  let k = !c.contact ? 'miss' : c.kind !== 'in_play' ? 'foul' : 0;
  if (!k) { const x = PlayCount.simulate({ launch: c.state, t_contact: .45, rng: mulberry32(i + 1), bases: Regulation.EMPTY_BASES, outs: 0 }); k = x.ruling === 'foul' ? 'foul' : x.outs ? 'out' : x.scoring; }
  n[k] = (n[k] || 0) + 1;
}
const fair = ['out', 'single', 'double', 'triple', 'home_run'], F = fair.reduce((t, k) => t + (n[k] || 0), 0), swung = N;
console.log(`timing ${ST} ms aim ${SA} in: miss ${(100 * n.miss / swung).toFixed(0)}% foul ${(100 * n.foul / swung).toFixed(0)}% | fair balls:`, fair.map(k => `${k} ${(100 * (n[k] || 0) / F).toFixed(1)}%`).join(', '), `| avg on fair balls ${((F - n.out) / F).toFixed(3)}`);
