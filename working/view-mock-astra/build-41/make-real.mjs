// real-2025.json from the season file: median carries by exit speed and launch, and a sample of balls the tuning runs did not draw on (seed 99).
import { writeFileSync } from 'node:fs';
import { balls, med } from './lib.mjs';
import { mulberry32 } from '../tl-blocks.mjs';
const B = balls.filter(b => b.home_team !== 'COL' && Math.abs(b.spray) < 15 && b.hit_distance_sc > 0), carries = [];
for (const ev of [80, 90, 95, 100, 105, 110]) for (const la of [17, 22, 27, 32, 37, 42]) { const c = B.filter(b => Math.abs(b.launch_speed - ev) < 1.5 && Math.abs(b.launch_angle - la) < 2.5); if (c.length >= 30) carries.push([ev, la, med(c.map(b => b.hit_distance_sc)), c.length]); }
const pool = balls.filter(b => b.home_team !== 'COL' && Number.isFinite(b.launch_speed + b.launch_angle + b.spray + b.plate_z) && Math.abs(b.spray) < 45), rnd = mulberry32(99), R = { single: '1B', double: '2B', triple: '3B', home_run: 'HR' };
const sample = [...Array(1200)].map(() => { const b = pool[Math.floor(rnd() * pool.length)]; return [b.launch_speed, b.launch_angle, +b.spray.toFixed(1), b.plate_z ? +b.plate_z.toFixed(2) : 2.5, R[b.events] ?? 'out']; });
writeFileSync('real-2025.json', JSON.stringify({ source: 'MLB 2025 regular season, Baseball Savant (Statcast), Coors Field left out', carries, sample }).replace(/\],\[/g, '],\n['));
console.log(carries.length, sample.length);
