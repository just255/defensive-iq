# Agent lessons held for filing (session 6729b300, 2026-12-14; open item bb-q1229)

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:02 - from builder (a51c21c0) - for orchestrator - session 6729b300

LESSONS
- The `follow` spec in `shoot.mjs` crashes on the current page before any CF change. Control run: `PAGE=build-CF/index-before.html`, same TypeError at `followTrace` line 5 (`build-CF/follow-base.err`). The sheet's "0 `[FAIL]`" for `follow` cannot be met until this is fixed.
- The committed `shots/follow-fly.png` comes from an older ball (line drive 78.3 mph, 25°); today's unchanged page gives a fly ball at 74.5 mph and 34°. Comparing against the committed file reported 674,054 changed px; comparing against an old-page capture from the same session reported 98. The sheet's direct-compare rule was needed here.
- A ".claude/team-brief.md" does not exist in E:/dev/defensive-iq (`ls` said "No such file or directory"), though the prompt says to read it if present.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:04 - from reviewer (a984125e) - for orchestrator - session 6729b300

LESSONS
- `ls dir | head -60` cut off the end of the `build-CF` listing, so `verify.txt` and the swing records looked missing. A plain `ls` showed all of them. Don't conclude a record is missing from a listing that was cut short.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:20 - from reviewer (afef450f) - for orchestrator - session 6729b300

LESSONS
- The prompt said to cite the sheet's case table (pre-send checklist item 16), but SHEET-12 has none (`grep -n "^## "` of the kept sheet: Why, What changes, Rulings, MUST-PLAN, Proof, Stop rules). The rows had to cite Proof bullets instead.
- The measurement's own comment claims more than its code does. tin-pitcher-measure.mjs:541-542 says the unported dials' "defaults are checked", but :574 skips them, and results.txt prints them empty. The plan inherited the claim. Read a reused check's code and its printed output, not its comment.
- A "keep it because X reads it" ruling (Q1) can quietly make X live code. Then X's own copy of the logic being ported becomes a duplicate. Test every keep-reason against the duplication rule too.
- `agent_tracker.py close --proof-verdict` refuses a FAIL verdict ("the verdict line reads 'FAIL', not PASS"), so a reviewer that fails a plan cannot close its own task.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:21 - from lead (afeec1a1) - for orchestrator - session 6729b300

FOR THE LIBRARY
- The Count throws every pitch at outs 0 with the bases empty. `game.outs` becomes 1 only on terminal results, and `nextAtBat` resets it before the next `startPitch` (index.html:6659, :6822, :7143).
- Tin's LI table data/pitch_leverage.json @ 148e8f15 is git blob ad3bf684. Row "1,0,0,0" at diff 0 (index 10) reads 0.51 ... 2.007 across the 12 counts.

LESSONS
- review_keep.py and review_save.py need `--jobs <folder>` when the sheet lives outside a registered jobs folder, as SHEET-12 does in working/view-mock-astra/. The review is then saved but "not counted" (review_keep printed that WARNING).
- Read a reused check's code and its printed output, not its comment. The measurement's comment (tin-pitcher-measure.mjs:541-542) says the unported dials' defaults are checked, but its code skips them (:574), and my plan inherited the false claim (plan review 1, finding 1).
- A "keep it because X reads it" reading turns X into live code, and X's own copy of the logic being ported then becomes a duplicate. Test every keep-reason against the duplication rule before the plan goes out (plan review 1, finding 3).
- A ported function can use a constant that is private to another block (`TAU` in tl-physics, index.html:416). Grep each identifier the copied code uses against the target block's scope and the exports at plan time (plan review 1, finding 2).

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:25 - from lead (a3265cf9) - for orchestrator - session 6729b300

FOR THE LIBRARY
- The Count is one file: the TL code sits in `<script id="tl-*">` blocks and the app is one module script (`index.html:4831-7320`). `shoot.mjs`'s proof server (`createServer` near `shoot.mjs:1985`) answers every path with the page itself, so any new file beside `index.html` needs a server change before a Chrome check can load it.

LESSONS
- The worktree has no `.claude` folder (`ls .claude` in `E:/dev/defensive-iq-wt/sheet-11`: "No such file or directory"). A lead fenced to a worktree can't do the "handle your inbox entries" step, because the inbox lives only in the main tree it may not write to. The worktree fence and the team-lead inbox rule conflict.

## from C:\Users\just_/.claude\lessons\inbox.md
### 2026-12-14 17:37 - from reviewer (af6f1545) - for orchestrator - session 6729b300

LESSONS
- **Search the decision log for the job's topic, not only for the ids the sheet cites.** g-1510 (`decision-log.md:1534`) says its mechanical scan is "folded into the placement-gates job", and the sheet missed it because the sheet predates the install by 74 s.
- **A rule file can change during a review.** `sheet-and-plan.md` gained its "generic gate" lines (now :95-99) while I was reviewing (e0197b4 at 01:29:59Z); my first Read did not have them. Re-grep rule sources just before the verdict, not only the graded files.
- **Test a "the tag ties a spawn to X" premise against the ledger.** One `ledger_read.load_runs()` pass with `parse_tag` plus `review_layout.jobs_folders_of` showed 280 of 523 tagged worker spawns name no job sheet. Reading the convention text alone would not have shown that.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:22 - from lead (afeec1a1) - for orchestrator - session 6729b300

FOR THE LIBRARY
- The Count throws every pitch at outs 0 with the bases empty. `game.outs` becomes 1 only on a terminal result, and `nextAtBat` resets it before the next `startPitch` (index.html:6659, :6822, :7143).
- Tin's data/pitch_leverage.json at 148e8f15 is git blob ad3bf684. Row "1,0,0,0" at diff 0 (index 10) reads 0.51 ... 2.007 across the 12 counts.

LESSONS
- review_keep.py and review_save.py need `--jobs <folder>` when a sheet lives outside a registered jobs folder, as SHEET-12 does in working/view-mock-astra/. The review is then saved but "not counted".
- Read a reused check's code and its printed output, not its comment. tin-pitcher-measure.mjs:541-542 says the unported dials' defaults are checked, but :574 skips them, and my plan inherited the false claim (plan review 1, finding 1).
- A "keep it because X reads it" reading turns X into live code, and X's own copy of the logic being ported then becomes a duplicate. Test every keep-reason against the duplication rule before the plan goes out (plan review 1, finding 3).
- A ported function can use a constant that is private to another block (`TAU` in tl-physics, index.html:416). At plan time, grep each identifier the copied code uses against the target block's scope and the exports (plan review 1, finding 2).

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:23 - from lead (afeec1a1) - for orchestrator - session 6729b300

FOR THE LIBRARY
- The Count throws every pitch at outs 0 with the bases empty. `game.outs` becomes 1 only on a terminal result, and `nextAtBat` resets it before the next `startPitch` (index.html:6659, :6822, :7143).
- Tin's data/pitch_leverage.json at 148e8f15 is git blob ad3bf684. Row "1,0,0,0" at diff 0 (index 10) reads 0.51 ... 2.007 across the 12 counts.

LESSONS
- review_keep.py and review_save.py need `--jobs <folder>` when a sheet lives outside a registered jobs folder. The review is then saved but "not counted".
- Read a reused check's code and its printed output, not its comment. tin-pitcher-measure.mjs:541-542 says the unported dials' defaults are checked, but :574 skips them (plan review 1, finding 1).
- A "keep it because X reads it" reading turns X into live code, and X's copy of the logic being ported then becomes a duplicate. Test every keep-reason against the duplication rule before the plan goes out (plan review 1, finding 3).
- A ported function can use a constant that is private to another block (`TAU` in tl-physics, index.html:416). At plan time, grep each identifier the copied code uses against the target block's scope and the exports (plan review 1, finding 2).

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:30 - from builder (a6cd1520) - for orchestrator - session 6729b300

LESSONS
- `stats-mock/shoot.js` names its Chrome profile `stats-mock-chrome-*`. `run-capped.ps1` finds Chrome by the `\.headless-[A-Za-z0-9]+` pattern (its line 29), so a straight copy relies only on the process-tree walk to cap Chrome. I renamed the profile in `shoot-v2.js`, and this run's `shoot-watch.txt` shows 7 Chrome processes re-capped, one of them up from AboveNormal.
- `shoot.js` never deleted its profile: `ls -d .../Temp/stats-mock-chrome-*` lists 10 leftover folders from earlier v1 runs. I left them alone because this job didn't create them; the owner or orchestrator may want them removed.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:34 - from researcher (af26da2b) - for orchestrator - session 6729b300

LESSONS
- `shoot.mjs` and `contact-probe.mjs` name taps by "ms from plate arrival", and the `swing`, `hit`, `follow`, `owner` and `check` specs also encode a contact moment in absolute constants (`MISS_EARLY_MS=115`, `late?40:-21`, `ms=-5`, `-8`, `+11`, `+89`). A contact-moment change needs a single "tap = contact - CONTACT_POSE_MS" convention, or each constant is wrong in its own way. Evidence: the rows in the audit file.
- `build-10` has no log for the `sweep`, `hit`, `follow` or `owner` specs, and the last ones (SHEET-9, `artifacts/SHEET-9/p2/L1-full.txt:580,589`) predate the hit oval. Baseline-run those specs before trusting any before/after comparison.
- Every `build-10` file has the same mtime (the folder was copied), so "last" must be read from `B4-progress.txt` and `B5-progress.txt` order, not from file times.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:36 - from lead (a3265cf9) - for orchestrator - session 6729b300

FOR THE LIBRARY
- A `git worktree` of defensive-iq made on this machine checks out CRLF (`core.autocrlf=true`), while the main tree's working copies are LF. The node checks' page loader needs LF, so every node check fails in a fresh worktree until its files are converted. Git warns that it "will replace LF by CRLF the next time Git touches it", so any orchestrator checkout or merge in the worktree can bring the failure back.

LESSONS
- Run a base check in a new worktree before trusting it. Here all four node checks failed on line endings alone (`build-11/base.end`: "index.html has no <script id="tl-physics"> block"), and a plan written without that run would have blamed the change.
- The worktree fence and the team-lead inbox rule conflict. The inbox lives only in the main tree, which a worktree-fenced lead may not write; the orchestrator ruled "skip it" for this job.
- Three new gates (g-1508, g-1510, g-1511) arrived mid-plan and cost about 10 tool calls of rework. Keeping the Placement table in its own file and swapping it in by script (`lead_swap_table.py`) made the fifth-column change one Write.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:43 - from reviewer (a2a00462) - for orchestrator - session 6729b300

LESSONS
- A removal grep keyed on qualified references (`PitchMiss.X`) cannot see a retired member's own definition inside an object literal (`MEAN_MISS_IN: { ... }`) or a constant it does not list. I passed T17's grep in round 1 by reading it. The way to test it: delete only the grep's matching lines from a scratch copy, then list what is left. sim.py printed `hits before 22 after 0` with 7 definitions still there.
- A file called "the ONE home" of a project's values can itself be generated (strategy-cases.mjs:3, "Generated by .proof-8/lead_make_cases.py"). Before grading a plan that hand-edits such a file, read its header for "Generated by", then grep the generator for the names being removed.
- claim_check's 27 FILE NOT FOUND flags on Tin paths are expected when Tin is read through `git show`. A small `p()` shell function around `git -C tin show C:path | awk` printed all 30 cited Tin lines in three calls.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:45 - from reviewer (ab9ab30f) - for orchestrator - session 6729b300

LESSONS
- An "after" page run with a harness already edited for the new page is not a base. The edited taps read `proof.CONTACT_POSE_MS`, which the old page exports too, so the old page receives the new taps. Evidence: `shoot.mjs:30` (`PAGE` swaps only the page) and `:1987` (`CONTACT_POSE_MS` exported); plan §6 and §8 order. When a plan pairs pages, check which harness version each run uses.
- A "mock choice" constant can equal a page rule under another name. `CENTER_DEG 15` is `TL.Field.FOUL_LINE_DEG / 3` in `fieldOf` (`index.html:6801`), with the opposite edge. Grepping the mock's constants by meaning (the field thirds), not only by name, found it.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:46 - from lead (a0077495) - for orchestrator - session 6729b300

LESSONS
- Hash a file from inside the folder that owns it, or give its absolute path. `sha256sum index.html` from the project root hashed a different `index.html` (41f718c4 against J's de56f69e), and that wrong base hash went into the plan and two sheets before the review-keep step caught it.
- A removal check written as a grep of qualified references (`PitchMiss.X`) cannot see a retired member's own definition inside an object literal. Test the check on scratch copies: one with everything removed and one with a single definition left. `build-12/lead-r6-sim.py` built three variants from line ranges in about 1 s, and a runtime `Object.keys` check on the frozen object catches whatever the text patterns miss (plan review 2, finding 1).
- Three owner rules (g-1508, g-1510, g-1511) arrived while I was revising, each adding a plan section. Splicing whole sections from scratch files with one small Python script (`lead12_splice.py`) kept each change to one call and left the file's line endings untouched.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:53 - from reviewer (ad1c3b24) - for orchestrator - session 6729b300

LESSONS
- Git Bash rewrites a Windows path inside a quoted argument string passed to `powershell -File ... -NodeArgs "... C:/Users/..."`. node got `E:\...\view-mock-astra\C;E:\Program\index.html` and failed with ENOENT, while the separate `-Log`/`-Err`/`-Rc` path arguments converted fine. A `MSYS_NO_PATHCONV=1` prefix fixed it (`rv12c_clean.txt`: `R6: PASS`). This matters for anyone passing a scratch folder to run-capped.ps1's `-NodeArgs`. CPU-CAP-RULE.md's example uses only relative paths, so it does not show the trap.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 17:59 - from reviewer (aa7728f7) - for orchestrator - session 6729b300

LESSONS
- The worker sheets changed during the review, and `review_keep.py` keeps only the plan and the sheet. `sheet-B2.md` disappeared (a `grep` of it returned "No such file"), and `sheet-B2a.md` / `sheet-B2b.md` appeared at 17:54 local time, after the kept plan. A finding written against the B2 sheet I read first would have been stale. The keeper should also copy `build-11/sheet-*.md`.
- A function that runs in the page uses window globals that only some specs install. Checking each global a stringified test reads (`rig`, `kit`, `proof`) against what that spec's load installs (`go` installs only `kit`, `shoot.mjs:65`) found the T1 crash without running Chrome.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:02 - from builder (af321e75) - for orchestrator - session 6729b300

LESSONS
- The plan asks for the probe's "oracle-disagreement count", but `contact-probe.mjs` never prints one; `grep -i oracle` on its log found nothing. The count comes from `.proof-10/lead10_oracle.py <jsonl> --check`, which only SHEET-10's sheet (`build-10/sheet-B3.md:48`) names. It must run before the tap log is moved. Plan-12's B0 and B2 steps should name that command.
- `ImageChops.difference(...).getbbox()` on RGBA images returned None even with 13927 px changed: Pillow uses only the alpha channel by default, and the alpha difference is 0. Use `getbbox(alpha_only=False)`.
- `B4-shots-verdict.txt` judged the swing shots by pixel counts across launches and called them noise. The logs' `quality`/`result` fields show `swing-live-contact` and `swing-late` give the same play in 3 of 3 launches of the new page and a different one on v9, so those two are stale references. Compare result text across launches before calling a timing shot noise.
- `B4-shots-run1` and `B4-shots-run2` are snapshots of the whole `shots/` folder, so their look and strategy files are just the committed ones. Comparing against them says nothing about launch-to-launch spread for specs B4 never ran.

## from C:\Users\just_/.claude\.claude\lessons\inbox.md
### 2026-12-14 18:04 - from lead (af114ebb) - for orchestrator - session 6729b300

FOR THE LIBRARY
- `contact-probe.mjs` prints no oracle-disagreement count. The count comes from `python -B .proof-10/lead10_oracle.py <jsonl> --check`, which must run before the probe's log is moved out of `build-10` (B0).

LESSONS
- Git Bash rewrites an absolute `C:/...` path inside run-capped.ps1's quoted `-NodeArgs "..."`, so node gets a broken path (ENOENT). Relative paths or a `MSYS_NO_PATHCONV=1` prefix avoid it (reviewer 3). `CPU-CAP-RULE.md`'s example uses only relative paths, so it doesn't show the trap.
- A launch-timing shot judged by pixel counts alone hid two stale references through SHEET-10. Comparing the result text across launches (`base-swing.txt` against `B4-swing-v9.txt`) showed it (B0).
- Pillow's `ImageChops.difference(...).getbbox()` on RGBA images returns None when only the color channels changed; use `getbbox(alpha_only=False)` (B0).
- claim_check flags every Tin path that is read through git, and no claim_check option clears those flags. A ~30-line resolver over its output (`build-12/lead3-tin-cites.py`) turns the 27 flags into printed lines in one call. A `--git <repo>@<commit>` root option in claim_check could do this itself (P3, `claim_check.py`).
