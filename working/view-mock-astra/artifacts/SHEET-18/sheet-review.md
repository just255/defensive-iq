**FAIL.** Six blocking findings. The idea holds; the sheet has two sets of wrong facts, one missing home for shared test code, and some choices left open.
review-record: 1
review-agent: af8fa1da7571897f4
review-description: [SHEET-18|sheet-review|r1] The Count green area
review-agent-start: 2026-12-16T05:01:01.148Z
review-saved: 2026-12-16T05:05:19.717817Z
review-state: none


**State graded:** `SHEET-18.md` `3872e59c` (same as the kept copy), `index.html` `f5381bb4`, `shoot.mjs` `f914df77`, `forgive-proof.mjs` `bb4c948b`, `physics-check.mjs` `7c18ea04`, HEAD `9de14f4`. Hashes were the same at the start and at 21:04 PST, 2026-12-15. No tracked file is modified.

**Evidence:** my two capped runs are `rv_h.mjs` / `h.txt` and `rv_y.mjs` / `y.txt` (both rc 0) in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv18_1/`. Round-1 copies of the sheet and the graded code files are there too.

## Blocking

**1. High and low are swapped (SHEET-18.md:34-36, and S1 at :58).** [P1]
- `NOTES-tests.md:8` says "negative y is high". The sheet calls (-0.9, 0.9) "high inside" and (0.9, -0.9) "low outside".
- `y.txt` shows the opposite:
  - MLB (-0.9, 0.9) crosses 1.20 in above the zone's bottom, so it is low inside.
  - MLB (0.9, -0.9) crosses 22.81 in up a 24.02 in zone, so it is high outside.
  - (0, 1.3) is 3.60 in below the zone, not above it.
- S1 names its swings in words only. A builder who throws a real "Youth high inside" gets a different swing.
- That loses the one case where the zone clamp matters most. At Youth (-0.9, 0.9) the area jumps to the touch area's bottom edge and is 9.50 in tall. At Youth (-0.9, -0.9) it is 2.70 in.
- Must be true: the table and S1 give the right words and the coordinates.
- Rule: a claim about existing code that a command disproves (a).

**2. S2's label numbers fail correct code (S2 at :59; also the example at :22).** [P1]
- The label is "the tallest column, one decimal". S2 expects 2.5, then 0.8, within 0.1.
- At a 0.02 in step, the MLB middle pitch's tallest column is **2.74 in** at 1/3 and **0.90 in** at 100% (`h.txt`). The label would read about 2.7 and 0.9.
- The sheet's 2.5 is first-hit to last-hit on the probe's 0.25 in grid, which can read up to 0.5 in short. Every height in the Measured table has the same error.
- Must be true: S2's numbers come from a fine scan, and the table says its heights are grid values.

**3. S1's drawing reader has no allowed home (Placement :53, Fence :70).** [P1]
- S1 reads the fill's points on their way to the canvas. The recorder that does this is a local function inside `swingMarks` (`forgive-proof.mjs:53` on). It is not exported, and it logs no color.
- `outlineGap` (`forgive-proof.mjs:30`) returns 0 for every point inside. It cannot give S1's "within 0.1 in of the drawn edge" for inside taps.
- `forgive-proof.mjs` is not in the Fence. The builder must either copy the recorder, which the code standard fails ("logic duplicated instead of shared"), or leave the Fence.
- The Placement table also puts S1 to S3 and S5 in `shoot.mjs`, a 2,191-line file that already runs every spec. Its reason, "it already drives this view", does not say why no new file fits. The repo already does otherwise: `forgive-proof.mjs` and `tap-timing-proof.mjs` are specs in their own files.
- Must be true: the table names the spec's file, the one shared home for the recorder and the edge distance, and the Fence holds each file touched.
- Rule: the placement gate, g-1508.

**4. The waiting pitch has no named source (item 2 at :17, Placement, Gathered).** [P1]
- The page already throws this exact pitch. `selectLevel` (`index.html:8121-8123`) poses the pitcher at release, builds `middle` and keeps only its flight time.
- The sheet never mentions it, and no Placement row covers it. The builder must choose between keeping `middle` and throwing a second one.
- A second throw from the page's release point needs `delivery.pose(RELEASE)`. On a slider move while waiting, that leaves the pitcher in his release pose at the next render.
- Must be true: the sheet names the one source of the waiting pitch and who refreshes it on a level change.
- Rule: a choice left to the builder (b).

**5. The base run covers 3 of the 11 checks run after (Runs :65).**
- Before: physics-check, stats-check and `oval`. After: six node checks and six specs.
- A failure in the other four node checks, or in `test`, `forgive`, `hit`, `follow` or `swing`, could not be told from an old one.
- Must be true: every check run after has a base result. Logs already on file count if they are cited and were taken on this same `index.html` hash.
- Rule: "A job records which checks already fail BEFORE its change" (g-1511).

**6. "Any other picture a run changes goes back" names no method (Fence :71).**
- The tree holds 584 untracked paths, and the hard rule bans git restores in such a tree. The natural move is `git checkout`.
- Must be true: `shots/` is copied before the first run and restored from that copy. `NOTES-tests.md` records that trap for `home`.
- Rule: safety, "Never put a file back with a git command".

## Checked and sound
- **One outline is enough.** At a fine step, every column has one stretch and the columns have no gaps between them. The rule explains it: a straight band crossed with an oval, seen through a clamp.
- **S4 works.** 9 in above and 120 ms late gives `timing_miss` true at 1/3 and 1/2, and false at 1, 1.
- **Nothing relies on High school being the default.** The only two places are `index.html:316` and `:5448`. Every spec names its level, except the T12 load rows, as the sheet says.
- **Touch area and launch band.** `inTouchArea` has one caller in the page, and the specs reach it through `proof.inTouchArea`. S1 can filter a wide grid with it and needs no second copy of the bounds. The launch band stays in `BallType.of`.
- **Scales copy.** `stats-record.js` picks its fields by name, so the new field on `swingAt`'s result cannot reach the records.
- **Cited lines.** The lines I printed say what the sheet says they do.

## Open questions
1. In flight after a tap, what does the corner text show? Item 2 says no area, and item 4 gives a line only for an area or an empty one. "No tap gives a line drive here" would be false there. Same question when the area is hidden because a point is behind the camera. (P2)
2. Is a label such as "9.5 in tall" wanted on low pitches? The judge really does accept those taps, down to the touch area's edge. (P2, worth one line to the owner)

## TEST PLAN
v1. S1 to S5 stay as the sheet's rows; only their bases and corrections are listed. One row is added.

| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| S1 | per sheet, with finding 1's coordinates; each swing must count more than 0 taps inside and outside | S1, item 1 | browser: the drawn points exist only there | yes | builder | yes (P1) | not run |
| S2 | per sheet, with finding 2's numbers | S2, item 2 | browser: slider event and redraw | yes | builder | yes (P1) | not run |
| S3 | per sheet | S3, items 2 and 4 | browser | yes | builder | yes (P2) | not run |
| S4 | per sheet | S4, bb-q1274 | unit | yes | builder | yes (P2) | not run |
| S5 | per sheet | S5, bb-1555 | browser: address and select | yes | builder | yes (P1) | not run |
| U1 | the new pure outline function, given a simple yes/no judge with a known shape that has one sudden step, returns that shape; given an always-no judge, returns empty | Placement row 1 | unit, node | yes | builder | yes (P2) | not run |

Item 7's rim and flash guard gets no row: it is one `ahead` test, checked by reading the diff (P3, bb-1541).

## FOR THE BACKLOG
Six non-blocking findings.
- Defect, Minor (P2): S1 prints its inside count but does not require it to be above 0. A coarse grid could miss the 0.9 in band at `?tap=1&slide=1`.
- Defect, Minor (P2): the sheet does not warn that the outline can have a sudden vertical step. At Youth (-0.9, 0.9), 2.65 in right of the ball, the bottom edge drops from 2.66 to 9.41 in below. Narrowing only up and down leaves a slanted edge there.
- Defect, Minor (P2): no limit on the work per slider event. A full scan is 55 to 220 ms on the capped CPU, and a drag fires many events.
- Defect, Minor (P3): the Fence names "the `oval` line" of `NOTES-tests.md`. That file has no such line; say "add one".
- Defect, Minor (P3): `task.md` links `test-plan.md`, which does not exist yet.
- Idea, Minor: `shoot.mjs`'s usage comment (lines 1-2) omits `oval`.

## FOR TASK.MD
- `index.html`: `selectLevel` (8121-8123, the middle fastball), `nextAtBat` (7951), `HitOval.clamp_to_reach`, `Contact.resolve`.
- `forgive-proof.mjs`: `outlineGap` (30), the canvas recorder (53). `shoot.mjs`: the `window.proof` list (2151), `hitCase` (783).
- `NOTES-tests.md:8` (the sign of a pitch's y).
- `artifacts/SHEET-18/scripts/kit.mjs`, the probe's loader.

## LESSONS
- A pitch's y is negative when HIGH (`NOTES-tests.md:8`), and SHEET-18 still had it backward in its table and in S1. A probe that names a pitch "high" or "low" should print the crossing's height over the zone's bottom (`y.txt`: (-0.9, 0.9) is 1.20 in above it).
- A height read as first hit to last hit on a grid is up to two steps short. The 0.25 in probe gave 2.5 in where a 0.02 in scan gives 2.74, so a ±0.1 row built on it fails correct code. Take label and tolerance numbers from a fine scan.
- `outlineGap` in `forgive-proof.mjs` returns 0 for every inside point, so it cannot say how near an inside point is to the edge. Check a helper's return for both sides before a sheet relies on it.
- When a sheet's row reuses a helper from another spec file, check that the helper is exported and that its file is in the Fence. Here the recorder is neither.