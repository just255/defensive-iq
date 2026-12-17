// Real 2025 balls through our flight, park and fielders: node build-41/outcomes.mjs [n] ; PAGE=other page
import { balls, TL, mean } from './lib.mjs';
import { mulberry32 } from '../tl-blocks.mjs';
const { Launch, Vec2, Vec3, Field, PlayCount, Regulation, Flight, Contact, Spin } = TL;
const { Body } = TL; if (process.env.OF) Body.REACT_OF_MEAN = +process.env.OF; if (process.env.IFR) Body.REACT_IF_MEAN = +process.env.IFR;
const N = +(process.argv[2] || 6000), rnd = mulberry32(11);
const REAL = { single: '1B', double: '2B', triple: '3B', home_run: 'HR', field_error: 'E' };
const pool = balls.filter(b => b.home_team !== 'COL' && Number.isFinite(b.launch_speed + b.launch_angle + b.spray + b.plate_z + b.release_spin_rate) && Math.abs(b.spray) < 45);
export const group = la => la < 10 ? 'ground' : la < 25 ? 'line' : la <= 50 ? 'fly' : 'popup';
const att = b => Number.isFinite(b.attack_angle) ? Math.max(-10, Math.min(30, b.attack_angle)) : 10;
const launch = (b, spray) => { const a = att(b), s = Launch.launch_state(b.launch_speed, b.launch_angle, spray, { pitch_ms: b.release_speed * .915 * .44704, attack_deg: a, descent_deg: -6.5,
    spin_in: (['FF','SI','FC','FS','CH'].includes(b.pitch_type) ? .85 : -.5) * b.release_spin_rate * Spin.RPM_TO_RAD, bat_tilt: b.stand === 'R' ? -32 : 32 }, new Vec2(0, Contact.off_y_for_launch(b.launch_angle, a)));
  s.contact_at = new Vec3(0, Math.max(.3, b.plate_z * .3048), Field.FRONT_Z); return s; };
const rows = [];
for (let i = 0; i < N; i++) {
  const b = pool[Math.floor(rnd() * pool.length)];
  let sp = b.spray;                                          // the launch direction whose landing has the real bearing
  if (b.launch_angle >= 10) for (let k = 0; k < 2; k++) { const s = launch(b, sp), l = Flight.predict(s.contact_at, s.velocity, 12, s.spin).landing; sp += b.spray - Math.atan2(l.x, -l.z) * 180 / Math.PI; }
  let r; try { r = PlayCount.simulate({ launch: launch(b, sp), t_contact: .45, rng: mulberry32(i + 1), bases: [1, 2, 3].map(() => Regulation.EMPTY), outs: 0 }); } catch (e) { rows.push({ g: group(b.launch_angle), ours: 'ERR ' + e.message.slice(0, 40), real: 'x', b }); continue; }
  const ours = r.ruling === 'foul' ? 'foul' : r.outs ? 'out' : ({ single: '1B', double: '2B', triple: '3B', home_run: 'HR' })[r.scoring] ?? r.scoring;
  rows.push({ g: group(b.launch_angle), ours, real: REAL[b.events] ?? 'out', b: { launch_speed: b.launch_speed, launch_angle: b.launch_angle, spray: b.spray, hit: b.hit_distance_sc }, r: { fielder: r.fielder, out_how: r.out_how } });
}
const K = ['out', '1B', '2B', '3B', 'HR', 'E', 'foul'], pc = (rs, f, k) => (100 * rs.filter(r => r[f] === k).length / rs.length).toFixed(1).padStart(6);
export const table = (name, rs) => { if (!rs.length) return; console.log(name.padEnd(16), String(rs.length).padStart(5), ' real', K.map(k => pc(rs, 'real', k)).join('')); console.log(' '.repeat(22), ' ours', K.map(k => pc(rs, 'ours', k)).join('')); };
console.log(' '.repeat(28), K.map(k => k.padStart(6)).join(''));
table('all', rows); for (const g of ['ground', 'line', 'fly', 'popup']) table(g, rows.filter(r => r.g === g));
for (const [a, z] of [[0, 80], [80, 95], [95, 103], [103, 125]]) for (const g of ['ground', 'line', 'fly']) table(`${g} ${a}-${z}`, rows.filter(r => r.g === g && r.b.launch_speed >= a && r.b.launch_speed < z));
const pos = r => r.r?.fielder ?? '-';
for (const g of ['ground', 'line', 'fly']) { const c = {}; for (const r of rows.filter(r => r.g === g && r.ours === 'out' && r.real !== 'out')) c[pos(r)] = (c[pos(r)] || 0) + 1; const d = {}; for (const r of rows.filter(r => r.g === g && r.ours !== 'out' && r.real === 'out')) d[pos(r)] = (d[pos(r)] || 0) + 1; console.log(g, 'we out, real hit:', JSON.stringify(c), '| we hit, real out:', JSON.stringify(d)); }
const errs = rows.filter(r => r.ours?.startsWith?.('ERR')); if (errs.length) console.log('errors', errs.length, errs[0].ours);
