FAIL
review-record: 1
review-agent: a0910069907e55369
review-description: [SHEET-8|plan-review|r1] review pitcher strategy plan
review-agent-start: 2026-12-14T13:09:44.923Z
review-saved: 2026-12-14T13:18:09.692051Z
review-state: kept
review-input: plan 99671cf417d478dfbc9c038c359dd17bbbfec0e1d6fa723397d2bcf3f6b0efae kept/plan.md
review-input: sheet 2627d45fec9ad7f34f91dac036e1e0560ecd6b57c107b434ed442365ee5f1029 kept/sheet.md


I graded the kept plan and sheet, the prototype, and the page and test files at these sha256 values: plan 99671cf4, sheet 2627d45f, `lead_tl-pitching.js` c4c88fe4, `index.html` b075c4e9, `shoot.mjs` 05882513, `physics-check.mjs` 57bfe877, `play-check.mjs` 0e424a3f, `lead_weights.txt` f80d384c. I hashed them at 05:09 and again at 05:17 PST, and nothing changed. `git status` shows only OVERNIGHT-CALLS.md modified among tracked files. I read no live Tin League files: every source was read with `git show`.

The port itself is faithful. I compared it with pitching_plans.gd, pitch_roles.gd, attack_zones.gd, pitch.gd (zone mapping, `aim_cell`, `call_zone`, `in_zone`, `weighted_index`, `kind_named`), pitch_miss.gd at e2fa660c^, count.gd, pitch_feel.gd and pitcher.gd (`PRACTICE_ROLES`, `best_pitch`). It matches line for line, except finding 8. The landing as aim plus miss matches pitch.gd at e2fa660c^, lines 190-193.

All 6 orchestrator calls and the 4 MUST-PLAN items are answered, and the Proof section is covered. The failures are in the builder sheets and the checks.

## Blocking findings

**1. P1. B1's write list leaves out files its own steps tell it to write.**
- `plan.md:151-152` allows only: `index.html`, `pitch-check.mjs`, `strategy-cases.mjs`, `build-8/B1-progress.txt`, `B1.done` and `.proof-8/b1/`.
- `plan.md:147` says builders never "touch a file outside their write list".
- But step 5 (`:189-191`) has B1 create `tl-blocks.mjs` and edit `physics-check.mjs` and `play-check.mjs`. Step 7 (`:199`) logs to `build-8/B1-mutants.txt`.
- As written, B1 either breaks its fence or has to stop. Broken rule: "every worker sheet leaves no choice open".
- What must be true: the write list names every file B1's steps create or edit.

**2. P1. The expected cases do not live in one file, and several are left for the builder to decide.**
Your rule is "the expected cases live in one file (strategy-cases.mjs) that both the node and browser checks import". `plan.md:173-185` homes only `SITUATION`, `INTENT`, `ROLE_SHARE`, `AIM_RING`, `HISTORIES`, `POINTS` and `MISS_TOL`. These are not homed:
- **P5 (`:271`):** "the 8 practice cases and the 30 Count cases of `lead_weights.txt`". The plan does not say whether the check reads the txt at runtime or types the values in. The 30 Count cases repeat `ROLE_SHARE`'s 10 rows, so the same values would have two homes.
- **P9 (`:275`):** where the Python-printed `unit_mean` / `t_mean` values live.
- **P1, P3, P4:** Tin League's run.gd cases, and `DEFAULT_ZONE` (pitch.gd:211, `{0.2159, 0.485, 1.036}`), which the prototype does not port.
- **P1:** the expected fastball family for the 768 histories over all 8 kinds.
- **`HISTORIES` (`:184`):** "the cells the `strategy` spec walks". Only their count (21) is given, not their contents.
- **P8 (`:274`):** how the "grown edges" are computed. If they come from `TL.Pitch.call_zone`, N9 cannot fail P8, because the check would use the function under test. Tin League's own case says it writes the call zone out instead (run.gd:708-712: "not read through `Pitch.call_zone`").

**3. P1. P6's instrument cannot see draw order, so N10 cannot fail it.**
- `plan.md:272` says the draws are "counted by a counting uniform". `randf` and `randi` each take exactly one uniform (prototype:77; the plan's `randi` is `floor(uniform*2^32)`).
- To check this, I built N10 on a scratch copy (`randi` drawn before the kind's `randf`) and ran `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/rv8_n10.mjs`:
  - `lead_tl-pitching.js uniforms per choose: 3`
  - `n10/lead_tl-pitching.js uniforms per choose: 3`
- Also, N10 as written ("moves aim_cell's randi before the kind's randf") cannot be a plain move: `aim_cell(kind)` needs the kind. So the builder has to invent the mutant's code.

**4. P1. Two browser rows name mutants that cannot reach them, so neither has a wrong version it actually catches.**
- **S1 / M2:** S1 calls `makePitch(L,b,s,n,hist,0)` with the history given directly (`:229-230`). M2 edits only `startPitch` (`:307`). S1 cannot fail on M2 (S11 can).
- **S5 / M5:** I ran `lead_probe1.mjs` against the prototype with the away-sign line removed (scratch `rv8/m5/`). Every level still orders the heart share heart ≈ attack > edge > expand > waste, and the waste share still rises in that order. For example, at 13U the heart shares are 28.5 / 29.1 / 15.0 / 8.7 / 3.0.
- S5's "HEART ~ ATTACK" has no tolerance, which is a choice left to B2.
- S5's stated "smallest 3.5 points, EXPAND to WASTE heart at 13U" is not in `lead_probe1.txt`, which shows 8.1 to 2.3 (5.8 points).

**5. P2. The plan leaves the block-loading logic duplicated and adds a third copy.**
- The plan extracts only `loadSource`. The `loadTL` body (create a vm context, then run each block) sits in both `physics-check.mjs:40-42` and `play-check.mjs:34-37`.
- `plan.md:187` has `pitch-check.mjs` "load the three blocks with play-check.mjs's own loadSource pattern", which is a third copy.
- Broken rule, from the code standard: "Shared logic lives in one place."

**6. P2. The shoot.mjs helper sharing cannot run as written, and the shots step adds a fourth copy of the step helpers.**
- `testRules` runs inside the page: `evaluate('('+testRules.toString()+')()')` at `shoot.mjs:282`. A "shared top-level `atBatHelpers()` that both functions call" (`plan.md:248`) cannot be reached from there, and the plan names no way to inject it. "`sim` and its helpers" does not say which helpers.
- The shots step (`:243`) prescribes "hitCase's stop / animatePitch pattern". That `stop` / `step` pair already exists three times, at `shoot.mjs:534-535`, `644-645` and `681-682`; this would be a fourth.

**7. P2. The plan adds a second call-zone rule beside one already ported.**
- `TL.Field.in_zone` (`index.html:651-654`) already tests "any part of the ball over any part of the zone", grown by `Bat.BALL_R`. A grep of index.html, shoot.mjs and both check scripts finds no callers.
- The prototype adds `Pitch.call_zone` / `in_zone` (prototype:80-87), and the plan never mentions the existing one.
- Broken rules: the sheet says "never a second copy of anything already ported", and the code standard fails "a second implementation of something the repo already has".
- What must be true: one home for the grown-zone test, or a written ruling on what happens to `Field.in_zone` and why.

**8. P3 (code standard). Two values are typed again where they already have a home.**
- **Prototype:47:** `CHOICE_WEIGHT: { 0: 1.5, 1: 1.0, 2: 0.5 }` sits right below `GOOD` / `NORMAL` / `OFF` (:43-45). The source keys it by name (`{GOOD: 1.5, NORMAL: 1.0, OFF: 0.5}`).
- **`plan.md:77`:** `BATTER.bats === "R"`, where `TL.Field.RIGHT = "R"` (`index.html:644`).
- B1 pastes the prototype verbatim, so the fix has to go into the prototype.

## Non-blocking: 10 findings

## FOR THE BACKLOG
1. **Defect, Minor.** `plan.md:66` says "the 4 readers" of `BALLS_FOR_WALK` / `STRIKES_FOR_STRIKEOUT`. There are 3: `index.html:5484`, `5496`, `5655`.
2. **Defect, Minor.** `plan.md:120` says the ball "sinks 0.08 to 0.18 m below ground". `lead_probe2.txt` shows that range is the drop from the crossing. The depth below ground at the mitt is 0.002-0.108 m, which matches OVERNIGHT-CALLS' "up to 0.11".
3. **Defect, Minor.** Stale citations: `clamp` is at `index.html:5356`, not 5355. The physics script list is at `shoot.mjs:172`, not 171. "Plate target" is at `shoot.mjs:558-559`, not 555-556.
4. **Defect, Minor.** `lead_probe4.txt` ("over 11 cases") predates the widened `lead_weights.txt`. `lead_probe4.mjs` now compares rows 9-10 against the wrong lines. My own re-run over all 38 cases (139 values) gives worst 3.529e-13, which passes P5's 1e-12.
5. **Defect, Minor (P2).** B2's shots (`:238-245`) set balls and strikes but never reset `game.kinds`. If the first two shots are both fastballs, the 3-0 pitch becomes CHANGE_SPEEDS and is not the pitch the scan found with an empty history.
6. **Idea, Minor.** R13 now reads its box from the kept file `index-v7.html` (lead call C4), so a live check depends on the reference copy.
7. **Idea, Minor.** The M-mutant mirrors copy `anim/` (`:304-305`). The fence says "never add `anim/*.glb` to anything"; please confirm that means git only.
8. **Defect, Minor (P2).** S8 (reproducibility) names no wrong version, for example a `makePitch` that uses `Math.random`.
9. **Defect, Minor.** `AIM_RING`'s wording "the fastball family high" is true only for the four-seam (the sinker goes LOW, the cutter OFF_PLATE). It is correct for the Count's 3 kinds.
10. **Defect, Minor (pre-existing debt).** The page's `BALL_R = 1.45 in` (`index.html:4137`) differs from `TL.Bat.BALL_R` (0.037 m).

## Coverage
- **Run:** the source comparison for every ported function; every plan citation, each printed on its own; the removal greps; the 38-case weights comparison; the N10 count test; the M5 band run; the `loadSource` / `loadTL` copies; and how the page functions are injected.
- **Not run:** `shoot.mjs` (the lead's), the browser rows, and the claim_check re-run (I used the plan's summary line).
- **Deviation:** I graded S1-S11 by reading their code paths, apart from the M5 run.

## TEST PLAN (v2, from the lead's plan)
| id | P | check | wrong version |
|---|---|---|---|
| T1 | P1 | `situation` over 12 counts x all histories (P1/S1/S11) | N1, N2; makePitch drops `kinds` |
| T2 | P1 | `intent` per count (P2/S2) | N3, N4 |
| T3 | P1 | aim rings and away side (P3/S4) | N5, M5 |
| T4 | P1 | role and kind shares, Youth with no curveball (P5/S3) | N7, N8, M3, M7 |
| T5 | P1 | draw count and order (P6) | N10, needs an order-aware rng |
| T6 | P1 | miss mean, axis, ratio, tails (P7/S6) | N6, N6b, M1, M4 |
| T7 | P1 | call zone at the edges (P8/S7) | N9 (edges written out independently), M6 |
| T8 | P2 | band shares per intent (S5) | needs a mutant that moves bands, e.g. WASTE without `band += 1` |
| T9 | P2 | reproducible by `seed|pitch|number` (S8) | `Math.random` in `makePitch` |
| T10 | P2 | physics 725/72/85 unchanged; check, swing, follow, swing-rig PASS | - |
| T11 | P3 | the table and 3 shots | - |

## FOR TASK.MD
- `index.html:651-654` (`Field.in_zone`)
- `shoot.mjs:282`, `534-535`, `644-645`, `681-682`
- run.gd:708-712
- pitch.gd at e2fa660c^, lines 176-195
- pitch.gd:211 (`DEFAULT_ZONE`)
- Scratch evidence: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/` (`rv8_w38.mjs`, `rv8_n10.mjs`, `m5/`)

Tracker task T1 is still open. I write no file, so it needs closing with the verdict file you save.

LESSONS
- A "counting uniform" cannot check draw order when every draw method takes exactly one uniform: `randf` and `randi` both counted 3 with N10's order swapped (`rv8_n10.mjs` output above). For an order rule, ask for an rng that records each method by name, or for values that depend on the order.
- Trace each named mutant's edit to the row's call path before accepting the row/mutant pair. S1 calls `makePitch` with the history given directly, so a `startPitch` mutant (M2) cannot reach it. The M5 run showed a band-share ordering row is blind to the away sign, because a ring uses |x|.
- A probe keyed by row index goes stale when its input file is widened: `lead_probe4.mjs` reads `want[i]` and still prints "over 11 cases" after `lead_weights.txt` grew to 38 rows. Re-run a cited probe against its current inputs.
- A plan's "shared top-level helper" in shoot.mjs is not reachable from functions that run in the page through `fn.toString()` (`shoot.mjs:282`). Check how a helper reaches the page before accepting the extraction.