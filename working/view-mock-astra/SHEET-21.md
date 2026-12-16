# SHEET 21 - the Count: a real-shaped outfield wall (P1, bb-q1285)

Rev 2 (2026-12-15; rev 1, the pointed wall, is `artifacts/SHEET-21/rev1/`). Base: the commit that publishes SHEET-20. Built by Codex (owner bb-1564: "You can still use codex"). Line numbers are only where things were found.

For: builder.

**Owner:**
- bb-1496: "can you change the walls to match normal depths? tin-leauge's depth's could be used. the wall shouldn't be the same all the way around. we can also scale the power /exit velo based on level or something." (Power is not in this job.)
- bb-1489: "Home runs need to be possible. Zero fun if that can't happen". bb-1541: "No need to test it. I'll test it by playing."

- bb-1569, of rev 1's picture: "The centerfield wall comes to a point, which is weird". bb-1570, of `round-mlb.png`: "Yeah, rounded looks right."

## What it does
Today the wall is a circle: 400 ft on every bearing in MLB, so no ball has cleared it in about 148,500 swept swings. Tin League's wall is 325 ft at the left-field line, 395 in center, 330 at the right-field line; in between it runs straight, so it peaks in a corner in center.
1. **The shape.** One smooth curve, level across center: distance at bearing b = line + (center - line) x cos(2b), where center is the level's `wallFt` and line is `wallFt` x (Tin's `Park` fence at that side's foul line / Tin's fence at 0). Left (b < 0) and right each use their own line. Tin's fence distances
   (`Park.FENCE`, tl-physics) are read, not retyped, and `Park.FENCE` and Tin's own park do not change. In ft:
   | Level | -45 | -30 | -22.5 | -15 | -7.5 | 0 | 7.5 | 15 | 22.5 | 30 | 45 |
   |---|---|---|---|---|---|---|---|---|---|---|---|
   | Youth | 185.1 | 205.1 | 213.3 | 219.7 | 223.6 | 225.0 | 223.7 | 220.0 | 214.2 | 206.5 | 188.0 |
   | 13U | 246.8 | 273.4 | 284.4 | 292.9 | 298.2 | 300.0 | 298.3 | 293.4 | 285.5 | 275.3 | 250.6 |
   | HS | 312.7 | 346.3 | 360.3 | 371.0 | 377.7 | 380.0 | 377.9 | 371.6 | 361.7 | 348.7 | 317.5 |
   | MLB | 329.1 | 364.6 | 379.2 | 390.5 | 397.6 | 400.0 | 397.8 | 391.2 | 380.7 | 367.1 | 334.2 |
2. **The park the play uses** (`park_of`): every reader of the circle's one radius now reads the radius at its own bearing - `solve` (still -1 past the foul lines), `radius_at`, the warning track (still 15 ft inside the wall, measured along the bearing), fair grass, `in_field`, `nearest_in_field`. A ball bounces off the wall where it hits: the normal is square to the curve there, not the
   line to home (MLB: 18.6 deg apart at -30, 17.3 at 30, 0 in center). Height (3.0 m), backstop, infield and no poles: unchanged.
3. **Fielders.** On Youth, 13U and HS each outfielder's spot is Tin's spot x `wallFt` / Tin's fence distance in center (395 ft), the same ratio for all three (`Defense.level_spots`, which today divides by the fence at each one's own bearing). MLB keeps Tin's spots.
4. **The drawing.** The pads, foul-pole bays, outfield and foul-side stands, trees and lights are built round a 100 m circle and scaled per level. Bend them ONCE, at load, by the same shape: a point at bearing b moves along its bearing by item 1's share (the curve at b / at 0); past the foul lines the share stays what it is at the line.
   - Each box (an instance) gets the bend's slope at its own center, so panels still meet and face along the wall; other meshes are bent vertex by vertex, in their group's frame.
   - A light tower is PLACED at the bent distance and keeps its own shape and facing: bent part by part, the corner towers' lamps shear away from their frames.
   - The two "THE COUNT" signs keep today's bearings (12.4 deg each side, Youth 13.9) and their size. Each stays flat, turned square to the curve at its center, 18 cm (before the level's scale) in front of it.
   - The turf, foul lines, sky, infield and the stand behind home do not move.
5. Nothing else is added to the screen.

## Measured (prototype `artifacts/SHEET-21/scripts/round.py`, on SHEET-20's cutoff prototype page; numbers at the end of `artifacts/SHEET-21/wall-sweep.txt`; pictures `round-mlb.png`, `round-youth.png`)
Share of balls in play with the rounded wall, the same balls as the circle's rows in that file:
| Level | home runs over the wall | triples | doubles | singles | outs |
|---|---|---|---|---|---|
| MLB | 2.0% | 0.2% | 8.5% | 25.9% | 63.4% |
| HS | 0.2% | 0 | 2.7% | 27.0% | 70.1% |
| 13U | 0 | 0 | 0 | 19.0% | 81.0% |
| Youth | 0 | 0 | 0 | 13.1% | 86.9% |
Fewer singles on Youth and 13U than on the circle (15.3% and 22.0%): the outfielders stand closer in (item 3).
The bent pads follow the curve to 1.1 cm within 43.5 deg at every level. Only the pad that straddles each foul line leaves it, by up to 18.5 cm past the line (the curve stops there). The signs stand 2.2 to 21.9 cm in front of the curve along their whole width (`artifacts/SHEET-21/scripts/fit.mjs`).

## Placement
The page is one self-contained file (`E:/dev/defensive-iq/working/view-mock-astra/SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `Park` (tl-physics) | Tin's fence | one small function: the rounded wall at a bearing as a share of center | Tin's distances live there; the play and the drawing both read it | any bearing |
| index.html `park_of` (tl-play) | a level's park | item 2; the normal comes from the same curve function, not a second formula | the one park the play reads | every level |
| index.html `Defense.level_spots` | fielders' spots per level | item 3 | there today | every level |
| index.html, beside `steelwork` and the groups | the drawn park | one bend function, run once; the towers' and signs' places | it is where the circle is drawn | any part of the three groups |
| play-check.mjs, backstop-check.mjs, shoot.mjs | checks | the rows below | existing rows | - |

## Must prove
| id | P | Row | Wrong version |
|---|---|---|---|
| W1 | P1 | `play-check`: `park_of(level).solve` at the eleven bearings equals item 1's typed table within 0.06 ft, and is -1 at 45.1 and -45.1 | the circle; left and right swapped; Tin's straight lines (rev 1) |
| W2 | P1 | MLB `kitLaunch` balls: 99.5 / 30 / -32 and 103 / 30 / 32 are home runs over the wall; 99.5 / 30 / 32 is a double off it; 99.5 / 30 / 0 is caught by CF; the deep fly stays a home run (`artifacts/SHEET-21/scripts/clear.mjs`) | the circle (a double, a triple, a triple); left and right swapped |
| W3 | P1 | A ball that reaches the wall on the fly or rolling at bearing 30 stops at that bearing's distance less the ball's radius. The normal there is typed: 17.25 deg off the line to home at 30, 18.61 at -30, 0 at 0, to 0.05 deg, on the center-field side | the normal toward home; the sign of the turn flipped |
| W4 | P2 | `in_field`, `nearest_in_field` and the track and grass layers, 1 ft either side of their edge at 0 and 37.5 deg, on 13U and MLB | the center radius on every bearing |
| W5 | P2 | Outfielders' spots: Youth, 13U and HS equal Tin's spot x `wallFt` / 395 | the per-bearing ratio |
| W6 | P1 | `shoot.mjs`, a new spec `wall`: at each level, for every pad whose center is within 43.5 deg, the middle and both ends of its inside face are within 2 cm of `park_of(...).solve` at their own bearings - measured from the drawn boxes' own matrices, not from the bend function. Each sign's four corners and center are in front of the pads by at least 1.5 cm and at most 25. One picture each of MLB and Youth from above home | the drawing not bent |
| W7 | P2 | SHEET-20's rows keep their meaning. Its 99.5 / 30 / 32 ball (T1) is a double here, not a triple: move it to the doubles and say in the report whether any grid ball is still a triple. T5's to T9's numbers are re-run and every one that changes is listed old and new | - |

## Runs
- The builder runs only the node checks, plain `node <file>` one at a time, before and after, logs in `build-22/`: `physics-check`, `pitch-check`, `pitcher-check`, `play-check`, `stats-check`, `backstop-check` (`.mjs`). Never Chrome, `shoot.mjs` or a server (in the sandbox `pitcher-check` has two failures from a permission error: list them, do not chase them): the orchestrator runs
  `wall`, `hit`, `follow`, `home`, `look`, `test` and `check`, and W6's wrong version.
- `follow` in `shoot.mjs` reads `LEVELS[..].wallFt` as the radius at 20 deg and along a ball's path: it must read the park's distance at the bearing.
- W1's to W3's wrong versions each run on a scratch copy of the page in `build-22/`, its failing line in the report.
- Then the sweep: `build-19/hr-probe6.mjs` run in `build-19/` with `../index.html`, beside the table above.

## Fence
`index.html`, `play-check.mjs`, `backstop-check.mjs`, `shoot.mjs`, one line in `NOTES-tests.md`, and `build-22/`. No git command that writes, no file outside this folder, no Python from standard input. Keep each file's line endings. `SHEET-21.md` does not change.

Not in this job: power or exit speed per level, wall height, foul poles in the play, walls in foul ground, cutoff men, animated fielders.

## Stop and report
A ball in fair ground that ends outside the wall without being a home run; a play that errors; any choice this sheet leaves open.

## Report
What changed per file, each row with its numbers, each wrong version with the row it failed, the sweep table, and what was not run.
