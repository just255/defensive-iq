// At third base, deciding on home: how much time the runner had to spare against the relay, and how it ended. OUTS=2 node build-44/third.mjs
import { readFileSync } from 'node:fs';
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const { Contact, Field, Flight, Launch, PlayCount, Regulation, Runners, Play, Spin, Units, Vec2, Vec3, Throw } = TL;
const { sample } = JSON.parse(readFileSync('real-2025.json', 'utf8')), outs = +(process.env.OUTS ?? 2);
const struck = (mph, deg, spray, up) => { const s = Launch.launch_state(mph, deg, spray, { pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: 2200 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(deg, 10))); s.contact_at = new Vec3(0, up, Field.FRONT_Z); return s; };
let seen = null;
const decide = Runners.decide, dt = Play.prototype._defense_dt;
Runners.decide = function (r, t, d, e) { const need = Runners.time_to_next(r, t); const b = Runners.next_base(r); const went = decide.call(Runners, r, t, d, e); if (b === 4 && r.start === 1 + +(process.env.FROM2 ?? 1) && !seen) seen = { at: t - .45, need, d, went }; return went; };
const rows = []; let back = 0, early = 0, dbl = 0;
sample.forEach(([mph, deg, bearing, z], i) => {
  seen = null; let sp = bearing, s = struck(mph, deg, sp, z / Units.M_TO_FT);
  for (let k = 0; k < 2 && deg >= 10; k++) { const l = Flight.predict(s.contact_at, s.velocity, 12, s.spin).landing; sp += bearing - Math.atan2(l.x, -l.z) * 180 / Math.PI; s = struck(mph, deg, sp, z / Units.M_TO_FT); }
  const bases = Regulation.EMPTY_BASES.slice(); bases[1] = 0;
  const r = PlayCount.simulate({ launch: s, t_contact: .45, rng: mulberry32(i + 1), bases, outs });
  if (r.scoring === 'single' && seen) rows.push({ ...seen, spare: seen.d - seen.need, runs: r.runs, outs: r.outs });
});
rows.sort((a, b) => a.spare - b.spare);
const q = (k, p) => rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(p * (rows.length - 1))].toFixed(2);
console.log(rows.length, 'singles; at third', ['at', 'need', 'd', 'spare'].map((k) => `${k} ${[.1, .25, .5, .75, .9].map((p) => q(k, p)).join(' ')}`).join(' | '));
console.log('went', rows.filter((r) => r.went).length, 'scored', rows.filter((r) => r.runs).length, 'out', rows.filter((r) => r.outs).length);
