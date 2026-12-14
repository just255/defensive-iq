# Sheet B3-resume (SHEET-10): finish B3 after the 19:05Z machine crash

**REVISED 20:10Z (round 2, after the CPU cap ruling; supersedes steps 0-3 below):** the first resume builder's probe
was killed on the orchestrator's P1 order (CPU load). The LEAD has now run, under `build-10/CPU-CAP-RULE.md`'s capped
launcher: the full probe (`B3-probe-full.log`, rc in `B3-probe-full.rc`), the oracle on it (`B3-oracle.txt`), the
sweep (`B3-sweep-full.log`) and its oracle (`B3-oracle-sweep.txt`); their results and jsonl names are in
`B3-progress.txt`. You run NO node or Chrome command and NO oracle. Never grade `B3-probe-full.killed.log`,
`B3-probe-full.crashed.log` or any jsonl not named in `B3-progress.txt`. You do steps 4 and 5 only: read the four
files above, then sheet-B3 step 7 (`probe-compare.txt`, via `build-10/B3-compare.py`) and step 8 (report, then
`B3.done` with the line format of step 5 below, taking rc and disagree counts from those files). Also list in your
report every cell `sweep-results.txt` names as missing its target by > 0.2 in.

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself). You are a `builder`. The parent
sheet is `J/build-10/sheet-B3.md`; read it whole, its Rules hold unchanged. Steps 0-5 of it are DONE (see
`J/build-10/B3-progress.txt`): `J/contact-probe.mjs` is coded, smoke-run, gate-mutant-run and FROZEN. Do NOT edit it.
You do steps 6, 7 and 8 only. Progress log: append to `J/build-10/B3-progress.txt` (a line with `date -u` after each
step); write `J/build-10/B3.done` LAST.

Facts the lead checked at restart (19:32-19:40Z), not yours to redo:
- `sha256sum J/contact-probe.mjs` = `b9798a3f414072b8aa464748e528993f4fbdf7a9717de90e25d46e17fb5db931`, equal to
  `J/build-10/B3-probe-script.sha256`. `index.html` 20815e2c..., `shoot.mjs` d112c158..., `physics-check.mjs`
  8bcb23b0... (unchanged since B2).
- The crashed full run's log stops at "hs A pitch 24 of 25". Its "ideal: undefined" lines are taps with no swing
  (`readTap` sets `kind` only when `game.swing` exists, `contact-probe.mjs` "if (s) {"); today's pre-job
  `build-10/probe-console.log` has the same pitches undefined (youth/13u/hs pitches 2, 4, 8, 15; hs A 22). Not a defect.
- Sheet-B3 step 3's clock check: `LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL` (index.html) is 90,
  so `shown` is at most 89.5 ms and a +91 touch is sent at its own stamp after that frame; the gate mutant log
  `B3-mutant-gate.log` (+91 swung 1 FAIL, rc 1) shows it reaches the page.
- No headless Chrome or node runs against J; the crashed temp profile `.headless-7Ngz3a` was deleted by the lead.

## Write ONLY
`J/build-10/B3-*`, `J/build-10/probe-results-oval.txt`, `J/build-10/sweep-results.txt`, `J/build-10/probe-compare.txt`,
new `J/build-10/probe-run-*.jsonl` files (the probe writes them). Never edit or delete any existing
`probe-run-*.jsonl`, `probe-results.txt` or `probe-console.log`.

## Steps
0. `sha256sum J/contact-probe.mjs` must print the sha above; if not, STOP. Copy the crashed log:
   `cp J/build-10/B3-probe-full.log J/build-10/B3-probe-full.crashed.log` (keep it; the rerun overwrites the original).
   Note the newest `probe-run-*.jsonl` name now (`ls -t J/build-10/probe-run-*.jsonl | head -1`): the crashed run's
   partial file is `probe-run-2026-12-14T18-42-21-350Z.jsonl`; the oracle must NEVER be run on it.
1. In J, with `run_in_background`: `node contact-probe.mjs youth,13u,hs,mlb 25 A,B > build-10/B3-probe-full.log 2>&1;
   echo $? > build-10/B3-probe-full.rc`. It takes about 40 minutes. Wait in wait calls of at most 170 s each (an
   until-loop on `build-10/B3-probe-full.rc`, start time taken inside the call, Bash `timeout` 180000). Rc must be 0
   and the log must hold both LATE GATE lines with PASS. Its new jsonl is the newest `probe-run-*.jsonl` created after
   step 0 (check its name is not the crashed one).
2. `python -B .proof-10/lead10_oracle.py build-10/<the new jsonl> --check > build-10/B3-oracle.txt 2>&1` (run from J):
   must print `0 disagree`.
3. Sweep, with `run_in_background`: `node contact-probe.mjs youth,13u,hs,mlb 10 A sweep > build-10/B3-sweep-full.log
   2>&1; echo $? > build-10/B3-sweep-full.rc` (camera A, 4 levels x 10 = 40 a cell, plan "Location sweep"). Rc 0.
   Then the oracle `--check` on the sweep's new jsonl -> `build-10/B3-oracle-sweep.txt`, `0 disagree`. List every cell
   `sweep-results.txt` names as missing its target by > 0.2 in.
4. Sheet-B3 step 7: write `build-10/probe-compare.txt`. If it needs a script, write it as `build-10/B3-compare.py`
   (an earlier draft by the crashed builder exists there: read it, reuse it if it does the job, else edit it) and run
   it with `python -B`.
5. Sheet-B3 step 8: the report, then `J/build-10/B3.done` with one line: `B3 done <date -u>: probe rc <n>, oracle
   <n> disagree, sweep rc <n>, sweep oracle <n> disagree`.

Two failures of one check, or a result the plan (`J/plan-10.md` sections "Predicted probe" and "Location sweep")
does not predict and you cannot explain from the code: STOP and report. Never end your turn with a background run of
your own still going. Never type `python -`. Headless only; never resize or touch any visible window.

End your report with LESSONS (its own heading line).
