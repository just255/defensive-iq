FAIL
review-record: 1
review-agent: a557516e9181ea195
review-description: [SHEET-7|plan-review|r2] review plan-7 v3
review-agent-start: 2026-12-14T10:17:08.279Z
review-saved: 2026-12-14T10:25:35.494986Z
review-state: kept
review-input: plan 829527c8b7ba7972179e104aabacba246635e8e4c6e5044bdf402eb282b0cc00 kept/plan.md
review-input: sheet 44e5549630e5d5293871230050158fd92ba2a1b2e373378086712bfe3d19c1b9 kept/sheet.md


Graded state at 02:24 PST: kept plan v3 (829527c8...), kept sheet (44e55496...) and kept sheet-B1 (c234e136...). Each is byte-identical to the live `plan-7.md`, `SHEET-7.md` and `build-7/sheet-B1.md`. `index.html` (dfb8ff90...) is identical to `index-v6.html`, and `shoot.mjs` is 8b54bf22..., both unchanged since round 1. I hashed everything at the start and again before this verdict, and nothing changed. Two files written after the kept copies are not graded here: `build-7/sheet-B2.md` (803410b3...) and `build-7/sheet-B3.md` (bd2443b4...).

## Round-1 findings
All six are resolved.
1. **The 3x3 grid** is now row R9g (plan.md:210). Its cell centers at ±2/3 match `throwPitch`'s units (index.html:5297-5298) and the frame's grid lines at ±1/6 (index.html:4682).
2. **The tap time** is now `RELEASE + game.swing.contact.t_contact`. This matches index.html:1408, :1416 and :5313-5315.
3. **`span`** is deleted. Its only callers are 4988, 4997 and 4999.
4. **R13** now names its pitch set and its masking. The frame's lines are bright (index.html:4686-4688: red .88-1.0 at alpha .42-1), so the `> 60` threshold on red can see them.
5. **The top hand** is answered by RULING 2 and implemented in R12/R12r/R12p. New findings 3 and 4 below are about that port.
6. **The missing P1 rows** are added: R16/M16 and R20/M20. Chrome is launched without `--allow-file-access-from-files` (shoot.mjs:15-21), so M20's `fetch` of the clip can fail from `file://`.

## Blocking findings

**1. Four checks fail correct code, and R14 cannot catch M14.** Rule: "A check proves something only if it can fail, and only if correct code passes it."
- **R14's `81/120` and `92/120`:** B1 dictates `const SWING_LOAD = 81 / 120, SWING_CONTACT = 92 / 120;` with spaces (sheet-B1.md:59). R14 counts the literals `81/120` and `92/120` with no spaces and expects 1 each (plan.md:217, sheet-B1.md:154). Today's code has 0 of either spelling (`grep -c` → 0). So correct code counts 0 and 0, and R14 fails. M14 types `92/120` into `place`, which raises that count to 1, so the row passes for the mutant.
- **The `hitter.pose(` grep:** B1 expects 0 hits (sheet-B1.md:154, plan.md:255). But B1's own `poseBatter` line is `hitter.pose(swingClipTime(td, ...` (sheet-B1.md:99).
- **The `u.batter` grep:** B1 expects 0 hits, but its own code writes `u.batterScale.value = hitter.body.scale.x` (sheet-B1.md:101), which contains `u.batter`.

  These were the class's only members: the other deleted names (`trousers`, `span(`, `batter.x`, `uniform vec2 batter`) do not appear in B1's new code.

**2. The stop list quotes the sheet wrongly.** plan.md:238-239 says it quotes the sheet word for word: "from the RULING, 'No arm IK in this job.'" The sheet no longer says that. `grep -n "No arm IK" sheet.md` finds only sheet.md:75: "No arm IK for PLACEMENT". RULING 2 (sheet.md:76) now orders the port, so this stop line forbids B1's step 8b. Rule (a): a claim about a file that a command disproves.

**3. R12r's kill of M12b depends on a call order the plan does not state, and its premise about the mixer is false.**
- **The premise:** plan.md:154-155 says "the mixer rewrites every arm bone from the clip on each pose call, so nothing accumulates".
- **What three r170 does** (the page loads it, index.html:305): `PropertyMixer.apply` writes to the bone only when this update's value differs from the previous update's (`if ( buffer[ i ] !== buffer[ i + stride ] ) { binding.setValue(...)`, PropertyMixer.js:171-177). `setTime` runs `update` (AnimationMixer.js:655-664), and `update` swaps the two value slots each call (AnimationMixer.js:627).
- **The consequence:** if `hitter.clipPose(t)` runs after `hitter.pose(t)` at the same `t`, the bones keep the IK'd rotations. R12r would then compare the IK'd arm with itself.
- **The mutant survives:** under M12b, if `released` is still recorded, the released frames pass the comparison and the release count stays 23. M12b survives.
- **What must be true:** the plan fixes the order (read the clip arm before `pose(t)`, coming from a different `t`), or reads the clip arm in a way that cannot be stale, and it corrects the premise.
- **Live page:** I expect no visible effect, because one IK pass is exact and running it again on the same target changes nothing. That is reasoned, not measured.

Rule (c), a check that cannot fail as specified; rule (a), a false premise.

**4. The port is not "line for line except three adaptations".**
- **The pole is measured from a different point.** TL builds the top arm's pole from the KNOB: `var pole = ArmIK.hip_pole(ab._rig, knob_want)` (at_bat_swing.gd:1653, reused at :1669), and `hip_pole` returns `(root + 1 m up - target)` where `target` is that knob (arm_ik.gd:75-76). The plan, B1 and the prototype use `Hips world - target`, where `target` is the top-hand target (sheet-B1.md:118; lead8_probe4_fn.mjs:67). Adaptation 3 (plan.md:172-174) changes only the hip point, so this fourth change is not stated.
- **A fallback is dropped.** The plan says `elbowTarget` is line for line, "the `UP` fallback" (plan.md:148-149). TL's second fallback, `dir.cross(Vector3.RIGHT)` (arm_ik.gd:105-106), is missing from the prototype (lead8_probe4_fn.mjs:46).
- **Guards are dropped.** The `l_upper/l_fore < 0.01` and `target.distance_to(shoulder) < 0.0001` early returns are gone (arm_ik.gd:57-61).
- **What must be true:** each of these is either ported or listed as an adaptation with its reason.

Rule (a), and RULING 2's "port ... as used at at_bat_swing.gd:1653-1669 - the hip pole".

**My judgment of the three stated adaptations:** all three are justified.
- **Knuckles as the chain's end:** one pass is exact, because the forearm carries the knuckles rigidly and the law of cosines gives `|elbowTarget - target| = lFore`.
- **`TOP_GRIP` 0.174 against TL's 0.11:** TL's 0.11 is measured from a wrist placed at the knob (arm_ik.gd:53, 68; at_bat.gd:136 `TOP_HAND_UP := 0.11`). Ours is 9 cm above the knob.
- **The pole at `Hips`:** TL's own comment (arm_ik.gd:31-33) says the pole points toward the hip.

**What the R12 checks catch:**
- **M12a** (no IK) fails R12 at contact: 7.4-9.3 cm against a 5 cm gate.
- **M12c** (pole flipped) fails R12p for the right reason. Its dot product equals the hip's offset across the line times the elbow's offset, and that offset is about 9 cm at the worst reach fraction, 0.945.
- **M12b** (never released) is killed only once finding 3 is fixed.

## Non-blocking findings: 7

FOR THE BACKLOG
- **Defect, Minor (two copies in B1):** step 8 tells the gloves to compute `(pinky+index)/2` in the hand frame (sheet-B1.md:73-77), but 8b says the gloves use `knuckles()` with "no second copy of that midpoint" (sheet-B1.md:110-111). The knuckle line Index1 - Pinky1 is also built twice: once for the glove's y, once as the bat's `line`.
- **Defect, Minor (M20's kill rule):** plan.md:194 says a mutant is killed only by its `[FAIL] <id>` line, but M20 runs `B-13u`, which prints no such line. sheet-B3.md:22 already makes an exception for M20.
- **Defect, Minor (R9's ball):** R9 builds its own ball from `delivery.inHand(RELEASE)`. That reads the grip of the pitcher's current pose (index.html:5132-5136), so the check must pose the pitcher at RELEASE first, as `selectLevel` does (index.html:5975).
- **Defect, Minor (B1 step 1):** the embedding script's path is not named. `.proof-7/b1_*` is the fence slot for it.
- **Idea, Minor:** `batModel(scene)` is re-parented at once by `r.wear('LeftHand', bat)`, so its parent argument does nothing.
- **Idea, Minor:** the R12r prototype printed 3 decimals and sampled every 6th follow-through frame (lead8_probe4-1.txt). The ≤ 0.001 m bound for the driven frames 98-100 and 123-152 is first proven at build time.
- **Idea, Minor:** the top arm snaps where the release rule flips (frames 97/98, 100/101, 122/123). That is TL's rule; the orchestrator should look at `swing-follow`.

## Coverage
- **Confirmed:**
  - The plan's arithmetic: LOAD_START 0.808, WHIP_S 33.3 ms, the 2.75x speed-up.
  - The call sites: index.html:5780-5797, 5834-5840, 5967-5980, 6002-6009. Nothing references `hitter` or `bat` outside the deleted lines and `selectLevel`.
  - The shapes of `wear`, `loadDelivery` and the return value (5024-5139).
  - The turf shader's lines being replaced (4635-4643).
  - `batterFor` (5290) and `Bat.make` used inline in `_head_on` (1460).
  - The TL source at HEAD: all of arm_ik.gd, and at_bat_swing.gd:60-80, 115-126 and 1630-1685.
  - The prototype and its output, every level.
- **Not run:** shoot.mjs, Chrome and Blender (by instruction). I fetched three r170's `PropertyMixer.js` and `AnimationMixer.js` from jsdelivr (the URL the page imports) into the scratchpad as `rv7b_*`.

## TEST PLAN (v2, same ids as round 1)

| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| T1 | load before release | req 1; R1/R2 | unit + integration | yes | B2 | yes (P1) | not run |
| T2 | tap to contact pose ≤ 50 ms + 1e-6 | req 2; R3/R8 | unit | yes | B2 | yes (P1) | not run |
| T3 | follow-through at 1x | req 2; R4 | unit | yes | B2 | yes (P1) | not run |
| T4 | swinging strike whips the same | req 2; R16 | integration | yes | B2 | yes (P1) | in plan |
| T5 | no-tap hold, then return | req 3; R5/R6 | integration | yes | B2 | yes (P1) | not run |
| T6 | Slow x4 | req 4; R7 | integration | yes | B2 | yes (P1) | not run |
| T7 | physics, follow, 0 errors | req 4, 7; R17/R18 | integration | yes | B1/B2 | yes (P1) | not run |
| T8 | middle cell ≤ 0.10 m, ball posed at RELEASE independently | req 6; R9 | integration | yes | B2 | yes (P1) | in plan (note) |
| T9 | 3x3 grid reported | RULING; R9g | integration | yes | B2 | report | in plan |
| T10 | bat angle band | RULING; R10 | integration | yes | B2 | yes (P1) | not run |
| T11 | bottom hand ≤ 5 mm; top hand ≤ 5 cm stance to contact | req 5, RULING 2; R11/R12 | integration | yes | B2 | yes (P1) | in plan |
| T12 | view A release to tap, 0 px | req 7 amended; R13 | end-to-end | yes | B2 | yes (P1) | in plan |
| T13 | `file://` | req 8; R20 | end-to-end | yes | B2 | yes (P1) | in plan |
| T14 | one source for clip times | req 8; R14 | unit | yes | B1/B2 | yes | blocked: finding 1 |
| T15 | pitcher unchanged | refactor; R19 | integration | yes | B2 | yes (P2) | in plan |
| T16 | shots opened and described | req 5, Proof | by eye | no | B2 / Lead QA | yes | not run |
| T17 | release rule: clip arm kept when frac > 0.97; wrong version: never released | RULING 2; R12r | integration | yes | B2 | yes (P1) | blocked: finding 3 |
| T18 | hip pole: elbow on the hip's side; wrong version: pole flipped | RULING 2; R12p | integration | yes | B2 | yes (P1) | in plan; pole point open (finding 4) |
| T19 | B1's deleted-name greps pass on B1's own code | plan B1 checks | unit | yes | B1 | yes | blocked: finding 1 |

## FOR TASK.MD
- No `task.md` was named. Sources used:
  - TL `scripts/game/arm_ik.gd` (HEAD) and `at_bat.gd:136` (HEAD).
  - three r170 `src/animation/PropertyMixer.js:136-177` and `AnimationMixer.js:617-664`.
  - `.proof-7/lead8_probe4_fn.mjs` and `.proof-7/lead8_probe4-1.txt`.
  - index.html:5024-5139, 5777-5800, 5944-5981, 4630-4643, 4662-4690.
- My scratch copies are in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/`: `rv7b_abs.gd`, `rv7b_PropertyMixer.js` and `rv7b_AnimationMixer.js`.

## LESSONS
- **three.js's AnimationMixer writes to a bone only when the mixed value changed since the last update** (PropertyMixer.js:171-177, r170). So any plan that edits bones after a mixer pose (IK, look-at) and then re-poses at the same time to read "the clip's" pose reads its own edits. Check how such a plan reads the pose without its edits before accepting a mutant that relies on it.
- **A builder sheet's list of deleted names should be grepped against the new code the same sheet dictates.** Here `hitter.pose(` and `u.batter` (inside `u.batterScale`) both hit B1's own required lines (sheet-B1.md:99, :101).
- **A literal-count check has to use the spelling the builder is told to type.** `81/120` against `81 / 120` turned a one-source check into one that fails correct code and passes the mutant it targets.