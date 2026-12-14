# Job sheet: Count - 3D catcher's view, look pass (MOCK for owner review)

You are building a visual MOCK, not a game feature. The owner will look at your screenshots and the page and decide.
Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Do not edit any other folder. Do not commit.

## Background (read these first)
- `E:/dev/defensive-iq/working/feel-demo/index.html` - the current 2D feel prototype ("Count", a daily baseball IQ
  game; batting = watch the windup, tap where the bat's sweet spot should meet the ball). Its shot:
  `E:/dev/defensive-iq/working/feel-demo/shots/phone-ready.png`. Its job sheet: `../feel-demo/SHEET.md`.
- `E:/dev/defensive-iq/working/view-mock/index.html` - a first Three.js mock of the camera (real meters, correct
  geometry, crude look). Shots in `../view-mock/shots/`. You may copy and rewrite any of its code.
- `E:/dev/defensive-iq/docs/research/catcher-cam-and-aiming.md` - how other games frame the catcher's view.

## What the owner said (verbatim)
- On the 2D view: "The camera angle and the field just look stacked and the zone is wider than it is tall";
  "it is all flat and depth is given by stretching everything vertically".
- On the first 3D mock: "the 2D canvas looked better visually but this is better fit for the camera".
- "The horizon needs to be much lower in the 2D version" - its direction is NOT settled. Measured: the grass/stands
  line sits about 33% down the view in the 2D shot, 46% in 3D mock camera A, 37% in camera B. So the owner sets it
  himself in your mock (see "Camera controls").

## The goal
A Three.js catcher's view that keeps the first 3D mock's TRUE PERSPECTIVE and REAL DIMENSIONS, and reaches (or beats)
the 2D prototype's VISUAL QUALITY. Treat "looks good on a phone" as the main acceptance bar.

Look to carry over from the 2D prototype (match its art direction and palette):
- night game: dark sky, light towers with glowing lamps, lit stands, soft light falloff
- mowed stripes on the grass, warm infield dirt, the dirt circle around the mound and home plate, chalk lines
- a pitcher that looks like a ballplayer (cap, glove, uniform, readable silhouette in a set position), not boxes.
  No external model files or image assets you did not make yourself; build it from Three.js geometry and materials.
- the page shell around the view: header with the level picker, the count bar, the "Tap to aim and swing" panel,
  the Ready button and the stats bar. Copy the shell's HTML and CSS from the 2D prototype; it does not need to work
  except the level picker and Ready (Ready throws one fastball, below).

## Fixed facts (do not change)
- Axes: the view looks from behind home plate toward the mound; a right-handed batter stands on the LEFT of the
  screen; a right-handed pitcher's throwing arm is on the catcher's LEFT; first base is on the RIGHT.
- Plate 17 in wide, rubber to plate per level, mound height, zone knee-to-midpoint heights, pitcher height, base and
  wall distances: use the `LEVELS` table in `../view-mock/index.html` (the zone heights there are planning values).
- Fastball flight time = (rubber distance - extension) / speed, as in that file (13U 582 ms, MLB 391 ms).
- The strike zone is drawn at the front edge of home plate, 17 in wide, at the level's zone heights, as a thin frame
  with a 3x3 grid, and must come out TALLER THAN WIDE on screen at 13U, HS and MLB.
- Two camera presets with a toggle, both about 1.3 m behind the plate's front edge (that distance is what makes the
  pitcher small next to the zone; the research doc's Q2 table):
  - A "Strike-zone close": zone fills about 54% of the view's height, pitcher about 10-12%.
  - B "Catcher wide": zone fills about 24-26% of the view's height, pitcher about 5-7%; plate and batter's boxes show.
  Fit the lens per level so these shares hold (the first mock's `placeCamera` does this).

## Camera controls (the owner sets the horizon)
Add a small collapsible "Camera" panel under the view with three sliders: camera height (m), tilt (degrees) and zone
fill (share of view height), starting at the active preset's values, plus a live readout of: zone % of width and
height, zone width:height on screen, pitcher % of view height, and horizon line % down the view. Picking a preset
resets the sliders. Show the current values as text so the owner can tell us the numbers he likes.

## Ready button
Throws one fastball for the chosen level, release to the plate in the real flight time, with a "Slow x4" toggle, so
the owner can judge depth. A short drop toward the plate is fine. No swing, no scoring.

## Technical constraints
- One self-contained `index.html` (plus files you write in this folder). It must work opened from `file://` AND on
  GitHub Pages: load Three.js through the import map from jsdelivr as the first mock does (a local module file is
  blocked from `file://`). Pin the version.
- Phone first: the view must look right at 390 x 844 CSS px; it must also look sane on a desktop window.
- Keep the frame rate smooth on a phone: no shadow maps larger than 1024, modest geometry.

## Proof (required before you report)
Take headless Chrome screenshots (never touch any open browser window) into `shots/`:
`A-13u.png`, `B-13u.png`, `A-mlb.png`, `B-mlb.png`, `A-youth.png`, plus one with the camera panel open, at a phone
viewport (headless may clamp the width to 500 px; say what width you got). The first mock's `shoot.sh` shows a
working command line (SwiftShader WebGL). Open every screenshot and look at it; fix what looks wrong before you
report. Check the console has no errors.

## Report (short)
What you built, the readout numbers for each screenshot (zone % W x H, width:height, pitcher %, horizon %), the
screenshot paths, the viewport you got, and anything you could not do or think the owner should decide.
