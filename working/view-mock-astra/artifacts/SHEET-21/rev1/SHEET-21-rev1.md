# SHEET 21 - the Count: a real-shaped outfield wall (P1, bb-q1285)

Rev 1 (2026-12-15). Base: the commit that publishes SHEET-20. Built by Codex (owner bb-1564: "You can still use codex"). Line numbers are only where things were found.

**REV 2 NEEDED (2026-12-15, bb-1569):** "The centerfield wall comes to a point, which is weird". Cause: Tin's fence distances are linear between 365, 395 and 368 ft (`Park.FENCE`), so they peak in a corner at 0 deg. Keep each level's distances at the two lines and in center, and make the wall one smooth curve between them, flat across center.
**Measured 2026-12-15** (`artifacts/SHEET-21/scripts/round.py`, numbers at the end of `wall-sweep.txt`, pictures `round-mlb.png` and `round-youth.png`; owner: "Yeah, rounded looks right." bb-1570): the curve below holds; MLB home runs 2.0% of balls in play.
The curve: line + (center - line) x cos(2 x bearing), each side with its own line; it passes close to the smoother 7-point fence of `E:/dev/baseball-game-tin/scripts/game/park.gd:45-53` (330 / 365 / 389 / 400). Items 1, 2 and 4, the tables, the sweep, the pictures and W1 to W6 all change with it.

For: builder.

**Owner:**
- bb-1496: "can you change the walls to match normal depths? tin-leauge's depth's could be used. the wall shouldn't be the same all the way around. we can also scale the power /exit velo based on level or something." (Power is not in this job.)
- bb-1489: "Home runs need to be possible. Zero fun if that can't happen". bb-1541: "No need to test it. I'll test it by playing."

## What it does
Today the wall is a circle: 400 ft on every bearing in MLB, so no ball has cleared it in about 148,500 swept swings. Tin League's wall is 325 ft at the left-field line, 395 in center, 330 at the right-field line.
1. **The shape.** The wall's distance at a bearing = the level's `wallFt` x (Tin's `Park` fence at that bearing / Tin's fence at 0). Center stays where it is. The 13 points of `Park.FENCE` (tl-physics) are the only copy of the shape; straight panels between them. In ft, at -45, -30, -22.5, -15, 0, 15, 22.5, 30, 45 deg:
   | Level | | | | | | | | | |
   |---|---|---|---|---|---|---|---|---|---|
   | Youth | 185.1 | 200.3 | 207.9 | 213.6 | 225.0 | 214.7 | 209.6 | 202.4 | 188.0 |
   | 13U | 246.8 | 267.1 | 277.2 | 284.8 | 300.0 | 286.3 | 279.5 | 269.9 | 250.6 |
   | HS | 312.7 | 338.3 | 351.1 | 360.8 | 380.0 | 362.7 | 354.0 | 341.8 | 317.5 |
   | MLB | 329.1 | 356.1 | 369.6 | 379.7 | 400.0 | 381.8 | 372.7 | 359.8 | 334.2 |
2. **The park the play uses** (`park_of`): every reader of the circle's one radius now reads the radius at its own bearing - `solve` (still -1 past the foul lines), `radius_at`, the warning track (still 15 ft inside the wall, measured along the bearing), fair grass, `in_field`, `nearest_in_field`. A ball bounces off the panel it hits: the normal is that panel's, not the
   line to home. Height (3.0 m), backstop, infield and no poles: unchanged.
3. **Fielders.** On Youth, 13U and HS the outfielders' spots are scaled by `wallFt` / Tin's fence distance on each one's bearing (`Defense.level_spots`). With the wall in Tin's shape that ratio is the same on every bearing, `wallFt` / Tin's center distance, so each stands at the same share of the way to the wall as in Tin. MLB keeps Tin's spots.
4. **The drawing.** The pads, foul-pole bays, outfield and foul-side stands, trees and lights are built round a 100 m circle and scaled per level. Bend them ONCE, at load, by the same shape: a point at bearing b moves along its bearing by (Tin's fence at b / at 0), the two ends' values holding past the foul lines (`Park.radius_at` already folds the bearing).
   - Each box (an instance) gets the bend's slope at its own center, so panels still meet and face along the wall; other meshes are bent vertex by vertex, in their group's frame.
   - A light tower is PLACED at the bent distance and keeps its own shape and facing: bent part by part, the corner towers' lamps shear away from their frames.
   - The two "THE COUNT" signs sit 18 cm in front of the pads, flat on ONE panel, centered on it: the panel from 7.5 to 15 deg on each side, at every level. Their width is at most 94% of that panel's length (Youth's panel is about as long as the sign; today's Youth place, 13.9 deg, crosses a corner and loses a letter).
   - The turf, foul lines, sky, infield and the stand behind home do not move.
5. Nothing else is added to the screen.

## Measured (prototype `artifacts/SHEET-21/scripts/wallproto.py` and `wallproto2.py`, on the SHEET-20 page; sweep `artifacts/SHEET-21/wall-sweep.txt`; pictures before / after `cmp-mlb.png`, `cmp-youth.png`)
| Balls in play | circle | real shape |
|---|---|---|
| MLB: home runs over the wall, triples, doubles, singles, outs | 0, 1.8, 8.0, 25.7, 64.5% | 3.2, 0.2, 8.4, 26.2, 62.1% |
| HS | 0, 0, 2.9, 28.3, 68.8% | 0.2, 0, 2.6, 27.2, 70.0% |
| 13U | 0, 0, 0.2, 22.0, 77.8% | 0.1, 0, 0, 18.9, 81.0% |
| Youth | 0, 0, 0, 15.3, 84.7% | 0, 0, 0, 13.1, 86.9% |
Fewer singles on Youth and 13U: the outfielders stand closer in (item 3).

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Park` (tl-physics) | Tin's fence | one small function: the fence at a bearing as a share of center | the shape's points live there; the play and the drawing both read it | any bearing |
| index.html `park_of` (tl-play) | a level's park | item 2; the panel normal comes from the code Tin's park already has, shared, not copied | the one park the play reads | every level |
| index.html `Defense.level_spots` | fielders' spots per level | item 3 | there today | every level |
| index.html, beside `steelwork` and the groups | the drawn park | one bend function, run once; the towers' and signs' places | it is where the circle is drawn | any part of the three groups |
| play-check.mjs, backstop-check.mjs, shoot.mjs | checks | the rows below | existing rows | - |

## Must prove
| id | P | Row | Wrong version |
|---|---|---|---|
| W1 | P1 | `play-check`: `park_of(level).solve` at the nine bearings equals item 1's typed table within 0.05 ft, and is -1 at 45.1 and -45.1 | the circle; left and right swapped |
| W2 | P1 | MLB 99.5 / 30 / 32 (`kitLaunch`) is a home run over the wall, MLB 99.5 / 30 / 0 is not; MLB's deep fly stays a home run | the circle |
| W3 | P1 | A ball that reaches the wall on the fly or rolling at bearing 32 stops at that bearing's distance less the ball's radius, and its bounce obeys the panel's normal (typed from the two fence points, not read from the code) | the normal toward home |
| W4 | P2 | `in_field`, `nearest_in_field` and the track and grass layers, 1 ft either side of their edge at 0 and 37.5 deg, on 13U and MLB | the center radius on every bearing |
| W5 | P2 | Outfielders' spots: Youth, 13U and HS equal Tin's spot x `wallFt` / 395 | the per-bearing ratio |
| W6 | P1 | `shoot.mjs`, a new spec `wall`: at each level, at item 1's nine bearings, the drawn pads' inside face is within 5 cm of `park_of(...).solve` - measured from the drawn boxes' own matrices, not from the bend function. The signs' four corners are in front of the pads and on one panel. One picture each of MLB and Youth from above home | the drawing not bent |
| W7 | P2 | SHEET-20's rows keep their meaning: T1's 30 deg ball is now W2's; find another ball for "the throw goes home" with `kitLaunch`, or say none exists; T5's and T6's numbers are re-derived and listed old and new | - |

## Runs
- The builder runs only the node checks, plain `node <file>` one at a time, before and after, logs in `build-21/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). Never Chrome, `shoot.mjs` or a server (in the sandbox `pitcher-check` has two failures from a permission error: list them, do not chase them): the orchestrator runs
  `wall`, `hit`, `follow`, `home`, `look`, `test` and `check`, and W6's wrong version.
- `follow` in `shoot.mjs` reads `LEVELS[..].wallFt` as the radius at 20 deg and along a ball's path: it must read the park's distance at the bearing.
- Each other P1 row's wrong version runs on a scratch copy of the page in `build-21/`, its failing line in the report.
- Then the sweep: `build-19/hr-probe6.mjs` run in `build-19/` with `../index.html`, beside the table above.

## Fence
`index.html`, `play-check.mjs`, `backstop-check.mjs`, `shoot.mjs`, one line in `NOTES-tests.md`, and `build-21/`. No git command that writes, no file outside this folder, no Python from standard input. Keep each file's line endings. `SHEET-21.md` does not change.

Not in this job: power or exit speed per level, wall height, foul poles in the play, walls in foul ground, cutoff men, animated fielders.

## Stop and report
A ball in fair ground that ends outside the wall without being a home run; a play that errors; any choice this sheet leaves open.

## Report
What changed per file, each row with its numbers, each wrong version with the row it failed, the sweep table, and what was not run.
