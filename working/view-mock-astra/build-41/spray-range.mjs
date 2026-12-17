// The directions a swing can send the ball fair, by pitch location and where on the ball it lands: today's straight slide
// against the arc (toward the batter, squared, matched at 30 ms = A). Run from J: node build-41/spray-range.mjs
import { loadTL } from '../tl-blocks.mjs';
const { Contact, PitchPath, Swing, Vec2, Vec3, Field, HitOval } = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const line = HitOval.slide, R = HitOval.TIMING_RADIUS;
const arc = match => dt => -R * (dt / match) ** 2 * (match / .030);
const VARIANTS = { today: line, 'A (30)': arc(.030), 'A looser (36)': dt => -R * (dt / .036) ** 2, 'looser (45)': dt => -R * (dt / .045) ** 2 };
const ZONE = { bottom: .46, top: 1.07 };
for (const [v, slide] of Object.entries(VARIANTS)) {
  HitOval.slide = slide;
  for (const [loc, x] of [['inside', -.9], ['middle', 0], ['outside', .9]]) {
    const p = PitchPath.make('R', PitchPath.kind_row('four-seam'), 94, 1, new Vec2(x * Field.PLATE_HALF, .76), new Vec3(-.6, 1.8, -16.6)), at = Contact.at_plate(p);
    const out = [['on line', 0], ['under .3', -.3], ['over .3', .3]].map(([n, over]) => {
      const hits = [];
      for (let ms = -80; ms <= 80; ms++) {
        const c = Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + ms / 1000 - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x, at.p.y), zone: ZONE, tap_scale: 1 / 3, slide_scale: 1, bat_over: over }, { bats: 'R', power: 99 });
        if (c.contact && Math.abs(c.spray_deg) <= 45) hits.push([ms, c.spray_deg, c.exit_mph]);
      }
      const a = hits[0], b = hits.at(-1), f = h => `${h[1].toFixed(0)}° at ${h[0]} ms ${h[2].toFixed(0)} mph`;
      return `${n}: ${f(a)} .. ${f(b)}`;
    });
    console.log(v.padEnd(14), loc.padEnd(8), out.join(' | '));
  }
}
