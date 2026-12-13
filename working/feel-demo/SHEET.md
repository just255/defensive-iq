# Job sheet: "Count" feel prototype - one at-bat, windup, aim-and-tap swing

You are building ONE self-contained file: `E:/dev/defensive-iq/working/feel-demo/index.html`
(HTML + CSS + JS inline, no external libraries, no network requests, no build step). Write nothing outside
`E:/dev/defensive-iq/working/feel-demo/`. Do not run git. Do not edit anything in `../daily-iq-demo/` (you may READ
`../daily-iq-demo/index.html` and reuse its look, its seeded RNG, its pitcher pitch-mix-by-count table and its
catcher's-view drawing as a starting point). Use US English everywhere.

## Purpose

The owner wants to feel the core batting interaction before anything else is built. This is a FEEL prototype: one
typical at-bat at a time, nothing but the swing. He will test it on an Android phone (Chrome, portrait) first and
on a desktop second. Everything that is not the swing is deliberately left out.

## The at-bat loop

- Each at-bat starts with **bases empty, 0 outs, count 0-0**. The scoreboard strip shows the count (balls and
  strikes lights) and outs; keep it small.
- The at-bat runs pitch by pitch until a walk (4 balls), a strikeout (3 strikes; a foul with 2 strikes does not
  add a strike) or a ball in play. Then show the result and a **"Next at-bat"** button that resets to 0-0.
  Keep a small running tally for the session: at-bats, hits, walks, strikeouts (in memory only).
- Pitch selection: reuse the previous demo's approach - pitch type from a pitch-mix-by-count table, a target
  location with a seeded miss (some balls, some edges, some middle). Seed from `Math.random()` is fine here.

## One pitch

1. **Ready.** A large "Ready" button (also: tap the field, or Space). Nothing else to choose.
2. **Windup** (about **1.0 to 1.5 s**, randomized per pitch within that range so the hitter must watch it): a
   simple animated pitcher drawn on the canvas - set position, leg kick, stride, arm comes through, release. It
   must read clearly as a pitching motion at phone size. Simple shapes are fine; smooth motion matters more
   than detail. The release moment must be visually obvious (the ball appears from the hand).
3. **Flight.** The ball travels from the release point toward the viewer and grows, in the catcher's-eye view.
   Breaking balls curve late; changeups look like a fastball but arrive later. Flight time comes from the
   selected **level** (table below) and the pitch type.
4. **Swing = one tap inside the hitting area.** The player taps WHERE they want the bat's sweet spot to meet the
   ball, at the moment they want to swing. The tap's **time** is the timing; its **position** is the aim.
   - Only the FIRST tap after release counts. Taps during the windup do nothing (do not count as a swing).
   - No tap before the ball crosses the plate = a **take** (ball or called strike by location).
   - Show the swing visibly: a bat sweet-spot marker (a short rounded bar or ring) appears where they tapped.
5. **Contact.** Compute two errors:
   - **Timing error** in ms = tap time minus the ideal contact time (the moment the ball reaches the contact
     point, a little in front of the plate; keep that as a named constant).
   - **Aim error** in inches = distance between the tap point and where the ball actually is at the contact
     moment, converted from screen pixels to inches using the strike zone's on-screen size (zone width =
     17 inches).
   - Outcome from both: miss (swinging strike), foul, weak contact, solid contact, barrel. Large timing error
     or aim error -> miss; small both -> solid/barrel. Early solid contact pulls the ball, late goes the
     opposite way (just say so in the result text). Ball-in-play result from contact quality: out (ground/fly/
     line), single, double, triple (rare), home run. All thresholds and odds in ONE clearly marked block of
     constants at the top of the script, with a comment that they are placeholders to tune.
   - Swinging at a pitch outside the zone is allowed and can still make (usually weaker) contact.
6. **Result feedback** (this is the most important part of the prototype - the owner is judging the feel):
   - A one-line result ("Line drive single to left", "Swinging strike - way early on a changeup", "Ball 3").
   - A **"What happened" overlay on the strike zone** after every pitch: where the ball crossed (dot, colored by
     pitch type), and if they swung, where their sweet spot was, with a line between them and the aim error
     in inches.
   - A **timing bar**: early ... on time ... late, with a marker and the error in ms ("43 ms late").
   - The pitch type and speed ("Changeup, 56 mph").
   - Then a "Next pitch" button (also Space / tap).

## Levels (a small picker, top right; default 13U)

Flight time = distance from release to the plate / pitch speed. Use these fastball numbers (from the project's
research file `E:/dev/defensive-iq/docs/research/data-and-13u-level.md`, lines 86-93):

| Level | Field | Fastball | Fastball flight |
|---|---|---|---|
| Youth (50/70) | 50 ft / 70 ft | 60 mph | 0.517 s |
| 13U (60'6") | 60.5 ft / 90 ft | 65 mph | 0.582 s |
| High school | 60.5 ft / 90 ft | 81.5 mph | 0.460 s |
| MLB | 60.5 ft / 90 ft | 94.2 mph | 0.391 s |

- Changeup speed = 0.88 x fastball, curveball speed = 0.82 x fastball (placeholder ratios - mark them so in a
  comment). Flight time scales accordingly.
- **Youth throws only fastballs and changeups** (USA Baseball Pitch Smart guidance for younger ages); 13U and up
  add the curveball.
- Switching level starts a fresh at-bat.

## Layout and input

- **Phone portrait first (390 x 844):** the catcher's view takes most of the screen. The **strike zone must be
  large - at least 60% of the screen width** - so a fingertip (about 40 px) can aim meaningfully. Zoom/frame the
  view so the zone is big while the pitcher remains visible above it. The tappable hitting area is the zone plus
  a margin of about half a zone width around it (so you can swing at a pitch just off the plate).
- Desktop (1280 x 900): centered, same layout, mouse click = tap, Space = Ready / Next.
- Use pointer events (`pointerdown`) for the tap, not click, so touch timing is immediate; set `touch-action:
  none` on the hitting area so the browser does not scroll or zoom on taps. No 300 ms delay.
- Timing must use `performance.now()` and the animation `requestAnimationFrame`; measure the tap time from the
  pointer event's own timestamp where available.
- Buttons at least 44 px tall. No horizontal scrolling. Night ballpark look consistent with the previous demo.
- A footer note: "Feel prototype. Contact and odds are placeholders, not real data."

## Before you finish, check

1. Trace the code: every function called exists; no undefined element ids.
2. A take on a pitch in the zone is a called strike; outside is a ball; 4 balls walk; 3 strikes strike out; a foul
   with 2 strikes keeps the count.
3. Taps during the windup are ignored; only the first tap after release counts.
4. If you can, run the page in a headless browser at 390 x 844 and 1280 x 900, take screenshots into
   `E:/dev/defensive-iq/working/feel-demo/shots/`, and confirm no console errors. Do NOT open or resize any
   existing browser window on this machine.

## Report

Reply with: the file path and size, a 5-10 line summary, the constants block's location (line numbers), any spec
item you could not do and why, and anything ambiguous and how you resolved it.
