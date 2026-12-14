# Job sheet 4: Count 3D view - judge the tap at the plate, Look-around camera

Read `SHEET.md`, `SHEET-2.md` and `SHEET-3.md` in this folder first; their fixed facts, constraints and proof rules
still hold except where this sheet changes them. `index.html` is version 3 (built by another model from SHEET-3,
now live for the owner on GitHub Pages). Before you change it, copy it to `index-v3.html` and `shots/` to
`shots-v3/`, and leave those copies alone, along with `index-v1.html`, `index-v2.html`, `shots-v1/` and `shots-v2/`.

## Fence
- Write only inside `E:/dev/defensive-iq/working/view-mock-astra/`. Do not commit or push.
- Read only this folder and `E:/dev/defensive-iq/working/feel-demo/` (the 2D prototype).
- Never write `anim/*.glb` anywhere else, and never serve them as files: the clip stays embedded in the page.
- Chrome: only the private headless process `shoot.mjs` starts (`--headless=new`, its own `--user-data-dir` inside
  this folder). Never run `chrome.exe` any other way - not even `chrome.exe --version`, which on this machine reaches
  the owner's open Chrome window. Never touch, resize or drive the owner's browser.

## What the owner said (verbatim)
- "the animation is great, btw" - the pitching motion is approved. Do not change the delivery, its timing or the
  release.
- On his phone: "The tap shows i got pretty close but contact shows way high." His swing: fastball 94.2 mph,
  graded 32 ms late and "Aim 15.3 in", a swinging strike, though his tap sat about 2.3 in from the plate-crossing dot.
- He chose option B (decision bb-1454), spelled out to him as below, and answered "Yes, let's try B."
- "The stadium looks legit. How can I see the rest of it?"

## 1. Judge the tap at the plate (option B) - P1
Today aim and timing are judged at a contact plane 5.5 ft in front of the plate (`CONTACT_IN_FRONT_FT`,
`index.html:396`; `CONTACT_Z` at `:1720`; the swing at `:1809`), drawn as the white "Contact point" ring, which in
camera A sits far above where the ball crosses the drawn zone. Change it to this, exactly:
- **Timing:** milliseconds between the tap and the moment the ball reaches the plate plane (the plane the drawn zone
  and the yellow "Plate crossing" dot sit on). Before = early, after = late.
- **Aim:** inches between the tap and the ball's crossing point, both measured on that plate plane. It must give the
  same inches for the same physical miss in camera A and camera B.
- **Markers:** only two remain, the yellow plate-crossing dot and the pink tap, with the line between them. Remove
  the white contact ring and its legend entry.
- **Late swings must exist:** today the ball's flight ends at the plate and taps after it are ignored (`:1795`). The
  ball keeps flying past the plate into the catcher's mitt, and taps are accepted until at least the widest timing
  window after plate arrival (the foul window, 100 ms in `CONTACT_WINDOWS`, `:434-436`); after that a tap does
  nothing, as before.
- **Unchanged:** every other tuning number and odds table (`ON_TIME_MS`, `WAY_OFF_MS`, `CONTACT_WINDOWS`,
  `CHASE_PENALTY`, `BATTED_BALL_ODDS`, `SWING_MARGIN_ZONE_WIDTH`), the early-pulls / late-goes-opposite rule, the
  touch area, Slow x4, the count, walks, strikeouts and the stats bar.
- `CONTACT_IN_FRONT_FT` then has no job in aim or timing. Grep every reader of it, `CONTACT_Z`, `contactMs` and
  `pitch.contact` (today `:396`, `:1541`, `:1720`, `:1729`, `:1756`, `:1809`, `:1836`, `:1998`) and report, for each,
  what it does now. Remove what is dead; do not leave the old concept beside the new one. If a reader still needs a
  value from it (for example the ball path's depth correction at `:1729`), say what you did and why.
- Worked check: re-create the owner's swing (94.2 mph fastball, tap about 2.3 in from the crossing, about 8 ms
  before plate arrival) and report the grade it now gets.

## 2. Look-around camera - P2
Add a third choice to the Camera panel, "Look around": drag orbits the camera around the field so the whole stadium
can be seen from any side, pinch (and the mouse wheel on desktop) zooms, and the camera stays above the ground and
inside sensible limits. Choosing A or B returns that preset exactly as before. While Look around is on, no pitch can
start and taps never swing. Keep v2's look for the new control.
Do not build new stadium parts. From four sides (behind home, first-base side, center field, third-base side), take
a shot and report anything that looks unfinished or missing from that angle - the owner decides what gets built.

## 3. Batter check - P2
The owner's phone shot showed a large figure cut off at the left edge of camera A with "11" on a shoe (likely the
batter model, `index.html:1242`). Render camera A at 390 x 844 and at 412 x 915 and report whether any part of the
batter enters the view, with a shot. Report only; do not move him.

## Proof
Headless only. The SHEET-1 screenshot set plus: `shots/swing-contact.png` (contact, feedback showing),
`shots/swing-miss.png`, `shots/swing-late.png` (a tap after the ball passed the plate, ball visible past it, its
grade showing), the four `shots/look-*.png` and `shots/batter-412.png`; each opened and looked at; console clean.
Drive at least one full at-bat to a result and report its pitch-by-pitch log with timing and aim. Report: the reader
list from section 1, the worked check, what the four look-around shots show, the batter result, the readout table,
and anything the owner should decide.
