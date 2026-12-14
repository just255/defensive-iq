# SHEET 11 - the Count: the player's stats panel (P2)

Owner, 2026-12-14: *"Can you add maybe a log or stats/perf tab/page/menu that shows the player's metrics like
timing/location per pitch type/location (hot zones could also be useful), etc"*. The mock
(`E:/dev/defensive-iq/working/stats-mock/stats-mock.html`, shots in `stats-mock/shots/`) was approved: *"Those all
look great"*, and the improvements 1-5 below were recommended to him (bb-q1204; taken under bb-1472 unless he vetoes).
Base: the commit that lands SHEET-10 (the hit oval). This sheet runs only after that commit.

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `working/stats-mock/`.
- Headless Chrome only; never touch a visible window or resize anything; never `chrome.exe --version`. Never commit;
  never add `anim/*.glb`. Never Python from stdin.

## What to build
- The mock's panel, in the page: the Stats button in the header, the panel over the game, and its sections in the
  mock's order and look (summary, hot zones with the metric toggle, timing histogram with the habit line, spray
  chart, aim map, pitch log, reset). Port the mock's code; do not rewrite what it already does right.
- **Real data, not sample data:** one record per pitch, written when the pitch resolves, from the page's own values
  (pitch kind, level, count, location, in-zone, swing or take, timing delta, the SHEET-10 read: `off`, `taper`,
  `sweet`, `onBarrel`, the aim miss in inches, the result, exit mph, launch and spray angle). The spray chart uses
  each ball's real landing point and the level's real fence (`Park` / the wall function), not the mock's shapes.
- Pitch-type names as the game names them ("Fastball", not "Four-seam").
- Improvements (all five):
  1. **Swing decisions:** zone swing % and taken strikes beside chase %; a hot-zone metric "Swing %" per cell, and
     a swing/take grade (swing at a strike or take a ball = good decision).
  2. **Per-type habits in All:** the habit line names each pitch type's lean when one exists (for example "late on
     fastballs (+18 ms), early on changeups (-22 ms)"); the same for the aim map's up/down and in/out miss.
  3. **Level filter:** defaults to the level being played, with an "All levels" choice.
  4. **Today / All time:** records saved on the device (localStorage, works from file:// and the GitHub Pages site),
     a toggle between today and all time, and Reset clears all (with a confirm inside the panel, not a browser
     dialog).
  5. **By count:** contact %, whiff % and chase % when ahead, even, behind and at two strikes.

## Calls made by the orchestrator (vetoable)
1. "Today" is the device's local calendar day.
2. Every swing and take is recorded, including pitches that are taken with no tap.
3. The mock's choices stand (catcher's view, warm = good for the hitter, gray under 3, hard-hit 95+ mph, the on-time
   rule from the game's one home of that value).

## MUST-PLAN (the lead decides, states each in the plan and the report)
- Where the record is built (one place, from the values the page already computes) and the storage format with a
  version field.
- How the panel's code sits in the page (one section, its own functions), and how it reads the game's values
  without a second copy of any constant.
- How each section is shown by a check that can fail: seeded pitches with known taps produce known records and known
  numbers in each section; mutants.

## Proof
- A seeded check: N scripted pitches (swings and takes, known timing and aim) produce records whose fields match the
  page's own values, and each section's numbers match a hand count.
- Shots at 390x844 of each section with real recorded data from a scripted session, the level filter, Today vs All
  time, and the empty state after Reset.
- Every existing suite still PASSES with 0 console errors (counts beside the SHEET-10 numbers).
- Report: the MUST-PLAN answers, the shots, anything not asked about.
