# Job sheet 5: Count 3D view - Tin League's hitting physics, the hit simulated

Read `SHEET.md` to `SHEET-4.md` in this folder first; their fixed facts, constraints and proof rules still hold except
where this sheet changes them. `index.html` is version 4 (live for the owner). Before you change it, copy it to
`index-v4.html` and `shots/` to `shots-v4/`, and leave every `index-v*.html` and `shots-v*/` alone. This runs
overnight with nobody to ask: where this sheet does not settle something the owner would care about, stop that piece,
keep the rest working, and report it. Never invent a number: every value is ported from Tin League, taken from a
published source you cite, or reported as missing.

## Fence
- Write only inside `E:/dev/defensive-iq/working/view-mock-astra/`. Do not commit or push.
- Read-only: `E:/dev/tin-league/` (source of the physics), `E:/dev/defensive-iq/working/feel-demo/`,
  `E:/dev/defensive-iq/docs/research/`. Web search is allowed for the published values below.
- Chrome: only the private headless process `shoot.mjs` starts. Never run `chrome.exe` any other way, not even
  `--version` (it reaches the owner's open Chrome). Never touch the owner's browser.
- `anim/*.glb` stay where they are; the clip stays embedded in the page.

## What the owner said (verbatim, 2026-12-13/14)
- "B for physics" - Tin League's whole chain (pitch flight, bat, contact, launch, flight) replaces the 2D tables.
- "I also want my logic from tin league's contact/hitting mechanics/physics. If I hit the ball low it'll pop up. If I
  top it, it'll be a grounder. Just as examples. Spin, power, etc"
- "I want it to actually simulate the hit" - the result comes from simulating the batted ball, not from odds.
- Earlier rulings that stand: the tap is judged at the plate plane (bb-1454), the ball hides at the mitt (bb-1456),
  the pitching animation is approved and untouched.

## Start here
`E:/dev/defensive-iq/docs/research/tin-physics-port-inventory.md` - inputs, the 12 portable files (1,706 lines, 642
code), the baseline CSVs, the hit-vs-out gap, and the frame-mapping open question (TL x is first-base side +, plate
back point at origin, `FRONT_Z` -0.4318 m, `sim/field.gd:8-21`). Verify the Count's frame against it before porting
anything x-dependent.

## 1. Port the chain - P1
Port to JavaScript, in the page (a clearly separated physics section), line for line where the source is pure math:
`units`, `field` (what is needed), `arsenal`, `pitch_path` + `pitch_trajectory`, `spin`, `bat`, `swing`, `contact`,
`launch`, `flight`, and `park.clears_fence` (with the Count's per-level fence distance). Keep Tin League's comments'
reasons where they explain a value.
- **The tap is the contact moment** (bb-1454): its time and position are the swing's arrival at the plate plane; do
  NOT add Tin League's 0.200 s swing time. The tap position is the batter's aim point on that plane. Everything after
  that is Tin League's model: the sweet-spot disc, the collision offset, so a ball met low on the bat pops up, a
  topped ball grounds out, spin and exit speed from the collision and the bat.
- **One swing**: Tin League's NORMAL type (`sim/batting/swing.gd:19-22`). Batter: right-handed, contact and power 50.
- **Pitches**: the Count's three (Fastball, Changeup, Curveball) get Tin League's four-seam, changeup and curveball
  spin rows (`arsenal.gd:41-64`); speeds per level stay the Count's. The pitch path comes from Tin League's physics
  from the animation's real release point to the plate (this replaces `pitchPoint`'s hand curve and fixes the
  curveball). Pitch selection, locations and the count logic stay the Count's.
- **Per level**: Tin League's values are MLB-tuned. For Youth, 13U and HS, find published bat speed and bat
  length/weight per age (cite each source and its date). MLB keeps Tin League's values. If a level's value is not
  published, use Tin League's for it, label that level "uncalibrated" in your report, and go on.
- **Removed**: `CONTACT_WINDOWS`, `BATTED_BALL_ODDS`, `CHASE_PENALTY` and anything else only they used - grep every
  reader and report what each does now. No old concept left beside the new one.
- Feedback labels: Statcast's batted-ball categories by exit speed and launch angle (barrel, solid, flare/burner,
  under, topped, weak), from MLB's published definitions, cited. The timing and aim readouts stay.

## 2. Simulate the hit - P1
- The batted ball FLIES in the 3D scene with Tin League's flight (drag, spin lift), still air, and lands or clears
  the fence. Fair or foul from where it lands (Tin League's rule, `contact.gd:11-12`, `field` fair territory).
- Hit or out comes from simulation, not odds: port what Tin League's play layer needs (`E:/dev/tin-league/sim/play/`,
  2,174 lines - read `play.gd` first) to decide, with the bases empty, whether a fielder catches a fly or line drive
  before it lands, and whether a ground ball is fielded and thrown to first before the batter gets there. Fielders
  start at Tin League's standard positions; the four infielders and the pitcher already drawn in the scene may move
  if that is straightforward, outfielders and the catcher can be logic only (the owner is having the ballpark and all
  players built later). Port only what this needs; use the Count's seeded random where Tin League draws random.
  If a piece cannot be ported tonight, decide that play with the simplest piece of Tin League you did port and report
  exactly what is missing.
- The camera stays on A or B during the play; Look around can watch it. Report how long a play takes on screen.

## 3. Tests - P1
- Turn Tin League's baseline CSVs for the chain (`E:/dev/tin-league/tests/physics/baseline/`, 8 files, 725 rows) into
  JS checks run by `shoot.mjs` (a new `physics` run). Godot stores 32-bit floats: use a stated tolerance and report
  the worst error per file.
- Re-run the owner's phone swing (94.2 mph MLB fastball, tap about 2.3 in from the crossing, 8 ms early) and report
  what it now produces (exit speed, launch angle, distance, result).
- A sweep: for one level, tap above, at and below the ball's center and report launch angle and result, so the "low
  pops up, top grounds out" rule is shown in numbers.

## Proof
Headless only. The usual screenshot set plus `shots/hit-flight.png` (a batted ball in the air), `shots/hit-popup.png`,
`shots/hit-grounder.png`, `shots/hit-result.png`; each opened and looked at; console clean; `shoot.mjs test`,
`owner` and the new `physics` run pass. Drive two full at-bats and report the pitch-by-pitch log with exit speed,
launch angle and result. Report: what was ported (files and lines), the reader list, the per-level sources, the CSV
errors, the sweep, what was left out and why, and anything the owner should decide.
