import { balls, med, carry } from './lib.mjs';
const B = balls.filter(b => b.home_team !== 'COL' && Math.abs(b.spray) < 15 && b.hit_distance_sc > 0);
const FB = new Set(['FF','SI']), BR = new Set(['CU','KC','SL','ST','SV','CS']);
const need = (mph, deg, ft) => { let best = [1e9]; for (let r = -1000; r <= 5000; r += 50) { const e = Math.abs(carry(mph, deg, r) - ft); if (e < best[0]) best = [e, r]; } return best[1] + (best[0] > 4 ? '!' : ''); };
console.log('EV LA |    n  real ft | fastball / breaking ft | rpm our flight needs: all, FF/SI, breaking');
for (const ev of [85, 90, 95, 100, 105, 110]) for (const la of [12, 17, 22, 27, 32, 37, 42]) {
  const c = B.filter(b => Math.abs(b.launch_speed - ev) < 1.5 && Math.abs(b.launch_angle - la) < 2.5);
  if (c.length < 25) continue;
  const d = med(c.map(b => b.hit_distance_sc)), f = med(c.filter(b => FB.has(b.pitch_type)).map(b => b.hit_distance_sc)), k = med(c.filter(b => BR.has(b.pitch_type)).map(b => b.hit_distance_sc));
  console.log(ev, la, '|', String(c.length).padStart(4), d, '|', f, k, '|', need(ev, la, d), need(ev, la, f), need(ev, la, k));
}
