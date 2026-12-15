# Pitcher measurement: Tin League's rated computer pitcher, run in the Count's at-bats

Owner bb-1501 (2026-12-14): the Count's pitcher moves from Tin League's retired random miss to Tin League's current
rated computer pitcher on the meter (option A). Before the pitcher-card mock, MEASURE what Tin's logic gives in the
Count's at-bats. This is a measurement only: nothing in the Count's page changes.

## Sources (read-only)
- Tin League game code: `E:/dev/baseball-game-tin`, branch tin-look, read with `git show HEAD:<path>` (HEAD 148e8f15).
  NEVER edit, stage, check out or revert anything there: another session has uncommitted files in that tree.
  - `scripts/game/meter_law.gd`: the band, the marker speed (red zone, pressure, band floor), `click_offset`,
    `glide`, `released_offset`, `landing_in`, `landing_from_click`, `Dials` defaults, `Arm`.
  - `scripts/game/computer_meter.gd`: the computer's two clicks (`clicks`, `sigma_s`, `vel_sd`, `AIM_EFFORT`).
  - `scripts/game/pitch_spot.gd`, `pitch_miss.gd` (`turned`, `AXIS_RATIO`), `stamina.gd` (`miss_scale`; use a FRESH
    arm, f = 0), `bisect.gd`.
  - Find the call site where Tin's computer pitcher throws (grep `ComputerMeter.clicks` / `landing_from_click`), and
    take from it: the effort target and ceiling the computer passes (reach-back), how the `Arm` is built (control by
    pitch kind, tilt from the slot, f, LI, composure), and where the landing (inches, x across, y up) is added to the
    aim spot. Report the call chain with file:line.
- `data/pitcher_ratings.json` in that repo (same `git show`): the real cards (control per kind, composure, slot_deg).
- The Count: `E:/dev/defensive-iq/working/view-mock-astra/index.html` `makePitch` (~:6559) and `tl-blocks.mjs`
  `loadTL(["tl-physics","tl-play","tl-pitching"])` for the AIM (`TL.PitchingPlans.choose`), the zone (`zoneOf`,
  `TL.Pitch.zone_point`, `TL.Pitch.in_zone`) and the LEVELS zone heights (`index.html` ~:4864-4870).
- The Count's current numbers, for the comparison column: run
  `node C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/zone-rate.mjs game 5000`.

## Build
One node script, `artifacts/pitcher-measure/tin-pitcher-measure.mjs`, plus its output `results.txt`.
- Port ONLY the Tin functions the computer's throw needs, line for line, each with its source file:line in a comment;
  64-bit doubles. Seeded uniform stream (the Count's `seededRandom` from tl-blocks or a copy, stated).
- Per pitch: the Count's aim exactly as `makePitch` does (choose's draws first), then Tin's computer clicks and
  landing replace `TL.PitchMiss.offset`. Inches to metres with `TL.Units`.
- A never-swing at-bat loop as in the scratch `zone-rate.mjs`: a strike if `TL.Pitch.in_zone`, else a ball.

## Measure (5,000 at-bats per cell, each level's zone)
1. Grid: control {20, 35, 50, 65, 80, 95} x composure {20, 35, 50, 65, 80} at LI 1 (calm) and LI 3 (peak), fresh.
   Per cell: share landing within 3 in and within 6 in of the aim spot; mean miss in inches; zone rate; never-swing
   walk rate. Print one table per LI for HS, and the zone rate and walk rate for all 4 levels at three cards
   (control/composure 35/35, 50/50, 80/80).
2. Tin's real cards: every pitcher in `pitcher_ratings.json` (his own control per kind, composure, slot tilt), LI 1:
   the league's zone rate and walk rate at the HS and MLB zones, and the median pitcher's.
3. One row with the Count's current random miss for comparison (from zone-rate.mjs).

## Checks
- Show that your port reproduces Tin: run the cases in `tests/exhibition/meter_law_cases.gd` that touch the functions
  you ported (read their inputs and expected values, recompute them in node; list each case and its result). If a case
  can't be reproduced, STOP and report it.
- `node --check` on the script, then run it. No browser, no Chrome, no Python from stdin. Single-threaded node only.

## Report
Short: the call chain (file:line), the parity results, the tables, anything ambiguous you had to decide (there should
be none - an ambiguity is a STOP). Never commit.
