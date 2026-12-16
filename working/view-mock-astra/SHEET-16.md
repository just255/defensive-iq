# SHEET 16 - the Count: the hit oval tilts with the swing (P1)

**Owner:** bb-1543 "The tilt comes from pitch location and the players swing tilt", after "Is the angle of the oval in
as well?". Replaces SHEET-10 call 2's tilt of 0. Source: Tin League, `E:/dev/baseball-game-collision` at a649fb49
(`batted_ball.gd:1003-1021, 1098-1124`, `hit_oval.gd:142, 215-231, 234-255`, `at_bat_coverage.gd:308-337`,
`session.gd:1001-1045`).

## What it does
1. The swing plane at a pitch = the swing's own tilt, less 4 deg per half zone of height and 3 deg per half plate of
   distance outside, both times the hitter's adaptation (0.8 at contact 0.5). `BattedBall.attack_for`.
2. The ball is read in the tilted bat's frame, the barrel's end low; timing slides the oval along the bat.
3. The same angle launches the ball, as in Tin League (session.gd `_gate_oval`: "so the oval and the launch agree").
4. The debug view draws the judged shape and names the angle. The tap's marker turns to the same angle (it was drawn
   at a fixed angle with the barrel's end HIGH).

## Calls (orchestrator's, vetoable)
- The player's own tilt is the Count's `Swing.TYPES[...].attack_deg` (9 deg normal), not Tin's default 11: one source.
- The location read is where the ball crosses, as in Tin League, not the tap.
- Tin's outer clamp on the angle is not ported: no ball within the bat's reach comes near it, and bb-1536 wants no caps.
- Right-handed batters only, as the whole oval already is (the slide and `off.x` take +x as the bat's end).

## Placement
| File | Its job | What goes in | Why here |
|---|---|---|---|
| index.html `BattedBall` | Tin's batted_ball.gd | `attack_for` and its constants | same file in Tin |
| index.html `HitOval` | Tin's hit_oval.gd | `tilted`, `slid`, `zone_y`, the turn in `read` | same file in Tin |
| index.html `Vec2` | Godot's Vector2 | `rotated` | engine method |
| index.html `drawHitOval`, `drawSweetSpot` | the overlay | draw `read.shape` and its tilt | reads the judged shape, keeps no copy |
| physics-check.mjs | port checks | typed tilt for the oval rows; rows O15-O20 | one home for contact rows |
| shoot.mjs `oval` | debug view check | reads the drawn tilt | existing spec |

## Checks
`physics-check.mjs`, `play`, `pitch`, `stats`, `backstop`, `pitcher` checks; `shoot.mjs oval` and `test`. Logs: `build-16/`.

## Fix round 1 (after `artifacts/SHEET-16/work-review.md`, FAIL) - For: builder
The page is right; the checks are not strong enough. `index.html` and `shoot.mjs` do not change in this round.
1. **P1, finding 1a.** New row in `physics-check.mjs`: a swing that carries a zone other than TL's (use Youth's, bottom
   0.38 m and top 0.84 m), ball high and outside, is judged on the plane of ITS zone. Expected angle typed from "What it
   does" item 1, not read from TL. Must fail on mutant 1a (index.html:1528 reading `Field.ZONE_BOTTOM/ZONE_TOP`).
2. **P1, finding 1b.** New row: off the zone's middle, the launch state's spin comes from the pitch's plane, not the
   swing's own 9 deg. Must fail on mutant 1b (index.html:1567 fed `Swing.attack_deg(type)`). Expected value worked out
   from the sheet's typed helpers, not read from TL.
3. Run both mutants on a scratch copy, then every mutant in `artifacts/SHEET-16/work-review-scripts/`; keep the output in
   `build-16/fix-1-mutants.txt`. Never edit the real `index.html`.
4. Re-run all six node checks on the final files; logs `build-16/fix-1-<check>.txt`.
5. **P2, finding 2.** Keep one passing `shoot.mjs test` log of the final page, launched only through
   `build-10/run-capped.ps1`, one Chrome at a time. Every run keeps its own file, `build-16/fix-1-test-run<N>.txt`, pass
   or fail. At most 5 runs; none passes = stop and report which check failed in each.
**Fence:** `physics-check.mjs`, `build-16/fix-1-*`. Nothing else; no commit, no push.
