FAIL
review-record: 1
review-agent: aa82c1a0438d2f874
review-description: [plan-7|plan-review|r3] review plan-7 v4
review-agent-start: 2026-12-14T10:35:34.730Z
review-saved: 2026-12-14T10:45:20.390164Z
review-state: kept
review-input: plan 196e18df6993d8b1d4e0ea4776b038b382541d940d6acba80b9b57cc5103bd5f kept/plan.md
review-input: sheet 44e5549630e5d5293871230050158fd92ba2a1b2e373378086712bfe3d19c1b9 kept/sheet.md


Graded state at 10:44Z. Hashes were identical at the start and at the end.
- **Kept copies, identical to the live files:** plan v4 196e18df..., SHEET-7 44e55496..., sheet-B1 4c85a528..., sheet-B2 b4929e9d..., sheet-B3 1b02cac1....
- **`index.html` and `shoot.mjs`:** dfb8ff90... and 8b54bf22.... `git status` lists neither, and `git diff --stat 00ea18c HEAD` for `index.html`, `shoot.mjs` and `anim/` prints nothing.
- **New files since the kept copies:** only the keep files, and SHEET-9's files under `artifacts/SHEET-9/`, which this plan does not touch.

## Review 2's blocking findings: all four are resolved

1. **The greps.** `python -B .proof-7/lead9_greps.py index.html` lists every HEAD hit exactly as plan.md:308-310 says, and each one is on a line B1 deletes. I ran the same twelve patterns over sheet-B1.md: B1's own code hits only `81 / 120` and `92 / 120` (sheet-B1.md:61, once each) and `.842` (:70, once). Its other hits are prose ("delete...") or the check list. So correct code prints 1, 1, 0, 0, 1, 0, and M14 (`92 / 120`) prints 2.
2. **The stop list's quotes.** Sheet lines 75 and 76-83 are now quoted correctly. One stray line is left (note 1).
3. **The mixer premise.** The plan's corrected premise matches three r170:
   - `PropertyMixer.js:171-177` writes a bone only when its value changed since the last update.
   - `AnimationMixer.js:627` and `:655-664`: `setTime` runs `update`, which swaps the two value slots.
   - R12r's read order, `clipPose(u)`, `clipPose(t)`, then `pose(u)`, `pose(t)`, is safe: `u ≠ t` and `u ≠ t_prev` for every frame, because `(n+60) % 152` never equals `n` or `n-1`.
   - Probe 4 run 4 (`lead8_probe4-4.txt`): 23 released frames, worst released-vs-clip 7.7e-4 rad, worst driven off-axis 1.2e-7 m, 0 violations.
   - M12b moves the arm 0.186-1.007 rad on all 23 released frames, against the 0.002 gate.
4. **The port.** I printed each row of the port table (plan.md:166-172) against `arm_ik.gd` at HEAD: :42-71, :57, :60, :75-76, :80-109, :114-132 and :148-162. The prototype (`lead8_probe4_fn.mjs:39-76`) has both fallbacks, both guards and the knob pole. The hand roll (:17-21), `map` (:38-41), the bottom-arm reach (at_bat_swing.gd:1654) and `force_update_transform` (:1670) are listed as not ported, each with a reason. The three adaptations still hold.

## Blocking findings

**1. The `time` getter is dead code left beside what replaced it.**
- **Where:** sheet-B1.md:38-40 has `loadRig`'s `pose` "also records `time = ...`" and returns `get time() { return time; }`. sheet-B1.md:100 has `loadSwing` return `get time() { return r.time; }`. plan.md:66 has "plus a `time` getter".
- **Why it is dead:** plan v1 read `hitter.time` in R1, R5, R6 and R7 (`.proof-7/plan-7-v1.md:135`, `:139-141`). v2 replaced those reads with the pose-call log (plan.md:237-239, "[PR1 note R7]"). Nothing reads the getter now.
- **Evidence:** `grep -n 'time getter\|\.time\b\|get time' plan.md sheet-B1.md sheet-B2.md sheet-B3.md` prints only the definitions: plan.md:66 and sheet-B1.md:38, :40, :100.
- **Other readers:** `loadDelivery` returns `{pose, place, inHand, scale, duration}` with no `time`. B2 reads `hitter.pose`, `clipPose`, `batLine`, `topHand` and `bones`, never `time`.
- **Rule:** code standard, "Nothing left behind. What a change replaces is deleted in the same change: the old path, dead code...". Also on its FAIL list: "dead code, or an old concept left beside its replacement". Plan-review checklist: "no step breaks a STANDARD item".
- **What must be true:** no `time` getter and no `time` recording in `loadRig` or `loadSwing`, unless a named reader needs them.

## Non-blocking findings: 6

FOR THE BACKLOG
1. **Defect, Minor:** plan.md:293, "Only one agent at a time runs shoot.mjs or Blender.", sits under "Stop conditions (from the sheet, word for word)". The sheet has no such line (`grep -n 'one agent' sheet.md` prints nothing). It changes nothing that gets built.
2. **Defect, Minor (the prototype's frame 152):**
   - The prototype builds its own mixer with the default LoopRepeat (`lead8_probe4_fn.mjs:15`). The page uses LoopOnce with clampWhenFinished, and resets `paused` on every pose (index.html:5034-5039).
   - The float32 clip duration is 1.2666666507720947, just under 152/120 = 1.2666666666666666 (`rv7c_f32.py`). So the prototype's frame 152 wraps to clip time ≈ 1.6e-8, which is the stance.
   - So "frames 98-100 and 123-152 are held" (plan.md:226), and the expected lists B1 is given, are not measured at frame 152 on the page's real last pose. These are expected values only; B1's probe measures them.
3. **Idea, Minor:** sheet-B2.md:19 says "Read every value from `proof`; type none". But B2 must type 120 and 152 for `u = ((n + 60) % 152) / 120` and for "every 1/120 s frame" (plan.md:255-257). The clip's 120 Hz key rate has no home: B1 types it twice in one line (sheet-B1.md:61), and 152 is duration × 120. A named rate, exposed in `proof`, would give both one home.
4. **Defect, Minor (P2, R19/M19):**
   - B2 builds `b2_pitcher.mjs` on `lead7_probe2.mjs`'s harness, which reads `../index.html` (lead7_probe2.mjs:41).
   - B3 copies it into `.proof-7/mut/M19/` (sheet-B3.md:17-18), where `..` is `.proof-7/mut/`.
   - Neither sheet says how the copy finds that mirror's `index.html` and `index-v6.html`.
   - B3 also has no unmutated control run per mirror.
5. **Idea, Minor (P3):** several ported branches are run by no row: `elbowTarget`'s `dir x UP` and `dir x RIGHT` fallbacks, its `len < 1e-4` return, and `aimBone`'s zero-length return. They cannot fire on this rig. A unit row with built inputs would pin them (T21).
6. **Defect, Minor:** plan.md:22 gives the base as "HEAD 00ea18c", but HEAD is now e8bbdda. That commit holds only sheets and docs; `index.html`, `shoot.mjs` and `anim/` are unchanged.

## Coverage
- **Checked:**
  - All four of review 2's findings, as above.
  - The plan's arithmetic: LOAD_START 0.808, WHIP_S 33.3 ms, release frames 0.808 s and 0.842-1.017 s.
  - Every case row's mutant against its gate, by reasoning; nothing was run.
  - The order of declarations: `L` (4191), `mix` (4198), `RELEASE` (5023), `BATTER` (4178) and `IN` (4131) are declared before the swing code; `clamp` and `batterFor` are hoisted function declarations. So `loadSwing`'s call to `batLine()` at load time has no temporal-dead-zone (TDZ) error.
  - `crossing` and `pitchAt(flightMs)` are the same point: both are taken at `time_at_z(FRONT_Z)`, index.html:1124-1130 and :5301.
  - The text B1 deletes or replaces: the turf shader (4555-4643), `selectLevel` (5944-5981), `battingGlove` (`side` is still used after its quaternion line goes) and `uniform`'s limb indices.
  - B2's and B3's sheets agree with the case table, including M12b's exact edit and M14's spacing.
- **Fetched:** three r170 `AnimationAction.js`, to settle LoopOnce: the end pauses the action (lines 497-536), and a paused action's time scale is 0 (:436-446).
- **Not run:** shoot.mjs, Chrome and Blender, as instructed.
- **Tracker:** T1 is left open. I write no file, so the agent that saves this verdict closes T1 with it.

## TEST PLAN v3 (same ids; the case ids are from plan.md:241-266)

| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| T1 | load before release | req 1; R1, R2 (M1, M2) | unit + integration | yes | B2 | yes (P1) | in plan |
| T2 | tap to contact pose | req 2; R3, R8 (M3, M8a, M8b) | unit | yes | B2 | yes (P1) | in plan |
| T3 | follow-through rate | req 2; R4 (M4) | unit | yes | B2 | yes (P1) | in plan |
| T4 | swinging strike | req 2; R16, R16pre, R16live (M16) | integration | yes | B2 | yes (P1) | in plan |
| T5 | hold, then return | req 3; R5, R6 (M5, M6a, M6b) | integration | yes | B2 | yes (P1) | in plan |
| T6 | Slow x4 | req 4; R7 (M7) | integration | yes | B2 | yes (P1) | in plan |
| T7 | physics, follow, 0 console errors | req 4, 7; R17, R18 | integration | yes | B1, B2 | yes (P1) | in plan |
| T8 | middle cell | req 6; R9 (M9a, M9b) | integration | yes | B2 | yes (P1) | in plan |
| T9 | 3x3 grid | RULING; R9g | integration | yes | B2 | report | in plan |
| T10 | bat angle | RULING; R10 (M10) | integration | yes | B2 | yes (P1) | in plan |
| T11 | both hands on the bat | req 5, RULING 2; R11, R12 (M11, M12a) | integration | yes | B2 | yes (P1) | in plan |
| T12 | view A | req 7 amended; R13 (M13) | end-to-end | yes | B2 | yes (P1) | in plan |
| T13 | `file://` | req 8; R20 (M20) | end-to-end | yes | B2 | yes (P1) | in plan |
| T14 | one source for clip times | req 8; R14 (M14) | unit | yes | B2 | yes (P2) | in plan (finding 1 of review 2 resolved) |
| T15 | pitcher unchanged | refactor; R19 (M19) | integration | yes | B2 | yes (P2) | in plan; mirror path open (note 4) |
| T16 | shots opened and described | Proof; sheet-B2 step 6 and Runs | by eye | no | B2 / Lead QA | yes | in plan |
| T17 | release rule | RULING 2; R12r (M12b) | integration | yes | B2 | yes (P1) | in plan (resolved) |
| T18 | hip pole | RULING 2; R12p (M12c) | integration | yes | B2 | yes (P1) | in plan (resolved) |
| T19 | B1's deleted-name greps and R14 on B1's tree | plan B1 checks; `lead9_greps.py` | unit | yes | B1 | yes (P2) | in plan (resolved) |
| T20 | a repeated pose does not drift | RULING 2 premise; R12i | integration | yes | B2 | yes (P2) | in plan |
| T21 | `elbowTarget` fallbacks (pole along the arm; arm along UP) and the `len` and zero-length returns, on built inputs, matching arm_ik.gd:87-109 and :116-119 | RULING 2 "port" | unit | yes | B2 (not in any sheet) | P3 | not in plan (note 5) |
| T22 | turf shadow follows the feet: `shadow()` centers at each foot's ankle-to-toe midpoint, with the uniforms written by `poseBatter` | plan "Other changes: Turf shadow" | unit | yes | B2 (not in any sheet) | P3 | not in plan; shots only |

Change log v3:
- Every row's basis now cites its case ids.
- T20-T22 are added.
- T14, T17, T18 and T19 are unblocked.

## FOR TASK.MD
- three r170 `src/animation/AnimationAction.js:357`, `:436-446`, `:497-536`. The fetched copy is `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7c_dl/AnimationAction.js`.
- The fetched mixer sources from review 2: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7b_PropertyMixer.js` and `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7b_AnimationMixer.js`.
- index.html:5034-5039 (LoopOnce, `paused=false`), :1124-1130 and :5300-5308.
- TL `arm_ik.gd:14-22`, `at_bat.gd:136` and `at_bat_swing.gd:68-73` and `:1640-1670` (all at HEAD).
- `.proof-7/lead8_probe4-3.txt` and `.proof-7/lead8_probe4-4.txt`.
- My scratch scripts: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7c_b1pat.py` and `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv7c_f32.py`.

## LESSONS
- **three's LoopOnce with clampWhenFinished pauses the action the first time `setTime` reaches the clip's end** (AnimationAction.js:510-526, r170). A paused action has a time scale of 0 (:436-446), so every later `setTime(t)` evaluates the clip at time 0. The page avoids this with `action.paused=false` in `pose` (index.html:5038). A prototype that builds its own mixer gets LoopRepeat by default, which wraps `t >= duration` back to 0. Here the float32 duration (1.26666665) is under 152/120, so the prototype's last frame was the stance. When a plan cites a prototype's numbers, compare the prototype's loop mode and clamp with the page's.
- **An accessor kept for checks outlived the checks that read it.** v2 replaced v1's `hitter.time` reads with a pose-call log, and the getter survived two reviews. When a fix round changes what a check reads, grep the old accessor's definitions for any reader left.