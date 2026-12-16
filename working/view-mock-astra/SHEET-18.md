# SHEET 18 - the Count: MLB is the default level, and no shaded line-drive area (P1)

**Status:** DONE - committed 2026-12-15 as "The Count: MLB is the default level (SHEET-18)"

**Rev 3 (2026-12-15), replaces items 1 to 5, S1 to S3 and U1 below.** Owner, bb-1560: "Remove that line. It's confusing and doesn't tell me anything"; bb-1561: "The ring is fine to stay. It was the big green shaded line across the zone that was not needed".
- Gone: the shaded green line-drive area and its corner text. The Hit oval view stays as it is on the live page, the green "Sweet core" ring included.
- Kept from the build: MLB as the default level (item 6; row S5, now in `shoot.mjs`'s `oval` spec), the hidden-ball fix and S4 (item 7).
- Rebuilt from the live commit ed74e13 by `build-18/rev3.py`. The removed work is kept in `artifacts/SHEET-18/removed-green-area/`; `artifacts/SHEET-18/build-report.md` describes that older build.
- Work review 1 was stopped before it reported, because most of what it was checking was removed.

Everything below is rev 2, kept for the record.

For: builder. Rev 2 (2026-12-15): sheet review 1's 6 findings and its small ones applied (`artifacts/SHEET-18/sheet-review.md`). Task folder: `artifacts/SHEET-18/`.

**Owner:**
- bb-1555 (2026-12-15): "I think mlb level should be the default."
- Told to the owner on 2026-12-15 and not vetoed: "my next job is changing the green area in the hit oval debug view to show where a tap gives you a line drive", and "The green area will follow your slider settings". It replaces
  the green "sweet core" ring, which was misleading: his tap sat near it and gave a -17 deg grounder.
- bb-1541: "No need to test it. I'll test it by playing." Keep the tests to the rows below.

## What it does
1. **The green area** (Camera panel, "Hit oval") covers exactly the taps that the page's own judge calls a line drive: `swingAt(...).contact.kind` is `in_play` and `BallType.of(launch_deg)` is `LINE_DRIVE` (10 up to 25 deg),
   at the same pitch, tap time and scales. It is found by asking `swingAt`, never by a second copy of the contact rules. It stops at the touch area's edge (`inTouchArea`), as a tap outside is no swing.
2. **Where it is drawn, by phase:**
   | Phase | Green area |
   |---|---|
   | Waiting, and in flight before a tap | for a four-seam at the level's own speed to the middle of the zone, tapped on time, at the sliders' current scales. It is the fastball `selectLevel` already throws (`middle`, index.html:8123): keep that whole pitch per level change, never throw a second one. Moving a slider or changing the level redraws it at once |
   | In flight after a tap | none, and no line for it in the corner text: the result is not known yet (SHEET-17 item 11) |
   | Review of a swing | for THIS pitch, at the tap's own time and the scales THAT swing was judged at, not the sliders' now. The tap's blue dot is inside it exactly when the swing was a line drive |
   | Review of a take, and during a play | nothing, as today |
3. **Look:** a see-through fill with a thin outline in today's green (`OVAL_COLORS.core`), under every ring and mark, on the plate plane. Not drawn when any of its points is behind the camera (`ahead`).
4. **Its line in the corner text** replaces "Sweet core": `Tap here for a line drive, 2.7 in tall` (the tallest column, one decimal), or `No tap gives a line drive here` when the area is empty. The line stays when only the camera hides the area.
5. The two other rings, the dashed ring, the tilt line and everything the judge returns stay as they are, `oval.sweet` and the stats records included.
6. **MLB is the default level:** a page with no `?level=`, or an unknown one, opens at MLB. The starting level has one home, a tuning constant beside `START_SCALES`; the `selected` on the High school option goes. `?level=` still wins.
7. **Two leftovers:** the in-flight ball's rim and release flash are skipped when the ball is behind the camera (bb-q1276, index.html:7831), and a row for `timing_miss` (S4 below, bb-q1274).

## Measured (`artifacts/SHEET-18/scripts/probe.mjs`, `probe.txt`: today's `swingAt`, every 0.5 in across and 0.25 in up the touch area; run-capped CPU)
Inches from where the ball crosses, "up" positive. A pitch is (x, y) in half-zones, and NEGATIVE y is HIGH (`NOTES-tests.md:8`). Heights are from the reviewer's 0.02 in scan (`scripts/rv18_1/h.txt`, `y.txt`):
| Pitch | Scales | Tap | Across | Tallest column |
|---|---|---|---|---|
| MLB middle (0, 0) | 1/3, 1/2 | on time | the whole touch area | 2.74 (3.01 to 0.27 below, at the ball) |
| MLB middle | 1, 1/2 and 1, 1 | on time | the whole touch area | 0.90 |
| MLB middle | 1/3, 1/2 | 75 ms late | 17 left to 9.5 right | 2.74 |
| MLB high outside (0.9, -0.9) | 1/3, 1/2 | 49 ms early | 18 left to 9.35 right | 2.68 |
| Youth low inside (-0.9, 0.9) | 1/3, 1/2 | on time | 9.35 left to 13.65 right | 9.50: about 2.65 in right of the ball the bottom edge drops at once from 2.66 to 9.41 in below, the touch area's edge |
| (0, 1.3) and (0, -1.3), 3.6 in below and above the zone | 1/3, 1/2 | on time | none | none |
| any | any | 100 ms late | none | none |

In all 192 cases each column of taps holds at most one unbroken stretch ("max runs 1"), so one outline can hold the area. The full scan is about 11,000 calls and 55 to 220 ms on the capped CPU: too slow for every frame, so the area
is worked out once per swing (or per level and slider setting while waiting) and only projected each frame. A coarser scan whose edges are then narrowed down is fine, if S1 passes. TRAP: the sudden step above is real, so narrowing edges only up and down leaves a false slanted edge there. A slider drag fires many events: work the area out at most once per drawn frame.

## Placement
The page is one self-contained file (`SHEET.md:60`), so page code has no other home.
| File | Its existing job | What goes in | Why here | Generic over |
|---|---|---|---|---|
| index.html `selectLevel` | sets a level up, throws its middle fastball | keeps that pitch for the waiting area | it already throws it | every level |
| index.html, own pure function | new | the area's outline on the plate plane, from a yes/no judge of a tap and the touch area's bounds | no canvas and no `game`, so it can be asked about any pitch | any judge, level, pitch, scale |
| index.html `drawHitOval` | draws the debug view | calls it and draws the fill and the label | the one place the view is drawn | every phase |
| index.html `swingAt` | turns a tap into a swing | its result keeps a copy of the scales it was judged at | the review must not read the live sliders | any scale |
| index.html `inTouchArea` | is a tap in the touch area | its bounds come from one function that the area also reads | one home for the bounds | every level |
| index.html tuning constants | start values | the starting level | beside `START_SCALES` | any level |
| index.html slider handler | writes a scale | redraws the overlay when the view is on | the one handler both sliders share | both sliders |
| physics-check.mjs | contact rows | S4 | one home for contact rows | - |
| overlay-marks.mjs | new | `curvePoints`, `outlineGap` and the canvas recorder (`record`, today a local inside `swingMarks`), moved out of `forgive-proof.mjs`; the recorder also keeps each fill's color; the distance to an outline's edge, for a point inside too, which `outlineGap` now reads | two specs need to read what the overlay draws: one home | any overlay drawing |
| oval-proof.mjs | new | the `oval` spec: today's rows and pictures moved from `shoot.mjs`, plus S1 to S3 and S5 | one spec per file, as `forgive-proof.mjs` and `tap-timing-proof.mjs` are; `shoot.mjs` has 2,191 lines and stays the runner | every level |
| forgive-proof.mjs, physics-check.mjs, shoot.mjs | specs, rows, runner | import the moved parts; `shoot.mjs` keeps the spec's entry | existing callers | - |

## Must prove (each P1 row fails on its named wrong versions)
| id | P | Row | Wrong version |
|---|---|---|---|
| S1 | P1 | `oval` spec, in review: read the green fill's points as they go to the canvas; over a grid of taps across the touch area, a tap is inside the drawn area exactly when `swingAt` at that pitch, time and scales calls it a line drive. Taps within 0.1 in of the drawn edge are skipped; the row prints how many were inside, outside and skipped, and fails unless both inside and outside are above 0. Swings, by coordinates: MLB (0, 0) on time; MLB (0.9, -0.9) 49 ms early; MLB (0, 0) 75 ms late; Youth (-0.9, 0.9) on time; MLB (0, 0) on time at `?tap=1&slide=1` | the true size at every scale; the tap's time ignored; the zone clamp ignored; drawn around the bat's center |
| S2 | P1 | After a swing in review, moving both sliders leaves its green area as it was; while waiting, moving "Tap miss" from 33% to 100% changes the area's label height from 2.7 to 0.9 in (+-0.1) without another event | live scales in review; no redraw on a slider move |
| U1 | P2 | `physics-check`: the outline function given a made-up yes/no judge with one sudden step returns that shape, and given an always-no judge returns nothing | - |
| S3 | P2 | In flight after a tap, and in review of a take, no green fill and no line for it; 100 ms late in review: no fill and the "No tap" line | - |
| S4 | P2 | `physics-check`: a middle pitch tapped 9 in above the ball and 120 ms late, at 1/3 and 1/2, is a miss with `timing_miss` true (a third of 9 in is inside the oval, 9 in is not) | `timing_miss` from the unscaled tap |
| S5 | P1 | No `?level=` opens at MLB, `?level=nope` too, `?level=hs` at High school: the select's value and the level in play | the old default; a level that always wins |

## Runs
First copy `shots/` to `build-18/shots-before/`. Then run the SAME list before and after the change: all six node checks, then specs `oval`, `test`, `forgive`, `hit`, `follow`, `swing`. Every node and Chrome run through
`build-10/run-capped.ps1`, one Chrome at a time, one log per run in `build-18/`; never wrap it in `timeout`, never run Python from standard input. `test` fails now and then on its real-time clock check, on the unchanged page too: up to
3 runs, keep them all. Open every `oval-*.png` and say what it shows. Never resize a real browser window.

## Fence
`index.html`, `physics-check.mjs`, `shoot.mjs`, `forgive-proof.mjs`, the new `overlay-marks.mjs` and `oval-proof.mjs`, `stats-check.mjs` only if `swingAt`'s new field or the touch bounds need it, `NOTES-tests.md` (add a line for the `oval` spec), `build-18/`, and the pictures `shots/oval-*.png`, `shots/hit-*.png`,
`shots/follow-*.png`, `shots/swing-*.png`, `shots/forgive-*.png` that the runs retake. Any other picture a run changes is copied back from `build-18/shots-before/`, never with a git command. Delete that copy at the end. Comments the change makes false are fixed with it (the block above `drawHitOval`, index.html:7756; index.html:1383).
No commit, no push, no revert of anything you did not change. Scratch copies of the page for wrong versions go in `build-18/` and are named in the report.

## Stop and report
Any contact, stats or exit number that changes; a pitch with two separate stretches of line-drive taps in one column; a spec that relied on High school being the default.

## Gathered
- Readers of the sweet core: `drawHitOval` (index.html:7780), the judge's `read.sweet` (1461), physics-check.mjs:820-824 and 980-985, shoot.mjs:276, stats-record.js:90, contact-probe.mjs:166. Only the drawing changes.
- The default level is read at index.html:5448; the option's `selected` is index.html:316 and the script overrides it. Every spec names its level except the file-page rows of `forgive-proof.mjs` (T12 load), which read only labels and the address.
- Callers of `swingAt`: index.html:7873, shoot.mjs (`oval` and `hitCase`), stats-check.mjs:141. `inTouchArea` has one caller, index.html:7872.
- `swingScales` is one object the sliders write into, so a swing must keep a copy.
- Lessons that apply (NOTES-tests.md): print a row's precondition on every run; delete a run's `.rc` before launching it; a scratch page needs the sibling files.

## Calls (orchestrator's, vetoable; told to the owner)
The whole area counts, its weak ends off the barrel included. It is centered on the ball, while the yellow and orange rings stay centered on the bat. No before-you-write screen and no separate mutant pass: a debug drawing, and bb-1541 asks for few tests.
