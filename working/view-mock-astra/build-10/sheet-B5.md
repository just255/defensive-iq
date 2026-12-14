# Sheet B5 (SHEET-10 final review 1 fix round): one frame conversion, O14 rows, a named constant, a comment

Folder J = `E:/dev/defensive-iq/working/view-mock-astra/` (J is that folder itself; run every command from J). You are
a `builder`. Progress log `J/build-10/B5-progress.txt` (one line with `date -u` after each step). Write
`J/build-10/B5.done` LAST, the moment the last check is in. You are the ONLY agent running Chrome in J while you run.
Start each capped run with `run_in_background` and wait on its rc file in waits of at most 170 s (pass the Bash
`timeout` above the loop's bound). Never end with a background run of your own still going.

## What and why
SHEET-10's final review 1 (FAIL) found the pitch-frame conversion written again outside its home (`pitchXY`,
`plateTarget` in `J/index.html`) in `contact-probe.mjs` `sweepPitch` and in `shoot.mjs` testRules (`mid13`), and asked
for two `timing_miss` rows (O14A, O14D), a name for `8.5 / U.M_TO_IN` in `physics-check.mjs`, and a stale sentence
out of the `Swing` TYPES comment in `index.html`. The lead also routed the sweep report's third copy of the conversion
(`contact-probe.mjs`, the `realized` line `[x / hw, ((bottom + top) - 2 * y) / (top - bottom)]`) through the page's
`pitchXY` (a new `crossingXY` field each tap records). Every edit is in the lead's tested patch
`J/build-10/lead-b5-patch.py`; you apply it, you do not retype it.

## Rules
- Write ONLY: `J/index.html`, `J/shoot.mjs`, `J/physics-check.mjs`, `J/contact-probe.mjs` (each ONLY through the
  patch script), `J/build-10/B5*` files and folders, `J/build-10/mutants/M15a/`, `J/build-10/mutants/M15b/`, and
  `J/shots/` only to restore it in step 7.
- CPU cap (binding, `J/build-10/CPU-CAP-RULE.md`; read it first): every command that starts headless Chrome
  (`node shoot.mjs <spec>`, `node contact-probe.mjs ...`) runs through `build-10/run-capped.ps1`, ONE at a time, the rc
  file deleted before each launch. `node physics-check.mjs` needs no cap. Never touch or resize a visible Chrome
  window; never run `chrome.exe --version`.
- Never commit, stage, `git checkout`, `git restore` or `git stash`. Never type `python -`. Never edit `.proof-10/`,
  `anim/`, or any earlier `build-10/` file. Kill only a process you started, by PID.
- A hash or an expected line that does not match, a check that fails twice: STOP and report what printed.
- **R-EPERM** (the lead's standing ruling from `build-10/sheet-B4-r2.md`, added to this sheet after B5 run 1 stopped
  on it): a capped run whose only fault is the profile cleanup throw - its `.err` holds exactly one error,
  `EPERM ... .headless-...` at `shoot.mjs:2026` (`shoot.mjs` runs) or at `contact-probe.mjs:415` (`rmSync(dir, ...)`
  of the probe), its stdout ends `Console errors: 0` (shoot) or shows `Page exceptions: 0` (probe), and it holds no
  `[FAIL]` line - counts as PASS with the note "cleanup EPERM under the CPU cap", even with rc 1. Then delete the
  leftover `J/.headless-*` folder it names (full absolute path), only after no chrome.exe names that profile. Any
  other error: STOP.
- **Run 1 record (lead, 22:22Z):** B5 run 1 did steps 0-3 (all PASS, files in place) and two step-4 `check` runs
  (`B5-check-1.*`, `B5-check.*`): each rc 1 from cleanup EPERM only, `Rules & geometry` all ok, `Console errors: 0`,
  0 `[FAIL]`. Under R-EPERM step 4 is PASS. A resumed builder starts at step 5 and does NOT redo steps 0-4
  (`build-10/B5-shots-before/` is already the snapshot to restore from).

## Steps
0. Read `CPU-CAP-RULE.md`. Check that no headless Chrome runs (`tasklist //FI "IMAGENAME eq chrome.exe" //V` - a
   visible owner Chrome is fine; a command line naming `.headless-` is not: STOP). sha256 before the patch must be:
   `index.html` 20815e2c33357e35..., `shoot.mjs` d112c1584cade762..., `physics-check.mjs` 8bcb23b0ebbb90a0...,
   `contact-probe.mjs` b9798a3f414072b8...; `shots/swing-miss.png` 0fcfe9ad5ab2d302.... Write all `shots/` hashes to
   `build-10/B5-shots-before.txt` and copy the folder to `build-10/B5-shots-before/`.
1. `python -B build-10/lead-b5-patch.py .` must print `PATCH APPLIED` and these sha256 (the lead's rehearsal in
   `build-10/lead-b5-proto/`):
   - `physics-check.mjs` 1d423be84d00e20b825b6cae2b69fbee53dc733a40cbe8c146125c8e71c90187
   - `shoot.mjs` 7f963d5b5cd64f21c8cddcf87b101128a279d32dbf01bc2235275da448e738f0
   - `contact-probe.mjs` 28cb788b478f2e8084b2cf568f645af134a3b3a7841e883d3df4f27bbf01e3fe
   - `index.html` a93b960aaf20e4fb0563b56857758165df44c692fc5358ca090dffd886e98154
   Then `node --check` on `shoot.mjs`, `contact-probe.mjs`, `physics-check.mjs`; count CR bytes in all four (0 each).
   Write `sha256sum contact-probe.mjs > build-10/B5-probe-script.sha256` (the frozen probe for steps 5-6).
2. `node physics-check.mjs > build-10/B5-physics.txt 2>&1`, rc 0, with the lines `contact oval: 36/36 passed`,
   `CONTACT: 94/94 passed`, `PHYSICS: PASS 725/725`, and the two precondition lines `O14A precondition: ... true` and
   `O14D precondition: ... true`.
3. Mutants (node only; the row id is the test-plan unit for this round). For each: `mkdir build-10/mutants/<id>`, copy
   the patched `index.html` there, make the ONE exact-text change in the copy (the old text occurs once at the line
   `out.timing_miss = HitOval.read(oval, aimed, ball).hit;`; check with `grep -c`), run
   `node physics-check.mjs build-10/mutants/<id>/index.html > build-10/B5-mut-<id>.txt 2>&1`.
   | id | row | new text of that line | KILLED only by a line containing |
   |---|---|---|---|
   | M15a | O14A | `out.timing_miss = HitOval.read(oval, swing.aim, ball).hit;` (the zero-delta read skips the clamp) | `FAIL O14A` |
   | M15b | O14D | `out.timing_miss = !read.hit && HitOval.read(oval, aimed, ball).hit;` | `FAIL O14D` |
   The lead's rehearsal: each mutant gives `CONTACT: 93/94 passed`, its one FAIL line being its own row. Write
   `build-10/B5-mutants.txt` (id, killed yes/no, the FAIL line). Check `J/index.html` still has the step 1 sha256.
4. Capped `check`: `rm -f build-10/B5-check.rc`, then
   `powershell -NoProfile -ExecutionPolicy Bypass -File build-10/run-capped.ps1 -Log build-10/B5-check.txt -Err build-10/B5-check.err -Rc build-10/B5-check.rc -NodeArgs "shoot.mjs check" > build-10/B5-check.watch.txt 2>&1`.
   Must: rc 0, `Rules & geometry` printed with no throw, last line `Console errors: 0`, `.err` empty or warnings only
   (quote it), `.watch.txt` first line `capped pid ... affinity 15 priority BelowNormal` and last line `watcher done:
   ... node exit 0`. Row `Slow clock` (the `mid13` line) must pass.
5. Capped `swing` the same way (`-NodeArgs "shoot.mjs swing"`, files `build-10/B5-swing.*`): rc 0, `Console errors:
   0`, 0 `[FAIL]`. Copy the 9 `shots/swing-*.png` it wrote to `build-10/B5-shots-swing/` (evidence only).
6. Capped smoke probe (`-NodeArgs "contact-probe.mjs youth 2 A"`, files `build-10/B5-smoke-probe.*`), then capped smoke
   sweep (`-NodeArgs "contact-probe.mjs youth 2 A sweep"`, files `build-10/B5-smoke-sweep.*`). Each rc 0, `Page
   exceptions: 0`; note each run's `Raw taps:` jsonl path. Check `contact-probe.mjs` still matches
   `build-10/B5-probe-script.sha256` after both.
   - Oracle: `python -B .proof-10/lead10_oracle.py <probe jsonl> --check > build-10/B5-oracle.txt 2>&1` and the same on
     the sweep jsonl -> `build-10/B5-oracle-sweep.txt`; each `per-tap check: ... 0 disagree with the oracle`.
   - Outcomes against the pre-fix capped smoke runs:
     `python -B build-10/lead-cap-compare.py build-10/probe-run-2026-12-14T20-04-32-761Z.jsonl <new probe jsonl> > build-10/B5-compare-probe.txt`
     and `... build-10/probe-run-2026-12-14T20-05-37-695Z.jsonl <new sweep jsonl> > build-10/B5-compare-sweep.txt`;
     each prints `... 0 outcome differences ...`.
   - Sweep table unchanged: the cell lines (`grep -E "^(zone|off|below|above) "`) of `build-10/lead-cap-smoke-sweep.log`
     and of `build-10/B5-smoke-sweep.txt` must be identical (`diff` rc 0; save the diff output to
     `build-10/B5-sweep-cells.diff`, empty), and its `Cells whose realized crossing misses its target by > 0.2 in:` line
     must end `none`.
7. Restore `shots/` from `build-10/B5-shots-before/` (copy every file back), write `build-10/B5-shots-after.txt`, and
   `diff build-10/B5-shots-before.txt build-10/B5-shots-after.txt` rc 0 (so `shots/swing-miss.png` is still
   0fcfe9ad...). No `.headless-*` folder left in J; no headless Chrome running.
8. Write `build-10/B5.done` (date -u, the four sha256, CONTACT/PHYSICS, mutant results, each run's rc), then report:
   every step's key line, the four hashes, the mutant table, both oracle and both compare lines, and anything that
   surprised you.
