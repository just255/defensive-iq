# B1 DONE - SHEET-7, the page (sheet-B1 v5, sha256 4eb1080727d02e5b...)

Status: DONE. Every check below passed on the first run; nothing in the sheet was a STOP.

## What was built
- `index.html` (sha256 **0f3aabdf04a0c906aa635b51664db4e8de1b1715fa9e5816786fb23cd8c2825b**; HEAD was dfb8ff90...):
  - physics block: `Bat.of_batter(batter)` (COUNT EXTENSION, after `static make`); `Contact._head_on` calls it.
  - `loadDelivery` split into `loadRig(id)`, `wearUniform(player, {bones, wear})`, `loadDelivery(player)` (hands,
    grip, pivot, height, new `scale()`; returns `{pose, place, inHand, scale, duration}`).
  - `uniform()`: thigh/shin cloth forms for both figures, thigh cord `batter?kit.oxblood:piping`, returns
    `{body,jersey,head,limbs}` for both; `trousers()`, `span()`, the inner `pose()`, the static batter and bat block,
    `batchUniform(hitter.body)` and `battingGlove`'s fixed quaternion line deleted.
  - swing code after `const delivery = ...`: the constants (`SWING_HZ`, `SWING_LOAD`, `SWING_CONTACT`, `LOAD_LEAD_S`,
    `LOAD_START`, `CONTACT_POSE_MS`, `DISPLAY_HZ`, `WHIP_S`, `BAT_LEN`, `BAT_TILT_DEG`, `BAT_KNOB_M`,
    `TOP_HAND_MAX_REACH`), `swingClipTime`, `batModel`, `elbowTarget`, `aimBone`, `loadSwing` (knuckles/knuckleLine
    helpers, gloves, bat mount, `batLine`, `topGrip`, `driveTopArm`, `pose`, `place`, `shadow`), `hitter`,
    `poseBatter`.
  - call sites: `animatePitch` (windup and after release), `nextAtBat`, `?ball=`; `selectLevel` places the hitter on
    the middle fastball's crossing at `delivery.scale()`.
  - turf shader: `leadFoot`, `rearFoot`, `batterScale` uniforms, `footFrame`, the new shadow lines.
  - the clip embedded after `pitching-alt` by `.proof-7/b1_embed.py` (CMU comment + `<script id="cmu-swing">`).
- `anim/cmu-swing.glb` (copied from `.proof-7/`, sha256 9324624ca51c3f1ae61a16121994f6476293d9969918d6c7aa6d9f22402a3d54).
- `CREDITS.md` (acknowledgment verbatim, source and converter, license summary).
- `.proof-7/b1_embed.py`, `.proof-7/b1_probe.mjs`; logs `build-7/b1_physics-1.txt`, `build-7/b1_probe-1.txt`
  (+ `b1_probe-1.sha256`: probe and index.html hashes at run time).

## Checks (pasted)
`node shoot.mjs physics B-13u A-13u` (`build-7/b1_physics-1.txt`, exit 0):
```
CONTACT: 72/72 passed
PHYSICS: PASS 725/725
PLAY: PASS 85
Console errors: 0
```

`node .proof-7/b1_probe.mjs` (`build-7/b1_probe-1.txt`, exit 0):
```
level  | R9 m  (plan) | R10 deg (plan) | ankles x, z (plan)            | toe m (plan) | R12 worst 0..92 | driven worst m | released frames | frame N
youth  | 0.053 (0.053) | -42.0 (-42.0) | -0.455, 0.429 (-0.455, 0.43) | 0.025 (0.025) | 0.000 at 90 | 1.23e-7 at 98 (130 driven) | 97,101-122 | n=152 t=1.2667 clamped to 1.2667, released false, off-axis 0.0000 m  PASS
13u    | 0.042 (0.042) | -42.0 (-42.0) | -0.518, 0.457 (-0.518, 0.458) | 0.027 (0.027) | 0.000 at 90 | 1.33e-7 at 98 (130 driven) | 97,101-122 | n=152 t=1.2667 clamped to 1.2667, released false, off-axis 0.0000 m  PASS
hs     | 0.030 (0.030) | -42.0 (-42.0) | -0.567, 0.507 (-0.567, 0.507) | 0.029 (0.029) | 0.000 at 90 | 1.47e-7 at 98 (130 driven) | 97,101-122 | n=152 t=1.2667 clamped to 1.2667, released false, off-axis 0.0000 m  PASS
mlb    | 0.039 (0.039) | -42.0 (-42.0) | -0.598, 0.527 (-0.598, 0.528) | 0.031 (0.031) | 0.000 at 90 | 1.54e-7 at 98 (130 driven) | 97,101-122 | n=152 t=1.2667 clamped to 1.2667, released false, off-axis 0.0000 m  PASS
R9 ball: pitchAt(p, p.flightMs) vs p.crossing worst 0.00e+0 m
poseBatter: mean 0.0350 ms over 600 calls  PASS (< 0.3)
Console errors: 0
B1 PROBE PASS
```
Frame N (152): the page's `pose` clamps to the clip's last key (1.2667 s); there the top hand is DRIVEN (not
released) and on the bat axis (0.0000 m). The prototype's looping mixer posed the stance there instead.

`python -B .proof-7/lead9_greps.py index.html`:
```
deleted 'trousers': 0
deleted 'span\\(': 0
deleted 'hitter\\.pose\\(\\{': 0
deleted 'u\\.batter\\.value': 0
deleted 'batter\\.x': 0
deleted 'uniform vec2 batter': 0
R14 '81\\s*/\\s*(?:120|SWING_HZ)': 1
    5094: const SWING_LOAD = 81 / SWING_HZ, SWING_CONTACT = 92 / SWING_HZ;
R14 '92\\s*/\\s*(?:120|SWING_HZ)': 1
    5094: const SWING_LOAD = 81 / SWING_HZ, SWING_CONTACT = 92 / SWING_HZ;
R14 '\\.675': 0
R14 '\\.7667': 0
R14 '\\.842': 1
    5103: const BAT_LEN = .842, BAT_TILT_DEG = 25, BAT_KNOB_M = .09;
R14 '1\\.2667': 0
```
(The same script on a saved HEAD copy prints 2, 6, 1, 1, 1, 1 and R14 0, 0, 0, 0, 1, 0: it fires.)

`git diff --stat` (this folder):
```
 working/view-mock-astra/OVERNIGHT-CALLS.md |  26 +++        (not B1's: modified before B1 started)
 working/view-mock-astra/index.html         | 328 ++++++++++++++++++++---------
 working/view-mock-astra/shots/A-13u.png    | Bin 729969 -> 730806 bytes   (written by the physics run)
 working/view-mock-astra/shots/B-13u.png    | Bin 819135 -> 801232 bytes   (written by the physics run)
```
`index.html` line endings: before CR 0 / LF 6016 (LF only); after CR 0 / LF 6146 (LF only).

## The two shots
- `shots/B-13u.png` (view B, 13U, ready): the new batter stands in the stance at the left edge, larger and nearer the
  camera than v6's: oxblood jersey with ivory piping, white pants with the thigh/shin cloth forms and navy-red
  socks, the cleat on the dirt beside the plate with a foot shadow under it, batting gloves (gold patch) on both
  hands, and the bat as a light diagonal line from the hands. Pitcher, zone frame and plate as in v6.
- `shots/A-13u.png` (view A, 13U, ready): the batter is out of frame (nothing of him over the zone frame or field);
  zone frame, mound and pitcher as in v6.

## Did not fit the sheet exactly (none changed behavior)
- `driveTopArm` does not repeat `body.updateMatrixWorld(true)`: its first call, `batLine()`, does exactly that.
- `wearUniform`'s limb loop destructures `{thigh,shin,shoe,upper,fore}` (no `hand`: the hand block left it unused).
- `loadDelivery` destructures `loadRig`'s result and passes `{bones, wear}` to `wearUniform` instead of an `r`
  (its finger loop already has a `const r`).
- `elbowTarget` uses the page's `clamp` for the prototype's `Math.min(Math.max(...))`.
- `shots/A-13u.png` and `shots/B-13u.png` were rewritten by the ordered physics run (outside the Fence's write list).

## Lead fold after B1 (lead 4, 2026-12-14T11:02Z) - the page's sha256 is now ee79fe68ac168bda8e4864059b7680ccfb9d9be1334188f0163d01de63a8ca0c
- One home for "a world direction into a bone's frame": `function worldToLocalTurn(o)` after `const up = v(0,1,0);`,
  called by the shoe (`wearUniform`), the gloves and the bat mount (`loadSwing`); the three inline
  `getWorldQuaternion(new THREE.Quaternion()).invert()` copies are gone. B1's page is kept as `.proof-7/lead10_index-b1.html`.
- Re-run on the folded page: `build-7/lead10_physics.txt` (CONTACT 72/72, PHYSICS PASS 725/725, PLAY PASS 85,
  Console errors 0) and `build-7/lead10_probe.txt` (B1 PROBE PASS; every R9/R10/ankle/toe/R12/released value identical).
- B2 checks index.html against THIS sha256 (ee79fe68...), not the one at the top of this file.
