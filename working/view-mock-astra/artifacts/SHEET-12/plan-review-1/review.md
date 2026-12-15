FAIL
review-record: 1
review-agent: afef450fb30489352
review-description: [SHEET-12|plan-review|r1] review pitcher port plan
review-agent-start: 2026-12-15T01:11:07.256Z
review-saved: 2026-12-15T01:21:01.194562Z
review-state: kept
review-input: plan 7c17617ddbea26ec084ac1d83c10e41d422cae73f339a92cdeaf6e8ffb44efd2 kept/plan.md
review-input: sheet bb2735be28c1530af01543b6a3835a3bb699f12a8967ab5e428334e0319da5d7 kept/sheet.md


**State graded** (2026-12-15, 01:11Z to 01:19Z; sha256 checked at start and end, unchanged): kept plan.md 7c17617d (the same as the live plan-12.md), kept sheet.md bb2735be, index.html de56f69e, tin-pitcher-measure.mjs 4c47996e, shoot.mjs 7f963d5b, strategy-cases.mjs 0c28dfb6, pitch-check.mjs f8c3adc6. Tin was read only with `git show 148e8f15:`.

**What holds:**
- **F3 trace:** `game.outs` is written only at index.html:6659 and :6822, both `terminal: true`. `advance()` (:6640) sends those results to `nextAtBat()`, which sets `outs:0` (:7143). The only other caller of `startPitch` is shoot.mjs:1030 (`startMiddle`), and it runs after `nextAtBat` or on a fresh page.
- **Draw order:** matches session.gd:576-585 and the measurement's `computerLanding`. lead-probe2.txt shows 8 draws, or 6 + 4k.
- **F4 and F5:** the arithmetic checks out (pressure 1.0778 at 3-2).
- **Tin cites:** every Tin line the plan cites prints what it says. One path is wrong: `rules.gd:32` sits under `scripts/game/`; the line itself is correct.
- **Mutants:** I ran three on scratch copies of lead12_port.mjs:
  - MU-band fails 2a-L2 only.
  - MU-landing fails 2a-L6 only.
  - MU-clicks fails 2b-U4 only.
  - The unmutated port passes 13 of 13.
  - I checked MU-reach (U22 compares against the literal 1.10), MU-li, MU-mph, MU-stamina and MU-order by hand; each fails its named row.
  - Every mutant pattern matches 0 times in today's page, so each will match once after the port.
- **CPU cap:** B2 step 4 follows CPU-CAP-RULE.

## Blocking findings

**1. Row 2a-L9 contradicts the dials the plan ports (plan.md:145-146).**
- The plan says "`reach_cost`, `reach_stamina` defaults checked". But `dials()` is the measurement's set plus `reach_mph` only, and neither `cost` nor `reach_scale` is ported.
- The measurement never checked those two defaults. Its code skips unported dials (`unported.has(n) || got[i] === want[i]`, tin-pitcher-measure.mjs:574), and results.txt prints them empty: `defaults 2,35,...,40,,,,0.3,...`.
- So the builder must choose between adding two dials nothing reads (against R6 "Port only what the throw needs" and "Nothing left behind") and dropping the stated check.
- **What must be true:** the plan names which of the 18 dials' defaults the row checks, and every one it checks exists in the ported `dials()` and has a reader.

**2. `TAU` has no stated home in tl-pitching.**
- The ported `gauss` uses `TAU` (tin-pitcher-measure.mjs:246, defined at its :20).
- The page's `TAU` is private to tl-physics (index.html:416). `Builtins` exports only `clampf, deg_to_rad, rad_to_deg` (:1629).
- The builder would have to pick one of three: retype it (a second home of a value), export it from tl-physics (outside B1's stated edit scope), or inline `2.0 * Math.PI` (the port's text then departs from the measurement's).
- This is a choice left to the builder, and the standard says "a value that already has a home is referenced, never typed again".

**3. Q1's premise makes the measurement artifact live code, but its duplicate port is not addressed (plan.md:41-47, :52).**
- The plan copies the measurement's port into the page. The tracked artifact keeps its own copy: MeterLaw, ComputerMeter, ReachBack, Stamina, Bisect and PitchSpot at :48-436.
- B1 step 6 even runs that copy as a proof.
- If the artifact counts as a reader (Q1's reason for keeping `offset`), the repo ends with two live copies of the port. That breaks R6 ("reuse its code, not a second copy") and the standard's "Shared logic lives in one place".
- If it does not count, Q1's reason falls and R6's removal applies.
- R6's phrase also reads two ways: (A) copy the measurement's text rather than writing a fresh port; (B) the repo keeps one copy.
- **What must be true:** one ruling settles the artifact's status for both Q1 and the duplicate port, and the plan follows it before B1 starts. I have not picked a reading.

**4. R3's situation is typed in two places.**
- leverage-slice.mjs `SLICE { inning: 1, half: 0, ..., diff: 0 }` (plan.md:89) and the page's `PITCH_SITUATION = { inning: 1, half: TL.Leverage.TOP, diff: 0 }` (:101) encode the same rule.
- Because the slice holds `innings: 1` and diff 0..0, Tin's clamps make the page's `inning` and `diff` fields inert. A mismatch would never show.
- **What must be true:** the situation has one home. For example, `sliceSource` emits it into `Leverage` with `TABLE`, and the page reads it there.

**5. B2's write list does not match its steps (plan.md:190-215).**
- `contact-probe.mjs youth 2 A` overwrites the tracked `build-10/probe-results-oval.txt` (contact-probe.mjs:406; `git ls-files build-10` lists it) and creates `build-10/probe-run-<stamp>.jsonl` (:355-356).
- The `strategy` spec rewrites `.proof-8/strategy-table.txt` (shoot.mjs:1565).
- The capped runs' `-Log`, `-Err`, `-Rc` and `.watch.txt` paths are not named.
- **What must be true:** the plan lists these writes, says where the run logs go, and says what happens to the overwritten SHEET-10 tracked record.

Each blocking finding was confirmed by re-running its command (outputs quoted above).

## Non-blocking (9), FOR THE BACKLOG
- Defect, Minor: the plan names its probes `lead-probe1.mjs` and `lead-probe2.mjs` (plan.md:6). The files are `build-12/lead12_probe1.mjs` and `lead12_probe2.mjs`.
- Defect, Minor: R15 (shoot.mjs:1355-1357) is filed as "prints it". It is a rule on "the level's slowest pitch", which uses `throwAt`'s rated speed (:1036). Pitches can now be slower (down to 0.916 times rated at the effort floor). The recorded margins are about 1.0-1.26 s, so the outcome holds, but its premise has drifted.
- Defect, Minor: test-plan row S12 says it catches "rated speed". The landing never reads mph, so only S14 catches that.
- Defect, Minor: "every caller today passes 6 arguments" is not quite true. shoot.mjs:596 passes 4; it is harmless because outs defaults to 0.
- Defect, Minor: `now_mph` renames pitcher.gd's `mph_for` and moves it into `ComputerPitch`, beside the page's existing `TL.Pitcher`. The block header says "every function keeps its source's name". The header's list of deliberate differences should also record this, the `throw` extraction, and the card object that stands in for `rating_of` / `arm_slot_deg`.
- Idea, Minor: no node unit row catches `throw` ignoring `li` or getting the shift's units wrong; only browser rows S12 and S13 do. A scripted-stream row at LI 2.007 against LI 1.0 would catch the first at unit level.
- Idea, Minor: B1 step 6 (frozen-measurement parity) proves only that the artifact still runs against the page's TL, not the page's port. Its record should say so.
- Sheet ambiguity, for the orchestrator: R3 says "every outs and bases mask the Count can be in". The Count does sit at 1 out (the scoreboard shows it after a strikeout), but it never pitches there. The plan's F3 reading (one row) is traced and correct, and an off-slice read fails loudly with a console error. Please confirm the reading.
- Sheet gap: the sheet has no case table (pre-send checklist item 16), so the rows below cite Proof bullets and rule ids.

## Coverage
- The plan's 10 test-plan row groups were checked for whether they can run and can fail.
- Run on scratch copies: 2a-L2, 2a-L6, 2b-U4 (mutants killed) and the 13 parity rows on the port (13 pass).
- Checked by hand: U22, K-MPH, K-LI-READ, K-DRAWS (a), MU-order, MU-li.
- Not run: the S rows and the node checks, because the plan review has no build to run them on.
- Deviation: none.

## TEST PLAN (v2)
| id | checks what | basis | level | automate? | written by | must pass? | P | wrong version caught | status |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 13 Tin parity rows (2a-L1..L6, L9 per finding 1, RC-R2, RC-U1, RC-U6, 2b-U1/U2/U4) on the page port | Proof 1, R6 | unit | yes | B1 | yes | P1 | MU-band (2a-L2), MU-landing (2a-L6), MU-clicks (2b-U4) | not run |
| T2 | 2a-L7 mph part, K-MPH | R4, R2 | unit | yes | B1 | yes | P1 | MU-mph, MU-stamina | not run |
| T3 | U20, U22 including the `_red_edge` oracle | R1 reach-back, Proof 1 | unit | yes | B1 | yes | P1 | MU-reach | not run |
| T4 | K-LI-TABLE: page TABLE deep-equals `cut(tinTable())`; blob = ad3bf684 = page comment | R3 | unit | yes | B1 | yes | P1 | one hand-edited LI, or a stale blob, in a scratch page | not run |
| T5 | K-LI-READ: 12 counts against the FULL table, index from diff_min; `bases_mask` 0 and 5 | R3 | unit | yes | B1 | yes | P1 | MU-li | not run |
| T6 | K-DRAWS (a) scripted stream and (b) 10,000 seeded throws | MUST-PLAN 1 | unit | yes | B1 | yes | P1 | MU-order | not run |
| T7 | K0: new TL members present | R6 | unit | yes | B1 | yes | P2 | - | not run |
| T8 | (proposed) `throw` at LI 2.007 vs 1.0 on one scripted stream: offsets differ, and shift = landing_in / M_TO_IN | R3, MUST-PLAN 1 | unit | yes | B1 | yes | P1 | `li` not passed to `pressed`; shift left in inches | not run |
| T9 | S12: makePitch at LI 1 gives PITCHER_LI1 tallies and results.txt 1b/section-1 rows (browser: makePitch is in the main script, outside loadTL) | Proof 2 | integration | yes | B2 | yes | P1 | wrong card, tilt, stream or units | not run |
| T10 | S13: the page's own LI gives PITCHER_PAGE_LI; both rows printed with F5's reason | Proof 2, R3 | integration | yes | B2 | yes | P1 | LI not read; balls and strikes swapped in `pitchLeverage` | not run |
| T11 | S14: speed = `MeterLaw.mph(R, R, effort)`; efforts within range; at least one >1 per level | R4 | integration | yes | B2 | yes | P1 | speed left at `level.mph * speedRatio`; speedRatio dropped | not run |
| T12 | S6 residual EXACT | MUST-PLAN 3 | integration | yes | B2 | yes | P2 | - | not run |
| T13 | physics/play/pitch/backstop-check counts equal to before; pitcher-check PASS | Proof 3 | unit | yes | B1 | yes | P1 | collateral change | not run |
| T14 | capped strategy, swing, check, look, owner and contact-probe: 0 [FAIL], Console errors 0, 0 oracle disagreements | Proof 4, CPU-CAP-RULE | end-to-end | yes | B2 | yes | P1 | an off-slice LI read (console error); a broken pitch reader | not run |
| T15 | moved shots listed with what is seen; any other change compared pixel by pixel against index-before | Proof 4 | by-eye | no (look and feel) | B2 | yes | P2 | - | not run |
| T16 | the card exists once, as data, with a bb-1503 comment | R1 | unit (grep) | yes | B1 | yes | P2 | - | not run |
| T17 | each port exists once (B1 step 9); outcome of the R6 removal grep (after the ruling on finding 3) | R6 | unit (grep) | yes | B1 | yes | P1 | a second copy, or dead code | not run |
| T18 | Tin untouched: `git -C tin status --short` the same before and after | R7 | unit | yes | B1, B2 | yes | P2 | - | not run |

## FOR TASK.MD
No task.md was found; I worked from the files the prompt named, plus these:
- shoot.mjs:1029-1037 (`startMiddle`, `throwAt`) and :1355-1359 (R15)
- contact-probe.mjs:354-406 (the build-10 outputs)
- Tin `tests/exhibition/meter_law_cases.gd` `_l7` (:171-182)
- Tin `scripts/game/rules.gd:32`
- index.html:1629 (`Builtins` exports) and :416 (`TAU`)

Scratch files: C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12_mut/ (mutant copies and run.mjs) and C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv12_verdict.txt. Tracker task T1 stays open: the close command refuses a FAIL verdict ("the verdict line reads 'FAIL', not PASS").

LESSONS
- The prompt said to cite the sheet's case table (pre-send checklist item 16), but SHEET-12 has none (`grep -n "^## "` of the kept sheet: Why, What changes, Rulings, MUST-PLAN, Proof, Stop rules). The rows had to cite Proof bullets instead.
- The measurement's own comment claims more than its code does. tin-pitcher-measure.mjs:541-542 says the unported dials' "defaults are checked", but :574 skips them, and results.txt prints them empty. The plan inherited the claim. Read a reused check's code and its printed output, not its comment.
- A "keep it because X reads it" ruling (Q1) can quietly make X live code. Then X's own copy of the logic being ported becomes a duplicate. Test every keep-reason against the duplication rule too.
- `agent_tracker.py close --proof-verdict` refuses a FAIL verdict ("the verdict line reads 'FAIL', not PASS"), so a reviewer that fails a plan cannot close its own task.