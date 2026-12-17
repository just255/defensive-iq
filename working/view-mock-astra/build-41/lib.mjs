// Shared: the 2025 balls as objects, and our flight. Run from the game folder.
import { readFileSync } from 'node:fs';
import { loadTL } from '../tl-blocks.mjs';
export const page = process.env.PAGE || 'index.html';
export const TL = loadTL(['tl-physics', 'tl-play'], page);
const L = readFileSync('build-41/bip-2025.csv', 'utf8').split('\n'), h = L[0].split(',');
const num = new Set(['launch_speed','launch_angle','hit_distance_sc','hc_x','hc_y','release_speed','release_spin_rate','spin_axis','plate_x','plate_z','bat_speed','attack_angle','attack_direction','swing_path_tilt']);
export const balls = L.slice(1).map(l => { const c = l.split(','), o = {}; h.forEach((k, i) => o[k] = num.has(k) ? (c[i] === '' ? NaN : +c[i]) : c[i]);
  o.spray = Math.atan2(o.hc_x - 125.42, 198.27 - o.hc_y) * 180 / Math.PI;           // + = right field
  o.pull = o.stand === 'R' ? -o.spray : o.spray;                                     // + = pulled
  return o; });
export const med = a => { a = a.filter(Number.isFinite).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; };
export const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
// carry ft of a ball struck 0.8 m up with `rpm` backspin and `side` sidespin
export function carry(mph, deg, rpm, spray = 0, side = 0) {
  const { Vec3, Flight, Launch, Spin, Field } = TL, vel = Launch.launch_velocity(mph, deg, spray);
  const s = Spin.vector_full(vel, -rpm * Spin.RPM_TO_RAD, side * Spin.RPM_TO_RAD);
  return Flight.predict(new Vec3(0, .8, Field.FRONT_Z), vel, 12, s).distance / .3048;
}
