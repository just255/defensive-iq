# Job sheet 3 (Fable): Count 3D view - real pitching motion and tap to swing

Read `SHEET.md` and `SHEET-2.md` in this folder first; their fixed facts, constraints and proof rules still hold
except where this sheet changes them. `index.html` here is version 2 of the view, built by another model (Codex
gpt-6.3-astra) and now live for the owner on GitHub Pages. It is already copied to `index-v2.html`, and its
screenshots to `shots-v2/`; leave those copies alone. You build version 3 in `index.html`.

## Fence
- Write only inside `E:/dev/defensive-iq/working/view-mock-fable/`. Do not commit or push.
- Read only this folder and `E:/dev/defensive-iq/working/feel-demo/` (the 2D prototype). Do NOT open any other
  `view-mock-*` folder: another model is building this same sheet there, and this is a comparison.
- Chrome: only the private headless process `shoot.mjs` starts (`--headless=new`, its own `--user-data-dir` inside
  this folder). Never run `chrome.exe` any other way - not even `chrome.exe --version`, which on this machine reaches
  the owner's open Chrome window. Never touch, resize or drive the owner's browser.

## What the owner said (verbatim)
- On v2: "Astra is blowing me away"; "this looks so awesome".
- "there's no tap to swing though"
- "the pitcher throws facing the plate which is odd, since a pitcher starts his windup with his glove shoulder
  facing the plate and his throwing shoulder facing 2nd. could we bring in the animations we have from tin league"
- He chose: Tin League's recorded pitching clip drives the v2 pitcher (keep his look), and the 2D prototype's swing
  comes over with both camera presets kept, A as the default.
- For this run: "Give Fable job sheet 3 on a copy of v2. I want it to try and match the style."

## 0. Match the style
v2's look is approved: the stadium, field, lighting, page shell, the pitcher's look and the Camera panel. Everything
you add (pitcher joints, ball, bat feedback, result text, count, stats bar) must look like it belongs to v2 - same
materials, palette, type and panel styling - not a new look. Compare your shots with `shots-v2/` and say how you
checked.

## 1. Real pitching motion
- Clip: `anim/pitching-alt.glb` - the Mixamo "Baseball Pitching Alt" clip that Tin League's pitcher plays,
  converted with `anim/convert_clip.py` (Blender 5.2): armature only, 57 `mixamorig:` bones, 237 frames at 60 fps
  (3.95 s). `anim/pitching.glb` ("Baseball Pitching", 313 frames, 5.2 s) is there for comparison only; use the Alt
  clip.
- Play the clip's skeleton with Three.js (`GLTFLoader` + `AnimationMixer`, same pinned three version via the import
  map). Drive the v2 pitcher with it: attach each of his body parts (cap/head, torso, upper arms, forearms, hands and
  glove, thighs, shins, cleats) to its matching bone, so his look stays and the motion is the recording. Scale and
  place the skeleton so he stands on the rubber, at the level's pitcher height, and throws toward the plate.
  Choose any joint covering you need so elbows, knees, shoulders and hips do not open visible gaps during the
  delivery - check the worst frames up close.
- Right-handed: glove on the LEFT hand. If the clip is left-handed, mirror it and say so.
- Embed the GLB in the page (base64, parsed with `GLTFLoader.parse`), not as a separate served file: the page must
  still work from `file://`, and the Mixamo terms allow use inside a game but not handing out the raw files.
- Ball release: find the clip's release frame (where the throwing hand lets go - say how you found it). The ball
  leaves the throwing hand on that frame, and the flight clock starts there with the level's real flight time.
- Timing: play the clip at real speed. You may trim still frames at the start so the pitcher is set and still for no
  more than about 0.3 s before motion begins. Report the time from first motion to release, and from Ready to
  release; the 2D prototype used 1.0-1.5 s (`WINDUP_MS`, `../feel-demo/index.html:312`) - do not speed the clip up
  to match it, just report both.
- Report which start the clip uses: a full windup (starts facing the plate, turns sideways at the leg lift) or the
  stretch (starts sideways, glove shoulder to the plate). Include a contact sheet `shots/delivery-sheet.png` of
  about 8 frames of the delivery from camera A and 8 from a side view (side view for checking only, not in the game).

## 2. Tap to swing (port from the 2D prototype)
Port the 2D prototype's batting loop into this view as it works there (`../feel-demo/index.html`, its job sheet
`../feel-demo/SHEET.md`): Ready starts the windup; one tap during the pitch is the swing - the tap's TIME is the
timing and its POSITION is where the bat's sweet spot meets the ball; the result (take, ball, strike, foul, contact
quality, batted ball) with its feedback, the count, walk and strikeout, and the stats bar. Keep its tuning
constants and odds unchanged (`../feel-demo/index.html:311-362`), including `ON_TIME_MS`, `WAY_OFF_MS`,
`SWING_MARGIN_ZONE_WIDTH` and `CONTACT_IN_FRONT_FT`. Aim error is measured in INCHES at the contact point in the 3D
scene, so it means the same in camera A and B. Its pitch types, locations and curves come over too; the ball
follows them in 3D. Keep Slow x4 (it slows the clip and the ball together).
Taps on the view outside a pitch do nothing; the camera panel and buttons keep working.

## Unchanged
Stadium, field, lighting, page shell, both camera presets and their lens fitting, the Camera panel.

## Proof
The SHEET-1 screenshot set plus `shots/delivery-sheet.png`, `shots/swing-contact.png` (a tap that makes contact,
with its feedback showing) and `shots/swing-miss.png`, each opened and looked at; console clean. Drive at least one
full at-bat to a result headlessly and report its pitch-by-pitch log. Report: the release frame, both timings, the
clip's start (windup or stretch), handedness, joint-gap check, how you matched v2's style, the readout table, and
anything the owner should decide.
