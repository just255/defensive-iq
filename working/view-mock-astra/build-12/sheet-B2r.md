# Builder sheet B2r - SHEET-12: resume B2 after the S5 rewrite (Chrome, CPU-capped)

Project: E:/dev/defensive-iq, folder J = E:/dev/defensive-iq/working/view-mock-astra. Plan: J/plan-12.md (sections
"Builders > B2" steps 4-7, "R6 removal check", "Rulings 7-10 applied during the build"). Earlier sheet: J/build-12/sheet-B2.md
(its "Shots", "The probe's oracle count", STOP and Report sections bind you too). Rulings: J/build-12/orchestrator-rulings.md
(7-10). Read J/build-10/CPU-CAP-RULE.md and R-EPERM in J/build-10/sheet-B4-r2.md first. Test rows: J/build-12/test-plan.md
(report T9-T12, T14, T15, T17 (B2 half), T18, T21, T22 by id).

B2 (builder a1b29e3b940c10a4e) built S6, S12-S14 and the strategy-cases edits, then stopped on S5
(J/build-12/B2-progress.txt). The lead then rewrote S5 (rulings 8-10) and proved it: J/build-12/s5/r2-strategy.txt
(52 PASS, 0 FAIL, `Console errors: 0`), mutants J/build-12/s5/mu-edge.txt and J/build-12/s5/mu-miss20.txt (both FAIL S5
at all four levels). You run the rest of B2. You write NO code.

## You may write ONLY
- J/shots/: adoptions under ruling 7 (sheet-B2 "Shots"); render noise restored from J/build-12/shots-before/ by copy.
- J/build-12/ (`B2r-*` logs, `B2r-progress.txt`, `B2-adopted.txt`, `B2-probe-oracle.txt`, `B2-probe-results-oval.txt`,
  `B2-r6-grep.txt`, `B2-r6.txt`, `B2-r15.txt`, moved `probe-run-*.jsonl`, `B2r-shots/`, `B2.done`).
- As copies that are put back: J/build-10/probe-results-oval.txt (TRACKED), new J/build-10/probe-run-*.jsonl (moved
  into build-12), J/.proof-8/strategy-table.txt.
Never edit index.html or any `.mjs`/`.py` file. Never commit or stage. Never restore anything with git. Never type
`python -`. Every node or Chrome run through build-10/run-capped.ps1, one at a time, its rc file deleted first;
`follow` is never run (bb-q1230). Kill only a PID you started. Tin League is read-only. Hash files by ABSOLUTE path
(a root E:/dev/defensive-iq/index.html exists and is a different file). Inside `-NodeArgs` use RELATIVE paths only (Git
Bash rewrites an absolute `C:/` or `E:/` path there).

## Steps
1. `date -u` into J/build-12/B2r-progress.txt. Check sha256 (absolute paths), else STOP:
   - J/index.html `ba018e533216227d7c10108c9fe7f6e8a147f9dc58613b8512817ad3c8cf9a3f`
   - J/shoot.mjs `732b9af4e6508aec864e7b0036afe92fbd54cfb932c6fa8cb8622de61a148456`
   - J/strategy-cases.mjs `2e216a69bef46dfce9eba760af5ac92996f1838fe9cf42731e7419f3c92be696`
   - J/build-10/probe-results-oval.txt `6107394ca2a23543a0a00329b1a6a14820a8cf2b1476a4e49c8431e2be7cb8be`
   - J/.proof-8/strategy-table.txt `9584fb7ef56cb079bf7565a04a6f24873fd071f1c4123a52a509b87863838fce`
   - `diff -r J/shots J/build-12/shots-before` is empty; `ls J/build-10/probe-run-*.jsonl` lists the same 16 names as
     J/build-12/B2-probe-runs-before.txt; `git status --short build-10` (run in J) equals
     J/build-12/B2-git-status-build10-before.txt.
2. Capped runs, one at a time, each: `rm -f build-12/B2r-<spec>.rc`, then (from J)
   `powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log build-12/B2r-<spec>.txt -Err
   build-12/B2r-<spec>.err -Rc build-12/B2r-<spec>.rc -NodeArgs "shoot.mjs <spec>" > build-12/B2r-<spec>.watch.txt 2>&1`
   with `run_in_background`, waited on the rc file in loops of at most 170 s. Order: `strategy`, `swing`, `check`,
   `look`, `owner`, `swing-rig`, then `probe` with `-NodeArgs "contact-probe.mjs youth 2 A"`. After EACH run, before the
   next: copy every `shots/*.png` it changed into `build-12/B2r-shots/` and restore that file from
   `build-12/shots-before/` (so each run starts from the same references); after `strategy` also copy
   `.proof-8/strategy-table.txt` to `build-12/B2r-strategy-table.txt` and restore it from
   `build-12/strategy-table.before.txt`. Each run: 0 `[FAIL]`, `Console errors: 0` where the spec prints it, the watch
   file's first line `capped pid <n> affinity 15 priority BelowNormal` and last `watcher done: <k> recaps; node exit
   <rc>`; R-EPERM applies to any run (B0's `check` ended rc 1 on exactly that cleanup throw, `build-12/base-check.err`). Write each run's PASS/FAIL counts beside B0's `build-12/base-<spec>.txt` (for
   `swing-rig`, B0 has none: beside `build-10/B4-swing-rig-v9.txt`).
   - `strategy` must match the lead's run: 52 PASS, 0 FAIL, and its four `[PASS] S5` lines equal those of
     `build-12/s5/r2-strategy.txt` (`diff` of the S5 lines empty). S12-S14 equal B2's lines in `build-12/B2-strategy.txt`.
3. The probe's oracle count (sheet-B2 section): from J, `python -B .proof-10/lead10_oracle.py build-10/<the new
   probe-run-*.jsonl> --check > build-12/B2-probe-oracle.txt` (Python reading one file, no node or Chrome, so no cap).
   0 disagreements (B0: `build-12/base-probe-oracle.txt`, 47 swung taps, 0 disagree), else STOP.
4. Put back the records (plan B2 step 5), each by COPY, sha256 checked against step 1: copy the new
   `build-10/probe-results-oval.txt` to `build-12/B2-probe-results-oval.txt`, then restore it from
   `build-12/probe-results-oval.before.txt`; MOVE every `build-10/probe-run-*.jsonl` not in B2-probe-runs-before.txt into
   `build-12/` (full absolute paths); `.proof-8/strategy-table.txt` already restored in step 2. `git status --short
   build-10` equals step 1.
5. Shots (ruling 7; sheet-B2 "Shots" governs): judge every file in `build-12/B2r-shots/` against B0's
   `build-12/base-shots/<file>` (per pixel, plus the result text in the spec's log against B0's log). Expected: the three
   `strategy-*` shots show a different pitch (B2r's `strategy-...` info lines give other x/y/number than
   `build-12/base-strategy.txt`'s; the lead's run had the same lines as `build-12/B2-strategy.txt`): a pitcher change,
   adopt. `swing-live-contact.png` and `swing-late.png`: adopt (bb-q1238). Any other moved shot: adopt only if the only
   difference is the pitch's landing or speed, noise is restored, anything else is a STOP. Copy each adopted capture into
   `shots/` and write `build-12/B2-adopted.txt` in sheet-B2's form, last line `bb-q1238: closed by <n> adoptions`.
6. `node build-12/r6-check.mjs b2` (capped, `-NodeArgs "build-12/r6-check.mjs b2"`) into `build-12/B2-r6.txt`: last
   line `R6: PASS`. The whole-repo report into `build-12/B2-r6-grep.txt` with plan-12's pattern (section "R6 removal
   check", one `grep -rnE` over `E:/dev/defensive-iq` with `--include` for `*.html *.mjs *.js *.py *.md *.txt`): hits
   listed by folder; any hit in J/index.html, J/pitch-check.mjs, J/shoot.mjs or J/strategy-cases.mjs is a STOP.
   `git -C E:/dev/baseball-game-tin status --short` equals `build-12/base-tin-status.txt`.
7. `build-12/B2-r15.txt`: the four `R15` lines of `B2r-swing-rig.txt` (margin per level) beside the four S14 lines of
   `B2r-strategy.txt` (min/mean/max mph per kind per level) and `build-10/B4-swing-rig-v9.txt`'s R15 lines.
8. `git status --short` of J into progress, then write `build-12/B2.done` LAST: `B2 done <date -u>: strategy
   <pass>/<rows>, specs 0 FAIL, probe 0 disagreements, shots adopted <n>, records restored <sha ok>`.

## Progress and done
Append `date -u` lines to build-12/B2r-progress.txt at each step and a `Next:` line before each capped run. Start
each capped run with `run_in_background`. Never end with a run of yours still going. B2.done is the last file written.

## STOP (report, do not pick)
- Any step-1 hash or listing differs.
- Any `[FAIL]`, a non-zero `Console errors`, an rc other than 0 not covered by R-EPERM, an oracle disagreement, a CAP
  FAIL, or a run silent for 5 minutes (kill its node PID and stop). Before stopping, put every record back (step 4).
- strategy's S5 lines differ from `build-12/s5/r2-strategy.txt`'s.
- A restored record's sha256 differs from step 1, or `git status --short build-10` differs from step 1.
- A shot moved for a reason other than the pitch's landing or speed and the per-pixel comparison against B0's capture
  does not show noise.
- A spec's counts are worse than B0's base run in any way the new pitch does not explain.
- Anything this sheet or the plan leaves open.

## Report
Each step's result; each spec's PASS/FAIL counts beside B0's and its console-error count; the S5, S6, S12-S14 lines'
match; the probe's disagreement count; the restored records' sha256; the adopted shots with what is seen; the R6 and
R15 records; `git status --short` of J; tool uses; then LESSONS.
