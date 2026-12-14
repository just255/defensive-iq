# Sheet B4 (SHEET-10): the full suite on the oval page, counts beside today's

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself). Plan: `J/plan-10.md` v2, the B3
bullet of "Builders" (this sheet). Starts after B3 (`J/build-10/B3.done` exists). You are a `builder`. Progress log
`J/build-10/B4-progress.txt` (a line with `date -u` after each step); write `J/build-10/B4.done` LAST. You are the ONLY
agent running Chrome in J. Start each `node shoot.mjs` run with `run_in_background`, wait in waits of at most 170 s
(`swing-rig` takes about 50 s when it passes; NOTES-tests), and never end with a background run of your own going.

## CPU cap (orchestrator P1, 2026-12-14; overrides step 2's plain commands)
Read `J/build-10/CPU-CAP-RULE.md` first and follow it for EVERY `node shoot.mjs <spec>` run: launch through
`build-10/run-capped.ps1` (`-Log build-10/B4-<spec>.txt -Err build-10/B4-<spec>.err -Rc build-10/B4-<spec>.rc
-NodeArgs "shoot.mjs <spec>"`, its output to `build-10/B4-<spec>.watch.txt`), never straight from Bash. Delete the
rc file before each launch. Under the cap a run takes about 2.5x as long as the times below. Check each `.watch.txt`
first and last line. Take one 30 s `lead-cpu-sample.ps1` proof during `physics` (to `build-10/B4-cpu-physics.txt`) and
report its CAP line.

## Rules
- Write ONLY: `J/build-10/B4-*` and, in step 4 only, `J/shots/` files restored from your own snapshot.
- Edit NO code. A failing spec: STOP and report the failing row and its output; do not fix.
- Headless only; never touch a visible Chrome window or resize anything; never run `chrome.exe --version`. Never
  commit, stage, `git checkout`, `git restore` or `git stash`. Never touch `anim/`, `shots-v9/`, `index-v9.html`.
  Never type `python -`; write any script as a file under `J/build-10/` and run the file.

## Steps
1. Snapshot: `cp -r J/shots J/build-10/B4-shots-before` and record each file's sha256 (`B4-shots-before.txt`).
2. Run, each to its own log, in this order: `node shoot.mjs physics > build-10/B4-physics.txt 2>&1`, then `swing`,
   `swing-rig`, `check`, `home` (logs `B4-swing.txt`, `B4-swing-rig.txt`, `B4-check.txt`, `B4-home.txt`). Each must end
   without a throw, and each log's `Console errors:` / page-error line (where the spec prints one) must show 0.
3. Counts: from `B4-physics.txt`, the CONTACT, PHYSICS, PLAY, PITCH and BACKSTOP lines. Write `B4-counts.txt`:
   | check | today (base 0ea0bd2) | now | why it moved |
   with today = PHYSICS 725, CONTACT 72, PLAY 85, PITCH 10, BACKSTOP 28, and the "why" from plan MUST-PLAN 3
   (CONTACT: -14 disc/plane/timing rows, +34 oval rows = 92; the rest should not move - if one did, STOP).
4. Shots: hash `J/shots/` again. For each file whose hash changed, compare its pixels with the snapshot copy (a small
   PIL script `build-10/B4-pxdiff.py`: changed pixel count and max channel delta). The page draws nothing new (SHEET-10
   call 7), so a change of at most 3 px at max delta 1 is SwiftShader noise (NOTES-tests): copy the snapshot file back
   and re-check its hash. Anything larger: leave it, list it in `B4-shots.txt`, and report it.
5. Report: the step 2 last lines and error counts, the counts table, the shots table, `git status --short` of J. Then
   write `J/build-10/B4.done`.

End your report with LESSONS (its own heading line).
