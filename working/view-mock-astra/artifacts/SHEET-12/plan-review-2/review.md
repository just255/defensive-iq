FAIL
review-record: 1
review-agent: a2a00462e18c5a98a
review-description: [SHEET-12|plan-review|r2] plan review
review-agent-start: 2026-12-15T01:35:54.908Z
review-saved: 2026-12-15T01:43:57.499865Z
review-state: kept
review-input: plan 6cb4774dc59881889b0e23972cc956f4c93fbbc8c163ec382cc3f8931cebf7fa kept/plan.md
review-input: sheet bb2735be28c1530af01543b6a3835a3bb699f12a8967ab5e428334e0319da5d7 kept/sheet.md


**State graded** (2026-12-15, 01:36Z to 01:43Z; sha256 taken at the start and the end, no change):
- plan kept = live `plan-12.md`: 6cb4774dc598
- sheet: bb2735be28c1
- index.html: de56f69e0b3d (HEAD 8877528; `git diff --stat 8877528 HEAD` is empty)
- test-plan.md: c32662f83074
- sheet-B0: fcd9f39bd1ec, sheet-B1: 847677b4f1f0, sheet-B2: df7974fe9679
- orchestrator-rulings.md: 46611570dc80
- pitch-check.mjs: f8c3adc6625d, shoot.mjs: 7f963d5b5cd6, strategy-cases.mjs: 0c28dfb6ca52

No file in J is newer than `lead-progress.md`. I read Tin only through `git show 148e8f15:` and `git rev-parse 148e8f15:`.

**Round-1 findings, all five fixed:**
- **1, L9:** now covers 16 dials, and `reach_cost` and `reach_stamina` are named as skipped. This matches the measurement's `unported` set at tin-pitcher-measure.mjs:548.
- **2, TAU:** handled through the `Builtins` export. index.html:416, :1629 and :4297 print what F8 says.
- **3:** Branch A is applied in full.
- **4:** the situation now has one home, `COUNT_SITUATION`, pasted as `SITUATION` and checked for equality by T4.
- **5:** the write lists now name the build-10 and .proof-8 records and every run log. I also checked the other specs' writes. The `.proof-7` writes come only from `swing-rig` (shoot.mjs:198), and the `.proof-3` writes only from the detail specs (:2004). Neither is run.

**The gates hold:**
- **Placement:** the table is present with 5 columns. My own counts:
  - tl-pitching has 8 objects, one per Tin file (its export line).
  - tl-physics has 18 objects plus `Builtins`.
  - The app module runs :4831-7320.
  - Each row that lands in the app module gives a reason no new file fits. F9 checks out: shoot.mjs:1983-1987 serves the page's own source for every URL.
- **Generic:** every row has its generic column. `TIN_SOURCE` is one named default with its reason; no live file in J already holds a home for the Tin path (grep).
- **Failure behavior:** `Leverage.li`'s text matches leverage.gd:43 word for word. `row` catches and records failures (tl-blocks.mjs:102-109).
- **Base run:** B0 is present, and `follow` is tied to bb-q1230.

**Probes re-run:**
- lead-probe4 and lead-probe5 reproduce their .txt files exactly.
- The blob is ad3bf684.
- Every Tin line the plan cites (leverage, stamina, pitcher, session, meter_law, reach_back, bisect, rules) prints what the plan says.
- The arithmetic holds: K-MPH gives 86.3 and 94; K-DRAWS (a) gives 90.8; the 2a-L7 mph part gives 88.2.

## Blocking findings

**1. T17, the R6 removal check, cannot fail on the "dead code" it names (P1; the grep at plan.md:285).**
- **What is wrong:** the grep matches only the text `PitchMiss.<name>` and a few listed names. A retired member's own definition inside the `PitchMiss` object never has that text, so it is never matched:
  - `MEAN_MISS_IN: {`, `EXCESS_KURTOSIS: 0.6`, `NU: null`, `ANGLE_STEPS: 3600`, `_unit_mean: NaN`
  - `oval_radius(a, b) {` and `t_mean(nu) {`, whose bodies have no `PitchMiss.` reference
- **The same gap in pitch-check.mjs:** 9 of the constants B1 step 5 deletes are not in the pattern: `MISS_TILT_DEG`, `MISS_LONG_SD_IN`, `MISS_SHORT_SD_IN`, `MISS_KURTOSIS`, `MISS_MEAN_REL_TOL`, `MISS_AXIS_TOL_DEG`, `MISS_RATIO_REL_TOL`, `MISS_KURTOSIS_TOL` (:26-33) and `DEG` (:44).
- **No other check catches them:** K0 only asserts the new members are present, and P0 only asserts `PitchMiss` exists.
- **Evidence:** `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12b_r6/sim.py` deletes only the lines the grep matches from a scratch copy of index.html. It printed `hits before 22 after 0`, and each of the 7 definitions above `left in copy: 1`. On pitch-check.mjs it printed `hits before 27 after 0`. Grepping lines 21-44 with the pattern matches only :21, :22 and :25.
- **Rules broken:**
  - Core "What blocks" (c): "a check in the lead's plan that cannot fail".
  - "A check proves something only if it can fail".
  - code-standard "Nothing left behind" (the rule T17 guards).
- **What must be true:** the plan's removal check reads non-zero while any retired member or constant is still DEFINED, in index.html (the 12 F7 members) and in pitch-check.mjs (the 11 constants of B1 step 5). The plan shows this by running the check on a scratch copy with one definition left.

## Non-blocking (10), FOR THE BACKLOG
- **Defect, Minor:** MU-units' text `/ Units.M_TO_IN` already matches index.html:636, :637 and :1155 (plus :4765, which is removed). Taken literally, it matches 4 times after the port and STOPs B1. MU-press and MU-order give no exact text either. Each mutant should name a text that matches once, or say the builder takes the whole `throw` line.
- **Defect, Minor:** "Base run" says every check the job runs afterwards is run first on the unchanged page. The record's `parity` mode (B1 step 7, T20) is not in B0. I ran it at de56f69e: `parity: 13 passed, 0 failed, 4 skipped`, rc 0. So nothing is inherited, but B0 should record it.
- **Defect, Minor:** T18 compares Tin's `git status --short` before and after, but no B0 or B1 step records the "before".
- **Defect, Minor:** T15 compares against "index-before"; plan B2 step 6 compares against `build-12/base-shots/`. The test-plan wording is stale.
- **Defect, Minor:** the `measureRow` signature disagrees: the Placement table says `measureRow(level, section)`, B2 step 2 says `measureRow(level)`.
- **Defect, Minor:** `pitchLeverage`'s Placement reason, "it reads the Count's game state (outs)", is false. It takes `outs` as a parameter and reads only `TL.Leverage.SITUATION` and `PITCH_BASES`. The card's reason, which the row also cites, still holds.
- **Defect, Minor:** the strategy-cases.mjs header (:3-4) says the file is "Generated by .proof-8/lead_make_cases.py", and that script writes `MISS_TOL`, `LEAGUE_MISS_IN` and `LEVEL_LEAGUE` (:99-103, :138-139). B2's hand edits leave the header and the generator stale, and B2's write list does not include the header lines.
- **Idea, Minor:** `now_mph` (pitcher.gd's `mph_for`) lands in `ComputerPitch`, not in `TL.Pitcher` (pitcher.gd's object). The Placement row gives no reason against the plan's own "one object per Tin file" unit; only the header records it as an exception.
- **Idea, Minor:** B0 step 4's "differs" does not say whether it compares bytes or pixels; B2 step 6 has a per-pixel rule. A byte compare can STOP B0 on render noise.
- **Idea, Minor:** Failure behavior covers a kind missing from `card.control`, but not a missing `composure`, `tilt_deg` or `reach_back`, which would send NaN into the landing silently.

## Coverage
- **Plan:** re-read in full against v1 (498 diff lines) and against all three worker sheets.
- **Rows:** all 22 rows (T0-T21) checked for having a plan step that can fail. T17 fails that test (finding 1). T16 and T18 have no explicit step; both are P2.
- **Run:**
  - lead-probe4 and lead-probe5 (outputs the same)
  - the record's parity mode on the base (13 passed)
  - the R6 grep on today's tree: index.html 22, pitch-check 27, shoot 2, strategy-cases 3
  - the removal simulation (finding 1)
  - mutant-pattern counts: 0 in today's page for every one except `/ Units.M_TO_IN`; `SHRINK: 0.4`, `LATE_IN_PER_PX: 0.12`, `REACH_EFFORT: 1.10` and the MU-clicks text appear once each in the measurement script
- **Not run:** the S rows and node checks, because there is no build yet.
- **Deviations:** none.

## TEST PLAN (v3)
Change log line to add: "v3, plan review 2, 2026-12-15: T17 must also fail on a retired DEFINITION left behind (finding 1); T15 compares against B0's base-shots; T18 records Tin's status before B1." All other rows stay exactly as in v2.2.

| id | checks what | basis | level | automate? | written by | must pass? | P | wrong version caught | status |
|---|---|---|---|---|---|---|---|---|---|
| T15 | moved shots listed with what is seen; any other change compared pixel by pixel against B0's `build-12/base-shots/` | Proof 4 | by-eye | no (look and feel) | B2 | yes | P2 | - | not run |
| T17 | each port exists once (B1 step 11); the R6 removal check reads 0 in index.html and pitch-check.mjs after B1 and 0 in the four live files after B2, and reads non-zero while any of the 12 F7 `PitchMiss` members or the 11 pitch-check constants of B1 step 5 is still DEFINED; whole-repo hits listed by folder | R6, Branch A | unit (grep) | yes | B1, B2 | yes | P1 | a second copy; a retired definition left (e.g. `MEAN_MISS_IN: {`, `t_mean(nu) {`, `const MISS_KURTOSIS`) | not run |
| T18 | Tin untouched: `git -C tin status --short` recorded before B1 and after B2, and the same | R7 | unit | yes | B1, B2 | yes | P2 | - | not run |

## FOR TASK.MD
There is no task.md. Sources I used beyond those in the prompt:
- J files:
  - tl-blocks.mjs:76-111
  - shoot.mjs:15-20, :159-200, :1537-1574, :1977-1987
  - contact-probe.mjs:370-406
  - strategy-cases.mjs:1-4
  - .proof-8/lead_make_cases.py:99-103, :138-139
- Tin files at 148e8f15:
  - leverage.gd:9-45
  - stamina.gd:16, :53-54, :64-65
  - pitcher.gd:162-163
  - session.gd:439-478, :576-592
  - meter_law.gd:75, :95, :126, :188-189, :199-200, :318-321, :358-365, :390-399
  - reach_back.gd:51-52
  - bisect.gd:12-19
  - rules.gd:32
  - pitcher_ratings.gd:33

Scratch files: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12b_r6/sim.py`, `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12b_p4.txt` and `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12b_p5.txt`. I did not close a tracker task: the close command refuses a FAIL verdict (round-1 lesson).

LESSONS
- A removal grep keyed on qualified references (`PitchMiss.X`) cannot see a retired member's own definition inside an object literal (`MEAN_MISS_IN: { ... }`) or a constant it does not list. I passed T17's grep in round 1 by reading it. The way to test it: delete only the grep's matching lines from a scratch copy, then list what is left. sim.py printed `hits before 22 after 0` with 7 definitions still there.
- A file called "the ONE home" of a project's values can itself be generated (strategy-cases.mjs:3, "Generated by .proof-8/lead_make_cases.py"). Before grading a plan that hand-edits such a file, read its header for "Generated by", then grep the generator for the names being removed.
- claim_check's 27 FILE NOT FOUND flags on Tin paths are expected when Tin is read through `git show`. A small `p()` shell function around `git -C tin show C:path | awk` printed all 30 cited Tin lines in three calls.