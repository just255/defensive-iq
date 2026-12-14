# Builder sheet B2 - SHEET-7, the checks and the shots (v5; plan v5)

You write the checks of `E:/dev/defensive-iq/working/view-mock-astra/plan-7.md`'s case table (R1-R20, R9g,
R12i, R12r, R12p, R12u) into `shoot.mjs`, run them on B1's page, and take the shots. Read the plan's case table, "Readings
stated" and "The top arm" first, and `build-7/B1-DONE.md` (what B1 built and its `index.html` sha256). No open
choices: if a row cannot be written as the table says, STOP and report what you found.

## Fence
- Write ONLY: `shoot.mjs`, `shots/`, `build-7/B2-*`, `.proof-7/b2_*` in `E:/dev/defensive-iq/working/view-mock-astra/`.
  `index.html` is B1's: do not edit it (if a check needs a page change, STOP and report). Never commit.
- Headless Chrome only through `shoot.mjs` or a probe built like `.proof-7/lead7_probe2.mjs`. You are the only
  agent launching while you run. Start each long run with `run_in_background` and wait for it in calls of at most
  170 s; never end with a run of your own going.
- Before you start, check `index.html`'s sha256 equals the one in `B1-DONE.md`.

## What to write in shoot.mjs
1. `proof` exposure (the `window.proof={...}` replace string): add `frame`, `swingClipTime`, `poseBatter`, `turf`,
   `SWING_LOAD`, `SWING_CONTACT`, `LOAD_START`, `LOAD_LEAD_S`, `WHIP_S`, `CONTACT_POSE_MS`, `DISPLAY_HZ`,
   `TOP_HAND_MAX_REACH`, `TARGET`, `startPitch`, `nextAtBat`, `SWING_HZ`, `elbowTarget`, `aimBone`. Read every
   value from `proof`; type none: frame loops run `n = 0..N` with `N = Math.round(hitter.duration * SWING_HZ)`
   and `t = n / SWING_HZ`; R12i/R12r's other time is `u = ((n + 60) % N) / SWING_HZ` (60 is the check's own
   offset: name it `U_OFFSET_FRAMES` in shoot.mjs).
2. A spec `swing-rig`: add it to the default list (`const specs = ...`) after `swing`, and to the `runTests` list
   (the `['test','swing','check',...].includes(spec)` line). It loads `testPage+'?level=hs&seed=rig'` and runs one
   page function per group, each returning rows `{id, pass, text}`; Node prints `[PASS] <id> <text>` /
   `[FAIL] <id> <text>` for every row, then throws `swing-rig failed: <ids>` if any failed.
   - Pure rows R1 (margin and `f(RELEASE)`), R2, R3 (60 Hz grid; gate `<= CONTACT_POSE_MS + 1e-6`), R4, R5 (pure
     part), R8: on `proof.swingClipTime`.
   - Live rows R1 (live part), R3 (live wall ms, reported), R5, R6, R7, R16: wrap `hitter.pose` so every call logs
     `[performance.now(), t]` (restore it after). Drive pitches with `startPitch()` and the real rAF loop; tap with the
     same `PointerEvent` dispatch `playPitch` uses, aimed at the pitch's crossing projected to the screen. R6 reads
     the log right after `nextAtBat()` and the first entry after `startPitch()`. R7 sets `slow=true` through the Slow
     button click (as a player would) and back after. R16's early tap: 115 ms before `flightMs` (playPitch's miss);
     first check `game.swing.contact.kind === 'swinging_strike'` (a precondition row, `R16pre`).
   - Rig rows R9, R9g, R10, R11, R12, R12i, R12r, R12p, R15: per level (set with the level select's `change` event,
     as the `batter` spec does), using `hitter.pose`, `hitter.clipPose`, `hitter.batLine()`, `hitter.topHand`,
     `hitter.bones`. R9's and R9g's balls come from the check's own `throwPitch` + `pitchAt`, after
     `delivery.pose(RELEASE)` (plan R9). R12i, R12r and R12p use EXACTLY the plan rows' pose order (`u = ((n +
     U_OFFSET_FRAMES) % N) / SWING_HZ`; R12r reads the clip arm after `clipPose(u)`, `clipPose(t)`, then the live arm after `pose(u)`,
     `pose(t)`): three's mixer skips a bone whose clip value did not change since its last update, so any other
     order can compare the IK'd arm with itself. R12u (plan row) is a pure page function on built inputs, one
     `[PASS]/[FAIL] R12u-a..d` line per case. The prototype of all three is `.proof-7/lead8_probe4_fn.mjs` (its
     `idempotence`, `run4` and `side` blocks); its numbers are in `.proof-7/lead8_probe4-4.txt`.
   - R13: per the plan row, at 390x844 and 412x915 (`changeSize`), view A (`selectCamera('A')`), all four levels.
     Swap the materials of every mesh under `hitter.body` for one black `MeshBasicMaterial` during the measuring
     renders and restore them; restore every `visible` flag you touch (the lesson in `.proof-7/lead7_probe2.mjs`:
     a `parent.children` visibility walk can undo a flag set one line earlier - assert the ball-alone render lights
     a non-zero count and the frame-alone render lights the frame's count). Report the whip frames.
   - R14: Node-side, read `index.html`, cut at `<script id="pitching-alt"`, count the matches of each of the plan
     row's six regexes (`/81\s*\/\s*(?:120|SWING_HZ)/g`, `/92\s*\/\s*(?:120|SWING_HZ)/g`, `/\.675/g`, `/\.7667/g`, `/\.842/g`, `/1\.2667/g`);
     the same patterns as `.proof-7/lead9_greps.py` (compare them character by character and say so in B2-DONE).
3. R16 in the live `swing` spec: each `playPitch` log gains the batter's largest logged clip time after the tap;
   `[FAIL] R16live` when a swing's is below `SWING_CONTACT`. Rename that spec's `swing-contact` shot to
   `swing-live-contact`.
4. `batterCheck`: for skinned meshes read vertices with `o.getVertexPosition(i,p)` before `applyMatrix4(o.matrixWorld)`
   (three r170: SkinnedMesh.getVertexPosition applies the bones; check the result is in the mesh's local space
   before multiplying, by printing one vertex both ways).
5. R19: `.proof-7/b2_pitcher.mjs` (harness of `lead7_probe2.mjs`) taking the html path as its argument, resolved
   against the script's OWN folder (`node .proof-7/b2_pitcher.mjs ../index-v6.html`, then `../index.html`; B3's
   copy in a mirror runs `node b2_pitcher.mjs index-v6.html` and `index.html` beside it), hiding
   every scene child but the pitcher's body, view B, 13U, 390x844, rendering clip times 0, 1.0, RELEASE, 2.5, and
   printing a sha256 of each `readPixels` buffer; run it on `index-v6.html` and `index.html`; `[PASS] R19` when the
   4 hashes match (a small Node wrapper prints the row).
6. Shots in `swing-rig` (HS, 390x844, view B unless named; `render()` then `shot(name)`): `swing-stance`,
   `swing-load`, `swing-contact` (COMPOSED: `hitter.pose(SWING_CONTACT)`, ball at the middle fastball's crossing),
   `swing-follow` (clip 1.0 s), `swing-hold` (no tap, ball at the crossing, batter at `f(td)`), `swing-contact-a`
   (view A, composed), and into `.proof-7/`: `b2_swing-tophand.png` (a close crop of both hands at the contact
   frame: `camera.setViewOffset` as `gloveCloseup` does), `b2_whip-a-50.png`, `b2_whip-a-100.png`, and the release
   flip as the same close crop at clip frames 97 and 98: `b2_snap-97.png` (released, the clip's arm) and
   `b2_snap-98.png` (held by the IK).

## Runs (paste the summary lines into B2-DONE.md)
- `node shoot.mjs swing-rig` twice: every row PASS; the two runs' rows identical except the live wall-ms texts.
- `node shoot.mjs swing` (rerun once before calling a failure: it is random-timed), `physics follow batter B-13u`
  (PHYSICS PASS 725/725, CONTACT 72/72, PLAY PASS 85, Follow PASS, R20: B-13u loads from file:// with
  `Console errors: 0`).
- R19's two runs.
- Open every shot listed in 6 and `shots/batter-390.png`, and write one line each on what it shows (bat in both
  hands? ball on the bat in the composed frames? legs in the pitcher's forms with the oxblood stripe? in
  `swing-load` where the top elbow sits, in `swing-follow` and the two snap crops whether the top hand is on or off
  the bat?). Compare `swing-stance.png` with `shots-v6/` (the trousers change) in one line.

## Done
Write `build-7/B2-DONE.md` LAST: the `shoot.mjs` sha256, every `[PASS]/[FAIL]` line of the second `swing-rig` run,
the R9g table, the R12 released-frame list, the R13 table, the R3/R7 live numbers, the suite lines, and the shot
descriptions. End your report with LESSONS.
