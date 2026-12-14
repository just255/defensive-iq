PASS. Both round-3 blocking findings are resolved, and the v3 -> v4 changes add no new blocking defect.
review-record: 1
review-agent: a6d19d634b56a4c4e
review-description: [SHEET-8|plan-review|r4] narrow re-review pitcher plan v4
review-agent-start: 2026-12-14T13:42:32.421Z
review-saved: 2026-12-14T13:45:02.295400Z
review-state: kept
review-input: plan feec55ca4c1a8497cfa5639aa33edabb76229205d6c662e7363d772bc24b4e07 kept/plan.md
review-input: sheet 2627d45fec9ad7f34f91dac036e1e0560ecd6b57c107b434ed442365ee5f1029 kept/sheet.md


**What I graded:**
- Kept plan v4: feec55ca4c1a8497, the same as the live `plan-8.md`.
- Kept sheet: 2627d45fec9ad7f3.
- `strategy-cases.mjs`: f82c351add544fe7.
- `lead_check_cases.mjs`: 3a89a9152d59414f.
- `lead_check_cases.txt`: 1c1bd48dbabe1e17.
- `lead_tl-pitching.js`: 4158aed89be7982c.
- Also hashed: `lead_make_cases.py` 4212e386e6c7d6a6 and `index.html` b075c4e9b9faed57.

**State:** I hashed everything at 13:42:40Z and again at 13:44:23Z, and nothing changed. HEAD is ee2c170. `git status` shows only `working/view-mock-astra/OVERNIGHT-CALLS.md` modified among tracked files. I read Tin League only through `git show HEAD:`. I did not run `shoot.mjs`, and I wrote nothing in the project.

## Round-3 blocking findings

**1. Family check (FAMILY_OF held strings, `family()` returns numbers): RESOLVED.**
- `FAMILY_OF` now holds the names of the PitchingPlans constants (`strategy-cases.mjs:10-11`, `"four-seam": "FASTBALL"`, ...). Those constants exist in the prototype (`lead_tl-pitching.js:299-301`).
- Plan P1 now says how to compare: `PitchingPlans.family(k) === PitchingPlans[FAMILY_OF[k]]` (`plan-8.md:300`).
- **The dry run now reads the table.** `lead_check_cases.mjs:31-33` loops over every entry of `FAMILY_OF` with that exact comparison. Re-run: exit 0, `families 8 fastball kinds four-seam sinker cutter bands heart shadow chase waste`, `ALL OK`. That output matches the stored `.txt` once line endings are normalized.
- **The check can fail.** I broke scratch copies (`rv8d_mut.py`), and each was caught:
  - an oracle entry changed (`sinker: "BREAKING"`): `FAMILY sinker 0 BREAKING`, BAD 1;
  - a misspelled name (`"Fastball"`): BAD 1;
  - the prototype's mapping changed (`"slider": PitchingPlans.OFFSPEED`): `FAMILY slider 2 BREAKING`, BAD 1.

**2. `BAND_NAMES` / `FASTBALL_KINDS` typed twice: RESOLVED.**
- **Band names.** B1 step 6 now types no band names and no middles (`plan-8.md:210`). P4 reads `Object.keys(BAND_MIDDLES)` (`plan-8.md:303`), and `strategy-cases.mjs:36-39` names that object as the one home of the names, citing run.gd:782. That line at Tin League HEAD is `var names := ["heart", "shadow", "chase", "waste"]`.
  - `grep BAND_NAMES plan-8.md` finds only the Review 3 map.
  - The dry run reads the keys at `lead_check_cases.mjs:34-38`.
  - Swapping the chase/waste key order printed `BAND 2 chase waste`, `BAND 3 waste chase`, BAD 2.
  - Changing the heart middle to 0.34 gave BAD 111 (the BAND row plus the AIM rows).
- **`FASTBALL_KINDS`.** It is now derived: `Object.keys(FAMILY_OF).filter((k) => FAMILY_OF[k] === "FASTBALL")` (`strategy-cases.mjs:13`). The dry run reads it at `lead_check_cases.mjs:23`.
- **Generator.** Running a scratch copy of `lead_make_cases.py` (it writes to a fixed path, so I ran it outside the project) gave a byte-identical `strategy-cases.mjs` (f82c351add544fe7). Regenerating will not bring back the old literals.

## New blocking findings (v3 -> v4 diff)
None. I checked each changed hunk:
- **`FASTBALL_KINDS` now means something different.** It changed from the Count's fastball kinds (`["four-seam"]`) to all of them (four-seam, sinker, cutter). Its only readers are P1's `ff` (`plan-8.md:300`, histories over the Count's 3 kinds) and S11 (`:346`, the Count's kinds). Sinker and cutter never appear in either, so the verdicts are the same. The dry run's 480 situation inputs still pass.
- **P3's "exactly the 4 keys of `PITCH_LIST`" (`:302`).** The regex finds `youth 13u hs mlb` in the page, and `PITCH_LIST` has the same keys. The row can pass, and with 0 or 5 matches it would fail.
- **P4 (`:303`).** It can pass (the dry run is ALL OK) and can fail (the mutants above). `ZONES_TOL` and `ZONES_PAST_EDGE` keep their one home in TL_CASES (`:213`, run.gd:96/98 confirmed).
- **S6 relative tolerance (`:342`).** It matches `MISS_TOL`'s comment, "within 5%" (`strategy-cases.mjs:56-58`). Round 3's measurements still hold: clean -0.0003, M1 +12.8%, M4 mean 0.
- **Step 5 `HERE` (`:201-203`).** The citations are right: physics-check.mjs:22 and play-check.mjs:18 are `const HERE = ...`, and each file's only other use is its loader (`:32`, `:26`). The cited comment lines are at physics-check:29-30 and play-check:21-23.
- **"M1-M10" (`:145`, `:373`).** It now covers M10.
- **T23 citation (`:211`).** run.gd:776 is the 5-point `for loc in [...]` line.

## Round-3 minors
The Review 3 map (`plan-8.md:411-419`) answers minors 1-5, and each one checks out in the text above. It does not mention carried minor 6 (round-1 #10, the page's `BALL_R`, and #6, R13 reading the kept file). Those are still open in the backlog.

Non-blocking findings: 2.

## FOR THE BACKLOG
1. **Idea, Minor.** The family half of P1 has no mutant of its own. N1 and N2 both reach `situation`. My scratch mutant C shows the comparison can fail, but no listed mutant proves it in the build.
2. **Defect, Minor.** `lead_check_cases.mjs` exits 0 even when it prints `BAD n` (every mutant run above had exit 0). It is the lead's dry run, not a gate, so the printed line is what counts.

## Coverage
- **Run:**
  - each of the two round-3 findings against the v4 text and the frozen files;
  - the dry run, re-run and compared with its stored output;
  - 5 dry-run mutants (3 on the family table, 2 on the bands);
  - the generator, regenerated in scratch and hashed;
  - the citations in every changed hunk, each line printed (run.gd:96, 98, 776, 782 and the T11 lines 708-731; physics-check and play-check `HERE` and their comments);
  - hashes and `git status` at the start and the end.
- **Not run:** `shoot.mjs` and the browser rows (out of scope). I did not re-grade parts of v4 unchanged since v3.

## TEST PLAN (v2, same ids; the rows that changed)
| id | P | check | wrong version |
|---|---|---|---|
| T1 | P1 | situation over 480 inputs + D-T3; `family(k) === PitchingPlans[FAMILY_OF[k]]` for all 8 kinds | N1, N2; family: no listed mutant (backlog 1); the scratch mutants A, C and D are killed |
| T3 | P1 | aim rings; the regex must find exactly the 4 `PITCH_LIST` keys | N5, M5 |
| T6 | P1 | S6 mean within 5% relative; the landing identity | M1, M4 |
| T7 | P1 | call zone edges (P8, S7, S9) | N9, M6, M10 (now in the run list) |

The other rows are unchanged from round 3.

## FOR TASK.MD
- `strategy-cases.mjs:10-13`, `:36-39`; `lead_check_cases.mjs:23`, `:31-38`
- Tin League `tests/exhibition/run.gd:708-731`, `:776`, `:782` (at HEAD)
- Scratch files:
  - `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r4/rv8d_mut.py`
  - `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r4/rv8d_rerun.txt`
  - `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r4/gen/strategy-cases.mjs`

LESSONS
- Deriving a list from a fuller table can widen what it means without changing any current verdict. `FASTBALL_KINDS` went from the Count's one fastball to all three (`node .proof-8/lead_check_cases.mjs` printed `fastball kinds four-seam sinker cutter`). It was harmless only because every reader filters to the Count's 3 kinds. When a fix derives a value, list every reader and check each one's domain.
- A dry run that prints `BAD n` and exits 0 hides failures from any wrapper that checks the exit code: all 5 scratch mutants exited 0. When you mutate a check, read both its last line and its exit code.
- A generator that writes to a fixed path next to itself can still be verified read-only: copy it and its imports into scratch, run it there, and hash the output against the frozen file (`lead_make_cases.py` gave byte-identical f82c351a).