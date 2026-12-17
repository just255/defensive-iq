// What a contact rating does to a 99-power hitter: the same pitches and taps in every row. node build-47/contact.mjs
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], 'index.html'), { Contact, HitOval, PitchPath, Swing, Vec2, Vec3, PlayCount, Regulation } = TL, N = 2000, AVERAGE = HitOval.AVERAGE;
const KINDS = [['four-seam', 94, .5], ['slider', 86, .75], ['changeup', 86, .88], ['curveball', 79, 1]];
for (const rating of [20, 35, 50, 75, 99]) {
  const contact = rating / 100, tap = 3 ** (-2 * contact); HitOval.AVERAGE = { ...AVERAGE, contact };
  const rnd = mulberry32(5), g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.283185 * rnd()), n = {}; let fair = 0, hits = 0;
  for (let i = 0; i < N; i++) {
    const r = rnd(), [kind, mph] = KINDS.find((k) => r < k[2]), p = PitchPath.make('R', PitchPath.kind_row(kind), mph, 1, new Vec2(g() * .17, .78 + g() * .2), new Vec3(-.6, 1.8, -16.6)), at = Contact.at_plate(p), dt = g() * .03;
    const c = Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + dt - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x + g() * 3 * .0254, at.p.y + g() * 3 * .0254), zone: { bottom: .46, top: 1.07 }, tap_scale: tap, slide_scale: .5 }, { bats: 'R', power: 99 });
    let k = !c.contact ? 'miss' : c.kind !== 'in_play' ? 'foul' : 0;
    if (!k) { const x = PlayCount.simulate({ launch: c.state, t_contact: .45, rng: mulberry32(i + 1), bases: Regulation.EMPTY_BASES, outs: 0 }); k = x.ruling === 'foul' ? 'foul' : x.outs ? 'out' : x.scoring; if (k !== 'foul') { fair++; hits += k !== 'out'; } }
    n[k] = (n[k] || 0) + 1;
  }
  const p = (v, d) => (100 * (v || 0) / d).toFixed(1) + '%';
  console.log(`contact ${rating} (${(100 * tap).toFixed(0)}% of a miss counts): swings missed ${p(n.miss, N)}, foul ${p(n.foul, N)}, homers per swing ${p(n.home_run, N)}, per fair ball ${p(n.home_run, fair)}, average on fair balls ${(hits / fair).toFixed(3)}`);
}
