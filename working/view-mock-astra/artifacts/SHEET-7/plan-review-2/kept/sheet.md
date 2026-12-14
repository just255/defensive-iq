# SHEET 7 - the Count: the batter's motion-captured swing, option A (P1)

Owner, 2026-12-14, bb-1466: *"Should we also bring in the hitting animation?"* then **A**: "load every pitch, whip
through at the tap (pre-contact part sped up)". Bring Tin League's motion-captured swing into the Count's page. Base:
the commit that lands SHEET-6 (ball-follow camera, High school default). Before editing, copy `index.html` to
`index-v6.html` and `shots/` to `shots-v6/` (kept reference).

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin` (branch
  tin-look), `E:/dev/tin-league`.
- In `E:/dev/baseball-game-tin`, read scripts and data with `git show HEAD:<path>`: another session has uncommitted
  edits in that worktree (`at_bat.gd` among them). The one exception is the clip itself,
  `models/fixtures/anim/cmu_swing.fbx` (1,344,092 bytes, git-ignored, so it exists only on disk); read it in place.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Blender headless only
  (`blender.exe -b --factory-startup`).
- Never commit; never add `anim/*.glb` to anything.

## Sources (read them; the comments hold rulings)
- The clip: `cmu_swing.fbx` is on a Mixamo skeleton (`mixamorig:Hips`, `...LeftArm`, ... - checked by grep), the same
  naming the Count's pitcher uses, so `anim/convert_clip.py` (armature and animation only, meshes stripped) applies.
- Its timing: `data/swing_path_cmu.json` at HEAD - `load_t` 0.675 s, `contact_t` 0.7667 s (solved from the rig, see
  its `_note`), bat knob and head samples, `bat_len_m` 0.864. Also `data/swing_contacts.json` and
  `scripts/game/swing_clips.gd` (how contact frames are marked, then solved).
- Tin League's driver: `scripts/game/at_bat_swing.gd` (2,200 lines; how it scrubs the clip to its contact frame) and
  `scripts/game/arm_ik.gd`.
- The Count's pattern to copy: `loadDelivery` (index.html ~5023-5140) parses an embedded GLB from base64
  (`$('pitching-alt')`), so it works from `file://`, and WEARS the procedural uniform on the Mixamo bones (`wear`, the
  jersey skinned over four spine joints). Today's batter is a static posed figure (`face(parent,true)`,
  `uniform(parent,true)`, the bat at ~5000-5018).
- Timing in the physics: the tap IS the contact moment (bb-1454 B): `index.html:5315` passes
  `click_t: tap - TL.Swing.swing_time(type)`, so `Contact.resolve` puts contact at the tap. This job does not change
  that.

## License (checked 2026-12-14)
`E:/dev/baseball-game-tin/data/mocap/cmu/README.md` quotes mocap.cs.cmu.edu: the data may be included in
commercially sold products but not resold directly, even converted. Shipping an animation made from it is allowed.
CMU asks for (does not require) this acknowledgment: *"The data used in this project was obtained from
mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."* Put it in a new `CREDITS.md` in this
folder and in a comment beside the embedded clip.

## Requirements
1. **Every pitch, the batter loads.** From his stance he moves into the clip's load pose (`load_t`) during the
   pitcher's delivery and is AT the load pose before the earliest tap that can count (`throwPitch`'s tap window,
   index.html ~5747).
2. **At the tap he whips through.** The clip's load-to-contact part plays sped up so the contact pose is on screen
   no more than **50 ms** after the tap (3 frames at 60 Hz); the rest of the swing (follow-through) plays at the
   clip's own speed. A swinging strike swings through the same way.
3. **No tap: he holds the load** until the pitch ends, then returns to his stance for the next pitch.
4. **Physics unchanged.** Contact, launch, flight and the play are exactly as today; the animation only reads the
   tap time. Slow x4 slows the swing with everything else.
5. **He keeps today's look**: face, helmet, uniform, batting gloves and the same bat, worn on the rig's bones the way
   the pitcher wears his, with the bat held in his hands through the whole swing. Right-handed, as today
   (index.html ~4177).
6. **The bat meets the ball** at the contact pose for a tap at the middle of the zone: the bat's sweet spot within
   **10 cm** of the ball at the contact frame.
7. **Both camera presets still work**: in A (strike-zone close) the batter must not cover the strike zone or the
   ball's path before contact; the follow camera (SHEET-6) still starts at contact.
8. Works from `file://` (clip embedded as base64, as the pitcher's is). One source for every clip time (no time
   typed twice).

## Calls made by the orchestrator (vetoable by the owner; build them as written)
- The 50 ms ceiling in requirement 2 is mine: bb-1466 says "sped up" with no number, and the tap must stay the
  contact moment (bb-1454), so the contact pose can only follow the tap; 50 ms is three frames.
- Requirement 6 binds only the middle of the zone. For the other eight cells of a 3x3 grid over the zone, MEASURE
  the sweet spot's distance to the ball at the contact frame and report it; do not port Tin League's arm IK in this
  job unless the middle itself cannot meet 10 cm without it. A wider bat-on-ball fix is a later decision for the owner.
- The CMU acknowledgment goes in `CREDITS.md` and a comment, not on screen.
- **RULING on plan-7.md's blocking question: option 1** (orchestrator, 2026-12-14, under bb-1472; the lead's probe
  `.proof-7/lead7_probe-1.txt` showed today's spot misses the middle by 0.50-0.65 m, and Tin League solved the same
  gap by moving its batter, `at_bat_swing.gd` `_solve_contact_t`). This REPLACES the MUST-PLAN line "stands where
  today's batter stands":
  - Place him at the capture's own spot per level (the slide the probe measured), and steepen the bat in his hands
    until requirement 6 holds at the middle cell. The bat's vertical angle at the contact frame must lie within
    15 deg of `Launch.VBA_LEAGUE` (-32.2 deg, index.html:1277), i.e. -17.2 to -47.2 deg; report it per level.
  - No arm IK for PLACEMENT (the bottom hand and the body stay the capture's).
  - **RULING 2 (plan-7.md's OPEN QUESTION, option 2, orchestrator 2026-12-14 under bb-1472):** the top hand is
    driven onto the bat by Tin League's two-bone arm IK on the TOP (right) arm only: port
    `scripts/game/arm_ik.gd` (162 lines, `git show HEAD:`) as used at `at_bat_swing.gd:1653-1669` (HEAD) - the hip
    pole (back elbow tucks to the hip) and the release rule (`TOP_HAND_MAX_REACH`: released when it cannot reach,
    never stretched). Why: Tin League records the owner's words "the player should absolutely be holding the bat"
    (`at_bat_swing.gd:122`), and with the capture's own grip the top hand leaves the bat by 7-9 cm at contact
    (probe 3). Gate: the top hand's knuckles within 5 cm of the bat's axis from the stance through the contact
    frame; in the follow-through, report every frame the reach rule releases it.
  - Requirement 7 becomes a measured check: in view A, from the pitcher's release to the TAP (the window in which
    the player judges the pitch), the batter and bat cover 0 px of the ball and of the strike-zone frame's drawn
    lines. The whip frames after the tap (at most 33.3 ms) are measured and reported, not gated (amended
    2026-12-14 after the lead's probe 2 showed any whip crosses the zone). If it fails, do NOT move camera A (it is owner-approved): stop and report with shots.
  - The 3x3 grid is still measured and reported.

## MUST-PLAN (the lead decides, states each in the plan and the report)
- How the batter's figure moves onto the swing rig (which parts are worn on which bones, how the jersey skins), and
  how the bat is attached to the hands.
- When the load starts relative to the pitcher's release, and how stance-to-load blends.
- How the load-to-contact part is compressed after the tap, and how a tap during the blend into the load is handled.
- How the clip is placed and turned so the batter stands where today's batter stands, facing the same way.
- How each requirement is shown by a check that can fail, including mutants.

## Proof
- `node shoot.mjs physics` stays PASS 725/725, CONTACT 72/72, PLAY 85; `follow` stays PASS; 0 console errors.
- A new seeded `swing` check (or an extension of the existing one - the existing `swing` run is random-seeded,
  rerun once before calling a failure) that measures: load pose reached before the earliest tap (ms of margin);
  tap-to-contact-pose ms; no-tap hold; return to stance; sweet spot to ball at contact for the middle cell (and the
  3x3 grid, reported).
- Mutants, each removing one rule, each failing the check for the right reason.
- Shots, view B unless named: `swing-stance.png`, `swing-load.png`, `swing-contact.png` (bat on ball),
  `swing-follow.png` (follow-through), `swing-hold.png` (no tap, at the plate crossing), and `swing-contact-a.png`
  in view A. Open every shot and say what it shows.
- Report: the plan's MUST-PLAN answers, the measured numbers, the 3x3 grid table, anything not asked about.
