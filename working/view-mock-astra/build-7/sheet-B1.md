# Builder sheet B1 - SHEET-7, the page (v5, plan review 4 PASS; v4 kept as `.proof-7/sheet-B1-v4.md`)

You build the page side of `E:/dev/defensive-iq/working/view-mock-astra/plan-7.md`. Read the plan's MUST-PLAN
answers and "Other changes" first; this sheet gives the order, the code, and what "done" prints. No open choices: if
something below does not fit the code, STOP and report what you found.

## Fence
- Write ONLY: `index.html`, `anim/cmu-swing.glb`, `CREDITS.md`, files under `build-7/` and `.proof-7/b1_*`, all in
  `E:/dev/defensive-iq/working/view-mock-astra/`. Do not edit `shoot.mjs` (B2's). Never commit, never `git add`.
- Headless Chrome only through `shoot.mjs` or a probe built like `.proof-7/lead7_probe2.mjs`; no visible windows.
- You are the only agent launching shoot.mjs while you run. Never end with a background run of your own going.
- Edit `index.html` with exact-text Edits (it holds a huge base64 line, 6014: never print it; read with
  `awk '{print NR": "substr($0,1,200)}'` on ranges). Keep its line endings (count CRLF before and after).

## Steps
1. `cp .proof-7/cmu-swing.glb anim/cmu-swing.glb`; check sha256 = 9324624ca51c3f1ae61a16121994f6476293d9969918d6c7aa6d9f22402a3d54.
   Embed it after the `pitching-alt` script's closing `</script>`, by a Python script you write as
   `.proof-7/b1_embed.py` (never by hand; it asserts the insertion point occurs exactly once, keeps the file's line
   endings, and base64-encodes `anim/cmu-swing.glb`):
   `<!-- The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding
   from NSF EIA-0196217. (cmu_swing.fbx via Tin League, converted by anim/convert_clip.py; see CREDITS.md) -->`
   then `<script id="cmu-swing" type="application/octet-stream">BASE64</script>`.
2. `CREDITS.md`: the acknowledgment verbatim, the source file and converter, and the license summary from
   SHEET-7's "License" section (may be included in commercially sold products, not resold directly, even converted).
3. Physics block, class `Bat` (after `static make`): a COUNT EXTENSION
   ```js
   		// COUNT EXTENSION: the batter's bat - the level's (`bat` {length_m, mass_kg}, built with Bat.make, bat.gd:71)
   		// or TL's reference bat. Contact and the page's drawn batter both read it.
   		static of_batter(batter) {
   			return batter.bat ? Bat.make(batter.bat.length_m, batter.bat.mass_kg) : new Bat();
   		}
   ```
   and in `_head_on` replace `const bat = batter.bat ? Bat.make(batter.bat.length_m, batter.bat.mass_kg) : new Bat();`
   with `const bat = Bat.of_batter(batter);`, trimming the COUNT EXTENSION comment above `_head_on` to point at it.
4. (none: the tap time is `game.swing.contact.t_contact`, already returned by `Contact.resolve`; plan v2 [PR1-2].)
5. Split `loadDelivery` (verbatim moves; only the names change):
   - `async function loadRig(id)`: the GLB parse (with `$(id)`), `bones`, mixer/action, `pose(seconds)` (verbatim:
     `action.paused=false; mixer.setTime(Math.min(clip.duration,seconds));`), `pose(0)`,
     `rig.updateMatrixWorld(true)`, and `wear(name, part, length=1)`. Returns
     `{rig, bones, pose, wear, duration: clip.duration}` (no `time` getter: no check reads one, plan v5 [PR3-1]).
   - `function wearUniform(player, {bones, wear})`: from `const {body,head,limbs,jersey} = player;` through the
     shoe's `wear(side+'Foot',shoe)` and the `batchUniform` of `[thigh,shin,shoe,upper,fore]`, i.e. everything in
     the limb loop except the `if(side==='Left') {...} else {...}` hand block.
   - `loadDelivery(player)` keeps: `loadRig('pitching-alt')`, `wearUniform`, the hand block (its own loop over
     `['Right','Left']` with `limbs[i].hand`), `grip`, the pivot, `height`, and adds
     `function scale() { return L.pitcherH/height; }` used by `place()` (`body.scale.setScalar(scale())`). Returns
     `{pose, place, inHand, scale, duration}`.
6. `uniform(parent, batter)`: the thigh and shin cloth forms apply to both (drop the `if (!batter)` around them);
   the thigh cord color is `batter?kit.oxblood:piping`. Return `{body,jersey,head,limbs}` for both (delete the
   `if(!batter)` early return, the inner `pose()` and `return {body,pose}`). Delete `trousers()` (its comment line
   too) and `span()` (no caller left). In `battingGlove` delete the `hand.quaternion.setFromUnitVectors(...)` line.
7. Delete the static batter: `const hitter = uniform(scene,true);` through the bat's third `form` line (the comment
   "Right-handed batter in the third-base box..." included), and `batchUniform(hitter.body);`.
   Add `function batModel(parent)` (a `group(parent)` holding today's three `form` calls, its rings at .823, .84 and .842 written
   `BAT_LEN-.019`, `BAT_LEN-.002`, `BAT_LEN`) next to the swing code.
8. The swing code, after `const delivery = await loadDelivery(uniform(scene));`:
   ```js
   // The batter swings Tin League's motion capture (SHEET-7): cmu_swing.fbx on the pitcher's Mixamo skeleton,
   // converted by anim/convert_clip.py. Frame 81 is the load (TL's Swing marker, load_t) and frame 92 the
   // contact (contact_t), as Tin League's data/swing_path_cmu.json solved them.
   const SWING_HZ = 120;  // the clip's key rate, frames per second
   const SWING_LOAD = 81 / SWING_HZ, SWING_CONTACT = 92 / SWING_HZ;
   // The load ends this much pitch clock before the release, the earliest tap that counts (handlePointer).
   const LOAD_LEAD_S = .1;
   const LOAD_START = RELEASE - LOAD_LEAD_S - SWING_LOAD;
   // The contact pose is on screen at most 50 ms after the tap; the clip reaches it one 60 Hz frame sooner.
   const CONTACT_POSE_MS = 50, DISPLAY_HZ = 60;
   const WHIP_S = CONTACT_POSE_MS / 1000 - 1 / DISPLAY_HZ;
   // The drawn bat, held in the bottom (left) hand: tilted down from the knuckle line so the sweet spot meets a
   // middle-of-the-zone ball with the bat 42 deg down (plan-7, probe 2), knob behind the knuckles.
   const BAT_LEN = .842, BAT_TILT_DEG = 25, BAT_KNOB_M = .09;
   ```
   `swingClipTime(td, tapTd = null)` exactly as plan-7 MUST-PLAN 3 (it uses the page's `clamp` and `mix`).
   `async function loadSwing(player)`:
   - `const r = await loadRig('cmu-swing'); wearUniform(player, r);`
   - first, the two helpers (the one home of each rule; nothing else in the page computes either):
     `const knuckles = side => r.bones[side+'HandPinky1'].getWorldPosition(v()).add(r.bones[side+'HandIndex1']
     .getWorldPosition(v())).multiplyScalar(.5);` and `const knuckleLine = side => r.bones[side+'HandIndex1']
     .getWorldPosition(v()).sub(r.bones[side+'HandPinky1'].getWorldPosition(v())).normalize();`
   - gloves at `r.pose(0)`, `r.rig.updateMatrixWorld(true)`: for `[i, side]` of `['Right','Left'].entries()`, glove =
     `player.limbs[i].hand`, `hand = r.bones[side+'Hand']`, `inv = hand.getWorldQuaternion(new THREE.Quaternion())
     .invert()`; `y = knuckleLine(side).applyQuaternion(inv)`; `thumb = hand.worldToLocal(r.bones[side+'HandThumb1']
     .getWorldPosition(v()))`; `z = (0,0,sign(thumb.z))` minus its component along `y`, normalized; `x = y.clone()
     .cross(z)`; glove quaternion from `makeBasis(x,y,z)`, position `hand.worldToLocal(knuckles(side))`; then
     `r.wear(side+'Hand', glove)` and `batchUniform(glove)`.
   - the bat at `r.pose(SWING_CONTACT)`, `r.rig.updateMatrixWorld(true)`: `hand = r.bones.LeftHand`; world `pivot`
     = `knuckles('Left')`; `line = knuckleLine('Left')`; `dir = line.clone()
     .applyAxisAngle(line.clone().cross(up).normalize(), -BAT_TILT_DEG*PI/180)`; `knob = pivot - dir*BAT_KNOB_M`;
     `bat = batModel(hand)`; `bat.position.copy(hand.worldToLocal(knob))`; `bat.quaternion.setFromUnitVectors(up,
     dir.applyQuaternion(hand.getWorldQuaternion(new THREE.Quaternion()).invert()))`; `r.wear('LeftHand', bat)`
     (wear scales it x100 into the bone's centimetres); `batchUniform(bat)`; then `r.pose(0)`.
   - `const {body} = player; body.add(r.rig);`
   - `batLine()`: `body.updateMatrixWorld(true)`; knob = bat's world position; dir = `up` by the bat's world
     quaternion; `length = BAT_LEN*body.scale.x`; `sweet = knob + dir*length*TL.Bat.of_batter(batterFor(L))
     .sweet_spot()`. Returns `{knob, dir, length, sweet}`.
   - `place(ball, scale)`: `body.rotation.y=PI; body.scale.setScalar(scale); body.position.set(0,0,0);
     r.pose(SWING_CONTACT); body.position.add(ball.clone().sub(batLine().sweet).setY(0)); r.pose(0);`
   - `shadow()`: `body.updateMatrixWorld(true)`; for `['Left','Right']` (lead, rear): `a` = `<side>Foot` world, `b`
     = `<side>Toe_End` world; center `((a.x+b.x)/2, -(a.z+b.z)/2)`; heading `(b.x-a.x, -(b.z-a.z))` normalized;
     returns `[[cx, cz, hx, hz], [...]]`.
   - returns `{body, bones: r.bones, pose, clipPose: r.pose, duration: r.duration,
     get topHand() { return topHand; }, place, batLine, shadow}` (`pose` is step 8b's IK pose; `duration` is read by
     B2's R15 and its frame loops).
   `const hitter = await loadSwing(uniform(scene,true));` and
   ```js
   // The batter on the pitch clock: `td` is the pitcher's clip time (the windup, then RELEASE + elapsed).
   function poseBatter(td) {
     hitter.pose(swingClipTime(td, game.swing ? RELEASE + game.swing.contact.t_contact : null));
     const [lead, rear] = hitter.shadow(), u = turf.uniforms;
     u.leadFoot.value.set(...lead); u.rearFoot.value.set(...rear); u.batterScale.value = hitter.body.scale.x;
   }
   ```
   (`game` is defined later in the file; `poseBatter` is only called after it exists - check this.)
8b. The top arm (plan-7 "The top arm", RULING 2). The working prototype is `.proof-7/lead8_probe4_fn.mjs`: port
   its `elbowTarget` and `aimBone` as page functions (header comment: "Tin League's two-bone arm IK,
   scripts/game/arm_ik.gd (HEAD) elbow_target and aim_bone, as at_bat_swing.gd:1653-1669 uses it on the top arm"),
   with `UP` read as the page's `up` (index.html `const up = v(0,1,0);`) and `Vector3.RIGHT` as `v(1,0,0)`.
   `elbowTarget` keeps BOTH fallbacks (`dir x UP`, then `dir x RIGHT` when that is also under 0.001) and the
   `len < 1e-4` return `shoulder - UP*lUpper`; `aimBone` keeps its `have`/`want` < 1e-4 return (prototype lines
   `elbowTarget` and `aimBone`, as in plan-7's port table). Add `const TOP_HAND_MAX_REACH = .97;  // at_bat_swing.gd:73:
   released, never stretched`. In `loadSwing`:
   - the helpers are step 8's `knuckles(side)` and `knuckleLine(side)`; the IK calls `knuckles`, no second copy;
   - after `body.add(r.rig)` (body still at scale 1, no turn): `r.pose(SWING_LOAD)`, `const topGrip =
     knuckles('Right').sub(knob).dot(dir)` with `knob`, `dir` from `batLine()`, then `r.pose(0)`;
   - `let topHand = {frac: 0, released: false};` and `function driveTopArm()`: `body.updateMatrixWorld(true)`;
     `{knob, dir} = batLine()`; `target = knob + dir*topGrip*body.scale.x`; shoulder = `RightArm` world, elbow =
     `RightForeArm` world, end = `knuckles('Right')`; `lUpper`, `lFore` = shoulder-elbow, elbow-end;
     the guards of `arm_ik.gd` `reach` (:57, :60): if `lUpper < .01 || lFore < .01 || target.distanceTo(shoulder) <
     1e-4`, set `topHand = {frac: 0, released: true}` and return; `frac = |target-shoulder| / (lUpper+lFore)`;
     `topHand = {frac, released: frac > TOP_HAND_MAX_REACH}`; if released return (this `return` is the one M12b
     removes); `pole = (Hips world - knob)`, normalized - from the KNOB, as `at_bat_swing.gd:1653`
     `hip_pole(ab._rig, knob_want)` builds it; `aimBone(RightArm, shoulder, elbow, elbowTarget(shoulder, target,
     pole, lUpper, lFore))`; `aimBone(RightForeArm, RightForeArm world, knuckles('Right'), target)`;
   - `function pose(t) { r.pose(t); driveTopArm(); }` - this is the `pose` the returned object exposes; `place()`
     and the gloves/bat setup keep calling `r.pose` (the clip alone). A comment above it states the mixer fact:
     three's mixer rewrites a bone only when its clip value changed since the last update, so a repeated `pose(t)`
     (the hold) starts from the IK'd arm and the IK runs again from there (plan-7 "When it runs, and the mixer");
   - the returned object adds `clipPose: r.pose` and `get topHand() { return topHand; }`.
9. Call sites: `animatePitch` windup branch `poseBatter(t)` after `delivery.pose(t)`; after release
   `poseBatter(clipTime)` after `delivery.pose(...)`; `nextAtBat` `poseBatter(0)` after `delivery.pose(0)`;
   `?ball=` branch `poseBatter(RELEASE+f*pitch.flightMs/1000)` after its `delivery.pose`. `selectLevel`: delete the
   two `hitter.body` lines and `u.batter.value.set(...)`; replace the `L.fastballMs=throwPitch(...)` line with
   `const middle=throwPitch({type:PITCH_TYPES[0],x:0,y:0,speed:L.mph},delivery.inHand(RELEASE));`,
   `L.fastballMs=middle.flightMs;`, `hitter.place(middle.crossing,delivery.scale());`.
10. Turf shader: uniforms `leadFoot:{value:new THREE.Vector4()}, rearFoot:{value:new THREE.Vector4()},
    batterScale:{value:1}` replace `batter`; GLSL `uniform vec4 leadFoot,rearFoot; uniform float batterScale;`
    replace `uniform vec2 batter;`; add `vec2 footFrame(vec2 u,vec4 foot){vec2 d=(u-foot.xy)/batterScale;
    return vec2(dot(d,foot.zw),dot(d,vec2(-foot.w,foot.z)));}`; and the shadow lines become
    ```glsl
          col*=1.-.38*falloff((u-.5*(leadFoot.xy+rearFoot.xy))/batterScale,vec2(.54,.85));
          vec2 front=footFrame(u,leadFoot), rear=footFrame(u,rearFoot);
          col*=1.-.84*falloff(front,vec2(.176,.092))-.84*falloff(rear,vec2(.18,.097));
          col*=1.-.33*falloff(front-vec2(.075,.016),vec2(.265,.126));
          col*=1.-.33*falloff(rear-vec2(.06,.011),vec2(.245,.126));
    ```
    (the `local` line, the two `vec2 front/rear=local-...` lines and the two `mat2` lines are deleted).

## Checks (B1 runs them; paste the lines)
- `node shoot.mjs physics B-13u A-13u` -> `PHYSICS PASS 725/725`, `CONTACT 72/72`, `PLAY PASS 85`,
  `Console errors: 0`. Open `shots/B-13u.png` and `shots/A-13u.png` and say what each shows.
- A probe `.proof-7/b1_probe.mjs` (copy the harness of `.proof-7/lead7_probe2.mjs`; serve `../index.html`; expose
  `hitter`, `delivery`, `swingClipTime`, `poseBatter`, `SWING_CONTACT`, `SWING_HZ`) printing per level: R9 (sweet spot to the
  middle fastball's crossing at `SWING_CONTACT`), R10 (bat angle `asin(dir.y)` deg), the stance ankles, the
  min toe height at pose 0 - each within 0.005 m / 0.5 deg of plan-7's probe table - the mean ms of 600
  `poseBatter` calls (expect < 0.3), and per level the top knuckles' worst distance to the bat axis over the clip
  frames n = 0..Math.round(SWING_CONTACT * SWING_HZ) (92; t = n / SWING_HZ) after `hitter.pose` (expect 0.000; must be <= 0.05) with the released frames (expect 97, 101-122,
  as `.proof-7/lead8_probe4-3.txt`), and the worst off-axis over every frame 0..N the IK drives (not released),
  read after `hitter.pose(u)`, `hitter.pose(t)` with `N = Math.round(hitter.duration * SWING_HZ)` (152),
  `t = n / SWING_HZ`, `u = ((n + 60) % N) / SWING_HZ` (must be <= 0.001 m; probe 4 run 4: 1.2e-7 m). Report frame
  N separately: the prototype's own mixer looped and posed the stance there, the page clamps to the clip's last key.
- `python -B .proof-7/lead9_greps.py index.html` (the lead's script; it reads the text before
  `<script id="pitching-alt"`): 0 hits for each of `trousers`, `span\(`, `hitter\.pose\(\{`, `u\.batter\.value`,
  `batter\.x`, `uniform vec2 batter`; R14 counts `81\s*/\s*(?:120|SWING_HZ)` 1, `92\s*/\s*(?:120|SWING_HZ)` 1,
  `\.675` 0, `\.7667` 0, `\.842` 1, `1\.2667` 0. Paste its output.
- `git diff --stat` and the CRLF counts of `index.html` before and after.

## Done
Write `build-7/B1-DONE.md` LAST, holding: each check's pasted lines, the probe table, the two shots described, the
`index.html` sha256, and anything that did not fit this sheet. End your report with LESSONS.
