PASS
review-record: 1
review-agent: aaf4a87a216ead06b
review-description: [SHEET-7|plan-review|r4] review plan-7 v5
review-agent-start: 2026-12-14T10:48:25.895Z
review-saved: 2026-12-14T10:53:03.677708Z
review-state: kept
review-input: plan 988bf19e43eb093620ce9dbe07723fd33e958f1e7ee342e8f5ae6b83bc0009da kept/plan.md
review-input: sheet 44e5549630e5d5293871230050158fd92ba2a1b2e373378086712bfe3d19c1b9 kept/sheet.md


**Graded state at 10:52Z.** Hashes matched at the start (10:48Z) and at the end:
- Kept copies, identical to the live files: plan v5 988bf19e..., SHEET-7 44e55496..., sheet-B1 4b08e43f..., sheet-B2 6cdbd106..., sheet-B3 a20a77b1....
- `index.html` dfb8ff90..., `shoot.mjs` 8b54bf22....
- `git diff --stat 00ea18c HEAD -- index.html shoot.mjs anim` prints nothing. HEAD is e8bbdda.
- Newer than the kept plan: only the keep files, `build-7/lead-progress.md` (the lead's own file) and SHEET-9's review.

**What I checked.** I diffed v5 against v4 (`.proof-7/plan-7-v4.md` and each `sheet-B*-v4.md`), checked review 3's blocking finding and its six notes, and checked that each new piece is wired the same way in the plan and all three sheets. I then re-checked v5 against the sheet's stop lines, the code and Tin League at HEAD. No blocking finding is left.

## Review 3's findings
- **PR3-1 (blocking: the dead `time` getter). Resolved.**
  - `grep -n 'time getter\|\.time\b\|get time\|hitter\.time\|r\.time'` over the plan and all three sheets prints nothing.
  - `loadRig` returns `{rig, bones, pose, wear, duration}` (sheet-B1.md:40), and `pose` is the verbatim index.html:5037-5040.
  - Every returned field has a reader. `duration` is read by R15 and B2's frame loops (`delivery.duration` is already read at index.html:5797 and :5825), `clipPose` by R12r, `topHand` by R12, `shadow` by `poseBatter`.
- **Note 1 (a stop line the sheet does not have). Resolved.** plan.md:299-309 now holds only the sheet's lines (sheet.md:14-16, :55, :75, :76-83, :87). The one-launch rule is a separate line at :311.
- **Note 2 (the prototype's frame 152). Resolved.**
  - plan.md:237-241 now says the prototype looped to the stance at frame 152.
  - The cited index.html:5034-5039 is LoopOnce with `clampWhenFinished` and `paused=false` (printed).
  - B1 reports frame N separately (sheet-B1.md:169-170).
- **Note 3 (no home for the 120 Hz key rate). Resolved; one stale spelling is left (backlog 3).**
  - `SWING_HZ` is defined once (sheet-B1.md:61) and exposed to `proof` (sheet-B2.md:19).
  - The frame loops are `n = 0..N` with `N = Math.round(hitter.duration * SWING_HZ)`, and the offset is named `U_OFFSET_FRAMES`.
  - M14 is now `92 / SWING_HZ`.
  - R14's regexes are character-for-character the same in plan.md:276, sheet-B1.md:173, sheet-B2.md:50 and `lead9_greps.py:10`.
  - `python -B .proof-7/lead9_greps.py index.html` on HEAD prints R14 as 0, 0, 0, 0, 1 (:5016), 0, and lists every deleted-name hit at the lines plan.md:326-328 names.
  - B1's new code (`81 / SWING_HZ`, `92 / SWING_HZ`, `BAT_LEN = .842`) gives 1, 1, 0, 0, 1, 0. M14 gives 2.
- **Note 4 (how a mirror copy finds its files; no control run). Mostly resolved (backlog 1).**
  - `b2_pitcher.mjs` now resolves its html path against its own folder.
  - `shoot.mjs` chdirs to its own folder (`shoot.mjs:13`) and reads `index.html` relative to it (:808), so a mirror runs on its own copy.
  - `three` comes from the CDN importmap (index.html:305), so the mirror needs no local `three`.
  - M0 is wired the same way in plan.md:342-344 and sheet-B3.md:17-18, :23-25.
- **Note 5 (ported branches no row runs). Resolved as R12u; case (d) cannot fail (backlog 2).**
  - Every R12u expected value matches TL `arm_ik.gd` at HEAD (:87-109, :116-119, printed) and the prototype (`lead8_probe4_fn.mjs:39-61`):
    - (a) elbow ≈ (0.187, 0, -0.247), from `dir x UP` = (1,0,0);
    - (b) elbow z ≈ -0.187, from `dir x RIGHT` = (0,0,-1);
    - (c) the raw-length test at :89 comes before any use of the clamped value, so the result is (0,-.3,0).
  - `elbowTarget` and `aimBone` are top-level names in the same module as the `window.proof` insert point (index.html:6012), and `THREE` is already in `proof`, so B2 can build the inputs.
  - None of the new names (`SWING_HZ`, `elbowTarget`, `aimBone`, `U_OFFSET_FRAMES`, etc.) is already used in index.html (`grep -cw` = 0 each).
- **Note 6 (the base commit). Resolved.** HEAD is e8bbdda, and `git diff --stat 00ea18c HEAD` lists only SHEET-7.md, SHEET-9.md and one doc.

## Blocking findings
None.

## Non-blocking findings: 6

FOR THE BACKLOG
1. **Defect, Minor (P2, R19/M19/M0):** nothing names or copies the R19 wrapper.
   - sheet-B2.md:63 only says "a small Node wrapper prints the row". It is not named and its interface is not given.
   - sheet-B3.md:17-18 copies only `b2_pitcher.mjs` into a mirror. Yet :21-22 and :24 say the mirror runs "through B2's R19 wrapper".
   - If the wrapper calls `.proof-7/b2_pitcher.mjs` by a fixed path, M0 still prints 4 of 4 on the real files, and M19 survives.
   - So the result fails safe (a reported survivor), but it costs a round.
2. **Defect, Minor (P3, R12u-d):** case (d) cannot fail when the `have`/`want` guard is removed, as long as the built bone has a parent.
   - three r170 `Vector3.normalize` leaves a zero vector at zero (`Vector3.js:443-445`).
   - `setFromUnitVectors` then gets r = 0 + 1, so it returns the identity (`Quaternion.js:352-382`, fetched to `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8_dl/`).
   - The bone's quaternion therefore stays unchanged either way. Only a bone with no parent shows the difference, with a TypeError at `bone.parent.getWorldQuaternion`.
3. **Defect, Minor:** plan.md:271 (R12i) still writes `hitter.pose(n/120)` twice, next to its own `t = n / SWING_HZ`. sheet-B2.md:20-21 settles it for B2 ("type none ... t = n / SWING_HZ").
4. **Defect, Minor:** sheet-B1.md:1 still reads "(v4, for plan review 3; v3 kept as ...)". Its content is v5 (plan.md:318 calls it v5).
5. **Idea, Minor:** R12 and B1's probe loop frames 0..92 ("to SWING_CONTACT"). Neither sheet says to derive 92 as `Math.round(SWING_CONTACT * SWING_HZ)`, so under "type none" B2 may type it.
6. **Idea, Minor:** sheet-B3.md:31 does not say that M0's result goes into the B3-DONE table.

Still open from review 3: T22 (turf shadow unit row, P3) is still shots-only.

## Coverage
- **Run:** `lead9_greps.py` on HEAD; the two v4/v5 diffs; the scope and name-collision greps; the `proof` insert point and `shoot.mjs` chdir; `git diff --stat` and `git status`; `arm_ik.gd` :80-132 at HEAD.
- **Worked by hand:** R12u's four cases, checked against three r170's Quaternion and Vector3 sources, which I fetched.
- **Every row of TEST PLAN v4:** checked against the plan and the sheets by reading. Nothing was built, so nothing was run.
- **Not run:** `shoot.mjs`, Chrome and Blender, as instructed.
- **Tracker:** left open. I write no file, so whoever saves this verdict closes it.

## TEST PLAN v4 (same ids; case ids from plan.md:256-283)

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
| T11 | both hands on the bat; frame N reported | req 5, RULING 2; R11, R12 (M11, M12a); sheet-B1.md:169-170 | integration | yes | B1 (probe), B2 | yes (P1) | in plan |
| T12 | view A | req 7 amended; R13 (M13) | end-to-end | yes | B2 | yes (P1) | in plan |
| T13 | `file://` | req 8; R20 (M20) | end-to-end | yes | B2 | yes (P1) | in plan |
| T14 | one source for clip times | req 8; R14 (M14, `SWING_HZ` spelling) | unit | yes | B2 | yes (P2) | in plan (note 3 resolved) |
| T15 | pitcher unchanged | refactor; R19 (M19) | integration | yes | B2 | yes (P2) | in plan; wrapper path open (backlog 1) |
| T16 | shots opened and described | Proof; sheet-B2 step 6 and Runs | by eye | no (judgment) | B2 / Lead QA | yes | in plan |
| T17 | release rule | RULING 2; R12r (M12b) | integration | yes | B2 | yes (P1) | in plan |
| T18 | hip pole | RULING 2; R12p (M12c) | integration | yes | B2 | yes (P1) | in plan |
| T19 | B1's deleted-name greps and R14 on B1's tree | plan B1 checks; `lead9_greps.py` | unit | yes | B1 | yes (P2) | in plan (patterns updated) |
| T20 | a repeated pose does not drift | RULING 2 premise; R12i | integration | yes | B2 | yes (P2) | in plan |
| T21 | the port's fallbacks and early returns | RULING 2 "port"; R12u (a-d) | unit | yes | B2 | P3 | in plan; (d) cannot fail with a parented bone (backlog 2) |
| T22 | turf shadow follows the feet | plan "Other changes: Turf shadow" | unit | yes | B2 (not in any sheet) | P3 | not in plan; shots only |
| T23 | the mutant harness runs clean unmutated | plan B3 (M0); sheet-B3.md:23-25 | integration | yes | B3 | yes (gates every mutant row) | in plan |

Change log v4:
- T21 now in plan (R12u).
- T23 added (M0).
- T14/T19 bases name the `SWING_HZ` spelling.
- T11 adds frame N.
- T15 status narrowed to the wrapper path.

## FOR TASK.MD
- three r170 `src/math/Quaternion.js:352-382` and `src/math/Vector3.js:443-445`, fetched to `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8_dl/`.
- TL `arm_ik.gd:80-132` (HEAD).
- `shoot.mjs:13` (chdir to its own folder) and `:803-810` (the proof replace string).
- index.html:305 (importmap to the CDN), :4713 (`const up`), :5225, :5771 and :5838 (`game.swing` reset), :6012 (the insert point).

## LESSONS
- **A guard ported from Godot can be a no-op in three.js, so a unit row testing only its effect cannot fail.** `aim_bone`'s zero-length return protects Godot's `Quaternion(a, b)`. In three r170, a zero vector stays zero under `normalize()`, and `setFromUnitVectors(0, v)` returns the identity (`Quaternion.js:356`, r = 0 + 1). So "the quaternion is unchanged" holds with or without the guard. When a plan adds a unit row for a ported early return, work out what the target library does without the guard before you accept the row as one that can fail.
- **A "resolve the path against the script's own folder" fix moves the problem to the next process in the chain.** v5 made `b2_pitcher.mjs` mirror-safe, but the R19 wrapper that calls it is unnamed and not copied into the mirror. M0 cannot detect that, because it is the unmutated control: run on the real files, it passes. When a fix makes one script relocatable, trace every process that runs it.