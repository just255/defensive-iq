FAIL
review-record: 1
review-agent: a6fb3f1276c5d3d86
review-description: [SHEET-7|plan-review|r1] review plan-7
review-agent-start: 2026-12-14T09:59:26.018Z
review-saved: 2026-12-14T10:09:43.027157Z
review-state: kept
review-input: plan ffa2ba3ff10d23d9873f889afdb1a945929a2d5e13097eae3bf20175d4484641 kept/plan.md
review-input: sheet 9b025e2cc14824aaa6615b78397729edc1a21658c5295985ae26b03d877f5463 kept/sheet.md


Graded state: the kept plan (sha256 ffa2ba3f...) and kept sheet (9b025e2c...), identical to the live `plan-7.md` and `SHEET-7.md`. `index.html` (dfb8ff90...) and `shoot.mjs` (8b54bf22...) are clean against HEAD 00ea18c. I hashed everything at 01:59 and again at 02:08 PST and nothing changed in between.

## Blocking findings

1. **The 3x3 grid is missing from the plan.** The sheet asks for it three times:
   - Calls: "For the other eight cells of a 3x3 grid over the zone, MEASURE the sweet spot's distance ... and report it" (sheet.md:64-65).
   - RULING: "The 3x3 grid is still measured and reported." (sheet.md:80).
   - Proof: "(and the 3x3 grid, reported)" (sheet.md:95).
   
   Grepping `3x3|grid|eight cells|cells` in plan.md finds only R3's "60 Hz frame grid" (plan.md:137) and R8's "1 ms grid" (plan.md:142). No row, spec step, builder task or definition of the eight cells exists. Rule broken: the plan must meet the whole sheet (plan-review checklist).

2. **`tapMs` stores a value the code already holds.** The plan has `swingAt` add `tapMs: elapsedMs` and builds `tapTd = RELEASE + game.swing.tapMs / 1000` (plan.md:89-90). But `Contact.resolve` already returns the tap time on every result, misses included:
   - index.html:1408: `const t_contact = Number(swing.click_t) + Swing.swing_time(type);`
   - index.html:1416: the base `out` object (also used for `swinging_strike`) carries `t_contact: t_contact`.
   - `animatePitch` already reads it at index.html:5799 (`elapsed>=1000*play.t_contact`).
   
   So `game.swing.contact.t_contact` is the tap. Rule: "One source of truth for values ... a value that already has a home is referenced, never typed again", and "A new state variable can duplicate an existing one under a different name".

3. **Deleting `uniform()`'s inner `pose()` leaves `span()` as dead code, and the plan does not list it.** `span` is defined at index.html:4714, and its only callers are inside that `pose()` (index.html:4988, 4997, 4999; grep of lines 1-6000). Neither the delete list (plan.md:57-59) nor B1's re-grep list (plan.md:183: `trousers`, `hitter.pose`, `u.batter`, `batter.x`) names it. Rule: "Nothing left behind ... dead code".

4. **R13, the P1 view-A gate, does not say what it measures.**
   - **Which pitches is not stated.** The plan's evidence covers one pitch: `lead7_probe2.mjs:139` throws only `x: 0, y: 0` at HS. `makePitch` aims at up to `TARGET.maxX: 1.36` half-plates (index.html:4172, 5270), so inside pitches pass much closer to the batter at x≈-0.5.
   - **How the real figure is masked is not stated.** The cited method `lit` counts a pixel when `px[i] > 60` in the red channel (`lead7_probe2.mjs:158`), and the probe drew a **black** stand-in (`:141`). The real batter's ivory gloves (`0xfffbeb`), cloth pants (`0xfff2d5`) and rawhide bat (`0xd48643`) (index.html:4701-4704) also count as lit. Coverage by those parts would read as 0, so the gate could not fail for them.
   
   As written, the builder chooses both. Rule: "every worker sheet leaves no choice open", and checks must be able to fail.

5. **The plan settles a conflict between two sheet rules on its own.** Requirement 5 says "with the bat held in his hands through the whole swing" (sheet.md:52-53), and the RULING says "No arm IK in this job" (sheet.md:75). The plan measures the top hand 0.074-0.093 m off the bat at contact and 0.105-0.132 m at 1.0 s (plan.md:30-31). It then gates the top hand only for clip times 0..SWING_LOAD and files the rest as "the P2 finding" (plan.md:146). That is a stated limit that answers a requirement with a backlog line, which the reviewer checklist marks as blocking. Choosing between "held through the whole swing" and "no IK" is the orchestrator's call, not the lead's.

6. **Two P1 rules have no wrong version to catch.**
   - **Swinging strike.** Requirement 2 says "A swinging strike swings through the same way". Its row R16 names no mutant ("none", plan.md:150). The case is reachable, because `playPitch` pitch 1 is a fixed 115 ms-early miss (shoot.mjs:422-429). A wrong version to name: the whip is keyed to `contact.kind === 'in_play'`.
   - **Works from `file://`.** Requirement 8's `file://` clause has no row at all. B1's `B-13u A-13u` run does load the page from `file://` (shoot.mjs:803, 835), but the case table is "the one home for the cases" (plan.md:128) and that run is not in it. A wrong version to name: the clip is fetched by URL instead of read from the embedded base64.
   
   Rule (c): "a P1 check that names no wrong version it catches".

## Non-blocking findings: 13

**FOR THE BACKLOG**
- Defect, Minor: R3's gate `<= 50 ms` is the same number as the expected worst case. My simulation gives a worst of 49.99999999999982 ms (`rv7_r3.mjs`, `rv7_r3b.mjs`), so a builder's own float arithmetic could fail correct code. The plan should state a tolerance.
- Defect, Minor: R7 does not say the frame read must happen after `animatePitch`'s `poseBatter` in the same frame. A read one frame late gives 133.3 ms plus two frame gaps, which is outside the "± largest frame gap" tolerance.
- Defect, Minor: R14 counts `.675` and `.7667` "in index.html's code" with an expected count of 0, while B1 is told to write each constant "with its source in a comment". Whether comments are counted is not stated.
- Idea, Minor: R15 reads only constants, so with the shipped values it cannot fail. It is a premise check, not a rule check.
- Defect, Major: Nothing checks that the pitcher is unchanged after the `loadDelivery` split and the `uniform()` edits. `index-v6.html` and `shots-v6/` exist and could be used for a pixel comparison.
- Idea, Minor: Replacing the batter's `trousers()` with the pitcher's thigh/shin forms changes how he looks: the seam moves to the thigh only. This is the lead's choice under requirement 5 ("keeps today's look"), and the orchestrator should confirm it.
- Idea, Minor: The held pose (load or end of follow-through) snaps to stance on the next pitch's first windup frame. The plan does not state this.
- Defect, Minor: The write lists don't match the work. B1 has no write path for its R9/R10 probe. B2 writes `.proof-7/swing-tophand.png`, which is outside its `.proof-7/b2_*` list.
- Defect, Minor: `swing-rig` must be added to the runTests list at shoot.mjs:831. Otherwise `split('-')` at shoot.mjs:820 turns it into a shot with `level=rig`.
- Defect, Minor: The bat rings `.84` and `.823` encode `BAT_LEN` minus offsets. Only the last ring is planned to read `BAT_LEN`.
- Idea, Minor: Requirement 5's look (head, helmet, jersey and gloves on their bones) is checked by eye from the shots only. The sheet does prescribe those shots.
- Idea, Minor: R9 should compute its middle ball on its own, not reuse the ball `place()` was given.
- Idea, Minor: index.html:5389 types `/ 60` for the trail. It is probably a different rule from `DISPLAY_HZ`, but someone should check that.

## Coverage

What I confirmed against the code:
- Pitch clock: windup `t`, then RELEASE at the release frame, then `RELEASE + elapsed/1000` (5779-5796); it never runs backwards.
- `handlePointer`'s window (5747).
- Slow x4's `stretch` in both clocks (5779, 5795, 5748).
- The stop condition (5825).
- `throwPitch`'s `flightMs` and `crossing` are the same `FRONT_Z` plane (5301, 1124-1131).
- `Bat.make` inline in `_head_on` (1460); TL exports `Bat` (1131-1132 of the physics block).
- The R14 literal counts today: `.842` = 1, the rest 0.
- The probe's tilt scan: tilt 0 gives 0.217-0.26 m, so M9a is killed. In the view-A stand-in, the zone-line hits are non-zero during the whip, so that half of the check can fail.
- R2, R4 and R8 simulated: they pass correct code with 0 violations.

What I did not run: shoot.mjs and Blender (by instruction), and the M13 kill (it cannot be settled before the build). For the 120 fps time base between TL and the GLB, I accepted the plan's measured R9 numbers.

## TEST PLAN (v2)

| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| T1 | load reached before release (margin and live) | req 1; plan R1 | unit + integration | yes | builder | yes (P1) | not run |
| T2 | tap to contact pose ≤ 50 ms on a 60 Hz grid, with a stated tolerance | req 2; plan R3 | unit | yes | builder | yes (P1) | not run |
| T3 | follow-through at 1x | req 2; plan R4 | unit | yes | builder | yes (P1) | not run |
| T4 | swinging strike and foul whip the same; wrong version: whip keyed to kind | req 2; plan R16 | integration | yes | builder | yes (P1) | not run |
| T5 | no-tap hold, then back to stance | req 3; plan R5/R6 | integration | yes | builder | yes (P1) | not run |
| T6 | Slow x4 stretches the swing | req 4; plan R7 | integration | yes | builder | yes (P1) | not run |
| T7 | physics, follow, 0 console errors | req 4, 7; plan R17/R18 | integration | yes | builder | yes (P1) | not run |
| T8 | middle cell ≤ 0.10 m per level, ball computed independently | req 6; plan R9 | integration | yes | builder | yes (P1) | not run |
| T9 | 3x3 grid measured and reported | RULING, sheet.md:80 | integration | yes | builder | report | missing in plan |
| T10 | bat vertical angle within band | RULING; plan R10 | integration | yes | builder | yes (P1) | not run |
| T11 | hands on the bat (bottom hand gated; top hand per orchestrator call) | req 5; plan R11/R12 | integration | yes | builder | yes (P1) | blocked on finding 5 |
| T12 | view A, release to tap: 0 px over the stated pitch set, figure masked in one flat color | req 7 amended; plan R13 | end-to-end | yes | builder | yes (P1) | blocked on finding 4 |
| T13 | works from `file://`; wrong version: clip fetched by URL | req 8 | end-to-end | yes | builder | yes (P1) | missing in plan |
| T14 | one source for clip times (comment rule stated) | req 8; plan R14 | unit | yes | builder | yes | not run |
| T15 | pitcher unchanged against `index-v6.html` | refactor | integration | yes | builder | yes (P2) | missing in plan |
| T16 | look and shots opened and described | req 5, Proof | by-eye (the sheet prescribes shots) | no | builder / Lead QA | yes | not run |

## FOR TASK.MD
No `task.md` was named. Sources I used: `index.html:1404-1416` (`t_contact` on every result), `:4700-4704` (kit colors), `:4172` (TARGET bounds), `:5255-5275` (`makePitch`), `.proof-7/lead7_probe2.mjs:139-176`, `.proof-7/lead7_probe2-1.txt` (tilt scan), `shoot.mjs:397-448` (`playPitch`), `:803-835` (`file://` vs `/proof/`). My scratch scripts are `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7_r3.mjs` and `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7_r3b.mjs`.

## LESSONS
- The prompt said the sheet has a case table (pre-send checklist item 16). SHEET-7 has none: a grep of sheet.md finds no case ids, only the Requirements, MUST-PLAN and Proof sections. I graded against the requirements instead. Prompt templates should not assume a case table exists.
- A new "tap time" field can duplicate a value under a name no grep would link. Here `Contact.resolve` already returns `t_contact` (= the tap) on every kind (index.html:1416). Grep the physics result's fields before a plan adds timing state.
- A pixel-coverage check copied from a probe that used a black stand-in (`px[i] > 60`, `lead7_probe2.mjs:158`) cannot see coverage by bright parts of the real figure. Check a borrowed pixel method against the colors of the real objects it will render.