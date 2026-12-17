// Fit flight to real carry by speed and angle. Spin comes from our own contact model with the pitch's spin left out.
import { balls, med, TL } from './lib.mjs';
const { Flight, Spin, Launch, Contact, Vec3, Vec2, Field } = TL;
const B = balls.filter(b => b.home_team !== 'COL' && Math.abs(b.spray) < 15 && b.hit_distance_sc > 0);
const cells = [];
for (const ev of [75, 80, 85, 90, 95, 100, 105, 110]) for (const la of [12, 17, 22, 27, 32, 37, 42, 47]) {
  const c = B.filter(b => Math.abs(b.launch_speed - ev) < 1.5 && Math.abs(b.launch_angle - la) < 2.5);
  if (c.length >= 30) cells.push({ ev, la, n: c.length, ft: med(c.map(b => b.hit_distance_sc)) });
}
const step = (P, v, w) => { const s = v.length(); let a = new Vec3(0, -Flight.G, 0);
  const W = w.length();
  a = a.sub(v.mul(P.drag * (1 + P.ds * Math.max(0, Flight.BALL_R * W / s - P.s0)) * s));
  const c = w.cross(v.normalized()), cw = c.length();
  if (cw > 1e-3) { const S = Flight.BALL_R * cw / s, R = Flight.BALL_R * 209 / s; a = a.add(c.div(cw).mul(P.lift * s * s * (S / (P.half + S)) / (R / (P.half + R)))); }
  return a; };
const fly = (P, vel, w) => { let p = new Vec3(0, .8, Field.FRONT_Z), v = vel; const h = 1 / 120; for (let i = 0; i < 1500; i++) { v = v.add(step(P, v, w).mul(h)); const q = p.add(v.mul(h)); if (q.y <= .02 && v.y < 0) return Math.hypot(q.x, q.z) / .3048; p = q; } };
const G0 = Spin.GRIP;
const spin = (P, ev, la) => { Spin.GRIP = P.grip; const s = Launch.launch_state(ev, la, 0, { pitch_ms: 37.5, attack_deg: P.att, descent_deg: -6.5, spin_in: 0 }, new Vec2(0, Contact.off_y_for_launch(la, P.att))); Spin.GRIP = G0; return s; };
const err = P => { let e = 0, n = 0; for (const c of cells) { const s = spin(P, c.ev, c.la), d = fly(P, s.velocity, s.spin); c.d = d; c.rpm = s.spin_rpm; const w = Math.sqrt(c.n); e += w * (d - c.ft) ** 2; n += w; } return Math.sqrt(e / n); };
const base = { drag: .0064, lift: .0029, half: .17, ds: 0, s0: .25, grip: .4, att: 10 };
console.log('today, no pitch spin: rms ft', err(base).toFixed(1)); for (const c of cells) c.d0 = c.d;
function fit(free, P0) { let P = { ...P0 }, e = err(P), st = Object.fromEntries(free.map(k => [k, (P[k] || .1) * .1])); for (let i = 0; i < 40; i++) { let moved = false; for (const k of free) for (const s of [1, -1]) { const Q = { ...P, [k]: P[k] + s * st[k] }; if (Q[k] < 0) continue; const f = err(Q); if (f < e) { P = Q; e = f; moved = true; break; } } if (!moved) for (const k of free) st[k] *= .5; } return [P, e]; }
const show = P => JSON.stringify(P, (k, v) => typeof v === 'number' ? +v.toPrecision(4) : v);
for (const s0 of [.15, .2, .25, .3, .35]) { for (const free of [['ds'], ['ds', 'grip']]) { const [P, e] = fit(free, { ...base, ds: .5, s0 }); console.log(free.join('+'), e.toFixed(1), show(P)); } }
const P = { ...base, ds: +(process.argv[2] || 1.5), s0: +(process.argv[3] || .25) }; console.log(err(P).toFixed(1));
const las = [12, 17, 22, 27, 32, 37, 42, 47]; console.log('miss ft by EV \\ LA', las.join('\t'));
for (const ev of [75, 80, 85, 90, 95, 100, 105, 110]) console.log(ev, las.map(la => { const c = cells.find(c => c.ev === ev && c.la === la); return c ? (c.d - c.ft).toFixed(0) : '-'; }).join('\t'));
