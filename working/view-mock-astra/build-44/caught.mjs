// Caught balls with men on: who left early, who was doubled off, and that no run scores before a catch without a tag. node build-44/caught.mjs
import { readFileSync } from 'node:fs';
import { loadTL, mulberry32 } from '../tl-blocks.mjs';
const TL = loadTL(['tl-physics', 'tl-play'], process.env.PAGE || 'index.html');
const { Contact, Field, Flight, Launch, PlayCount, Regulation, Runners, Play, Read, Spin, Units, Vec2, Vec3 } = TL;
const { sample } = JSON.parse(readFileSync('real-2025.json', 'utf8'));
const struck = (mph, deg, spray, up) => { const s = Launch.launch_state(mph, deg, spray, { pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: 2200 * Spin.RPM_TO_RAD }, new Vec2(0, Contact.off_y_for_launch(deg, 10))); s.contact_at = new Vec3(0, up, Field.FRONT_Z); return s; };
const balls = sample.map(([mph, deg, bearing, z]) => { let sp = bearing, s = struck(mph, deg, sp, z / Units.M_TO_FT); for (let k = 0; k < 2 && deg >= 10; k++) { const l = Flight.predict(s.contact_at, s.velocity, 12, s.spin).landing; sp += bearing - Math.atan2(l.x, -l.z) * 180 / Math.PI; s = struck(mph, deg, sp, z / Units.M_TO_FT); } return s; });
let last = null, agree = 0, differ = 0; const make = Play.make;
Play.make = function (...a) { last = make.apply(this, a); if (last._in_air && last._primary) (last._in_air.spare[0] >= 0) === (last._primary.kind !== Read.PICKUP) ? agree++ : differ++; return last; };
for (let mask = 1; mask < 8; mask++) {
  const bases = [0, 1, 2].map((k) => mask >> k & 1 ? 0 : Regulation.EMPTY_BASES[k]);
  const n = { caught: 0, left: 0, doubled: 0, early_run: 0, sure: 0, error: 0 };
  balls.forEach((launch, i) => {
    const r = PlayCount.simulate({ launch, t_contact: .45, rng: mulberry32(i + 1), bases, outs: i % 2 });
    if (r.error || r.kind === 'error') n.error++;
    if (last.runners.some((x) => x.air_sure)) n.sure++;
    if (last._result?.ruling !== Play.CAUGHT) return;
    n.caught++; if (last.runners.some((x) => x.air_sure)) n.left++;
    if (r.outs > 1) n.doubled++;
    if (last._events.some((e) => e.kind === 'safe' && e.base === 4 && e.t < last._result.t)) n.early_run++;
  });
  console.log('on', [1, 2, 3].filter((b) => mask >> (b - 1) & 1).join(''), JSON.stringify(n));
}
console.log('reading agrees with the fielder:', agree, 'differs:', differ);
