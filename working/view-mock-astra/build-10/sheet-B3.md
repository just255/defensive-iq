# Sheet B3 (SHEET-10): the contact probe reads the oval; edge rows; the location sweep; the oracle check

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself). Plan: `J/plan-10.md` v2,
sections "Predicted probe" and "Location sweep" and the B2 bullet of "Builders" (this sheet does the probe half of
that bullet; sheet-B2 did the `check` half). Starts after B2 (`J/build-10/B2.done` exists). You are a `builder`.
Progress log `J/build-10/B3-progress.txt` (a line with `date -u` after each step); write `J/build-10/B3.done` LAST.
You are the ONLY agent running Chrome in J while you run. Start each probe run with `run_in_background`, wait in
waits of at most 170 s, and never end with a background run of your own still going.

## Rules
- Write ONLY: `J/contact-probe.mjs`, `J/build-10/B3-*`, `J/build-10/probe-results-oval.txt`,
  `J/build-10/sweep-results.txt`, `J/build-10/probe-compare.txt`, new `J/build-10/probe-run-*.jsonl` files.
  Never edit or delete today's `J/build-10/probe-results.txt` or its three `probe-run-2026-12-14T16-5*.jsonl` files.
- Headless only; never touch a visible Chrome window or resize anything; never run `chrome.exe --version`. Never
  commit, stage, `git checkout`, `git restore` or `git stash`. Never touch `anim/`, `index.html`, `shoot.mjs`,
  `.proof-10/` (run the oracle from there, never edit it). Never type `python -`.
- A check that fails twice, or a result the plan does not predict and you cannot explain from the code: STOP and report.

## Steps
1. contact-probe.mjs, `readTap`: drop the `meet_offset` rebuild, `d_m`, `reach_m` and `u`. Record from the swing's
   contact `c`: `kind, contact, dt_ms, timing_miss, off: [c.oval.off.x, c.oval.off.y], taper: c.oval.taper,
   onBarrel: c.oval.onBarrel, sweet: c.oval.sweet, slide_m: c.oval.slide_m, timingMs, aimIn, point`, plus
   `window_ms: TL.Contact.MS_PER_S * TL.Contact.foul_window(at.p.x)` (`at = TL.Contact.at_plate(p.path)`),
   `timeFail: Math.abs(c.dt_ms) > window_ms`, `distFail: !c.oval.hit`. Update the header comment (it names the disc
   test) and `summarize`'s "Ideal taps that did not connect" line (it names "|dt| > 60 ms" and "reach") to the oval's
   tests; the summary's `whiff:time` / `whiff:dist` columns read `timeFail` / `distFail`.
2. Output: `build-10/probe-results-oval.txt` instead of `probe-results.txt`; the header line says
   `Count contact probe (SHEET-10 oval)`.
3. Edge rows: `const EDGE_MS = [-61, -59, -53, -52, 52, 53, 59, 61, 89, 91];` with a comment (SHEET-10: each window edge
   1 ms either side, never on it: the old 60 ms edge, the ideal-tap slide edge 52.5 ms, the late gate 90 ms). In
   `tapRows`, the "time" rows use `TIMING_MS` and `EDGE_MS` merged and sorted; the "follow" rows keep `TIMING_MS` only.
   In `prepareTap`, a tap past the late gate must still reach the page: check that the line
   `const shown = Math.min(elapsed, p.flightMs + LATE_TAP_MS - .5);` steps the clock to at most 89.5 ms, so a +91 ms
   touch is sent at its own stamp after that frame; report what you find.
4. Late-gate FAIL lines in `summarize`: `LATE GATE +89: swung <n> of ideal swung <m> PASS|FAIL` (PASS when n === m)
   and `LATE GATE +91: swung <n> PASS|FAIL` (PASS when n === 0). The probe exits 1 when either FAILs.
5. `sweep` mode: a 4th argument `sweep` (e.g. `node contact-probe.mjs youth,13u,hs,mlb 10 A sweep`) replaces the rows by
   one ideal tap (off 0, dx 0, dy 0, follow false) per pitch per cell, with each pitch's `x`/`y` forced (as
   `prepareTap` already forces them) to the cell. Cells, with the realized crossing printed (not the target): the
   plan's table - in the zone (10 points: x in {-0.8, -0.4, 0, 0.4, 0.8} x y in {-0.5, 0.5} half-zone units), 1.3 in and
   4.2 in off the plate (alternating sides by pitch), 3.3 / 3.7 / 4.0 / 5.0 / 8.7 in below, 3.2 / 3.3 / 8.7 in above.
   Convert inches to half-zone units from the level's zone (`Plate target` in shoot.mjs `testRules`: crossing y =
   max(3 in, zone[0] + (1 - y) * (zone[1] - zone[0]) / 2); x half-zone 1 = 8.5 in), so the crossing lands on the cell.
   List every cell whose realized crossing misses its target by > 0.2 in. Output `build-10/sweep-results.txt`: per cell
   taps, swung, contact, in_play, foul, tip, miss, the plan's predicted value and Tin's measured rate (plan table) side
   by side. Its jsonl rows are named `sweep <cell>`.
6. Run the full probe: `node contact-probe.mjs youth,13u,hs,mlb 25 A,B` (today's args). Then
   `python -B .proof-10/lead10_oracle.py build-10/<its jsonl> --check > build-10/B3-oracle.txt`: must print
   `0 disagree`. Then the sweep, and the oracle `--check` on the sweep's jsonl (`B3-oracle-sweep.txt`, 0 disagree).
7. `build-10/probe-compare.txt`: for each row, today's line (from `build-10/probe-results.txt`) and the new one, side by
   side, the new edge rows with "-" for today; then the plan's predicted counts (plan "Predicted probe") beside the
   measured, and any row where they differ with the oracle's explanation (it grades tap by tap, so a differing count is
   a differing pitch set, not a disagreement - say which).
8. Report: the three output files' key lines, the LATE GATE lines, both oracle summaries, contact-probe.mjs sha256
   before/after. Then write `J/build-10/B3.done`.

End your report with LESSONS (its own heading line).
