// Every MLB batted ball of the 2025 regular season, a few columns each (Baseball Savant's public search, CSV).
import { writeFileSync } from 'node:fs';
const KEEP = ['game_date','events','bb_type','launch_speed','launch_angle','hit_distance_sc','hc_x','hc_y','stand','pitch_type','release_speed','release_spin_rate','spin_axis','plate_x','plate_z','home_team','bat_speed','attack_angle','attack_direction','swing_path_tilt','estimated_ba_using_speedangle'];
const cells = l => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m => m[2] ?? m[1]);
const out = [KEEP.join(',')], day = d => d.toISOString().slice(0, 10);
for (let d = new Date('2025-03-27T12:00Z'); d < new Date('2025-09-29T12:00Z');) {
  const from = day(d); d = new Date(+d + 5 * 864e5); const to = day(new Date(+d - 864e5));
  const u = `https://baseballsavant.mlb.com/statcast_search/csv?all=true&type=details&player_type=batter&hfSea=2025%7C&hfGT=R%7C&hfPR=hit%5C.%5C.into%5C.%5C.play%7C&game_date_gt=${from}&game_date_lt=${to}&min_pitches=0&min_results=0&min_pas=0&group_by=name&sort_col=pitches&sort_order=desc`;
  let t = ''; for (let k = 0; k < 3 && !t.includes('launch_speed'); k++) { if (k) await new Promise(r => setTimeout(r, 5000)); t = await (await fetch(u)).text(); }
  const lines = t.trim().split(/\r?\n/), h = cells(lines[0].replace(/^﻿/, '')), at = KEEP.map(k => h.indexOf(k));
  for (const l of lines.slice(1)) { const c = cells(l); out.push(at.map(i => (c[i] ?? '').replace(/,/g, '')).join(',')); }
  console.log(from, to, lines.length - 1, at.includes(-1) ? 'MISSING ' + KEEP.filter((_, i) => at[i] < 0) : '');
  await new Promise(r => setTimeout(r, 1500));
}
writeFileSync('build-41/bip-2025.csv', out.join('\n')); console.log('rows', out.length - 1);
