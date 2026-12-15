PASS
review-record: 1
review-agent: ad1c3b24a94aaa872
review-description: [SHEET-12|plan-review|r3] plan review
review-agent-start: 2026-12-15T01:49:29.672Z
review-saved: 2026-12-15T01:53:38.969353Z
review-state: kept
review-input: plan 836ca435ce310c6bf7d2d25a46591820003327f0f4a690415c2f12a4d94cf0c4 kept/plan.md
review-input: sheet bb2735be28c1530af01543b6a3835a3bb699f12a8967ab5e428334e0319da5d7 kept/sheet.md


I checked plan v2b against the sheet, the three worker sheets, the six orchestrator rulings and review 2. I also ran r6-check myself on two scratch copies. Review 2's blocking finding is answered and proven, all ten of its non-blocking items are answered, and the placement, generic, failure and base-run gates hold. There are no blocking findings.

**State graded.** Hashes were taken at 01:49:37Z and again at 01:53:03Z and are unchanged:
- kept plan 836ca435 (equal to the live `J/plan-12.md`), kept sheet bb2735be
- test-plan 104bc99b, r6-check.mjs ad56b3bd
- proofs: lead-r6-head-b1 d07c4d58 (lead3-r6-b1 is byte-equal), head-b2 87df2915, sim d1a7c8f5, bad.err 55e7e46e
- sheet-B0 5f47b5ce, sheet-B1 212af4dc, sheet-B2 02486562, rulings 30cbf529
- index.html de56f69e, pitch-check.mjs f8c3adc6

HEAD is 8877528. `git diff --stat 8877528 HEAD` is empty, and the four live files are clean.

**Review 2's finding 1 (T17 could not see a retired definition) is answered.** `J/build-12/r6-check.mjs` searches each file line by line for:
- references (`PitchMiss.<retired>`);
- retired definitions (`^\s*(MEAN_MISS_IN|…):`, `^\s*(offset|…|t_mean)\(`, `^const (OFFSET_RANDFN|OFFSET_UNIFORMS|MISS_[A-Z_]+|DEG)\b`).

It also checks at run time that `Object.keys(TL.PitchMiss)` holds exactly the five kept members. My own falsification:
- I rebuilt the lead's scratch copies with `lead-r6-sim.py`, then added a variant that keeps `EXCESS_KURTOSIS: 0.6,` in `PitchMiss` and `const MISS_KURTOSIS_TOL` in pitch-check.
- Both runs went through run-capped.ps1:
  - `clean` gave `R6: PASS`, rc 0.
  - `keep_ek_tol` gave `R6: FAIL 3 hits`, rc 1: both lines plus the members line.
- The measurement port's source lines that B1 copies (:40-440) match none of the definition patterns, so correct code passes.

**Review 2's ten non-blocking items, each answered in the v2b diff:**
1. The MU-order, MU-press and MU-units mutants now name exact texts. I confirmed that `/ Units.M_TO_IN` already appears at :636, :637, :1155 and :4765, and that `1.664,2.007]` has 0 hits.
2. The record's `parity` mode is now in B0 step 2.
3. T18's "before" is now recorded as `base-tin-status.txt` (B0 step 2 and the B0 write list).
4. T15 now compares against `base-shots/`.
5. `measureRow(level, section)` is the same in both places.
6. `pitchLeverage`'s placement reason is rewritten, and the new reason is true.
7. The strategy-cases header rewrite is in B2 step 2 and in sheet-B2's write list.
8. `now_mph` is now `Pitcher.mph_for` in the existing `Pitcher` object (index.html:4720). I checked it against Tin's pitcher.gd:162-163 and stamina.gd:16 and :53-54.
9. B0's shot comparison is per pixel.
10. Failure behavior now covers a missing `composure`, `tilt_deg` or `reach_back`.

**Gates:**
- **Placement:** there is a row for every new or changed responsibility, including the new r6-check.mjs row (new file, one job) and the `Pitcher.mph_for` row. The "why no new file fits" reasons for the app-module rows were settled in review 2 and have not changed.
- **Generic:** every row has its fifth column. r6-check says it is fixed to Branch A's names and why.
- **Failure behavior:** the table is present.
- **Base run:** B0 runs ruling 5's set before any change, ties `follow` to bb-q1230, and makes any other base failure a STOP.
- **Case table:** the sheet has none (it predates checklist item 16). The test-plan rows cite its Proof items and rulings instead, and none restates a case.

## Non-blocking (6), FOR THE BACKLOG
- **Defect, Minor:** T17 in `J/build-12/test-plan.md` says "the 11 pitch-check constants of B1 step 5". Plan B1 step 5 and `lead-r6-head-b1.txt` list 12 (OFFSET_RANDFN, OFFSET_UNIFORMS, MISS_DRAWS, eight more MISS_* constants, and DEG). The check's pattern covers all 12, so only the wording is wrong.
- **Defect, Minor:** no check exercises the new field error (`ComputerPitch: the card's <field> is not a number`). K0 only calls a missing kind ("slider"). This is P2; T7 change below.
- **Defect, Minor:** the plan's "Whole-repo report" uses "the references pattern" without spelling it out. v2 wrote out the full pattern, which also covered `missShape`, `LEAGUE_MISS_IN`, `LEVEL_LEAGUE` and `MISS_TOL`. Read narrowly as `PitchMiss.<retired>`, it would leave the generator `.proof-8/lead_make_cases.py` (which writes `MISS_TOL` and `LEAGUE_MISS_IN`) out of R6's report. Plan section "R6 removal check", last paragraph.
- **Defect, Minor:** sheet-B0, sheet-B1 and sheet-B2 (line 3 of each) still say "Plan: J/plan-12.md v2". It is the same file, but the plan is now v2b.
- **Idea, Minor:** the Failure behavior table has no row for `Pitcher.mph_for` (a Tin line-for-line port; `Math.max(0, NaN)` would give NaN quietly) and none for r6-check. r6-check's failure modes are stated in its placement row.
- **Idea, Minor:** r6-check cannot see a leftover `cases.missIn` in shoot.mjs's S6. `missIn` cannot simply be added to the search, because S6 keeps a local accumulator of the same name, `const mean=missIn/pitches`. r6-check's default folder also uses `URL.pathname`, which would break on a path with spaces; `fileURLToPath` would not. It fails loudly either way.

## Coverage
- **Read:** I read the diff v2 to v2b in full (134 lines, every hunk), the kept plan in full, the sheet's rulings and Proof, all three worker sheets, the rulings, test-plan v3 (T0-T21), r6-check.mjs and lead-r6-sim.py.
- **Checked against each test row:** each row (T0-T21) has a plan step that can fail, and T17 now does.
- **Ran:** 2 capped node runs of r6-check (above). The first attempt hit a Git Bash path rewrite, ran nothing, and was re-run with `MSYS_NO_PATHCONV=1`. I printed the cited lines: Tin pitcher.gd:162-163 and stamina.gd:16 and :53-54; tl-blocks.mjs:91, :102 and :109; index.html :1629, :4297 and :4720.
- **Not re-graded:** the settled rulings, and Tin citations already resolved (lead3-tin-cites.txt, unresolved 0) except the two above.
- **Not run:** the S rows and new node checks, because nothing is built yet. Chrome was forbidden.
- **Deviations:** none.

## TEST PLAN (v3.1, changed rows only)
Change log: v3.1, plan review 3, 2026-12-15: T7 adds the card-field error; T17's constant count is 11 -> 12.

| id | checks what | basis | level | automate? | written by | must pass? | P | wrong version caught | status |
|---|---|---|---|---|---|---|---|---|---|
| T7 | K0: new TL members present; `TL.Builtins.TAU === 2 * Math.PI`; a kind missing from the card throws; a card with `composure` deleted throws "ComputerPitch: the card's composure is not a number" | R6, F8, plan Failure behavior | unit | yes | B1 (sheet-B1) | yes | P2 | - | not run |
| T17 | each port exists once (B1 step 11); `build-12/r6-check.mjs` PASS (b1 after B1, b2 after B2): reads non-zero while any of the 12 F7 `PitchMiss` members or the 12 pitch-check constants of B1 step 5 is still DEFINED or referenced (lead-r6-sim.txt); whole-repo hits listed by folder | R6, Branch A | unit (grep) | yes | B1, B2 | yes | P1 | a second copy; a retired definition left (`MEAN_MISS_IN: {`, `t_mean(nu) {`, `const DEG`) | not run |

## FOR TASK.MD
- `J/build-12/r6-check.mjs`, `J/build-12/lead-r6-sim.py`, `J/build-12/lead-r6-sim.txt`
- `J/build-12/plan-12.v2-review2.md` (v2 as review 2 graded it)
- `J/tl-blocks.mjs:18-29` (`loadTL`, which r6-check calls)
- `J/artifacts/pitcher-measure/tin-pitcher-measure.mjs:845-866` (modes; no file writes)
- Tin @148e8f15: `scripts/game/pitcher.gd:160-163`, `scripts/game/stamina.gd:16,53-54`
- My scratch: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12c_r6/` (`rv12c_var.py`, `rv12c_clean.txt`, `rv12c_keep_ek_tol.txt`)

LESSONS
- Git Bash rewrites a Windows path inside a quoted argument string passed to `powershell -File ... -NodeArgs "... C:/Users/..."`. node got `E:\...\view-mock-astra\C;E:\Program\index.html` and failed with ENOENT, while the separate `-Log`/`-Err`/`-Rc` path arguments converted fine. A `MSYS_NO_PATHCONV=1` prefix fixed it (`rv12c_clean.txt`: `R6: PASS`). This matters for anyone passing a scratch folder to run-capped.ps1's `-NodeArgs`. CPU-CAP-RULE.md's example uses only relative paths, so it does not show the trap.