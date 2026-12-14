# Plan 7 - the Count's motion-captured swing (SHEET-7, option A) - v6 (v5 + the R13 ruling's narrowed gate; v5 kept as .proof-7/plan-7-v5.md)

v5 answers plan review 3 (`artifacts/SHEET-7/plan-review-3/review.md`, FAIL, 1 blocking, 6 notes); tags [PR3-n]
(n = its finding) and [PR3 note k]. v4 is kept as `.proof-7/plan-7-v4.md`, sheet-B1 v4 as `.proof-7/sheet-B1-v4.md`.
- [PR3-1] No `time` getter in `loadRig` or `loadSwing` (dead since v2: every check reads the pose-call log).
- [PR3 note 1] The stop list holds only the sheet's lines; the one-launch rule is a separate line.
- [PR3 note 2] The prototype's frame 152 was the stance (its own mixer loops); B1 measures the page's frame 152.
- [PR3 note 3] The clip's key rate has one home, `SWING_HZ = 120`; R14 counts both spellings of each frame time.
- [PR3 note 4] `b2_pitcher.mjs` resolves its html argument against its own folder; B3 runs a control mirror M0.
- [PR3 note 5] New unit row R12u: the ported fallbacks and early returns on built inputs.
- [PR3 note 6] The base is HEAD e8bbdda (sheets and docs only since 00ea18c).

v4 answers plan review 2 (`artifacts/SHEET-7/plan-review-2/review.md`, FAIL, 4 blocking); each change is tagged
[PR2-n] (n = its finding; [PR2 note] for its non-blocking ones). v3 is kept as `.proof-7/plan-7-v3.md`.
- [PR2-1] R14 counts `81\s*/\s*120` and `92\s*/\s*120` (B1 types `81 / 120`); B1's deleted-name greps are
  `hitter.pose({` and `u.batter.value`. All six greps and R14 were run on HEAD (`.proof-7/lead9_greps.py`): every
  HEAD hit is on a line B1 deletes (listed under B1).
- [PR2-2] The stop list quotes the sheet's real lines (RULING line 75 and RULING 2).
- [PR2-3] The mixer premise is corrected and measured (probe 4 runs 2 and 3); new premise row R12i; R12r's read
  order is fixed; M12b is defined (only the release `return` removed) and its effect measured: 0.186-1.007 rad.
- [PR2-4] The port is listed against `arm_ik.gd` piece by piece: the pole from the KNOB (TL's own), the
  `cross(RIGHT)` fallback and the guards are ported; what is adapted and what is not ported is listed with reasons.

v2 (`.proof-7/plan-7-v2.md`) held an OPEN QUESTION (top hand vs no IK); the orchestrator answered it with RULING 2
(top-arm IK). Sheet at v3 and v4: sha256 44e55496..., copy `.proof-7/SHEET-7-at-plan-v3.md`.

v1 is kept as `.proof-7/plan-7-v1.md`; review 1 is `artifacts/SHEET-7/plan-review-1/review.md` (FAIL, 6 blocking).
Each v2 change is tagged [PR1-n] with the finding it answers.

Sheet: `SHEET-7.md` (sha256 9b025e2c..., copy `.proof-7/SHEET-7-at-plan-v1.md`), with the orchestrator's RULING
(option 1) and its AMENDMENT (the view-A gate is release to the TAP; whip frames are measured and reported).
Base: HEAD e8bbdda; since 00ea18c (= 6d05bc2 + one research doc outside this folder) only sheets and docs
changed (`index.html`, `shoot.mjs`, `anim/` unchanged, plan review 3) [PR3 note 6]. The blocked v0 of this plan is kept as
`.proof-7/plan-7-v0-blocked.md` (its probe table is the evidence for the ruling).
Already done: `index-v6.html` (identical to HEAD's `index.html`) and `shots-v6/` copied; baseline on HEAD
`node shoot.mjs physics follow`: PHYSICS PASS 725/725, CONTACT 72/72, PLAY PASS 85, Follow PASS, 0 console errors
(`.proof-7/lead7_base-physics-follow.txt`).

## Plan-time evidence (all in `.proof-7/`)
- Clip: `cmu_swing.fbx` read in place, converted headless with `anim/convert_clip.py` to `.proof-7/cmu-swing.glb`
  (129,112 bytes, sha256 9324624c...3d54): 66 bones, 120 fps, keys 0.00833-1.2667 s, so frame n is at n/120 s:
  `load_t` 0.675 = 81/120, `contact_t` 0.7667 = 92/120 (TL `data/swing_path_cmu.json`).
- Same skeleton as the pitcher's: every bone's rest translation matches `anim/pitching-alt.glb` to 4 decimals
  (Spine 9.6443, Spine1 11.2642, Spine2 12.8734, Neck 14.4826, LeftHand 27.7099, ...; `lead7_glb_info.py` on both).
  So `loadDelivery`'s `wear` and the jersey's `bindY` apply unchanged.
- Probe 2 (`lead7_probe2.mjs`, output `lead7_probe2-2.txt`, tilt scan `lead7_probe2-1.txt`): bat on the LeftHand
  bone along its knuckle line, tilted down 25 deg, figure at the pitcher's scale, turned PI, slid over the middle ball:

| level | scale | middle: sweet spot to ball | bat vertical angle at contact | stance ankles (x, z) | toes above ground |
|---|---|---|---|---|---|
| Youth | 0.8375 | 0.053 m | -42.0 deg | (-0.455, 0.43) | 0.025 m |
| 13U | 0.91 | 0.042 m | -42.0 deg | (-0.518, 0.458) | 0.027 m |
| HS | 1.005 | 0.030 m | -42.0 deg | (-0.567, 0.507) | 0.029 m |
| MLB | 1.0496 | 0.039 m | -42.0 deg | (-0.598, 0.528) | 0.031 m |

  The tilt that is best for the middle cell (31.9 deg) gives -48.9 deg, outside the ruling's -17.2 to -47.2 band;
  25 deg is inside it with every level under 10 cm.
- Top hand (right knuckles' middle) off the bat's axis: 0.035-0.043 m from stance through the load, 0.074-0.093 m at
  contact, 0.105-0.132 m at 1.0 s. That is the capture's own grip; RULING 2 drives the top hand onto the bat (section "The top arm").
- View A with a stand-in figure (spheres on the bones plus a bat cylinder; HS, 390x844): at the load pose, 0 px of
  the ball over its whole flight and 0 px of the zone-frame lines. Whip frames 25-90 % of the way to contact cover
  381-2,425 px of the zone lines, and 1,713 px of the ball at 90 %. So the amended gate (release to the tap) is
  expected to pass, and the whip frames will be reported with non-zero numbers.

## Readings stated (accepted by the orchestrator, or stated here for the reviewer)
- The earliest tap that can count is the release (`handlePointer`: `time<pitch.releaseAt` returns). Accepted.
- `load_t` is the Swing marker, so the load includes the stride. Accepted.
- "The ball at the contact frame" (requirement 6) is the pitched ball where it is AT THE TAP, the physics contact
  moment (bb-1454 B). For a middle tap on time that is the pitch's plate crossing. On the live screen the contact
  pose shows up to 50 ms after the tap, when the pitched ball has moved on or been batted, so `swing-contact.png`
  and `swing-contact-a.png` are COMPOSED frames (the pose at the contact frame, the ball at the tap) and the report
  labels them that way.

## MUST-PLAN answers
1. **Figure onto the rig.** `loadDelivery` is split so both figures use one copy:
   - `loadRig(id)`: parse the embedded GLB, collect `bones`, build the mixer, `pose(seconds)` (moved verbatim from
     `loadDelivery`), and `duration` (read by R15 and the checks' frame loops). No `time` getter: v2 replaced every
     check that read one with the pose-call log [PR3-1].
   - `wearUniform(player, bones)`: moved verbatim from `loadDelivery`: the head on `Head` at (0, 4.4, 2.2), the
     jersey skinned over Hips/Spine/Spine1/Spine2 with `bindY` [0, .0964, .209, .3377] (rest heights, identical on
     both rigs), and thigh/shin/upper/fore/shoe on the leg and arm bones with the cleat calibrated to pose 0. It
     wears everything except the hands, which each figure wears itself.
   - `uniform(parent, batter)` returns `{body, jersey, head, limbs}` for both. The thigh and shin cloth forms apply to
     both figures (today only the pitcher has them; the batter had `trousers()`); the batter's thigh stripe is
     `kit.oxblood` (today's trouser seam color), the pitcher's stays `piping`. Deleted: `uniform`'s inner `pose()`,
     `trousers()`, `span()` (its only callers are in that `pose()`) [PR1-3], the `hitter.pose({...})` call, `hitter.body.rotation.y=PI/2`, `batchUniform(hitter.body)`, the
     static bat block, and `battingGlove`'s fixed `hand.quaternion` line (the rig orients the gloves now).
   - Two helpers in `loadSwing`, the one home of each rule [PR2 note]: `knuckles(side)` = the world midpoint of
     `<side>HandPinky1` and `<side>HandIndex1`; `knuckleLine(side)` = the world unit vector Pinky1 to Index1. The
     gloves, the bat mount and the arm IK all call them; no second copy of either.
   - Batting gloves: each on its own hand bone at `hand.worldToLocal(knuckles(side))` at pose 0, the glove's +Y along
     `knuckleLine(side)` taken into the bone's frame (by the inverse of the bone's world quaternion), its -Z (the back
     patches) toward the back of the hand: the bone-local Z axis with the sign opposite `<side>HandThumb1`'s local z,
     made perpendicular to the +Y axis.
   - **The bat**: one `batModel(parent)` holding today's three `form` calls, built as `batModel(r.bones.LeftHand)`
     and then `r.wear('LeftHand', bat)` (wear's x100 scale into the bone's centimetres) [PR2 note]; the drawn length becomes
     `BAT_LEN = .842`; the rings at .823, .84 and .842 are written `BAT_LEN-.019`, `BAT_LEN-.002`, `BAT_LEN`. It is a child of the `LeftHand` bone (the bottom hand of a
     right-handed batter), computed once at load time at the contact frame: pivot at `knuckles('Left')`,
     direction = `knuckleLine('Left')` rotated down by `BAT_TILT_DEG = 25` about the horizontal axis across it
     (knuckle line x world up), knob `BAT_KNOB_M = .09` m behind the pivot. Pivot, direction and axis are stored in
     the hand's local frame, so the bat follows the bottom hand through every frame.
   - **The top hand** is driven onto the bat by the ported arm IK (RULING 2; section "The top arm").
2. **Load timing.** `LOAD_LEAD_S = .1`: the load ends 0.1 s of pitch clock before `RELEASE` (6 frames at 60 Hz, 400
   ms wall at Slow x4). The load plays the clip's own frames 0 to `SWING_LOAD` (stance, stride, load) at 1x, so it
   starts at `LOAD_START = RELEASE - LOAD_LEAD_S - SWING_LOAD` = 0.808 s into the 1.583 s windup. There is no
   cross-fade: clip time 0 IS the stance, and the clip itself is the blend from stance to load. Between pitches he
   holds his last pose (the load, or the follow-through's end) and snaps to the stance on the next pitch's first
   windup frame (`swingClipTime(t<LOAD_START) = 0`), the way the pitcher snaps back to his frame 0 today.
3. **Whip and the tap during the blend.** One pure function on the pitch clock (`td` = the windup time before the
   release and `RELEASE + elapsed/1000` after it, exactly the pitcher's clip time):
   ```js
   function swingClipTime(td, tapTd = null) {
     const loaded = t => clamp(t - LOAD_START, 0, SWING_LOAD);
     if (tapTd === null || td < tapTd) return loaded(td);
     const from = loaded(tapTd), after = td - tapTd;
     return after < WHIP_S ? mix(from, SWING_CONTACT, after / WHIP_S) : SWING_CONTACT + after - WHIP_S;
   }
   ```
   `WHIP_S = CONTACT_POSE_MS / 1000 - 1 / DISPLAY_HZ` = 33.3 ms with `CONTACT_POSE_MS = 50` (the sheet's ceiling) and
   `DISPLAY_HZ = 60`: the clip reaches the contact frame 33.3 ms after the tap, so the first 60 Hz frame showing it is
   at most 50 ms after the tap. The 91.7 ms load-to-contact part plays 2.75x faster; after contact the clip plays at
   1x to its end, where `pose` clamps it (`Math.min(clip.duration, ...)`, verbatim). A tap during the blend (not
   reachable through `handlePointer`, which refuses taps before release) whips from the clip time at the tap, so the
   clip never jumps or runs backwards. The tap time is `tapTd = RELEASE + game.swing.contact.t_contact` [PR1-2]: `Contact.resolve` already returns the
   tap as `t_contact` on every result, misses included (index.html:1408 and the base `out` at :1416); nothing new
   is stored. Every swing kind (in play, foul, swinging strike) whips the same way:
   the function reads only the tap time. Slow x4 stretches it because `td` is the pitch clock.
4. **Placement and facing** (per the RULING, replacing "stands where today's batter stands"). `hitter.place(ball,
   scale)` per level in `selectLevel`: `body.rotation.y = PI` (the capture strides toward glTF +Z; turned, he strides
   toward the pitcher with the plate on his +x side, right-handed on the third-base side as today);
   `body.scale = scale` with `scale = delivery.scale()`, the pitcher's own `L.pitcherH / height` (same skeleton),
   which `loadDelivery` now returns instead of computing it inline in `place`; then at the contact frame the body is
   slid across the ground (y unchanged) so the sweet spot is over `ball`, the level's fastball down the middle at its
   plate crossing (the same `throwPitch({type: PITCH_TYPES[0], x: 0, y: 0, speed: L.mph}, ...)` that already sets
   `L.fastballMs`). The sweet spot is `knob + dir * sweet_spot() * BAT_LEN * scale`, with the level's bat from a new
   COUNT EXTENSION `Bat.of_batter(batter)` in the physics block, which `Contact._head_on` also uses (today it builds
   the same bat inline: `batter.bat ? Bat.make(...) : new Bat()`). The stance ankles land at x -0.455 to -0.598,
   z +0.43 to +0.53, inside the chalked box.
5. **Checks and mutants**: the case table below.

## Other changes
- **Turf shadow.** `uniform vec2 batter` (one static spot) is replaced by `uniform vec4 leadFoot, rearFoot` (ground
  x, -z, and the cos/sin of the foot's heading from Foot to Toe_End) and `uniform float batterScale`. Each foot keeps
  today's two ellipses (front: core (.176,.092), penumbra (.265,.126) offset (.075,.016); rear: (.18,.097),
  (.245,.126) offset (.06,.011)) in the foot's own frame (x along the heading), centered at the midpoint of the
  ankle and the toe end; the body's soft shadow (.38, size (.54,.85), world-aligned) is centered at the feet's
  midpoint. A `hitter.shadow()` returns the two feet; `poseBatter` writes the uniforms. The old `local` offsets and
  the two fixed `mat2` rotations are deleted.
- **`poseBatter(td)`**: `hitter.pose(swingClipTime(td, game.swing ? RELEASE + game.swing.contact.t_contact : null))` plus the shadow uniforms; called in `animatePitch` in
  the windup branch (`t`) and after release (`clipTime`), in `nextAtBat` (`0`), and in the `?ball=` preview
  (`RELEASE + f*pitch.flightMs/1000`, so the preview shows him loaded, as a live flight frame would).
- **Clip embedding.** `anim/cmu-swing.glb` = the plan-time conversion (copied, sha256 checked). Embedded by
  `.proof-7/b1_embed.py` (B1 writes it; asserts the insertion point occurs once) [PR2 note] as
  `<script id="cmu-swing" type="application/octet-stream">` after `pitching-alt`, with an HTML comment beside it
  holding the CMU acknowledgment verbatim, and a new `CREDITS.md` in this folder with the same text, the source
  (`cmu_swing.fbx` via Tin League) and the license summary from the sheet.
- **Expected cost per frame**: one `mixer.setTime` on a 66-bone rig with one skinned mesh, plus 9 uniform floats,
  plus the top-arm IK (about 15 world-position reads and two quaternion products): well under 0.3 ms; B1 measures 600 `poseBatter` calls.
- **Animation stop.** `animatePitch` stops in review once the PITCHER's clip has ended (3.95 s of pitch clock). The
  swing ends by `tapTd + WHIP_S + (duration - SWING_CONTACT)`, at most about 2.7 s for the latest tap; R15 measures
  that margin per level so the swing is never frozen mid-follow-through.
- **`batterCheck`** (shoot.mjs) reads mesh vertices; for the skinned jersey it must use
  `o.getVertexPosition(i, p)` (three r170) before `matrixWorld`, or its "where he enters" number is wrong.

## The top arm: Tin League's arm IK (RULING 2) [PR1-5]

The orchestrator ruled option 2 of v2's open question ("RULING 2" in `SHEET-7.md`): the bottom-hand mount as
planned, plus Tin League's two-bone arm IK (`scripts/game/arm_ik.gd`, HEAD, 162 lines) on the TOP (right) arm only,
as `at_bat_swing.gd:1653-1669` (HEAD) uses it: the hip pole and the release rule (`TOP_HAND_MAX_REACH` 0.97,
`at_bat_swing.gd:73`: released when it cannot reach, never stretched). v2's two probes that led here: the capture's
own grip leaves the bat by 7.4-9.3 cm at contact (`lead7_probe2-2.txt`), and a bat through both hands breaks the
angle band (`lead8_probe3-1.txt`).

**The port, piece by piece against `arm_ik.gd` (HEAD)** [PR2-4]. Page functions next to `loadSwing`, with a header
comment naming `arm_ik.gd` and `at_bat_swing.gd:1653-1669`. The working prototype is `.proof-7/lead8_probe4_fn.mjs`
(run 3, `lead8_probe4-3.txt`), which already holds every "ported" row below.

| TL piece (HEAD) | in the page | status |
|---|---|---|
| `elbow_target` (arm_ik.gd:80-109): the clamp to `[abs(lu-lf)+0.001, (lu+lf)*0.99]`, `reach_len < 0.0001` returns `shoulder + DOWN*l_upper`, the law of cosines, the pole orthogonalised against the arm, the fallbacks `dir x UP` then `dir x RIGHT` | `elbowTarget(shoulder, target, pole, lUpper, lFore)` | ported line for line, both fallbacks |
| `aim_bone` (arm_ik.gd:114-132): returns when `have` or `want` < 0.0001; the world rotation taken into the parent's frame | `aimBone(bone, pivot, from, to)`: `local' = parentQ^-1 * q * parentQ * local`, then `bone.updateMatrixWorld(true)` (the re-read `reach` does at arm_ik.gd:66-67) | ported |
| `reach` (arm_ik.gd:42-71): returns when `l_upper < 0.01 or l_fore < 0.01` (:57) or `target.distance_to(shoulder) < 0.0001` (:60); then the upper arm, re-read, the forearm | `driveTopArm()`: the same two guards (the arm stays as the clip posed it; recorded `{frac: 0, released: true}`); then `aimBone(RightArm, ...)`, `aimBone(RightForeArm, RightForeArm world, knuckles('Right'), target)` | ported (the guards cannot fire on this rig: lu, lf are about 0.25 m) |
| `reach_frac` (arm_ik.gd:148-162) and `<= TOP_HAND_MAX_REACH` before `reach` (at_bat_swing.gd:1668-1669; the constant 0.97 at :73) | `frac = |target - shoulder| / (lUpper + lFore)`; `frac > TOP_HAND_MAX_REACH` returns before any bone is touched, `released: true` | ported |
| `hip_pole(root, knob_want)` (arm_ik.gd:75-76, called at at_bat_swing.gd:1653): `(root + POLE_HIP_UP_M up - knob).normalized()`, measured from the KNOB, and reused for the top arm at :1669 | `pole = (Hips world - knob).normalize()`, from the KNOB (`batLine().knob`) | ported; the hip POINT is adaptation 3 |

**Adapted, each because this rig differs from TL's** (for the reviewer to judge; review 2 judged 1-3 justified):
1. The chain's END is `knuckles('Right')`, not the hand bone: the gate is on the knuckles, and our bat axis runs
   through the bottom knuckles. `lFore` = elbow to knuckles; the forearm is aimed so the knuckles (carried by the
   forearm, the hand's local rotation unchanged) land on the target. One pass is exact whenever the target is inside
   the clamp (law of cosines: `|elbowTarget - target| = lFore`).
2. The TARGET along the bat is `topGrip`, the capture's own top-hand place: measured once in `loadSwing` at the load
   frame (scale 1) as `(knuckles('Right') - knob) . dir` = 0.174 m (probe 4), not TL's `TOP_HAND_UP` 0.11 m
   (at_bat.gd:136), which is measured from a wrist sitting at the knob (TL's bottom hand bone is placed AT the knob;
   ours is 9 cm up the handle from it).
3. The pole's hip POINT is the `Hips` bone's world position, not TL's `root.global_position + POLE_HIP_UP_M` (1.0 m)
   up: this capture's root sits about 0.6 m from his feet (HS: body origin x 0.05, stance ankles x -0.567,
   `lead7_probe2-2.txt`), so "one metre above the root" would not be his hip. TL's own comment (arm_ik.gd:31-33) says
   the pole points "toward the hip".

**Not ported, with the reason:**
- The bottom arm's `reach` onto the knob (at_bat_swing.gd:1654): our bat hangs off the bottom hand, so the bottom
  hand is on the bat by construction; RULING 2 names the top arm only ("THE BOTTOM HAND IS NEVER RELEASED",
  at_bat_swing.gd:1663).
- TL's hand roll ("the knob hand faces down, the top hand faces up", arm_ik.gd:17-21): RULING 2 orders the IK and the
  release rule only; the top hand keeps the clip's local rotation (adaptation 1 relies on it).
- The `map` parameter (arm_ik.gd:38-41, `Bones.rig_bone`): our bones are read by name from `r.bones`.
- `ab._rig.force_update_transform()` (at_bat_swing.gd:1670): `aimBone` already updates the bone's world matrix.

**When it runs, and the mixer (premise corrected)** [PR2-3]. `driveTopArm()` runs at the end of every
`hitter.pose(t)`, after `r.pose(t)`. three r170's `PropertyMixer.apply` writes a bone only when its mixed value
differs from the previous update's (PropertyMixer.js:171-177; `setTime` runs `update`, AnimationMixer.js:655-664). So
a pose at a NEW clip time rewrites both arm bones from the clip before the IK runs; a pose REPEATED at the same t (the
live hold at `SWING_LOAD`, the clamp at the clip's end, the stance between pitches) leaves them as the last IK left
them, and the IK runs again from there. Measured (probe 4 runs 2 and 3, `idempotence`, frames 0/81/97/110/130):
- `pose(t)` twice against once: at most 0.0010 rad (1.0e-3, 0, 4.9e-4, 2.2e-4, 0).
- A released frame's arm against a fresh clip read: at most 0.0005 rad (frames 97, 110).
- Both include a read floor of about 5e-4 rad: at frame 97 the "twice" read is the same untouched clip arm, and it
  still reads 4.9e-4. INFERRED cause: `Quaternion.angleTo` is `2 acos|dot|` with no normalization, and the clip's
  float32 keys interpolate to quaternions whose norm is a little off 1.
So repeated poses do not drift; premise row R12i gates it at 0.002 rad.
- The IK moves the top elbow a long way from the capture's (RULING 2 side effect 1, logged in OVERNIGHT-CALLS.md):
  `ikVsClipRad` 1.30 rad at the stance (frame 0), 0.38 at the load (81), 1.17 at frame 130 (`lead8_probe4-3.txt`).
- The arm snaps between the clip's arm and the IK arm where the release rule flips (side effect 2): frames 97/98,
  100/101, 122/123. Both are TL's rule as RULING 2 orders it; `swing-load` and `swing-follow` show them.

**Plan-time prototype** (the real functions, run on the clip; `.proof-7/lead8_probe4.mjs`, output
`lead8_probe4-3.txt`, run 3: the knob pole, both fallbacks and the guards; runs 1 and 3 agree on every
number below), every 1/120 s frame, per level:

| level | top knuckles off the axis, stance to contact (worst) | worst reach fraction to contact | without IK at contact | middle cell with IK |
|---|---|---|---|---|
| Youth | 0.000 m | 0.945 | 0.074 m | 0.053 m |
| 13U | 0.000 m | 0.945 | 0.081 m | 0.042 m |
| HS | 0.000 m | 0.945 | 0.089 m | 0.030 m |
| MLB | 0.000 m | 0.945 | 0.093 m | 0.039 m |

Released follow-through frames (same at every level, the reach fraction is scale-free): 97 and 101-122 (0.808 s and
0.842-1.017 s of the clip); frames 98-100 and 123-151 are held. Frame 152 is not measured here: the prototype's
own mixer loops (LoopRepeat) and the float32 duration 1.26666665 s is under 152/120, so it posed the stance; the
page's `pose` clamps to the clip's last key (LoopOnce, `paused=false`, index.html:5034-5039), and B1 measures
it [PR3 note 2]. Off the axis while released: up to 0.105 (Youth)
to 0.132 m (MLB) at frame 120. The snap where the rule flips is side effect 2 above.
M12b's effect (run 3, `m12b`): with only the release `return` removed, the IK'd top arm differs from the
clip's by 0.186 rad (frame 97) to 1.007 rad (frame 122) on all 23 released frames, against R12r's
0.002 rad gate.

## The case table (one home for the cases; B2 writes the checks, B3 the mutants)
All checks print `[PASS] <id> ...` or `[FAIL] <id> ...` and keep going; the spec throws at the end if any failed.
New seeded spec `swing-rig` (page `/proof/?level=hs&seed=rig`, 390x844 unless named), added to `runTests`' list
(shoot.mjs:831) and to the default spec list (shoot.mjs:815) [PR1 note]. A mutant counts as killed only by its
`[FAIL] <id>` line, with one exception [PR2 note]: M20 runs `B-13u`, which prints no row lines, so M20 is killed
when `document.body.dataset.loaded` never becomes `'true'` or `Console errors:` is above 0 (B3 names which). `f` below is the page's `swingClipTime`. Live rows read the batter's clip time by wrapping
`hitter.pose` so each call logs `(performance.now(), t)` - the same call `animatePitch` makes in that frame, so no
frame is read late [PR1 note R7].

| id | requirement | what it measures | gate | mutant it must kill (B3) |
|---|---|---|---|---|
| R1 | 1 | load margin: `(RELEASE - LOAD_START - SWING_LOAD)` in ms; pure `f(RELEASE)`; live: the first pose call after the release | margin > 0 ms (expect 100); both == SWING_LOAD (1e-9) | M1 `LOAD_LEAD_S = -.1` |
| R2 | 1 | stance until `LOAD_START`, load at 1x: `f(LOAD_START-.001)==0`, `f(LOAD_START+.3)==.3` | exact (1e-9) | M2 load at 2x (`(t - LOAD_START) * 2`) |
| R3 | 2 | tap to contact pose on a 60 Hz frame grid: taps at RELEASE, RELEASE+.2, the middle fastball's on-time tap, the latest tap (`flightMs + LATE_TAP_MS`), and in the blend (LOAD_START+.3), 10 frame phases each; worst ms. Live 1x pitch with a tap: the measured wall ms and the frame gaps, reported | worst <= 50 + 1e-6 ms (expect 50.0) [PR1 note R3] | M3 `WHIP_S = SWING_CONTACT - SWING_LOAD` |
| R4 | 2 | follow-through rate: `f(tap+WHIP_S+.2) - f(tap+WHIP_S)` | == .2 (1e-9) | M4 `+ 2*(after - WHIP_S)` |
| R5 | 3 | no tap: live pitch untouched until `finishPitch` (phase `review`): the last pose call's t; pure `f(RELEASE+2)` | both == SWING_LOAD | M5 `loaded` without its upper clamp |
| R6 | 3 | return: after R5's pitch, `nextAtBat` -> the pose call's t; `startPitch` -> the first frame's pose call's t | both == 0 | M6a `poseBatter(0)` dropped from `nextAtBat` (R6 nextAtBat row); M6b `loaded` returns SWING_LOAD before LOAD_START (R6 startPitch row) |
| R7 | 4 | Slow x4: live slow pitch with an on-time tap; wall ms from the tap to the first pose call with t >= SWING_CONTACT | within 4*WHIP_S*1000 +- the largest gap between pose calls around it | M7 batter posed on the wall clock (`RELEASE + (now - pitch.releaseAt)/1000` in place of `clipTime`) |
| R8 | 3 (MUST-PLAN 3) | pure `f` on a 1 ms grid for every R3 tap: no step down, no step up larger than `SWING_CONTACT / WHIP_S * 1 ms` | 0 violations | M8a whip `from = 0` (backwards); M8b `from = SWING_LOAD` (jump) |
| R9 | 6 | middle cell per level: sweet spot (`hitter.batLine().sweet`) at the contact frame to the ball at the tap. The ball is computed by the check itself: its own `throwPitch` of the fastball at x 0, y 0 at the level's mph from `delivery.inHand(RELEASE)` after `delivery.pose(RELEASE)` (as `selectLevel` does, index.html:5975-5976: `inHand` reads the grip of the pitcher's current pose) [PR2 note], `pitchAt(p, p.flightMs)` [PR1 note R9] | <= 0.10 m (expect 0.030-0.053) | M9a `BAT_TILT_DEG = 0`; M9b no slide (body at today's spot, -0.906/-0.83, 0, -0.045) |
| R9g | RULING ("still measured and reported") [PR1-1] | the 3x3 grid: the same distance for the fastball aimed at each cell's center, x and y in {-2/3, 0, +2/3} (throwPitch's half-plate and half-zone units), per level, with the batter at the contact frame of his middle placement; a table of 9 x 4 in cm | reported (the middle cell is R9's gate) | none (reported) |
| R10 | 6 (RULING) | bat vertical angle `asin(dir.y)` at the contact frame per level | within 15 deg of `TL.Launch.VBA_LEAGUE` (-47.2 to -17.2) | M10 `BAT_TILT_DEG = 40` |
| R11 | 5 | bottom hand on the bat: left knuckles' middle to the bat's axis at clip times 0, .3, SWING_LOAD, mid-whip, SWING_CONTACT, 1.0, end | <= 0.005 m | M11 bat parented to `hitter.body` with its contact-frame transform |
| R12 | 5 (RULING 2) | top hand after IK: right knuckles' middle to the bat's axis at every 1/120 s clip frame from 0 to SWING_CONTACT, per level; plus the list of follow-through frames with `hitter.topHand.released` and their off-axis distance | <= 0.05 m (expect 0.000); the released list reported (expect 97, 101-122) | M12a no IK (`driveTopArm` not called): 7.4-9.3 cm at contact |
| R12i | 5 (premise of R12r, RULING 2) [PR2-3] | a pose repeated at the same clip time (the live hold) does not drift: per level, at frames n = 0, 81, 97, 110, 130 (t = n / SWING_HZ) with `u = ((n + 60) % N) / SWING_HZ`, `N = Math.round(hitter.duration * SWING_HZ)` (152): `hitter.pose(u)`, `hitter.pose(t)` -> read RightArm and RightForeArm quaternions (once); `hitter.pose(t)` again -> read (twice); the larger `angleTo` of the two bones | <= 0.002 rad (probe 4 run 3: at most 0.0010; the read floor is about 5e-4, see "When it runs, and the mixer") | none (premise) |
| R12r | 5 (RULING 2, release rule) [PR2-3] | every 1/120 s frame n of the clip, per level, in this order: `hitter.clipPose(u)`, `hitter.clipPose(t)` (n = 0..N, t = n / SWING_HZ, u = ((n + 60) % N) / SWING_HZ, N as R12i; `clipPose` is `loadSwing`'s bare `r.pose`, the clip without the IK; posing a different time first makes the mixer rewrite both arm bones) -> read the clip's RightArm and RightForeArm quaternions; then `hitter.pose(u)`, `hitter.pose(t)` -> read `topHand` and the two quaternions. When `topHand.released`: the larger `angleTo` against the clip's <= 0.002 rad. When not released: the right knuckles on the bat axis <= 0.001 m | 0 violations; released count > 0 (expect 23 frames). Probe 4 run 4 (`lead8_probe4-4.txt`, `run4`, MLB): released 23, worst released-vs-clip 7.7e-4 rad, worst driven off-axis 1.2e-7 m, 0 violations | M12b never released: ONLY the `return` on release removed, `topHand.released` still recorded (`frac > TOP_HAND_MAX_REACH`), so the arm is IK'd on released frames: 0.186-1.007 rad from the clip's on all 23 (`lead8_probe4-3.txt`, `m12b`) |
| R12p | 5 (RULING 2, hip pole) | at the frames the IK drives (same pose order as R12r), the elbow sits on the hip's side of the shoulder-to-target line: with `proj` the elbow's projection on that line, `(elbow - proj) . ((hips - proj) less its component along the line) > 0` | 0 violations. Probe 4 run 4: min 0.031 m^2 over every driven frame (MLB) | M12c pole away from the hip (`pole.negate()`): run 4's max is -0.031 m^2, every driven frame fails |
| R12u | RULING 2 (the port's branches no frame reaches) [PR3 note 5] | `proof.elbowTarget` and `proof.aimBone` on built inputs, shoulder at the origin, lUpper .3, lFore .25: (a) target (0,0,-.4), pole (0,0,-1) along the arm -> the `dir x UP` fallback: elbow x > .05, abs(y) < 1e-9; (b) target (0,.4,0), pole (0,1,0) -> `dir x UP` is zero, the `dir x RIGHT` fallback: elbow z < -.05, abs(x) < 1e-9; (c) target (0,0,0) -> (0,-.3,0). `aimBone`'s zero-length return is ported but not gated: in three r170 a zero vector stays zero under `normalize()` and `setFromUnitVectors` then returns the identity, so no row can tell it from its absence (plan review 4, backlog 2) | all three | none (P3 unit row; arm_ik.gd:87-109, :116-119) |
| R13 | 7 (RULING, amended) [PR1-4] | view A, 4 levels x 390x844 and 412x915. Pitch sets per level, the 3 `PITCH_TYPES` at `L.mph * speedRatio` (-maxX is the inside edge, nearest him; negative y is high) [R13 ruling, OVERNIGHT-CALLS.md "Swing: batter's hands in the catcher's view (R13)"]: GATED, every pitch with |y| <= R13_GATE_Y (1): x in {-TARGET.maxX, -1.2, -1, -0.8, 0, 1, +TARGET.maxX} and y in {-R13_GATE_Y, -0.8, 0, +R13_GATE_Y} (84 pitches); REPORTED, the high-inside chase corner: x in {-TARGET.maxX, -1.2, -1, -0.8} and y in {-1.1, -1.2, -1.4, -TARGET.maxY} (48 pitches), per case and target the worst hidden ball px and the first and last hidden frame's ms from the plate, plus one shot (`.proof-7/b2_r13-corner.png`, HS 390x844, the corner's worst frame). For every 60 Hz frame from the release to `flightMs + LATE_TAP_MS` the batter is posed at `f(td)` (no tap). Masking: every mesh under `hitter.body` (the bat, gloves, helmet and skinned jersey included) is drawn with one black `MeshBasicMaterial`, the ball with a white one, the background black, everything else hidden; ball px covered = lit px of the ball alone minus lit px of the ball with the batter (`> 60` on red, as `.proof-7/lead7_probe2.mjs` `lit`); zone-frame px covered = lit px of `frame` alone minus with the batter (frame's own shader, batter black). Frames whose ball screen circle misses the batter mask's bounding box count 0 without the second render | ball 0 px for every GATED pitch, frame, level and size; zone 0 px on every frame of both sets; the corner reported. Whip frames after an on-time middle tap (25/50/75/100 % of the whip): reported | M13 `hitter.body.position.x += .35` after `place` |
| R14 | 8 | one source: regex match counts over index.html's code AND comments (the text before `<script id="pitching-alt"`): `81\s*/\s*(?:120|SWING_HZ)`, `92\s*/\s*(?:120|SWING_HZ)`, `\.675`, `\.7667`, `\.842`, `1\.2667` (B1 types
`81 / SWING_HZ` with spaces; either spelling of a frame time counts) [PR2-1, PR3 note 3]. Comments name frames ("frame 81"), never these numbers [PR1 note R14]. On HEAD: 0, 0, 0, 0, 1 (index.html:5016, the bat `form` B1 replaces), 0 (`.proof-7/lead9_greps.py`) | 1, 1, 0, 0, 1, 0 | M14 `place` uses `92 / SWING_HZ` instead of `SWING_CONTACT` (count 2) |
| R15 | 2/3 (premise, not a rule check) [PR1 note R15] | swing end (`tapTd + WHIP_S + duration - SWING_CONTACT`) before the pitcher's clip end, latest tap, slowest pitch (curveball or changeup) per level | reported with the margin | none |
| R16 | 2 [PR1-6] | swinging strike whips the same: in `swing-rig`, a live pitch tapped 115 ms early (the miss `playPitch` uses, shoot.mjs:422-429), `contact.kind === 'swinging_strike'` checked first; the largest pose-call t after the tap. Also logged per swing in the live `swing` spec | >= SWING_CONTACT | M16 whip only when `game.swing.contact.kind === 'in_play'` |
| R17 | 4 | `node shoot.mjs physics follow` | PASS 725/725, CONTACT 72/72, PLAY 85, Follow PASS, 0 console errors | the `Bat.of_batter` move is checked by it |
| R18 | 7 | follow camera starts at contact | `follow` spec PASS (existing) | none |
| R19 | 5 (pitcher unchanged by the split) [PR1 note] | `.proof-7/b2_pitcher.mjs` serves `index-v6.html` and `index.html` in turn (proof page, 390x844, view B, 13U), hides everything but the pitcher's body, renders at clip times 0, 1.0, RELEASE, 2.5 and hashes the pixels | 4 of 4 hashes equal | M19 `wear('Head',head).position.set(0,4.4,2.3)` |
| R20 | 8 (`file://`) [PR1-6] | `node shoot.mjs B-13u` loads `index.html` from `file://` (shoot.mjs:803, 835): `document.body.dataset.loaded==='true'` and `Console errors: 0` | both | M20 `loadRig('cmu-swing')` reads the clip with `fetch('anim/cmu-swing.glb')` instead of the embedded base64 |

Shots (B2; view B unless named, HS, 390x844): `swing-stance.png` (after `nextAtBat`), `swing-load.png` (first flight
frame), `swing-contact.png` (COMPOSED: contact frame, ball at the middle crossing), `swing-follow.png` (clip 1.0 s),
`swing-hold.png` (no tap, ball at the plate crossing), `swing-contact-a.png` (view A, COMPOSED), plus
`.proof-7/b2_swing-tophand.png` (a close crop of both hands at the contact frame) and `.proof-7/b2_whip-a-*.png`
(view A at 50 % and 100 % of the whip). The live `swing` spec's `swing-contact` shot is renamed
`swing-live-contact` so it does not overwrite the required one. RULING 2's two side effects are shown: `swing-load`
(the IK'd top elbow at the load, 0.38 rad from the capture's) and `swing-follow` (clip 1.0 s = frame 120, a released
frame: the clip's own arm), plus `.proof-7/b2_snap-97.png` and `b2_snap-98.png` (the flip from released to held).

The batter's legs: today's `trousers()` (one continuous fabric over bent knees, oxblood seam) cannot follow a rig;
he gets the pitcher's thigh and shin cloth forms with an oxblood thigh stripe. That is a visible change under
requirement 5 ("keeps today's look"); the report shows it in `swing-stance.png` beside `shots-v6/` for the
orchestrator to confirm [PR1 note].

## Stop conditions (from the sheet, word for word) [PR2-2]
- Requirement 6: "the bat's sweet spot within **10 cm** of the ball at the contact frame", and from the RULING (sheet
  line 75): "No arm IK for PLACEMENT (the bottom hand and the body stay the capture's)." -> if R9 fails on the built
  page, STOP and report; never fix it by moving the bottom hand or the body with IK.
- RULING 2 (sheet line 76) ORDERS the top-arm port: "the top hand is driven onto the bat by Tin League's two-bone arm
  IK on the TOP (right) arm only". Its gate: "the top hand's knuckles within 5 cm of the bat's axis from the stance
  through the contact frame" -> if R12 fails, STOP and report.
- "If it fails, do NOT move camera A (it is owner-approved): stop and report with shots." (R13's release-to-tap
  window.)
- "Never commit; never add `anim/*.glb` to anything." "Headless Chrome only (`shoot.mjs`); never touch a visible
  Chrome window or resize anything. Blender headless only (`blender.exe -b --factory-startup`)."

Not from the sheet (the team rule): only one agent at a time runs shoot.mjs or Blender [PR3 note 1].

## Builders (one after another; each writes `build-7/B<n>-DONE.md` last and never ends with its own background run going)
Write lists [PR1 note]: B1 `index.html`, `anim/cmu-swing.glb`, `CREDITS.md`, `build-7/B1-*`, `.proof-7/b1_*`.
B2 `shoot.mjs`, `shots/`, `build-7/B2-*`, `.proof-7/b2_*`. B3 `.proof-7/mut/` and `build-7/B3-*` only (copies;
never edits `index.html` or `shoot.mjs`).

**B1 - the page.** Sheet `build-7/sheet-B1.md` (v5: no `time` getter, `SWING_HZ`; v4: `t_contact`, `span`, the bat rings, the `knuckles` and
`knuckleLine` helpers, the top-arm IK as prototyped in `.proof-7/lead8_probe4_fn.mjs` with the knob pole, both
fallbacks and the guards; the clip embedded by `.proof-7/b1_embed.py`).
Checks B1 runs: `node shoot.mjs physics B-13u A-13u` (PASS 725/725, CONTACT 72/72, PLAY 85, 0 console errors);
`.proof-7/b1_probe.mjs` printing per level R9 and R10 (within 0.005 m and 0.5 deg of the plan-time table), the
`poseBatter` cost over 600 calls, R12's worst to contact and the released frames, and the worst off-axis over every
DRIVEN frame (<= 0.001 m; run 4: 1.2e-7 m) [PR2 note]; `python -B .proof-7/lead9_greps.py index.html`: the deleted-name
greps `trousers`, `span\(`, `hitter\.pose\(\{`, `u\.batter\.value`, `batter\.x`, `uniform vec2 batter` all 0, and
R14's counts 1, 1, 0, 0, 1, 0 [PR2-1]. On HEAD every hit of the six is on a line B1 deletes: `trousers` 4869, 4996;
`span(` 4714, 4988, 4997 (x2), 4999 (x2); `hitter.pose({` 5008; `u.batter.value` 5970; `batter.x` 4635;
`uniform vec2 batter` 4569. B1's own new code holds none of them (`hitter.pose(swingClipTime`, `u.batterScale.value`).

**B2 - checks and shots.** `swing-rig` (R1-R16, R9g, R19 via `.proof-7/b2_pitcher.mjs`) with `frame`,
`swingClipTime`, `poseBatter` and the swing constants added to `proof`; R16's logging in the live `swing` spec; the
rename; `batterCheck`'s skinned-vertex fix (`o.getVertexPosition(i, p)` for skinned meshes); the shots. Runs:
`swing-rig` twice (identical except the live wall-ms rows), `swing` (rerun once on a failure, per the sheet),
`physics follow batter B-13u`, all with 0 console errors. `b2_pitcher.mjs` is the whole R19 check (no wrapper):
its one argument is the folder holding `index-v6.html` and `index.html`, resolved against the script's own
folder (`..` from `.proof-7/`, `.` in a mirror), and it prints `[PASS] R19` or `[FAIL] R19` itself, so a copy
beside a mirror's files runs on them [PR3 note 4, review 4 backlog 1].

**B3 - mutants.** One mirror folder per mutant under `.proof-7/mut/<id>/` (copies of B2's `index.html`, `shoot.mjs`
and, for M19, `index-v6.html` and `.proof-7/b2_pitcher.mjs`), the edit made by a Python script that asserts the old
text occurs exactly once, the row's spec run there, and a table of id, expected `[FAIL]` line, found yes/no. Every
mutant M1-M20 (with M12a-c) named in the table must print its row's `[FAIL]` line (M20: the exception above).
First a control mirror `.proof-7/mut/M0/` (the same copies, no edit) runs `swing-rig`, `B-13u` and
`node b2_pitcher.mjs .`: every row `[PASS]`, `Console errors: 0`, R19 4 of 4; a mutant result counts only after M0 passes
[PR3 note 4].

## Progress (handoff)
**Done** (tracker `c20261214T102752155b67`, pasted 2026-12-14T10:33Z): Done and verified: none. Done (claimed,
unproven): none. Open: T1 (run SHEET-7).
**Done and verified** (leads 2 and 3): plan v1 reviewed (FAIL, `artifacts/SHEET-7/plan-review-1/review.md`); v2's
open question answered by RULING 2; v3 reviewed (FAIL, 4 blocking, `artifacts/SHEET-7/plan-review-2/review.md`); v4
answers them. Probe 4 runs 1-4 (`.proof-7/lead8_probe4-1..4.txt`): run 3 holds M12b's effect (0.186-1.007 rad), run 4
prototypes R12r and R12p (0 violations; M12c flips R12p on every driven frame). The greps and R14 on HEAD:
`.proof-7/lead9_greps.py`. No builder started; first worker: reviewer r1, 2026-12-14T09:59Z.
**Tree state at write time:** `index.html`, `shoot.mjs` = HEAD (sha256 dfb8ff90..., 8b54bf22...). New this round:
`plan-7.md` v5, `.proof-7/plan-7-v3.md`, `.proof-7/plan-7-v4.md`, `.proof-7/sheet-B*-v*.md`, `.proof-7/lead9_*`,
`build-7/sheet-B1.md`, `sheet-B2.md`, `sheet-B3.md` v5.
**Next:** plan review 4 (`reviewer`) on v5 and the three builder sheets, then B1, B2, B3 in order. A FAIL of
review 4 stops the job and goes to the orchestrator.
**Verdicts received:** plan reviews 1, 2 and 3 FAIL (`artifacts/SHEET-7/plan-review-<n>/review.md`; review 3: 1
blocking, the dead `time` getter, answered in v5). RULING (option 1), its view-A
AMENDMENT and RULING 2 (top-arm IK) in `SHEET-7.md`; the batter's thigh/shin forms with an oxblood stripe accepted by
the orchestrator (show it in the shots).
**Dead ends:** a bat through both hands every frame (probe 3) breaks the bat-angle band and the 10 cm middle cell.
TL's `swing_path_cmu.json` knob samples cannot be the mount (lead 1, `lead7_fit.py`).
