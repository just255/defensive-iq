# Builder sheet B2 - SHEET-7, the checks and the shots (v6: the B2 successor; v5 kept as `.proof-7/sheet-B2-v5.md`)

B2's first run (agent afb8704521b12a395, wrapped) wrote every check of sheet v5 into `shoot.mjs` (sha256
0aa92fbb92b6eb8f5cb4638e4b7d80a21a73213448aa6ae46c7ae0aa96b6e2c6); its one trial `node shoot.mjs swing-rig`
(`build-7/b2_swing-rig-try1.txt`) passed every row except R13. You finish it. Read first: `.proof-7/sheet-B2-v5.md`
(the v5 sheet: its Fence, rows and shot list still hold except where this sheet changes them), plan-7.md's R13 row
(v6), `build-7/B2-progress.md`, `build-7/B1-DONE.md` (last section: the page's sha256 is ee79fe68...).

## Fence
- Write ONLY: `shoot.mjs`, `shots/`, `build-7/B2-*`, `.proof-7/b2_*` in `E:/dev/defensive-iq/working/view-mock-astra/`.
  `index.html` is read-only (sha256 ee79fe68ac168bda8e4864059b7680ccfb9d9be1334188f0163d01de63a8ca0c; check it before
  you start and at the end). Another lead works on park-home.js, park-home-preview.html, park-shoot.mjs,
  park-preview-build.mjs, park-astra/ and artifacts/SHEET-9/: never touch, run or delete those. Never commit.
- Before your first edit, check `shoot.mjs` is 0aa92fbb... and copy it to `.proof-7/b2_shoot-v5.mjs`.
- You are the only agent launching shoot.mjs. Long runs with `run_in_background`, waited on in calls of at most
  170 s; never end with a run of your own going. Keep `build-7/B2-progress.md` (a `Next:` line before each run).

## Changes to shoot.mjs (exact-text Edits)
1. **R13, the narrowed gate** (coordinator's R13 ruling, OVERNIGHT-CALLS.md "Swing: batter's hands in the catcher's
   view (R13)"). In `rigView`:
   - name the bound once, with that citation in its comment: `const R13_GATE_Y = 1;` (the gate's |y|: every pitch at
     or inside it is gated); the gated set is x in `[-TARGET.maxX, -1.2, -1, -.8, 0, 1, TARGET.maxX]`, y in
     `[-R13_GATE_Y, -.8, 0, R13_GATE_Y]`; the reported corner set is x in `[-TARGET.maxX, -1.2, -1, -.8]`, y in
     `[-1.1, -1.2, -1.4, -TARGET.maxY]`. Both loops are the one existing pitch loop, run over the two sets (no second
     copy of its body: make the body a local function called per set, or loop over `[{gated:true, xs, ys}, ...]`).
   - `R13` row (gate, per level and size): pass = the gated set's ball px hidden worst is 0, the zone px hidden worst
     over BOTH sets is 0, and no errors. Its text keeps today's fields and says "gated |y| <= 1".
   - new `R13corner` row (reported, `pass: true`, per level and size): for every corner target with any hidden px,
     `x,y: worst N px (type), hidden frames A..B ms from the plate` (A, B = the first and last frame with px > 0,
     `ms - flightMs`, over the 3 types); `none` if no target hides.
   - the shot `.proof-7/b2_r13-corner.png`: HS 390x844 view A, the corner set's worst frame (the batter posed as the
     check posed him, the ball at that frame, normal render), written after the `swing-rig` rows like the other shots.
2. **The hand crops: a close camera that sees the hands.** View B's own crop showed only the sleeve at frames 97/98
   and the hands are out of `swing-follow`'s frame. Replace `handsCrop`'s camera with a close one:
   `crop = new THREE.PerspectiveCamera(35, 1, .01, 20)`, placed at the hands' midpoint (`knuckles('Left')` +
   `knuckles('Right')`, halved) plus `dir.normalize() * CLOSE_M * hitter.body.scale.x` (`CLOSE_M = .9`), looking at
   the midpoint, `up` = (0, 1, 0) (for the from-above direction, (0, 0, -1)). Directions, tried in this order:
   `(1, .3, 0)`, `(0, .3, -1)`, `(-1, .3, 0)`, `(0, 1, .2)`. A hand is VISIBLE from a direction when a ray from the
   crop camera to `knuckles(side)` has, as its first intersection among the meshes under `hitter.body`, a mesh under
   `hitter.bones[side + 'Hand']` (`THREE.Raycaster`, recursive). For each crop GROUP take the first direction from
   which both hands are visible on EVERY frame of the group; print `crop <group>: dir (..), right visible, left
   visible` per frame; none = `[FAIL] crops <group>`. Groups: `tophand` = the contact frame (file
   `.proof-7/b2_swing-tophand.png`); `snap` = clip frames 97 and 98 (`b2_snap-97.png`, `b2_snap-98.png`, ONE
   direction for both so they compare); `follow` = clip 1.0 s (new file `.proof-7/b2_follow-hands.png`). Render 640 x
   640 as today (`CROP_PX * CROP_RATIO`) and put the drawing buffer back.
3. Nothing else changes; the R13whip row stays.

## Runs (paste summary lines into B2-DONE.md)
- `node shoot.mjs swing-rig` twice: every row PASS; the two runs' rows identical except the live wall-ms texts.
- After the last shoot.mjs edit: `node shoot.mjs swing` (random-timed: rerun once before calling a failure) and
  `node shoot.mjs physics follow batter B-13u` (PHYSICS PASS 725/725, CONTACT 72/72, PLAY PASS 85, Follow PASS,
  `Console errors: 0`); `node .proof-7/b2_pitcher.mjs ..` once (R19, `[PASS] R19`).
- Open every shot: `swing-stance`, `swing-load`, `swing-contact`, `swing-follow`, `swing-hold`, `swing-contact-a`,
  `shots/batter-390.png`, and in `.proof-7/` `b2_swing-tophand`, `b2_snap-97`, `b2_snap-98`, `b2_follow-hands`,
  `b2_whip-a-50`, `b2_whip-a-100`, `b2_r13-corner`. One line each: bat in both hands? ball on the bat in the
  composed frames? legs in the pitcher's forms with the oxblood stripe? in `swing-load` where the top elbow sits;
  in `b2_snap-97` / `-98` and `b2_follow-hands` whether the top hand is on or off the bat (97 and 1.0 s are released
  frames, 98 is held by the IK). Compare `swing-stance.png` with `shots-v6/B-13u.png` (the trousers change).

## Done
Write `build-7/B2-DONE.md` LAST: the `shoot.mjs` sha256, `index.html`'s sha256 at the end, every `[PASS]/[FAIL]`
line of the second `swing-rig` run, the R9g table, the R12 released-frame list, the R13 and R13corner rows, the
crop directions chosen, the R3/R7 live numbers, the suite lines, and the shot descriptions. End with LESSONS.
