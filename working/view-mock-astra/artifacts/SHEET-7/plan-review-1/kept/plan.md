# Plan 7 - the Count's motion-captured swing (SHEET-7, option A) - v1 for plan review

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
  contact, 0.105-0.132 m at 1.0 s. That is the capture's own grip. It is gated only in the load window (below) and
  otherwise reported with a shot (P2).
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
     `trousers()`, the `hitter.pose({...})` call, `hitter.body.rotation.y=PI/2`, `batchUniform(hitter.body)`, the
     static bat block, and `battingGlove`'s fixed `hand.quaternion` line (the rig orients the gloves now).
   - Batting gloves: each on its own hand bone at the knuckles' middle (midpoint of `<side>HandPinky1` and
     `<side>HandIndex1`, in the bone's local frame at pose 0), the glove's +Y along that hand's knuckle line
     (Pinky1 to Index1), its -Z (the back patches) toward the back of the hand: the bone-local Z axis with the sign
     opposite `<side>HandThumb1`'s local z, made perpendicular to the +Y axis.
   - **The bat**: one `batModel(parent)` holding today's three `form` calls; the drawn length becomes
     `BAT_LEN = .842` (the last ring reads it). It is a child of the `LeftHand` bone (the bottom hand of a
     right-handed batter), computed once at load time at the contact frame: pivot at the left knuckles' middle,
     direction = the left knuckle line rotated down by `BAT_TILT_DEG = 25` about the horizontal axis across it
     (knuckle line x world up), knob `BAT_KNOB_M = .09` m behind the pivot. Pivot, direction and axis are stored in
     the hand's local frame, so the bat follows the bottom hand through every frame.
2. **Load timing.** `LOAD_LEAD_S = .1`: the load ends 0.1 s of pitch clock before `RELEASE` (6 frames at 60 Hz, 400
   ms wall at Slow x4). The load plays the clip's own frames 0 to `SWING_LOAD` (stance, stride, load) at 1x, so it
   starts at `LOAD_START = RELEASE - LOAD_LEAD_S - SWING_LOAD` = 0.808 s into the 1.583 s windup. There is no
   cross-fade: clip time 0 IS the stance, and the clip itself is the blend from stance to load.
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
   clip never jumps or runs backwards. The tap time is `tapTd = RELEASE + game.swing.tapMs / 1000`; `swingAt` adds
   `tapMs: elapsedMs` to the object it returns. Every swing kind (in play, foul, swinging strike) whips the same way:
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
- **`poseBatter(td)`**: `hitter.pose(swingClipTime(td, tap))` plus the shadow uniforms; called in `animatePitch` in
  the windup branch (`t`) and after release (`clipTime`), in `nextAtBat` (`0`), and in the `?ball=` preview
  (`RELEASE + f*pitch.flightMs/1000`, so the preview shows him loaded, as a live flight frame would).
- **Clip embedding.** `anim/cmu-swing.glb` = the plan-time conversion (copied, sha256 checked). Embedded as
  `<script id="cmu-swing" type="application/octet-stream">` after `pitching-alt`, with an HTML comment beside it
  holding the CMU acknowledgment verbatim, and a new `CREDITS.md` in this folder with the same text, the source
  (`cmu_swing.fbx` via Tin League) and the license summary from the sheet.
- **Expected cost per frame**: one `mixer.setTime` on a 66-bone rig with one skinned mesh, plus 9 uniform floats:
  well under 0.3 ms; B1 measures 600 `poseBatter` calls.
- **Animation stop.** `animatePitch` stops in review once the PITCHER's clip has ended (3.95 s of pitch clock). The
  swing ends by `tapTd + WHIP_S + (duration - SWING_CONTACT)`, at most about 2.7 s for the latest tap; R15 measures
  that margin per level so the swing is never frozen mid-follow-through.
- **`batterCheck`** (shoot.mjs) reads mesh vertices; for the skinned jersey it must use
  `o.getVertexPosition(i, p)` (three r170) before `matrixWorld`, or its "where he enters" number is wrong.

## The case table (one home for the cases; B2 writes the checks, B3 the mutants)
All checks print `[PASS] <id> ...` or `[FAIL] <id> ...` and keep going; the spec throws at the end if any failed.
New seeded spec `swing-rig` (page `?seed=rig`, 390x844 unless named). A mutant counts as killed only by its
`[FAIL] <id>` line.

| id | requirement | what it measures | gate | mutant it must kill (B3) |
|---|---|---|---|---|
| R1 | 1 | load margin: `(RELEASE - LOAD_START - SWING_LOAD)` in ms; pure `swingClipTime(RELEASE)`; live: `hitter.time` on the first flight frame | margin > 0 ms (expect 100); both == SWING_LOAD | M1 `LOAD_LEAD_S = -.1` |
| R2 | 1 | stance until `LOAD_START`, load at 1x: `f(LOAD_START-.001)==0`, `f(LOAD_START+.3)==.3` | exact (1e-9) | M2 load at 2x (`(t - LOAD_START) * 2`) |
| R3 | 2 | tap to contact pose on a 60 Hz frame grid: taps at RELEASE, RELEASE+.2, the middle tap, the latest tap, and in the blend (LOAD_START+.3), 10 frame phases each; worst ms | <= 50 ms (expect 50 worst); live 1x pitch reports the measured wall ms and frame gaps | M3 `WHIP_S = SWING_CONTACT - SWING_LOAD` |
| R4 | 2 | follow-through rate: `f(tap+WHIP_S+.2) - f(tap+WHIP_S)` | == .2 (1e-9) | M4 `+ 2*(after - WHIP_S)` |
| R5 | 3 | no tap: live pitch untouched until `finishPitch`; `hitter.time`; pure `f(RELEASE+2)` | both == SWING_LOAD | M5 `loaded` without its upper clamp |
| R6 | 3 | return: after R5's pitch, `nextAtBat` -> `hitter.time`; `startPitch` -> first frame's `hitter.time` | both == 0 | M6a `poseBatter(0)` dropped from `nextAtBat` (R6 nextAtBat row); M6b `loaded` returns SWING_LOAD before LOAD_START (R6 startPitch row) |
| R7 | 4 | Slow x4: live slow pitch with a middle tap; wall ms from the tap to the first frame with `hitter.time >= SWING_CONTACT` | within 4*WHIP_S*1000 +- the largest frame gap measured around it | M7 batter posed on the wall clock (`RELEASE + (now - pitch.releaseAt)/1000`) |
| R8 | 3 (MUST-PLAN 3) | pure `f` on a 1 ms grid for every R3 tap: no step down, no step up larger than `SWING_CONTACT / WHIP_S * 1 ms` | 0 violations | M8a whip `from = 0` (backwards); M8b `from = SWING_LOAD` (jump) |
| R9 | 6 | middle cell per level: sweet spot at the contact frame to the ball at the tap (the middle fastball's crossing) | <= 0.10 m (expect 0.030-0.053) | M9a `BAT_TILT_DEG = 0`; M9b no slide (body at today's spot, -0.906/-0.83, 0, -0.045) |
| R10 | 6 (RULING) | bat vertical angle at the contact frame per level | within 15 deg of `TL.Launch.VBA_LEAGUE` (-47.2 to -17.2) | M10 `BAT_TILT_DEG = 40` |
| R11 | 5 | bottom hand on the bat: left knuckles' middle to the bat's axis at clip times 0, .3, SWING_LOAD, mid-whip, SWING_CONTACT, 1.0, end | <= 0.005 m | M11 bat parented to `hitter.body` with its contact-frame transform |
| R12 | 5 | top hand: right knuckles' middle to the bat's axis, same times | <= 0.05 m for clip times 0..SWING_LOAD; others reported | (covered by M11; reported numbers are the P2 finding) |
| R13 | 7 (RULING, amended) | view A, 4 levels x 390x844 and 412x915: batter + bat at `swingClipTime(td)` for every 60 Hz frame from the release to `flightMs + LATE_TAP_MS`: ball px covered; zone-frame line px covered (method: `.proof-7/lead7_probe2.mjs` `lit`, the fixed version, with the frame mesh from `proof.frame`) | 0 and 0; whip frames after a middle tap (25/50/75/100 %) reported | M13 `hitter.body.position.x += .35` after `place` |
| R14 | 8 | one source: literal counts in index.html's code (before the embedded scripts) of `81/120`, `92/120`, `.675`, `.7667`, `.842`, `1.2667` | 1,1,0,0,1,0 | M14 `place` uses `92/120` instead of `SWING_CONTACT` |
| R15 | 2/3 | swing end before the pitcher's clip end, latest tap, slowest pitch per level | margin > 0 (reported) | none (structural) |
| R16 | 2 | live `swing` spec: each pitch with a swing logs the batter's largest clip time; swinging strikes included | >= SWING_CONTACT for every swing | none |
| R17 | 4 | `node shoot.mjs physics follow` | PASS 725/725, CONTACT 72/72, PLAY 85, Follow PASS, 0 console errors | the `Bat.of_batter` move is checked by it |
| R18 | 7 | follow camera starts at contact | `follow` spec PASS (existing) | none |

Shots (B2; view B unless named, HS, 390x844): `swing-stance.png` (after `nextAtBat`), `swing-load.png` (first flight
frame), `swing-contact.png` (COMPOSED: contact frame, ball at the middle crossing), `swing-follow.png` (clip 1.0 s),
`swing-hold.png` (no tap, ball at the plate crossing), `swing-contact-a.png` (view A, COMPOSED), plus
`.proof-7/swing-tophand.png` (a close crop of both hands at the contact frame, for the P2 grip finding). The live
`swing` spec's `swing-contact` shot is renamed `swing-live-contact` so it does not overwrite the required one.

## Stop conditions (from the sheet, word for word)
- "do not port Tin League's arm IK in this job unless the middle itself cannot meet 10 cm without it" and, from the
  RULING, "No arm IK in this job." -> if R9 fails on the built page, STOP and report.
- "If it fails, do NOT move camera A (it is owner-approved): stop and report with shots." (R13's release-to-tap
  window.)
- "Never commit; never add `anim/*.glb` to anything." "Headless Chrome only (`shoot.mjs`); never touch a visible
  Chrome window or resize anything. Blender headless only (`blender.exe -b --factory-startup`)."
- Only one agent at a time runs shoot.mjs or Blender.

## Builders (one after another; each writes `build-7/B<n>-DONE.md` last and never ends with its own background run going)
Files: B1 edits `index.html`, writes `anim/cmu-swing.glb`, `CREDITS.md`. B2 edits `shoot.mjs`, writes `shots/`,
`.proof-7/b2_*`. B3 writes `.proof-7/mut/` only (copies; never edits `index.html` or `shoot.mjs`).

**B1 - the page.** In order: copy the GLB and embed it with the comment; `CREDITS.md`; `Bat.of_batter` (COUNT
EXTENSION comment) and its use in `_head_on`; `tapMs` in `swingAt`; split `loadDelivery` into `loadRig` +
`wearUniform` (verbatim moves) with `delivery.scale()`; `uniform()` changes and deletions listed above; `batModel`
and `BAT_LEN`; `loadSwing(player)` returning `{body, bones, pose, time, duration, place, batLine, shadow}`
(`batLine()` = world `{knob, dir, length, sweet}`); the constants `SWING_LOAD = 81/120`, `SWING_CONTACT = 92/120`,
`LOAD_LEAD_S`, `CONTACT_POSE_MS`, `DISPLAY_HZ`, `WHIP_S`, `LOAD_START`, `BAT_TILT_DEG`, `BAT_KNOB_M`, each defined
once with its source in a comment; `swingClipTime` and `poseBatter`; the call sites; the shader. Keep the name
`hitter` (shoot.mjs's `proof` reads `hitter.body`). Checks B1 runs: `node shoot.mjs physics B-13u A-13u` (PASS
725/725, CONTACT 72/72, PLAY 85, 0 console errors) and a probe that prints, per level, R9 and R10 (must match the
plan-time table within 0.005 m and 0.5 deg), and the `poseBatter` cost over 600 calls. Then re-grep its diff for the
deleted names (`trousers`, `hitter.pose`, `u.batter`, `batter.x`) and the literals of R14.

**B2 - checks and shots.** `swing-rig` spec (R1-R15) in `shoot.mjs` with `frame` and `swingClipTime`, `poseBatter`
and the swing constants added to `proof`; R16 in the live `swing` spec; the rename; `batterCheck`'s skinned vertex
fix; the shots. Runs: `swing-rig` (twice, numbers identical except the live wall-ms rows), `swing` (rerun once on a
failure, per the sheet), `physics follow batter`, all with 0 console errors.

**B3 - mutants.** One mirror folder per mutant under `.proof-7/mut/<id>/` (copies of the B2 `index.html` and
`shoot.mjs`), the edit made by a Python script that asserts the old text occurs exactly once, `node shoot.mjs
swing-rig` run there, and a table of id, expected `[FAIL]` line, found yes/no. Every mutant from M1 to M14 must
print its row's `[FAIL]` line.
