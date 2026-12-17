// Contact by how far off the timing is, the straight slide against the arc, and what it does to whole swings.
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const { Contact, PitchPath, Swing, Vec2, Vec3, Field, HitOval } = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const ZONE = { bottom: .46, top: 1.07 }, B = { bats: 'R', power: 99 };
const make = (x, y = .76) => PitchPath.make('R', PitchPath.kind_row('four-seam'), 94, 1, new Vec2(x, y), new Vec3(-.6, 1.8, -16.6));
const hit = (p, ms, ax = 0, ay = 0) => { const at = Contact.at_plate(p); return Contact.resolve(p, { type: Swing.NORMAL, click_t: at.t + ms / 1000 - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x + ax, at.p.y + ay), zone: ZONE, tap_scale: 1 / 3, slide_scale: 1 }, B); };
for (const arc of [false, true]) {
  HitOval.ARC = arc; const name = arc ? 'arc ' : 'line';
  for (const [loc, x] of [['inside', -.9], ['middle', 0], ['outside', .9]]) {
    const p = make(x * Field.PLATE_HALF), rows = [-50, -40, -30, -20, -10, 0, 10, 20, 30, 40, 50].map(ms => { const c = hit(p, ms); return c.contact ? `${c.exit_mph.toFixed(0)}/${c.spray_deg.toFixed(0)}` : 'miss'; });
    const fair = []; for (let ms = -80; ms <= 80; ms++) { const c = hit(p, ms); if (c.contact && Math.abs(c.spray_deg) <= 45) fair.push(c.spray_deg); }
    console.log(name, loc.padEnd(8), rows.join('  '), `| fair ${Math.min(...fair).toFixed(0)} to ${Math.max(...fair).toFixed(0)}`);
  }
  for (const sd of [20, 30, 40]) {
    const r = mulberry32(5), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r()), n = { miss: 0, fair: 0, hard: 0, hr: 0 }, N = 12000; let ev = 0;
    for (let i = 0; i < N; i++) { const c = hit(make(g() * .17, .78 + g() * .2), g() * sd, g() * .0762, g() * .0762); if (!c.contact) n.miss++; else if (c.kind === 'in_play' && Math.abs(c.spray_deg) <= 45) { n.fair++; ev += c.exit_mph; if (c.exit_mph >= 95) n.hard++; if (c.exit_mph >= 100 && c.launch_deg >= 22 && c.launch_deg <= 38) n.hr++; } }
    console.log(name, `timing sd ${sd} ms: whiff ${(100 * n.miss / N).toFixed(0)}%, fair ${(100 * n.fair / N).toFixed(0)}% | of fair: mean ${(ev / n.fair).toFixed(1)} mph, hard ${(100 * n.hard / n.fair).toFixed(0)}%, 100+ mph at 22-38 deg ${(100 * n.hr / n.fair).toFixed(0)}%`);
  }
}
