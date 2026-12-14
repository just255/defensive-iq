# Plan 7 - the Count's motion-captured swing (SHEET-7, option A) - v3 (answers plan review 1 and RULING 2; for plan review 2)

v2 (`.proof-7/plan-7-v2.md`) held an OPEN QUESTION (top hand vs no IK); the orchestrator answered it with RULING 2
(top-arm IK). Sheet at v3: sha256 44e55496..., copy `.proof-7/SHEET-7-at-plan-v3.md`.

v1 is kept as `.proof-7/plan-7-v1.md`; review 1 is `artifacts/SHEET-7/plan-review-1/review.md` (FAIL, 6 blocking).
Each v2 change is tagged [PR1-n] with the finding it answers.

Sheet: `SHEET-7.md` (sha256 9b025e2c..., copy `.proof-7/SHEET-7-at-plan-v1.md`), with the orchestrator's RULING
(option 1) and its AMENDMENT (the view-A gate is release to the TAP; whip frames are measured and reported).
Base: HEAD 00ea18c (= 6d05bc2 + one research doc outside this folder). The blocked v0 of this plan is kept as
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
     `loadDelivery`), plus a `time` getter (the last posed clip time) and `duration`.
   - `wearUniform(player, bones)`: moved verbatim from `loadDelivery`: the head on `Head` at (0, 4.4, 2.2), the
     jersey skinned over Hips/Spine/Spine1/Spine2 with `bindY` [0, .0964, .209, .3377] (rest heights, identical on
     both rigs), and thigh/shin/upper/fore/shoe on the leg and arm bones with the cleat calibrated to pose 0. It
     wears everything except the hands, which each figure wears itself.
   - `uniform(parent, batter)` returns `{body, jersey, head, limbs}` for both. The thigh and shin cloth forms apply to
     both figures (today only the pitcher has them; the batter had `trousers()`); the batter's thigh stripe is
     `kit.oxblood` (today's trouser seam color), the pitcher's stays `piping`. Deleted: `uniform`'s inner `pose()`,
     `trousers()`, `span()` (its only callers are in that `pose()`) [PR1-3], the `hitter.pose({...})` call, `hitter.body.rotation.y=PI/2`, `batchUniform(hitter.body)`, the
     static bat block, and `battingGlove`'s fixed `hand.quaternion` line (the rig orients the gloves now).
   - Batting gloves: each on its own hand bone at the knuckles' middle (midpoint of `<side>HandPinky1` and
     `<side>HandIndex1`, in the bone's local frame at pose 0), the glove's +Y along that hand's knuckle line
     (Pinky1 to Index1), its -Z (the back patches) toward the back of the hand: the bone-local Z axis with the sign
     opposite `<side>HandThumb1`'s local z, made perpendicular to the +Y axis.
   - **The bat**: one `batModel(parent)` holding today's three `form` calls; the drawn length becomes
     `BAT_LEN = .842`; the rings at .823, .84 and .842 are written `BAT_LEN-.019`, `BAT_LEN-.002`, `BAT_LEN`. It is a child of the `LeftHand` bone (the bottom hand of a
     right-handed batter), computed once at load time at the contact frame: pivot at the left knuckles' middle,
     direction = the left knuckle line rotated down by `BAT_TILT_DEG = 25` about the horizontal axis across it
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
- **Clip embedding.** `anim/cmu-swing.glb` = the plan-time conversion (copied, sha256 checked). Embedded as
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

**The port** (functions in the page, next to `loadSwing`, with a header comment naming `arm_ik.gd` and
`at_bat_swing.gd:1653-1669`):
- `elbowTarget(shoulder, target, pole, lUpper, lFore)`: `elbow_target` line for line (the 0.99 clamp short of full
  extension, the law of cosines, the pole orthogonalised against the arm, the `UP` fallback).
- `aimBone(bone, pivot, from, to)`: `aim_bone` - the world rotation taking `from` to `to` about `pivot`, taken into
  the parent's frame (`local' = parentQ^-1 * q * parentQ * local`), then `bone.updateMatrixWorld(true)` (the re-read
  `reach` does after the upper arm turns).
- `reach` and `reach_frac` fold into one `driveTopArm(knob, dir)` inside `loadSwing`, called at the end of every
  `hitter.pose(t)` (after `r.pose(t)`; the mixer rewrites every arm bone from the clip on each pose call, so nothing
  accumulates between frames): target = `knob + dir * TOP_GRIP * body.scale.x`; `frac = |target - shoulder| /
  (lUpper + lFore)`; if `frac > TOP_HAND_MAX_REACH` the arm is left as the clip posed it (released); otherwise
  `aimBone(RightArm, shoulder, elbow, elbowTarget(...))`, then `aimBone(RightForeArm, elbowNow, endNow, target)`.
  It records `{frac, released}` as `hitter.topHand` for the checks.
- The bottom (left) arm is never driven: the bat hangs off it (TL's own rule: "THE BOTTOM HAND IS NEVER RELEASED").
- Not ported: TL also drives the bottom hand onto its swing path's knob, and TL's hand roll; neither applies (our
  bat is the bottom hand's, and RULING 2 names the top arm only).

**Three adaptations, each because this rig differs from TL's** (for the reviewer to judge):
1. The chain's END is the right knuckles' middle (`RightHandPinky1`/`RightHandIndex1`), not the hand bone: the gate
   is on the knuckles, and our bat axis runs through the bottom knuckles. `lFore` = elbow to knuckles; the forearm
   is aimed so the knuckles (carried by the forearm, the hand's local rotation unchanged) land on the target. One
   pass is exact whenever the target is inside the clamp.
2. The TARGET along the bat is `TOP_GRIP`, the capture's own top-hand place: measured once in `loadSwing` at the load
   frame (scale 1) as `(rightKnuckles - knob) . dir` = 0.174 m (probe 4), not TL's `TOP_HAND_UP` 0.11 m, which is
   measured from a wrist sitting at the knob (TL's bottom hand bone is placed AT the knob; ours is 9 cm up the
   handle from it).
3. The POLE points at the `Hips` bone's world position, not TL's `root.global_position + 1.0 m up`: this capture's
   root sits about 0.6 m from his feet (HS: body origin x 0.05, stance ankles x -0.567, `lead7_probe2-2.txt`), so
   "one metre above the root" would not be his hip. TL's own comment says the pole is "toward the hip".

**Plan-time prototype** (the real functions, run on the clip; `.proof-7/lead8_probe4.mjs`, output
`lead8_probe4-1.txt`), every 1/120 s frame, per level:

| level | top knuckles off the axis, stance to contact (worst) | worst reach fraction to contact | without IK at contact | middle cell with IK |
|---|---|---|---|---|
| Youth | 0.000 m | 0.945 | 0.074 m | 0.053 m |
| 13U | 0.000 m | 0.945 | 0.081 m | 0.042 m |
| HS | 0.000 m | 0.945 | 0.089 m | 0.030 m |
| MLB | 0.000 m | 0.945 | 0.093 m | 0.039 m |

Released follow-through frames (same at every level, the reach fraction is scale-free): 97 and 101-122 (0.808 s and
0.842-1.017 s of the clip); frames 98-100 and 123-152 are held. Off the axis while released: up to 0.105 (Youth)
to 0.132 m (MLB) at frame 120. The arm snaps between the clip's arm and the IK arm where the rule flips (97/98,
100/101, 122/123); that is TL's rule as written, reported with the R12 numbers.

## The case table (one home for the cases; B2 writes the checks, B3 the mutants)
All checks print `[PASS] <id> ...` or `[FAIL] <id> ...` and keep going; the spec throws at the end if any failed.
New seeded spec `swing-rig` (page `/proof/?level=hs&seed=rig`, 390x844 unless named), added to `runTests`' list
(shoot.mjs:831) and to the default spec list (shoot.mjs:815) [PR1 note]. A mutant counts as killed only by its
`[FAIL] <id>` line. `f` below is the page's `swingClipTime`. Live rows read the batter's clip time by wrapping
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
| R9 | 6 | middle cell per level: sweet spot (`hitter.batLine().sweet`) at the contact frame to the ball at the tap. The ball is computed by the check itself: its own `throwPitch` of the fastball at x 0, y 0 at the level's mph from `delivery.inHand(RELEASE)`, `pitchAt(p, p.flightMs)` [PR1 note R9] | <= 0.10 m (expect 0.030-0.053) | M9a `BAT_TILT_DEG = 0`; M9b no slide (body at today's spot, -0.906/-0.83, 0, -0.045) |
| R9g | RULING ("still measured and reported") [PR1-1] | the 3x3 grid: the same distance for the fastball aimed at each cell's center, x and y in {-2/3, 0, +2/3} (throwPitch's half-plate and half-zone units), per level, with the batter at the contact frame of his middle placement; a table of 9 x 4 in cm | reported (the middle cell is R9's gate) | none (reported) |
| R10 | 6 (RULING) | bat vertical angle `asin(dir.y)` at the contact frame per level | within 15 deg of `TL.Launch.VBA_LEAGUE` (-47.2 to -17.2) | M10 `BAT_TILT_DEG = 40` |
| R11 | 5 | bottom hand on the bat: left knuckles' middle to the bat's axis at clip times 0, .3, SWING_LOAD, mid-whip, SWING_CONTACT, 1.0, end | <= 0.005 m | M11 bat parented to `hitter.body` with its contact-frame transform |
| R12 | 5 (RULING 2) | top hand after IK: right knuckles' middle to the bat's axis at every 1/120 s clip frame from 0 to SWING_CONTACT, per level; plus the list of follow-through frames with `hitter.topHand.released` and their off-axis distance | <= 0.05 m (expect 0.000); the released list reported (expect 97, 101-122) | M12a no IK (`driveTopArm` not called): 7.4-9.3 cm at contact |
| R12r | 5 (RULING 2, release rule) | every 1/120 s frame of the clip: when `topHand.frac > TOP_HAND_MAX_REACH` the RightArm and RightForeArm quaternions equal the clip's (read after `hitter.clipPose(t)`, which `loadSwing` returns as its bare `r.pose`: the clip without the IK); when `frac <= TOP_HAND_MAX_REACH` the knuckles are on the axis (<= 0.001 m) | 0 violations; released count > 0 (expect 23 frames) | M12b never released (the `frac` test dropped) |
| R12p | 5 (RULING 2, hip pole) | at the frames the IK drives, the elbow sits on the hip's side of the shoulder-to-target line: `(elbow - its projection on that line) . (hips - that projection) > 0` | 0 violations | M12c pole away from the hip (`pole.negate()`) |
| R13 | 7 (RULING, amended) [PR1-4] | view A, 4 levels x 390x844 and 412x915. Pitch set per level: the 3 `PITCH_TYPES` at `L.mph * speedRatio`, each at x in {-TARGET.maxX, 0, +TARGET.maxX} and y in {-TARGET.maxY, 0, +TARGET.maxY} (27 pitches; -maxX is the inside edge, nearest him). For every 60 Hz frame from the release to `flightMs + LATE_TAP_MS` the batter is posed at `f(td)` (no tap). Masking: every mesh under `hitter.body` (the bat, gloves, helmet and skinned jersey included) is drawn with one black `MeshBasicMaterial`, the ball with a white one, the background black, everything else hidden; ball px covered = lit px of the ball alone minus lit px of the ball with the batter (`> 60` on red, as `.proof-7/lead7_probe2.mjs` `lit`); zone-frame px covered = lit px of `frame` alone minus with the batter (frame's own shader, batter black). Frames whose ball screen circle misses the batter mask's bounding box count 0 without the second render | ball 0 px and zone 0 px, every pitch, frame, level and size. Whip frames after an on-time middle tap (25/50/75/100 % of the whip): reported | M13 `hitter.body.position.x += .35` after `place` |
| R14 | 8 | one source: literal counts over index.html's code AND comments (the lines before the embedded scripts): `81/120`, `92/120`, `.675`, `.7667`, `.842`, `1.2667`. Comments name frames ("frame 81"), never these numbers [PR1 note R14] | 1, 1, 0, 0, 1, 0 | M14 `place` uses `92/120` instead of `SWING_CONTACT` |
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
`swing-live-contact` so it does not overwrite the required one.

The batter's legs: today's `trousers()` (one continuous fabric over bent knees, oxblood seam) cannot follow a rig;
he gets the pitcher's thigh and shin cloth forms with an oxblood thigh stripe. That is a visible change under
requirement 5 ("keeps today's look"); the report shows it in `swing-stance.png` beside `shots-v6/` for the
orchestrator to confirm [PR1 note].

## Stop conditions (from the sheet, word for word)
- "do not port Tin League's arm IK in this job unless the middle itself cannot meet 10 cm without it" and, from the
  RULING, "No arm IK in this job." -> if R9 fails on the built page, STOP and report.
- "If it fails, do NOT move camera A (it is owner-approved): stop and report with shots." (R13's release-to-tap
  window.)
- "Never commit; never add `anim/*.glb` to anything." "Headless Chrome only (`shoot.mjs`); never touch a visible
  Chrome window or resize anything. Blender headless only (`blender.exe -b --factory-startup`)."
- Only one agent at a time runs shoot.mjs or Blender.

## Builders (one after another; each writes `build-7/B<n>-DONE.md` last and never ends with its own background run going)
Write lists [PR1 note]: B1 `index.html`, `anim/cmu-swing.glb`, `CREDITS.md`, `build-7/B1-*`, `.proof-7/b1_*`.
B2 `shoot.mjs`, `shots/`, `build-7/B2-*`, `.proof-7/b2_*`. B3 `.proof-7/mut/` and `build-7/B3-*` only (copies;
never edits `index.html` or `shoot.mjs`).

**B1 - the page.** Sheet `build-7/sheet-B1.md` (v3: `t_contact`, `span`, the bat rings, the top-arm IK as
prototyped in `.proof-7/lead8_probe4_fn.mjs`).
Checks B1 runs: `node shoot.mjs physics B-13u A-13u` (PASS 725/725, CONTACT 72/72, PLAY 85, 0 console errors);
`.proof-7/b1_probe.mjs` printing per level R9 and R10 (within 0.005 m and 0.5 deg of the plan-time table), and the
`poseBatter` cost over 600 calls; the deleted-name greps (`trousers`, `span(`, `hitter.pose(`, `u.batter`,
`batter.x`, `uniform vec2 batter`) and R14's counts.

**B2 - checks and shots.** `swing-rig` (R1-R16, R9g, R19 via `.proof-7/b2_pitcher.mjs`) with `frame`,
`swingClipTime`, `poseBatter` and the swing constants added to `proof`; R16's logging in the live `swing` spec; the
rename; `batterCheck`'s skinned-vertex fix (`o.getVertexPosition(i, p)` for skinned meshes); the shots. Runs:
`swing-rig` twice (identical except the live wall-ms rows), `swing` (rerun once on a failure, per the sheet),
`physics follow batter B-13u`, all with 0 console errors.

**B3 - mutants.** One mirror folder per mutant under `.proof-7/mut/<id>/` (copies of B2's `index.html`, `shoot.mjs`
and, for M19, `index-v6.html` and `.proof-7/b2_pitcher.mjs`), the edit made by a Python script that asserts the old
text occurs exactly once, the row's spec run there, and a table of id, expected `[FAIL]` line, found yes/no. Every
mutant M1-M20 (with M12a-c) named in the table must print its row's `[FAIL]` line.

## Progress (handoff)
**Done** (tracker, pasted 2026-12-14): Done and verified: none. Done (claimed, unproven): none. Open: T1 (run SHEET-7).
**Done and verified** (by lead 2): plan v1 reviewed (FAIL, `artifacts/SHEET-7/plan-review-1/review.md`); v2 answered
it with one open question; RULING 2 answered that; probe 3 (`.proof-7/lead8_probe3-1.txt`) and probe 4, the top-arm
IK prototype (`.proof-7/lead8_probe4-1.txt`), each run once. No builder started; first worker: reviewer r1,
2026-12-14T09:59Z.
**Tree state at write time:** `index.html`, `shoot.mjs` = HEAD. New this round: `plan-7.md` v3, `build-7/` (draft
`sheet-B1.md`, `lead-progress.md`), `artifacts/SHEET-7/plan-review-1/`, `.proof-7/plan-7-v1.md`,
`.proof-7/plan-7-v2.md`, `.proof-7/lead8_*`.
**Next:** plan review 2 (`reviewer`) on v3 and `build-7/sheet-B1.md`, then B1, B2, B3 in order.
**Verdicts received:** plan review 1 FAIL, `artifacts/SHEET-7/plan-review-1/review.md`. RULING (option 1), its
view-A AMENDMENT and RULING 2 (top-arm IK) in `SHEET-7.md`; the batter's thigh/shin forms with an oxblood stripe
accepted by the orchestrator (show it in the shots).
**Dead ends:** a bat through both hands every frame (probe 3) breaks the bat-angle band and the 10 cm middle cell.
TL's `swing_path_cmu.json` knob samples cannot be the mount (lead 1, `lead7_fit.py`).
