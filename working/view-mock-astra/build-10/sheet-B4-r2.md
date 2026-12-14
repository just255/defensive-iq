# Sheet B4 round 2 (SHEET-10): finish the suites, and settle the 9 changed swing shots

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself). You are a `builder`. Read
`J/build-10/sheet-B4.md` (its Rules hold, except as changed here), `J/build-10/CPU-CAP-RULE.md` (every `node shoot.mjs`
run goes through `build-10/run-capped.ps1`; delete the rc file before each launch), and `J/build-10/B4-progress.txt`
(round 1: physics rc 0, swing rc 0, swing-rig rc 1, then STOP). Append to `B4-progress.txt` after each step with
`date -u`; write `J/build-10/B4.done` LAST. You are the only agent running Chrome in J. Wait in wait calls of at most
170 s; never end with a background run of your own going; if a log stops growing for 5 minutes, kill its node by the
`capped pid` (`taskkill //PID <n> //T //F`) and STOP.

Write ONLY `J/build-10/B4-*` (new names below) and, in step 6 only, `J/shots/` files copied back from
`J/build-10/B4-shots-before/`. Edit no code. Never commit, stage, `git checkout/restore/stash`. Never type `python -`.

## Lead rulings for this round
- **R-EPERM:** a `shoot.mjs` run whose only fault is the profile cleanup throw (stderr holds exactly one error,
  `EPERM ... .headless-...` `at ... shoot.mjs:2026`), whose stdout ends `Console errors: 0` and holds no `[FAIL]` line,
  counts as PASS with the note "cleanup EPERM under the CPU cap". Delete the leftover `J/.headless-*` folder it names
  (full absolute path, only after `tasklist` shows no chrome.exe with that profile: use the CIM query in
  `run-capped.ps1`'s `Get-RunPids` idea or `powershell Get-CimInstance Win32_Process`). Any other error: STOP.
- **R-SHOTS:** round 1 changed 9 `shots/swing-*.png` far above the noise rule (`B4-shots.txt`). Visually the
  swing-hold pair is identical (lead looked). Steps 1-4 measure whether this is launch/cap noise or the code.

## Steps
1. `cp -r J/shots J/build-10/B4-shots-run1` (round 1's outputs) and record sha256s (`B4-shots-run1.txt`).
2. Second launch on the NEW page: `swing` (logs `B4-swing-2.*`) then `swing-rig` (`B4-swing-rig-2.*`). Then pxdiff
   (`build-10/B4-pxdiff.py`, reuse it) the 9 swing shots: now against `B4-shots-run1/` -> `B4-shots-run2-vs-run1.txt`.
3. Base-page control under the same cap: copy `J/shots` to `J/build-10/B4-shots-run2` first. Then run `swing` and
   `swing-rig` with the base page: `PAGE=index-v9.html powershell -NoProfile -ExecutionPolicy Bypass -File
   build-10/run-capped.ps1 ... -NodeArgs "shoot.mjs swing"` (logs `B4-swing-v9.*`, `B4-swing-rig-v9.*`; the `PAGE`
   env var reaches node, `shoot.mjs` line `const PAGE_FILE=process.env.PAGE||'index.html';`). Check each log's first
   lines name index-v9.html if it prints the page; if it cannot be told, say so. If a v9 run fails (today's
   `shoot.mjs` may read names the old page lacks), record its error and go on - no STOP; its shots are "undecided"
   in step 4 and keep round 1's version in step 6 (sheet-B4 step 4: "Anything larger: leave it"). pxdiff the 9 swing shots against
   `B4-shots-before/` (the committed ones) -> `B4-shots-v9-vs-committed.txt`.
4. Write `B4-shots-verdict.txt`: per shot, px/max delta for run1-vs-committed (round 1, `B4-shots.txt`),
   run2-vs-run1, v9-vs-committed. Verdict rule: if v9-vs-committed changes are of the same order as run1-vs-committed
   for a shot (base page under the cap also moves it), that shot is "cap/launch noise"; if v9-vs-committed is within the
   noise rule (<= 3 px, delta <= 1) while run1-vs-committed is not, that shot is "moved by the new page".
5. `check` (`B4-check.*`), then `home` (`B4-home.*`), both on the new page (no PAGE env).
6. Restore: copy every `J/shots/` file back from `J/build-10/B4-shots-before/` EXCEPT the shots step 4 calls "moved by
   the new page" - those are set to round 1's version from `B4-shots-run1/` (the new page's render) and listed. Then
   hash `J/shots/` and confirm each file equals its intended source (`B4-shots-final.txt`).
7. Report: each run's rc, stderr note, last line, console errors; the R-EPERM notes; the step 4 table and verdicts;
   `git status --short` of J; tool uses. Then `B4.done` with one line: `B4 done <date -u>: physics/swing/swing-rig/
   check/home <rc each>, counts CONTACT 92 others unmoved, shots <n> restored <m> kept-new`.

End your report with LESSONS (its own heading line).
