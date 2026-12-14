# Plan 10 - the Count: Tin League's hit oval as the contact test (DRAFT v0, BLOCKED on Q1-Q4)

Lead (SHEET-10 r1), 2026-12-14. Sheet: `SHEET-10.md` sha256 7909dc5e...cd18, copy at
`artifacts/SHEET-10/SHEET-10.at-plan.md`. Base tree: `index.html` 0369019b...25b6 (7221 lines), `physics-check.mjs`
3fbd132d...0246, `contact-probe.mjs` 6447492a...b4de, `shoot.mjs` 55963e2e...ad0. Tin sources read with
`git show HEAD:scripts/game/<f>.gd` at baseball-game-tin 1841a2a0 (tin-look).

Status: NOT REVIEWED. Four questions below (Q1-Q4) stop it before review; everything else is the lead's answer.
Probes behind every number: `.proof-10/` (lead10_probe_ev, lead10_oracle, lead10_ideal_miss, lead10_rows; each
`.txt` beside its script).

## Questions that stop the plan (the orchestrator rules; options, not picks)

**Q1 - the Proof's "the ideal tap connects on every pitch" contradicts call 3's clamp.** With `clamp_to_reach`
(margin 0) the oval's centre stops at the zone's bottom, and ry is 3.85 in, so an ideal tap on a ball crossing more
than 3.85 in below the zone misses. On today's 200 probe pitches the oracle predicts **24 of 164 in-area ideal taps
miss**, every one a low chase crossing 3.85-7.45 in under the zone (`.proof-10/lead10_ideal_miss.txt`; mlb/12 sits at
3.85 in, dy -1.001, on the edge). Tin's own sweep has the same cliff (3.3 in below 70%, 8.7 in below 0%, aim_modes.gd:338-339).
Options: (a) the proof means "every pitch inside the clamp's reach" and the 24 are expected misses, listed in the
report; (b) something else changes (the clamp's margin, or the clamp is not applied to the probe's ideal row).

**Q2 - Tin's 55 mph exit floor RAISES the Count's slow contacts.** Call 6 lerps a taper ball's exit speed "toward Tin's
55 mph floor". In Tin 55 is the bottom of its whole exit curve (`lerpf(EV_FLOOR, ceiling, ...)`, batted_ball.gd:558),
so the lerp only lowers. The Count's collision exit is often under 55: Youth's barrel ends are 53.7-57.2 mph square
(`.proof-10/lead10_probe_ev.txt`), and an in-play glancing contact (|u.y| up to FOUL_BACK 0.75, cos 0.66) runs down to
about 48.6 mph at 13U and 64 at MLB. Literal port: a jam shot off the neck would leave HARDER than the same ball on the
barrel. Options: (A) literal `lerp(ev, 55, taper)`; (B) the taper only costs: `lerp(ev, min(ev, 55), taper)` (no change
when ev <= 55); (C) a floor per level (a new rule; values would need the owner).

**Q3 - "BATTER contact 50 maps to contact 0.5" contradicts the page's rating scale.** The page's one scale is
`Teams.rating = value / 99` (index.html `RATING_MAX: 99.0`), which makes 50 -> 0.50505, not 0.5; and `BATTER` has no
vision at all. Call 1's numbers (rx 0.1685 m = Tin's TIMING_RADIUS, "an average hitter's radius", hit_oval.gd:194) need
vision 0.5 exactly. Effect: rx 0.1685 vs 0.168727 m if vision came through /99, and the `sweet` core (exposed only)
0.082215 vs 0.0823 m. After the disc goes, `BATTER.contact` has no other reader (grep: only `Swing.disc_radius`,
index.html:1185). Options: (a) one average-hitter record in the oval section, `{vision: 0.5, contact: 0.5}`, and
`BATTER.contact` deleted (it would be read by nothing); (b) `BATTER` gains `vision: 50` and both go through
`Teams.rating` (rx 0.168727, not the sheet's 0.1685); (c) a /100 conversion (a second scale).

**Q4 - the whiff text for a miss the slide caused.** Today `finishPitch` says the timing phrase when `|dt| > 60 ms` and
"off target" otherwise (index.html:6735). With the oval, a tap dead on the ball but 53-63 ms late misses because the
slide carried the oval off it, inside the FOUL window. The sheet does not say what that miss reads as.
Options: (a) the mechanical port: timing phrase only past the scaled FOUL window (such a miss reads "off target");
(b) timing phrase when the unslid oval would have hit (the slide alone caused the miss), else "off target".

## My reading, stated for veto (not a question unless the orchestrator makes it one)
- **Late gate** `LATE_TAP_MS = 1000 * Contact.WINDOW_FOUL` (90 ms, bare, NORMAL speed 1.00): Tin's own cutoff is the
  bare FOUL window (`at_bat.gd:2137` `p >= 1.0 + WINDOW_FOUL / travel`; contact.gd:69-72 "practice's take cutoff keeps
  the bare WINDOW_FOUL on purpose"). Taps between the scaled window (63-90 ms) and 90 ms are swings that miss. It also
  moves `finishPitch`'s end and swing-rig's R13 window to plate + 90 ms (the window NOTES-tests says most view-A failures
  sat in): swing-rig is run although the sheet does not list it.
- **"the clamp" in the mutant list is `clamp_to_reach`** (the sheet's sweep line uses "the clamp" for it). The slide's
  own +-3 cap never binds inside the FOUL window (90 ms x k <= 90 ms = 3 x 30 ms), so a cap mutant is equivalent by
  construction; it is ported verbatim and named as such.
- **Sweep cells:** Tin's table (aim_modes.gd:332-340) has 3.3 in below and 3.2 in above; the sheet says 3.3 both. Both
  3.2 and 3.3 above are run.

## MUST-PLAN answers

**1. Where the pieces live; one home per value.** Inside `<script id="tl-physics">`, a new section `HitOval` between
`Swing` and `Contact` (physics-check loads only tl-physics, and `Contact.resolve` lives there), exported in `TL`:
ASPECT 0.58, BARREL_HALF 0.076, TAPER_X 1.75, CORE_WORST 0.26, CORE_BEST 0.52, TIMING_RADIUS 0.1685, TIMING_FULL
0.030 (hit_oval.gd:33,47,55,57-58,195,206); hitter.gd's VISION_REACH_WORST/BEST 0.070/0.115 and
CONTACT_SWEET_WORST/BEST 0.06/0.16 with `contact_reach`, `sweet_half`; swing_types.gd NORMAL WINDOW 1.00 and SPEED
1.00; `size_from`, `read`, `slide` (pure: `slide` returns the shift, the caller adds it; Tin mutates and restores,
oval_gate.gd:29-39), `clamp_to_reach(at, zone)` (aim_modes.gd:356-375, x to `Field.PLATE_HALF`, the same 8.5 in as
Tin's BattedBall.PLATE_HALF). `Contact` gains WINDOW_FOUL 0.090, WINDOW_NARROW 0.30, `window_scale(x)` (contact.gd:75,
88, 97-99) and EV_FLOOR 55 (batted_ball.gd:103, use per Q2). Not ported: tilt (call 2: 0, so the rotation and
`tilt_sign` would be dead), SOLID/WEAK windows (call 5: unused), `is_tip` (call 6), drawing. Deleted: `Swing.TYPES.*
.disc_in`, `DISC_SCALE_MIN/SPAN`, `disc_radius`, `Contact.TIMING_WINDOW`, `Contact.meet_offset` (readers today:
`resolve`; physics-check groupPlane; contact-probe readTap, report only - each rewritten below). The zone reaches
`resolve` on the swing: `swingAt` passes `zone: zoneOf(level)` (already Tin's record shape, index.html `zoneOf`);
`resolve` throws without it.

**2. Frame.** Tin's oval plane is the plate's front edge with x along the plate (+x first base, the outside for a
right-hander, hit_oval.gd:244-245, batted_ball.gd:284) and y the absolute height. The Count's judge plane is z = 0 =
TL `Field.FRONT_Z`, the same x (+x first-base side, the right-handed batter at -x, `Field.batter_side`) and the same
absolute y; `toTL` shifts only z. The ball is `Contact.at_plate(pitch).p` (x, y); the centre is the tap's plane point,
clamped. A late swing (dt > 0, the Count's sign as Tin's) adds `+shift` to the centre's x: toward first base, the
outside (batted_ball.gd:705-707). `off = (ball - centre) / (rx, ry)`: +y the ball above the bat (the Count's `u.y`
sign, index.html:1405-1406), +x toward the bat's end (`_head_on`'s sign).

**3. The checks.** physics-check CONTACT (72 today): perfect, barrel, spray, offset_y, foul_bands, inverse keep their
rows with `swingAt` rebuilt to place the oval (aim = ball - off*(rx, ry) - (shift, 0)); plane (4 rows) goes with
`meet_offset`; power keeps 2 rows and drops the 2 disc-radius rows; timing (8 rows, 59/61 ms) is replaced by the oval
rows below. Expected values, from `.proof-10/lead10_rows.txt` (Tin's formulas in Python, never the page):
- rx 0.1685 m (6.634 in), ry 0.09773 m (3.848 in), taper edge 0.294875 m (11.609 in), core 0.082215 x 0.0476847 m.
- O1 ASPECT: off (0, +-0.99) hits on the barrel; (0, +-1.01) misses. Mutant ASPECT 1 gives dy 0.586 there: hit.
- O2 TAPER_X: off (+-1.74, 0) hits, taper 0.986667; (+-1.76, 0) misses.
- O3 barrel edge: (0.99, 0) onBarrel, taper 0; (1.01, 0) off the barrel, taper 0.013333; (1.5, 0) taper 0.666667.
- O4 slide: aim on the ball, dt +20 ms: slide_m +0.1123333, off.x -0.666667 (late leaves the ball on the inside);
  -20 ms: +0.666667. dt +-52 ms hits (td 0.990476), +-53 ms misses (td 1.009524).
- O5 FOUL window (aim placed inside the plate so the oval covers the ball): ball crossing at x +0.30 m (k 0.70, window
  63 ms) late +62 contact, +64 MISS; ball at x -0.30 early -62 contact, -64 MISS (oval alone hits in all four).
- O6 clamp: ball 5 in under the zone bottom, aim on it: dy -1.2995, miss (no clamp: hit). Ball at x 0.40 m, aim on
  it: off.x 1.092582, taper 0.123442, not on the barrel (no clamp: on the barrel, taper 0).
- O7 taper exit (per Q2) and O8 `u.x = clamp(off.x, -1, 1)`: off (1.5, 0) exits at `_head_on(u.x 1)` lerped by 0.666667.
- O9 the exposed read on every result, hit or miss: off, taper, sweet, onBarrel, slide_m, dt_ms.
Probe: `.proof-10/lead10_oracle.py` judges every tap of a probe run by hand; on today's taps it predicts the new table
(`.proof-10/lead10_oracle_predicted.txt`), and on the new run (`--check`) every swung tap's contact and kind must agree.

**4. Mutants** (each in a scratch copy of index.html, run with physics-check and the oracle check): ASPECT 1.0, TAPER_X
1.0, slide 0, FOUL window removed, window scale k = 1, clamp removed, taper exit lerp removed, slide sign flipped,
u.x clamp removed, late gate back to 60 ms. Each must print a `[FAIL]`/`FAIL` row naming its rule.

## Predicted probe (today's taps, new rules; `.proof-10/lead10_oracle_predicted.txt`)
Ideal 140/164 (24 low chases, Q1). Time: -80 0, -60 0, -45 112, -30 136, -20..+20 140, +30 138, +45 132, +60 16,
+80 0. Vertical position: 1 D up/down 140 contact but 104/112 of them foul back (|dy| 0.75-0.95; ry is 3.85 in against
the disc's 5.96); 2 D up 28, down 31. Follow (tap on the drawn ball): -10 ms 68 (today 131), +10 ms 40 (today 68).
The oval's vertical tolerance is smaller than the disc's, so the owner's whiffs on the drawn ball are predicted to rise.

## Build order (after the rulings and a PASS)
B1 page port + physics-check rows + node mutants; B2 contact-probe update, re-run, oracle `--check`, location sweep;
B3 `shoot.mjs physics`, `swing`, `swing-rig`, `home` (shots/ snapshotted first). One Chrome user at a time.
