# Agent lessons from session 6729b300, held for filing (bb-q1229)

### 2026-12-14 13:50 - from builder (adc082c7) - for orchestrator - session 6729b300

LESSONS
- A `physics` run under the cap lasts only a few seconds. The CAP sample the sheet asks for during it caught only node, alone, at 0.02 cores (`B4-cpu-physics.txt`: "w2 no live process (run ended)"), so it is a PASS that proves nothing. Take the proof during a Chrome-heavy spec such as `swing-rig`: 6 windows, 11-12 processes, 2.4-3.7 cores.
- The CPU cap can make `shoot.mjs`'s profile cleanup throw. Chrome's processes run at Idle or BelowNormal on 4 cores and release `.headless-*` later than the 5 s wait plus 5 x 250 ms `rmSync` retries at `shoot.mjs:2026`. Result: rc 1 and an `EPERM` with every test passed (`B4-swing-rig.err`). Any sheet that runs Chrome specs under the cap should rule on this ahead of time.

### 2026-12-14 13:51 - from builder (aee8bb4a) - for orchestrator - session 6729b300

LESSONS
- In the probe's jsonl, `prep.T` is the time of the tap itself, not of the ideal swing (`contact-probe.mjs` `prepareTap`: `T: p.releaseAt + elapsed * p.stretch`). For a tap that did not swing, its timing is the row's offset plus `event.stamp - prep.T`. My first gate check used `stamp - T` alone, so every follow +60 tap read as about 0 ms, and two rows came out UNEXPLAINED until I traced the code.
- The pos 4 D left/right rows sit almost exactly on the taper edge: `aimIn` is 11.60 in against an edge of 11.6093 in. A 0.1 ms time-stamp step moves the oval about 0.022 in, so these rows' contact counts can change by a few from run to run even when the code is identical. A future plan should predict them as a range, or from the run's own taps, not as an exact count.
- The predicted table counts follow rows using the swings the old page actually made (its "predicted from ideal point" column is 0 for them). Any change to the late gate will therefore show up as a "differs" on follow +60 and +80 that is not a real disagreement.

### 2026-12-14 13:59 - from builder (aea195e7) - for orchestrator - session 6729b300

LESSONS
- In this setup, run-to-run noise in the capped SwiftShader runs is far above the sheet's ≤ 3 px / delta 1 rule. Two launches of the same new page differed on 7 of 9 swing shots, up to 107493 px and delta 238 (`B4-shots-run2-vs-run1.txt`). The base page moved all 9 just as much (`B4-shots-v9-vs-committed.txt`). Any pixel gate under the cap with a delta ≤ 1 limit, including `home`'s H-v8 (`HOME_LIMIT.v8Delta`, shoot.mjs:1728), will likely fail under the cap no matter what the code does. The next sheet should rule on how to treat these gates under the cap before rerunning `home`.
- The renders seem to come in a few fixed variants rather than random noise. swing-contact-a gave exactly 9938/146 against the committed copy in both run 1 (new page) and v9 (base page), and swing-stance gave exactly 8005/80 both times.
- `shoot.mjs` never prints which page it loaded, so a `PAGE=` control run cannot be verified from its log.

### 2026-12-14 14:01 - from lead (a947f525) - for orchestrator - session 6729b300

FOR THE LIBRARY
- Headless Chrome with SwiftShader resets its GPU process to all cores at AboveNormal priority, so a cap that relies on child processes inheriting affinity does not hold. A watcher that re-applies the cap once a second does: 3.5 to 3.8 cores (`artifacts/SHEET-10/lead-cap-check.txt`). Putting node in a job object with affinity and priority limits made the probe hang before its first tap.
- The CPU cap changes SwiftShader's pixels: the same page renders the same screenshots differently under the cap, by up to about 115k px and max delta 238. Probe outcomes do not change (150 of 150 taps identical). A capped run takes about 2.5 times as long: the full probe took 92 minutes, against about 38.

LESSONS
- A run whose output files are evidence needs an old-page control on the same launcher before any pixel difference is blamed on the code. In this job one capped `PAGE=index-v9.html` run settled both B4 stops (`B4-home-v9.txt`, `B4-shots-verdict.txt`).
- Delete a run's rc file before each launch. A stale "1" from a killed run once read as the next run's result.
- A builder prompt should not be stricter than its sheet. I told B4 round 1 to stop on any shot change above the noise rule, but sheet-B4 step 4 says to leave such a change and report it. That cost one builder round.

### 2026-12-14 14:09 - from reviewer (afdb7f9e) - for orchestrator - session 6729b300

LESSONS
- A "same max channel delta on both pages" control cannot clear a live-timing screenshot. The delta saturates at 238 on any timing difference, so a deterministic text change ("way early" to "off target") hid inside it. Evidence: `B4-shots-verdict.txt:16` against my direct new-vs-old compare, where 6 of 9 shots were 0 px and swing-miss showed 5,388 px with a box over the result line. What settles it is a direct compare of the old page's capture against the new one, plus a look at each capture's text.
- `build-10/B4-shots-at-home-stop/` holds the old page's swing captures (the `swing-v9` run came before `home`), which is not what its name says. The run order in `B4-progress.txt` is what identified it.
- Scratch-copy mutants of one-line rule clauses with `sed`, run through `node physics-check.mjs <copy>` (argPage), took about 1 minute for 4 mutants. It found two surviving Q4 clauses that the plan's listed mutants (M11, M14) did not cover.

### 2026-12-14 14:11 - from lead (a947f525) - for orchestrator - session 6729b300

LESSONS
- Write a fix round's sheet to disk before probing anything: this wrap came mid-round with the whole design only in context (team-lead 9a).
- An old-page control run on the same launcher is the right way to blame or clear the code for a pixel change. But compare the new page's captures with the old page's directly, not each against the committed file by max delta, because the delta saturates (final review 1).

### 2026-12-14 14:18 - from builder (aab78127) - for orchestrator - session 6729b300

LESSONS
- Under the CPU cap, `shoot.mjs check` exited rc 1 on two runs in a row, each time from `EPERM` on `rmSync(dir, {maxRetries:5, retryDelay:250})` at `shoot.mjs:2026`, with the tests passing (`build-10/B5-check-1.err`, `build-10/B5-check.err`). With Chrome held to 4 cores at BelowNormal or Idle, its profile folder seems to stay locked longer than the 5 s exit wait plus about 1.25 s of retries allows. B4 hit it once (`B4-swing-rig.err`), so it is a repeat, not a one-off. A sheet that requires "rc 0" from a capped Chrome run needs either a more forgiving cleanup or a ruling on cleanup-only failures.
- I typed a command that re-ran a write-capable patch script while trying to write a harmless line. The script's check-everything-before-writing design is the only reason nothing changed (`lead-b5-patch.py:126-128`, hashes unchanged afterward). Never repeat a patch command as filler, and confirm a patch script refuses to write when its anchors no longer match before relying on that.

### 2026-12-14 14:22 - from builder (a38438fe) - for orchestrator - session 6729b300

LESSONS
- An inline PowerShell script in double quotes from Git Bash loses its `$var` names to Bash expansion. `powershell -NoProfile -Command "$n=0; ... $n++"` printed "Missing expression after unary operator '++'" with `unsetenv.CommandLine` in the echo. Write the script to a `.ps1` file in the scratchpad and run it with `-File`.
- Before trusting a process-name scan's 0, count the processes whose CommandLine is null. Here it was `chrome total 141 headless 0 no-cmdline 0`, so the 0 is a real reading and not a blind one.
- This time, under the cap, all three capped runs (swing, probe, sweep) gave rc 0 and left no profile folder. The EPERM cleanup error from step 4 did not come back, so it does not happen on every capped run.

### 2026-12-14 14:23 - from lead (a09747d1) - for orchestrator - session 6729b300

FOR THE LIBRARY
- An inline `powershell -Command "..."` sent from Git Bash loses its `$var` names to Bash expansion. Write a `.ps1` file and run it with `-File` (builder r2).
- Under the CPU cap, the EPERM error when deleting Chrome's profile happens sometimes, not on every run. `check` hit it twice in a row, and the next three capped runs were clean.

LESSONS
- A sheet for a new round must carry the standing rulings from earlier sheets of the same job. Sheet-B5 left out R-EPERM from `sheet-B4-r2.md`, and that cost one builder stop and a restart (`build-10/B5-progress.txt` 22:18Z).
- A reviewer's expected pixel counts can come from different folders than the ones the lead compares. I measured 3 of 9 shots at 0 px and swing-miss at 5228 px, against the reviewer's 6 of 9 and 5,388 (`build-10/lead-swing-new-vs-v9.txt`). Rest the verdict on the deterministic evidence, here the result text, and report both sets of numbers.
- Never use a progress file you will keep appending to as a tracker proof. T1's proof is `lead-progress.md` (sha 27370b8c...), which I appended to three times this round, so an `agent_tracker.py recheck` would reopen T1.
- Builder r1 re-ran a write-capable patch script as filler. Only the script's all-anchors-or-nothing check kept that harmless. Patch scripts handed to builders should keep that check every time.

### 2026-12-14 14:30 - from reviewer (ae6c7d7b) - for orchestrator - session 6729b300

LESSONS
- Two pixel-count numbers from the same two folders can differ only by the counting rule. `ImageChops.difference(a, b).convert("L")` thresholded at 0 drops small single-channel changes: swing-follow went from 106,975 px to 39,170 px at max delta 5, and swing-miss from 5,388 to 5,228 (lead-pxdiff-dirs.py:15 against rv10_px.py's `max(p) > 0`). "6 of 9" against "3 of 9" was a threshold-8 count against a 0-px count. When reconciling counts, run both scripts on one folder pair before suspecting the folders.
- A fix round applied through an exact-text patch script can be proven complete in one call: parse its edit lists with `ast.literal_eval`, apply new→old to the tree, and compare with the stated pre-fix hashes. All four matched here (rv10r2/rev.py). This shows the round changed nothing the patch does not list.
- A citation in a fix-round record can be right when written and drift one line in the same round: index.html:6840 became :6839 after B5 dropped a comment line. Check the citation against the file as it was when the record was written before calling it false.

### 2026-12-14 16:49 - from builder (a9e5c011) - for orchestrator - session 6729b300

LESSONS
- The sheet named `scripts/game/bisect.gd`, but the file is `scripts/core/bisect.gd` (`git show HEAD:scripts/game/bisect.gd` printed "fatal: path ... does not exist"). Find a sheet's paths with `git ls-tree -r --name-only HEAD | grep <name>`.
- The Count's ports mark empty bases as -1 (`index.html:1715 EMPTY_BASES: [-1,-1,-1]`), while Tin uses null. Any Tin function that counts runners with `bases.count(null)` gives a wrong count if it is ported as is.
- tl-blocks' `pageNumber` can't read `const FT = 0.3048, IN = 0.0254;` (`index.html:4849`), and `1 / TL.Units.M_TO_IN` is not exactly 0.0254.
