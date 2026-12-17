// Where and what MLB pitchers throw at each count: ten full days of 2025 (Baseball Savant's public search, CSV).
// node build-48/mlb-pitches.mjs   writes build-48/mlb-pitches.csv (kept out of the repo) and prints the tables
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
const OUT = 'build-48/mlb-pitches.csv', KEEP = ['game_date', 'balls', 'strikes', 'pitch_type', 'release_speed', 'plate_x', 'plate_z', 'sz_top', 'sz_bot', 'stand', 'p_throws', 'zone', 'description', 'pitcher', 'player_name'];
const DAYS = ['2025-04-05', '2025-04-22', '2025-05-10', '2025-05-27', '2025-06-14', '2025-07-01', '2025-07-26', '2025-08-12', '2025-08-30', '2025-09-16'];
if (!existsSync(OUT)) {
  const rows = [];
  for (const d of DAYS) {
    const u = `https://baseballsavant.mlb.com/statcast_search/csv?all=true&type=details&player_type=pitcher&hfSea=2025%7C&hfGT=R%7C&game_date_gt=${d}&game_date_lt=${d}&min_pitches=0&min_results=0&min_pas=0&group_by=name&sort_col=pitches&sort_order=desc`;
    const t = await (await fetch(u)).text(), lines = t.trim().split(/\r?\n/);
    const cells = l => [...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m => m[2] ?? m[1]);
    const h = cells(lines[0].replace(/^﻿/, '')), at = KEEP.map(k => h.indexOf(k));
    if (at.includes(-1)) throw new Error('columns missing: ' + KEEP.filter((k, i) => at[i] < 0));
    for (const l of lines.slice(1)) { const c = cells(l); rows.push(at.map(i => c[i].replaceAll(',', ';')).join(',')); }
    console.log(d, lines.length - 1);
  }
  writeFileSync(OUT, [KEEP.join(','), ...rows].join('\n'));
}
