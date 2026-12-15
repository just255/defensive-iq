# Builder sheet B0 - SHEET-12: base run of every check on the UNCHANGED page (Chrome, CPU-capped)

Project: E:/dev/defensive-iq, folder J = E:/dev/defensive-iq/working/view-mock-astra. Plan: J/plan-12.md v2b, sections
"Base run" and "Builders > B0" are your orders. Test row: J/build-12/test-plan.md T0. Read J/build-10/CPU-CAP-RULE.md
and R-EPERM in J/build-10/sheet-B4-r2.md first. You change NO code.

## You may write ONLY
- J/build-12/ (`B0-progress.txt`, `base-*` (incl. `base-measure-parity.txt`, `base-tin-status.txt`), `base-shots/`, `shots-before/`, `*.before.txt`, `probe-runs-before.txt`,
  moved `probe-run-*.jsonl`, `B0.done`).
- As copies that are put back (plan B0 step 4): J/shots/, J/build-10/probe-results-oval.txt (TRACKED),
  J/.proof-8/strategy-table.txt; new J/build-10/probe-run-*.jsonl are moved into J/build-12/.
Never edit index.html or any .mjs. Never commit, stage, or restore with git. Never type `python -`. Every Chrome run
through build-10/run-capped.ps1, one at a time, rc file deleted first; `follow` is never run (bb-q1230). Kill only a
PID you started.

## Progress and done
Append `date -u` lines to J/build-12/B0-progress.txt at each step and a `Next:` line before each capped run. Start each
capped run with `run_in_background` and wait on its rc file in loops of at most 170 s. Never end with a run going.
Write J/build-12/B0.done LAST in the plan's step-5 form.

## STOP (report, do not pick)
- index.html's sha256 is not de56f69e0b3db25e231874b52de3249dab7381a99ebb46e8d58821ea9e5aacb4.
- Any base `[FAIL]`, `Console errors` > 0, non-zero rc, oracle disagreement, a CAP FAIL, a run silent for 5 minutes
  (kill its node PID), or a shot the unchanged page no longer reproduces: finish the remaining runs, put every record
  back (step 4), write B0.done with the failures listed, and report - do not fix anything.
- A restored record's sha256 differs from step 1, or `git status --short shots build-10` differs from step 1.

## Report
Each check's pass/rows, FAIL ids, console errors, rc; the probe's disagreement count; the moved-shot list; the
restored records' sha256; `git status --short` of J; tool uses; then LESSONS.
