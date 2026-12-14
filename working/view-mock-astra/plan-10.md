# Plan 10 v2 - the Count: Tin League's hit oval as the contact test

Lead (SHEET-10 r1), 2026-12-14. Sheet `SHEET-10.md` sha256 e60ef835...bf51 (99 lines, with call 8; copy
`artifacts/SHEET-10/SHEET-10.call8.md`). v0 (the four questions) is `artifacts/SHEET-10/plan-10.v0.md`; v1 (FAILed in
plan review 1, `artifacts/SHEET-10/plan-review-1/review.md`) is `artifacts/SHEET-10/plan-10.v1.md`. The v2 changes
answer that review: see "Review 1 answers" at the end.
Base tree: `index.html` 0369019b...25b6 (7221 lines, LF), `physics-check.mjs` 3fbd132d...0246, `contact-probe.mjs`
6447492a...b4de, `shoot.mjs` 55963e2e...ad0. Tin sources: `git show HEAD:scripts/game/<f>.gd` at baseball-game-tin
1841a2a0. Every number below was printed by a script in `.proof-10/` (each `.txt` beside its script).

## Rulings applied (SHEET-10 call 8)
- Q1 (a): the ideal-tap proof covers every pitch the clamp can reach. The 24 in-area ideal taps on low chases 3.85-7.45 in
  under the zone are EXPECTED misses (`.proof-10/lead10_ideal_miss.txt` lists all 24 MISS lines, plus 6 ideal taps that
  connect as fouls back, |dy| 0.79-0.91).
- Q2 (B): `taper_exit(mph, taper) = mph > 55 ? lerp(mph, 55, taper) : mph`.
- Q3 (a): one average hitter `HitOval.AVERAGE = {vision 0.5, contact 0.5}`; `BATTER.contact` deleted (its one reader,
  `Swing.disc_radius`, goes); power stays.
- Q4 (b): `Contact.resolve` sets `timing_miss` on a miss whose UNSLID read (the clamped aim at zero delta) hits; the
  whiff text is the timing phrase when `timing_miss`, else "off target". This covers misses past the FOUL window too:
  the option the orchestrator picked reads "(b) timing phrase when the unslid oval would have hit (the slide alone
  caused the miss), else 'off target'" (`artifacts/SHEET-10/plan-10.v0.md:43`), against option (a) "timing phrase only
  past the scaled FOUL window". So the old "past the window = timing" rule goes, and the test is one question: would
  this tap have connected with perfect timing? (Effect, for veto: a 115 ms early tap 11.7 in off the ball reads "off
  target" on pitches where the tap is off the oval even at zero delta; review 1 finding 3.)
- Readings that stand: late gate `LATE_TAP_MS = Contact.MS_PER_S * Contact.WINDOW_FOUL` = 90 ms (Tin `at_bat.gd:2137`), swing-rig
  re-run; "the clamp" mutant = `clamp_to_reach`; sweep runs both 3.2 and 3.3 in above.

## MUST-PLAN 1 - where the pieces live, one home per value
All in `<script id="tl-physics">` (physics-check loads only that block, and `Contact.resolve` is there), exported on
`TL`. The exact text is `.proof-10/lead10_patch.py` (10 exact-text edits, E1-E10), applied and run in a fresh mirror
(`.proof-10/mirror2/`, patched `index.html` sha256 20815e2c...: PLAY PASS 85, PITCH PASS 10, BACKSTOP PASS 28;
physics-check stops at the old CONTACT rows, which give no zone - expected, B1 rewrites them).
- **`HitOval`** (new section right before `Contact`): ASPECT 0.58, BARREL_HALF 0.076, TAPER_X 1.75, CORE_WORST 0.26,
  CORE_BEST 0.52, CORE_MAX 0.8, SWEET_WIDEN 0.15, RX_MIN 0.02 (hit_oval.gd:33,47,55,57-58,110-120); TIMING_RADIUS
  0.1685, TIMING_FULL 0.030, SLIDE_CAP 3.0 (:195,206,229); VISION_REACH_WORST/BEST 0.070/0.115, CONTACT_SWEET_WORST/BEST
  0.06/0.16 (hitter.gd:94-95,101-102); NORMAL_WINDOW 1.00, NORMAL_SPEED 1.00 (swing_types.gd:18,64); AVERAGE.
  Functions: `contact_reach`, `sweet_half`, `of_hitter` (Tin's `size_oval` for NORMAL), `size_from` -> {rx, ry,
  core_rx, core_ry}, `read(oval, centre, ball)` -> {hit, off, taper, onBarrel, sweet}, `slide(delta_s)` -> shift m
  (pure; Tin mutates the centre and restores it, oval_gate.gd:29-39), `clamp_to_reach(at, zone)` (x to
  `Field.PLATE_HALF`, the same 8.5 in as Tin's BattedBall.PLATE_HALF; margin 0 so no `r`).
- **`Contact`**: TIMING_WINDOW replaced by WINDOW_FOUL 0.090 and WINDOW_NARROW 0.30 (contact.gd:75,88), EV_FLOOR_MPH 55
  (batted_ball.gd:103); `foul_window(x)` (window_scale x window_for, contact.gd:97-99,109-110); `taper_exit`;
  `resolve` rebuilt (E5); `meet_offset` deleted.
- **Page**: `LATE_TAP_MS = TL.Contact.MS_PER_S * TL.Contact.WINDOW_FOUL`; `BATTER = { bats: "R", power: 50 }`; `swingAt` passes
  `zone: zoneOf(level)` (already Tin's {half_width, bottom, top} record); `finishPitch` reads `c.timing_miss`.
- Not ported: tilt (call 2 sets 0; a rotation by 0 and `tilt_sign` would be dead code), SOLID/WEAK windows and
  `quality` (call 5: unused), `is_tip` (call 6), drawing (call 7), Tin's `maxf(0.0001, rx)` guards (rx >= RX_MIN 0.02 and
  core_rx > 0 always).
- **Deleted, with each reader:** `Swing.TYPES.*.disc_in`, `DISC_SCALE_MIN/SPAN`, `disc_radius` (reader: `resolve`
  only, grep `disc_radius|DISC_SCALE|disc_in` over index.html and *.mjs: index.html:1174-1186,1414 and physics-check's
  own SHEET_DISC_* copies); `Contact.TIMING_WINDOW` (readers: `resolve`, LATE_TAP_MS, contact-probe readTap - B2
  rewrites it); `Contact.meet_offset` (readers: `resolve`, physics-check groupPlane - deleted, contact-probe readTap -
  rewritten); `BATTER.contact` (reader: `disc_radius`).
- **Values equal by number, different rules (stay separate):** TIMING_RADIUS 0.1685 = the average rx (Tin: a fixed
  reference, "so he is unchanged", hit_oval.gd:194); NORMAL_WINDOW and NORMAL_SPEED both 1.00.

## MUST-PLAN 2 - the frame
Tin's oval sits at the plate's front edge: x along the plate (+x first base = the outside for a right-hander,
hit_oval.gd:244-245, batted_ball.gd:284), y the absolute height. The Count's judge plane is z = 0 = TL `Field.FRONT_Z`
with the same x (+x first base; the right-hander at -x, `Field.batter_side`) and y; `toTL` shifts only z. The ball is
`Contact.at_plate(pitch).p` (its centre's crossing); the centre is the tap's plane point clamped by `clamp_to_reach`
with the level's zone. dt > 0 is late in both (Tin `delta = release + secs - meet_t`; the Count `t_contact - at.t`),
and the centre moves `+slide(dt)` in x: late slides toward first base, the outside (batted_ball.gd:705-707), so a late
tap on the ball leaves it on the oval's inside (off.x < 0). `off = (ball - centre) / (rx, ry)`: +y = ball above the bat
(the Count's u.y sign, index.html:1405-1406), +x = toward the bat's end (`_head_on`: +u.x toward a right-hander's bat
end). `u = (clamp(off.x, -1, 1), off.y)` feeds the unchanged collision, launch, spray, foul tip and foul back.

## MUST-PLAN 3 - the checks (physics-check CONTACT, 72 today)
Kept, with `swingAt` rebuilt (below): perfect 24, barrel 8, spray 8, offset_y 6, foul_bands 8, inverse 2, and power's
first 2 rows ("perfect contact is faster", "a mishit ... is NOT faster") = 58 (base run: `contact perfect: 24/24`,
`contact power: 4/4`; all their inputs are an `off` and a dt, which the oval reads the same). Deleted: plane 4
(meet_offset goes), power's 2 disc rows ("mid-reach aim error misses with power / not with normal"; there is no power
oval, call 2), timing 8 (60 ms). New group `oval`, 34 rows. Expected CONTACT total 58 + 34 = 92; PHYSICS 725 unchanged
(baseline rows only). The `batter()` fixture loses `contact: 50` (its one reader, `sheetReach`, goes).
Every kept row's aim stays inside the plate and the zone, so the clamp does not touch it (largest: barrel's u.x 0.5 =
0.084 m, spray's 20 ms slide 0.112 m on the middle, spray's 6 in pitches 0.152 m, foul_bands' 0.955 ry = 0.093 m).
New helper (sheet values typed in the check, never read from TL): `SHEET_RX = 0.070 + (0.115 - 0.070) * 0.5 + 0.076`,
`SHEET_RY = 0.58 * SHEET_RX`, `SHEET_SLIDE(dt) = clamp(dt / 0.030, -3, 3) * 0.1685`; `swingAt(p, type, b, dt, off)` aims
at `ball - (off.x * SHEET_RX, off.y * SHEET_RY) - (SHEET_SLIDE(dt), 0)` with `zone: {bottom: Field.ZONE_BOTTOM, top:
Field.ZONE_TOP}`, so the slid oval reads `off`. Expected values (`.proof-10/lead10_rows.txt`); pitch = four-seam 94 mph
to the middle unless named:
- O0 size: `HitOval.of_hitter(AVERAGE)` rx 0.1685, ry 0.09773, core_rx 0.082215, core_ry 0.0476847 (tol 1e-7).
- O1 ASPECT, dt 0: off (0, +0.99) and (0, -0.99) contact and onBarrel; (0, +1.01) and (0, -1.01) no contact.
- Horizontal rows (O2, O3, O7, O8) aim inside the plate, so `clamp_to_reach` cannot touch them (review 1 finding 1:
  from the middle, |off.x| >= 1.28 put the aim past PLATE_HALF): a row with off.x > 0 uses the pitch to (x +0.20 m,
  middle), one with off.x < 0 the pitch to (x -0.20 m, middle). Each row prints the precondition `|aim.x| <=
  Field.PLATE_HALF - 0.001 and the aim's y inside the zone` and FAILs without it. Run on the patched page:
  `.proof-10/lead10_rows2.txt` (crossings x +0.2000 / -0.1995; aims -0.0966 .. +0.0970).
- O2 TAPER_X: off (+1.74, 0) and (-1.74, 0) contact, onBarrel false, taper 0.986667 (1e-6); (+1.76, 0) and (-1.76, 0) no
  contact (4 rows).
- O3 barrel edge (pitch x +0.20): (0.99, 0) onBarrel, taper 0; (1.01, 0) not onBarrel, taper 0.013333; (1.5, 0) taper
  0.666667 (3 rows).
- O4 slide: aim ON the ball (not compensated), dt +20 ms: slide_m 0.1123333 (1e-7), off.x -0.666667; dt -20 ms: slide_m
  -0.1123333, off.x +0.666667 (2 rows). Aim on the ball, dt +52 and -52 ms contact (td 0.990476); +53 and -53 ms no
  contact and `timing_miss` true (4 rows).
- O5 FOUL window: pitch to (x +0.30 m, middle), precondition |crossing.x| >= Field.PLATE_HALF printed (window 63 ms),
  aim = crossing - (slide(dt), 0) (inside the plate: -0.048 / -0.059 m): +62 ms contact; +64 ms no contact AND
  `oval.hit` true. Pitch to x -0.30: -62 contact; -64 no contact AND `oval.hit` true (4 rows).
- O6 clamp: pitch to (0, Field.ZONE_BOTTOM - 5 in), aim on it, dt 0: no contact, off.y = (crossing.y -
  Field.ZONE_BOTTOM) / SHEET_RY (about -1.2995). Pitch to (0.40 m, middle), aim on it: contact, onBarrel false, off.x =
  (crossing.x - 8.5 in) / SHEET_RX (about 1.0926), taper by Tin's formula (about 0.1234) (2 rows).
- O7 taper exit (pitch x +0.20; `pre` = the check's own `modelExitMph(NORMAL, b, p, SHEET_BARREL_M * min(off.x, 1)) *
  cos(asin off.y)`, `taper` = Tin's formula on `off` typed in the check):
  - O7a off (1.5, 0): pre 102.5096 > 55, so exit = pre + (55 - pre) * 0.666667 = 70.8365 (EXIT_TOL).
  - O7b off (0.9, 0.85): td 0.9935 (a contact), taper 0.984772, pre 54.4231 < 55 (precondition printed), so exit =
    pre = 54.4231, unchanged (EXIT_TOL); the literal lerp (call 8 Q2 option A) would give 54.9912. The kind is "foul"
    (|u.y| 0.85 is in the foul-back band) and the resolve sets `exit_mph` before the kind (patched `resolve`).
  (v1's (1.5, 0.9) is not a contact: td 1.243.)
- O8 `u.x` clamp: off (1.5, 0) on the pitch x +0.20 -> r.u.x 1.0 exactly, r.oval.off.x 1.5 (1 row).
- O9 the read on a miss: off (0, 1.01) -> r.oval has off, taper, sweet, onBarrel, slide_m all defined, dt_ms defined.
- O10 `timing_miss`: off (0, 1.01) dt 0 -> no contact, `timing_miss` false (1 row; the true case is O4).
- O11 sweet: off (0.4, 0) sweet true; off (0.6, 0) sweet false (core_rx / rx = 0.487923) (2 rows).
- O12 a swing with no `zone` throws "Contact.resolve: the swing carries no zone" (1 row).
- O13 slide cap: aim on the middle pitch's ball, dt -120 ms and +120 ms: slide_m -0.5055 and +0.5055 (1e-7; uncapped
  would be -/+0.674) (2 rows; kills M12).
- Row count: O0 1, O1 4, O2 4, O3 3, O4 6, O5 4, O6 2, O7 2, O8 1, O9 1, O10 1, O11 2, O12 1, O13 2 = 34.
physics-check gains `argPage()` (`loadTL(["tl-physics"], argPage())`, the helper pitch-check already uses) so a mutant
copy runs as `node physics-check.mjs <copy>`.

## MUST-PLAN 4 - shown by checks that can fail; the mutants
Mutants (B1, each a copy of the patched page under `build-10/mutants/`, physics-check on it; killed only by a `FAIL`
line naming the rule's row): M1 ASPECT 1.0 -> O1; M2 TAPER_X 1.0 -> O2; M3 slide returns 0 -> O4; M4 the
`foul_window` test removed -> O5; M5 window scale k = 1 -> O5; M6 `clamp_to_reach` returns `at` -> O6; M7 `taper_exit`
returns `mph` -> O7a; M8 `taper_exit` = literal lerp (Q2 A) -> O7b; M9 slide sign flipped -> O4; M10 u.x not clamped
-> O8 (and O7a); M11 `timing_miss` always false -> O4; M12 SLIDE_CAP 1e9 -> O13 (v1 called it equivalent; it is for
contact only, and the exposed `slide_m` differs past 90 ms - review 1). Run on the patched page with `lead10_rows2.mjs`
before the plan went out: O2/O3/O7/O8/O13 rows pass (`.proof-10/lead10_rows2.txt`).
Browser mutants (B2, each `build-10/mutants/<id>/index.html`, a copy of the patched page with one exact-text change, run
as `PAGE=build-10/mutants/<id>/index.html node shoot.mjs check`; killed only by the named `check` throw):
- M13a `const LATE_TAP_MS = ...` -> `= 60` -> "Late gate 90 ms" (C1 below).
- M13b in `handlePointer`, `(pitch.flightMs+LATE_TAP_MS)` -> `(pitch.flightMs+60)` -> "<level><cam> late tap" (the tap at
  `LATE_TAP_MS - 1` = 89 ms is ignored).
- M14 E10 undone (`c.timing_miss ?` -> `Math.abs(c.dt_ms) > LATE_TAP_MS ?`) -> "Miss reason" (the -40 ms fake with
  `timing_miss: true` reads "off target": |-40| is not > 90).
Each requirement and its failing check:
| requirement | check |
|---|---|
| oval size, aspect, taper, core | O0-O3, O11; M1, M2 |
| slide 0.1685 m / 30 ms, late to +x | O4; M3, M9 |
| scaled FOUL window | O5; M4, M5 |
| clamp_to_reach, margin 0 | O6, sweep cells 5 in below / 1.3-4.2 in off; M6 |
| u.x clamp, taper exit floor only from above | O7, O8; M7, M8, M10 |
| slide cap 3 radii | O13; M12 |
| read exposed, timing_miss | O9, O10, O4; M11 |
| whiff text from `timing_miss` (Q4) | `check` C4; M14 |
| ideal tap, timing and position tables | probe + `.proof-10/lead10_oracle.py --check` (every swung tap agrees) |
| late gate 90 ms, through `handlePointer` | `check` C1 and its existing late-tap rows; probe rows +89 (swung = the ideal row's swung) and +91 (swung 0), each a FAIL line; M13a, M13b |
| one home | B1 grep: no `TIMING_WINDOW`, `meet_offset`, `disc_`, `DISC_SCALE` left in index.html or *.mjs (except index-v*.html); B2 grep: no `disc` in shoot.mjs check labels |

## The `check` spec (shoot.mjs `testRules`; review 1 finding 2)
It asserts the disc and the old miss reason, so B2 rewrites those rows and runs `node shoot.mjs check` (today it passes
on the base page; the sheet's list did not name it, but its rows test exactly the rules this job changes). Each row
keeps its pitch and tap code; only what changes is listed (13U zone 0.40-0.91 m, half-height 10.0 in, so a 5 in or 6 in
vertical tap from the middle stays inside the zone and the clamp does not touch it):
- C1 new, first line after the `const {game,...}` line: `check(LATE_TAP_MS===90,'Late gate 90 ms')` (90 typed: Tin's
  WINDOW_FOUL, contact.gd:75). The existing late-tap rows (`LATE_TAP_MS` ignored, `LATE_TAP_MS-1` swings) stay.
- C2 `'Off the disc misses'` (`at(0,7)`) becomes two rows: `at(5,0)` and `at(-5,0)` are swinging strikes with no
  contact, `'Off the oval misses (5 in above)'` / `'(5 in below)'` (dy -/+1.30); and `at(0,7)` connects on the taper,
  slower than the middle: `at(0,7).contact && at(0,7).oval.taper>0 && at(0,7).exit_mph<mid.exit_mph`,
  `'7 in to the side: the taper connects, slower'` (off.x -1.055, taper 0.074).
- C3 `'61 ms late misses'` keeps `at(0,0,61)` (the slide carries the oval 0.343 m off a middle pitch, past the taper's
  0.295 m; the window there is 90 ms) and adds `at(0,0,61).timing_miss===true`; new row `at(0,0,52).contact`
  `'52 ms late on the ball connects'` (slide 0.292 m, td 0.990).
- C4 `'Miss reason'`: the fake `contact(kind,hit,dt_ms)` gains a 4th argument `timing_miss=false` passed into its
  `contact` record. The first swinging strike (`contact('swinging_strike')`, dt -12, timing_miss false) is checked
  `game.result.text==='Swinging strike — off target'`; the second becomes -40 ms with `timing_miss` true and reads
  `'Swinging strike — early'` (post-review 2: a timing miss well inside the gate, so a reason rule cut anywhere in
  12-90 ms fails it).
- C5 `'Slow clock'`: its 7 in wide tap would connect on the taper (review 1), so the tap moves 6 in VERTICALLY toward
  the 13U zone's middle height instead (`wide.y+=(wide.y<mid13?1:-1)*6*.0254`, `mid13` = the zone's middle from
  `LEVELS['13u'].zone`; never `mid`, which testRules already declares as `at(0)`), and the row checks `Math.abs(game.swing.aimIn-6)<.001`. Always a miss: a 6 in vertical gap is
  1.56 ry, and if the crossing is more than 6 in outside the zone the clamp only widens the gap. The comment above it
  says 6 in toward the zone's middle.

## Predicted probe (`.proof-10/lead10_oracle_predicted.txt`, Tin's oval in Python on today's 9000 taps)
Ideal 140/164 contact (24 low chases: Q1 (a), expected). Time: -80 0, -60 0, -45 112, -30 136, -20..+20 140, +30 138,
+45 132, +60 16, +80 0 (164 swing now at +60/+80: the 90 ms gate). Position: 1 D up/down 140 contact, of them 104 / 112
foul back; 2 D up 28, down 31; 4 D right 85, left 100 (24 / 34 taps within 1% of the taper edge; the clamp pins most
horizontal aims). Follow: -10 ms 68 (today 131), +10 ms 40 (today 68). The oval's vertical tolerance (3.85 in) is under
the disc's (5.96 in); the owner was told fewer contacts may result (orchestrator, call 8 message).
Edge rows (new, "time" rows only; review 1 Q-A - both readings of the sheet's "+/-59 and +/-61 ms, never at 60" are
run: the old edge as written, and each new edge 1 ms either side): -61, -59, -53, -52, +52, +53, +59, +61, +89, +91 ms.
Predicted by rule, graded tap by tap by the oracle `--check`: an ideal-position tap on a pitch whose crossing is inside
the plate slides off at |dt| > 52.5 ms (0.295 m / 0.0056167 m per ms), so +/-52 connect and +/-53, 59, 61 miss there;
a crossing off the plate (centre clamped to the edge) shifts that edge by the clamp's offset, and the scaled window
(63-90 ms) cuts it. FAIL lines: the +89 row's swung count equals the ideal row's (164), the +91 row's is 0.

## Location sweep (B2), predicted with ideal timing and the tap on the crossing (camera A, 4 levels x 10 = 40 a cell)
| cell (ball centre) | predicted | Tin measured (aim_modes.gd:332-340) |
|---|---|---|
| in the zone | 40/40 contact | 82.5-85% |
| 1.3 in off the plate (alternating sides) | 40/40, in play (dx 0.196) | 82.5% |
| 4.2 in off | 40/40, in play (dx 0.633) | 85.0% |
| 3.3 in below | 40/40 contact, all foul back (dy -0.858) | 70.0% |
| 8.7 in below | no swing: outside the touch area (8.5 in margin) | 0.0% |
| 3.2 / 3.3 in above | 40/40 contact, foul back (dy 0.832 / 0.858) | 75.0% (3.2 in) |
| 8.7 in above | no swing (touch area) | 0.0% |
| extra: 3.7 in below | foul tip (dy -0.962) | - |
| extra: 4.0 in below / 5.0 in below | miss (dy -1.040 / -1.300) | - |
The realized crossing (not the target) is what the sweep prints; a cell whose crossing misses its target by > 0.2 in is
listed. Tin's rates include its demo swing's timing and aim spread; these swings are ideal, so 100% / 0% is the oval's
geometry alone.

## Builders (one Chrome user at a time; each writes `build-10/B<n>-progress.txt` and a `B<n>.done` marker last)
- **B1 (node only, no Chrome):** copy `index.html` -> `index-v9.html`, `shots/` -> `shots-v9/`; run
  `python -B .proof-10/lead10_patch.py index.html`; rewrite physics-check's CONTACT section as MUST-PLAN 3 (rows typed
  from this plan; `argPage`); `node physics-check.mjs` PASS (725, CONTACT 92), play/pitch/backstop PASS; mutants M1-M12;
  the one-home grep.
- **B2 (Chrome):** shoot.mjs `testRules` rows C1-C5; `node shoot.mjs check` passes; browser mutants M13a, M13b, M14.
  contact-probe.mjs: `readTap` reads the oval read (no meet_offset / TIMING_WINDOW: `timeFail` = |dt| >
  `TL.Contact.foul_window(crossing.x)`, `distFail` = `!c.oval.hit`, record off, taper, onBarrel, sweet, slide_m,
  timing_miss); the edge rows (time rows only, the follow rows keep today's offsets); output
  `build-10/probe-results-oval.txt` (today's `probe-results.txt` untouched); the +89 / +91 FAIL lines; a `sweep` mode
  (the cells above, `build-10/sweep-results.txt`). Run the full probe (same args as today: `youth,13u,hs,mlb 25 A,B`),
  the oracle `--check` on its jsonl (0 disagreements), and the sweep. Writes `build-10/probe-compare.txt`: today's table
  and the new one side by side, row by row (a row new in this job shows "-" for today).
- **B3 (Chrome):** snapshot `shots/`; `node shoot.mjs physics`, `swing`, `swing-rig`, `check`, `home`; restore `shots/`
  files `home` rewrote only if their pixels are unchanged (else report); 0 console errors; counts beside PHYSICS 725,
  CONTACT 72, PLAY 85, PITCH 10, BACKSTOP 28.

## Review 1 answers (plan review 1 FAIL, `artifacts/SHEET-10/plan-review-1/review.md`)
- Finding 1 (horizontal rows clamped; O7b not a contact): fixed - horizontal rows on pitches at x +/-0.20 m with an
  aim-inside precondition, O7b moved to off (0.9, 0.85); all run on the patched page (`.proof-10/lead10_rows2.mjs`,
  `.txt`).
- Finding 2 (`check` spec): fixed - section "The `check` spec", rows C1-C5, run by B2 and B3, mutants M13a/M13b/M14.
- Finding 3 (window misses' text): REJECTED as a question - the picked option's own words settle it (Rulings, Q4).
  Listed for the orchestrator's veto.
- Q-A: both readings run (Predicted probe, edge rows). Q-B: answered by finding 2.
- Notes: M12 now killed by O13; "perfect 16" -> 24; `batter()` loses `contact`; E8 uses `Contact.MS_PER_S`; B2 prints
  today's table beside the new; +89 / +91 swung counts are FAIL lines.
- Post review 2 (PASS, `artifacts/SHEET-10/plan-review-2/review.md`; copy of the graded v2: `artifacts/SHEET-10/plan-10.v2.md`):
  C4's second fake moved to -40 ms (backlog 2), C5's name `mid13` (backlog 1). The builder split: sheet-B2 = the
  `check` half of the B2 bullet, sheet-B3 = its probe half, sheet-B4 = the B3 bullet (suites).

## Known effects (reported, not fixed)
- Q4 (b) can print "Swinging strike - on time" (timingPhrase's "on time" under 8 ms) when a tap at the taper's edge is
  slid off by a small dt. Rare; reported for the owner.
- The `sweep` spec of shoot.mjs (vertical taps every half inch) will connect only within 3.85 in; it is not a pass/fail
  spec.
