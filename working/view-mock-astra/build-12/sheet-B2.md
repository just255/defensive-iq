# Builder sheet B2 - SHEET-12: the browser proof of the new throw (Chrome, CPU-capped)

Project: E:/dev/defensive-iq, folder J = E:/dev/defensive-iq/working/view-mock-astra. Plan: J/plan-12.md v2b (its
sections MUST-PLAN 3, "R6 removal check" and "Builders > B2" are your orders). Sheet: J/SHEET-12.md. Starts only after
B1's J/build-12/B1.done exists and the lead has checked it. Test rows: J/build-12/test-plan.md (report T9-T12, T14,
T15, T17 (B2 half), T18, T21 by id). Read J/build-10/CPU-CAP-RULE.md and R-EPERM in J/build-10/sheet-B4-r2.md first.

## You may write ONLY
- J/shoot.mjs: the `strategy` spec only (the `strategyCases` line that reads `missIn`/`missTol`, S6, new S12-S14).
- J/strategy-cases.mjs: the deletions, additions and header (:1-4) rewrite of the plan's B2 step 2.
- J/shots/: new references for shots that moved because the pitch lands elsewhere or flies at a new speed.
- J/build-12/ (records, `shots-before/`, logs `B2-<spec>.*`).
- As copies that are put back (plan B2 step 5): J/build-10/probe-results-oval.txt (TRACKED), new
  J/build-10/probe-run-*.jsonl (moved into build-12), J/.proof-8/strategy-table.txt.
Never touch index.html, pitch-check.mjs, pitcher-check.mjs, leverage-slice.mjs, tl-blocks.mjs, artifacts/. Never
commit or stage. Never restore anything with git. Never type `python -`. Every Chrome run through
build-10/run-capped.ps1, one at a time, rc file deleted first; `follow` is never run. Kill only a PID you started.
Tin League is read-only (`git show` only).

## Shots (orchestrator ruling 7, J/build-12/orchestrator-rulings.md; overrides plan B2 step 6 where they differ)
- Judge EVERY shot B2's runs write against B0's capture of the unchanged page, `J/build-12/base-shots/<file>`, never
  against the committed `shots/` reference (per pixel, plus the result text in the spec's log).
- render noise (the five B0 called noise: look-first, look-third, strategy-0-2-waste, strategy-1-2-expand,
  strategy-3-0-attack, and anything else that is only scattered anti-aliasing/single pixels with the same content):
  restore from `J/build-12/shots-before/` by copy.
- At the end, ADOPT your own capture into `shots/` for `swing-live-contact.png` and `swing-late.png` (open-list item
  bb-q1238), and for any other shot whose only difference from B0's capture is the pitcher change (the pitch's
  landing or speed). Anything else that moved is a STOP.
- Record every adoption in `J/build-12/B2-adopted.txt`: file, the committed reference's result text, B0's result text,
  B2's result text, and what is SEEN; last line `bb-q1238: closed by <n> adoptions` (n counts the two swing shots).

## The probe's oracle count (lead, after B0)
`contact-probe.mjs` prints no oracle count. Before moving its new tap log out of build-10 (plan step 5), run
`python -B .proof-10/lead10_oracle.py build-10/<its probe-run-*.jsonl> --check > build-12/B2-probe-oracle.txt`
(SHEET-10's checker, `build-10/sheet-B3.md:48`; B0 ran the same: `build-12/base-probe-oracle.txt`, 47 swung taps,
0 disagree). Its disagreement count is the one plan step 4 asks for.

## Progress and done
Append `date -u` lines to J/build-12/B2-progress.txt at each step and a `Next:` line before each capped run. Start each
capped run with `run_in_background` and wait on its rc file in loops of at most 170 s. Never end with a run going.
Write J/build-12/B2.done LAST: `B2 done <date -u>: strategy <pass>/<rows>, specs 0 FAIL, probe 0 disagreements,
shots moved <n>, records restored <sha ok>`.

## STOP (report, do not pick)
- B1.done missing, or index.html's sha256 differs from the one B1.done's report gives.
- S12's tallies differ from PITCHER_LI1, or S13's from PITCHER_PAGE_LI.
- Any `[FAIL]`, a non-zero `Console errors`, an oracle disagreement, a CAP FAIL, or a run silent for 5 minutes (kill
  its node PID and stop).
- A restored record's sha256 differs from step 1, or `git status --short build-10` differs from step 1.
- A shot moved for a reason other than the pitch's landing or speed and the direct comparison against B0's
  J/build-12/base-shots/ capture does not show noise.
- A spec's counts are worse than B0's base run of the same spec in any way the new pitch does not explain.
- Anything the plan leaves open.

## Report
Each step's result; S6, S12-S14 detail lines; each spec's last lines and console-error count; the probe's
disagreement count; the restored records' sha256; the moved-shots list with what is seen; the R6 grep and R15/S14
records; `git status --short` of J; tool uses; then LESSONS.
