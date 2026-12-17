// What our runners do on singles and doubles, on the 1,200 real balls: node build-43/advance.mjs   (PAGE=, OUTS=)
import { readFileSync } from 'node:fs';
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const { Contact, Field, Flight, Launch, PlayCount, Regulation, Spin, Units, Vec2, Vec3 } = TL;
const { sample } = JSON.parse(readFileSync('real-2025.json', 'utf8')), E = Regulation.EMPTY_BASES[0];
const struck = (mph, deg, spray, up) => { const s = Launch.launch_state(mph, deg, spray, { pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: 2200 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(deg, 10))); s.contact_at = new Vec3(0, up, Field.FRONT_Z); return s; };
const balls = sample.map(([mph, deg, bearing, z]) => { let sp = bearing, s = struck(mph, deg, sp, z / Units.M_TO_FT); for (let k = 0; k < 2 && deg >= 10; k++) { const l = Flight.predict(s.contact_at, s.velocity, 12, s.spin).landing; sp += bearing - Math.atan2(l.x, -l.z) * 180 / Math.PI; s = struck(mph, deg, sp, z / Units.M_TO_FT); } return s; });
const R = 0; // a runner's value on a base
for (const outs of process.env.OUTS ? [+process.env.OUTS] : [0, 1, 2]) for (const [name, start] of [['man on 1st', 0], ['man on 2nd', 1]]) {
  const t = { single: {}, double: {} }, n = { single: 0, double: 0 };
  balls.forEach((launch, i) => {
    const bases = Regulation.EMPTY_BASES.slice(); bases[start] = R;
    const r = PlayCount.simulate({ launch, t_contact: .45, rng: mulberry32(i + 1), bases, outs });
    if (!t[r.scoring]) return;
    const b = r.bases_after.map((v, k) => v !== E ? k + 1 : 0).filter(Boolean);
    // the batter stands on his hit's base at least; the runner is the man ahead of him, or scored, or out
    const end = r.runs ? 'home' : r.outs ? 'out' : b.length > 1 ? String(Math.max(...b)) : '?';
    n[r.scoring]++; t[r.scoring][end] = (t[r.scoring][end] || 0) + 1;
  });
  for (const k of ['single', 'double']) console.log(`${outs} out, ${name}, ${k} (${n[k]}):`, Object.entries(t[k]).map(([e, c]) => `${e} ${(100 * c / n[k]).toFixed(0)}%`).join(', '));
}
