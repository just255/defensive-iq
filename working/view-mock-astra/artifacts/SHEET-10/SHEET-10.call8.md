# SHEET 10 - the Count: Tin League's hit oval as the contact test (P1)

Owner, 2026-12-14: he "whiffs at everything" and wants contact "more consistent with the mlb". bb-1476: *"test C
first, then we'll look into A if needed"*; bb-1479 settled what C means: *"port tin league's oval. it doesn't need
to show the oval, but the contact mechanic is gives should definitely be given a try"*. The option he took: the Tin
League GAME's hit oval and its timing tiers replace the Count's hit test; average hitter; plain tap aim; the physics
after contact stay as they are. Base: commit 0ea0bd2 (SHEET-9 stage 1). Before editing, copy `index.html` to
`index-v9.html` and `shots/` to `shots-v9/` (kept reference; the owner may want the disc back after trying it).

Read first: `docs/research/oval-port-inventory.md` (E:/dev/defensive-iq, the full inventory with file:line for every
piece below, and its section 3d on where the two models disagree) and `working/view-mock-astra/NOTES-tests.md`.
Also the perfect-tap probe: `contact-probe.mjs` and `build-10/probe-trace.md`, `build-10/probe-results.txt` (the
tap-to-3D trace and today's contact rates).

Probe ruling (orchestrator, 2026-12-14): no bug in the tap path. An ideal tap on the crossing connects 164/164
(window +/-45 ms); the tap maps to the plate's front plane z = 0 (`index.html:6956`, aim at `:6509`), which is the
owner's bb-1454 (judge at the plate crossing). bb-1480: the owner taps *"where i expect it to be"*, so that mapping
stays. Probe facts to use: `shoot.mjs` cannot be imported (no exports; importing launches Chrome and its default
specs, which rewrite `shots/`) - reuse by the probe's own glue; CDP `Input.dispatchTouchEvent` honors `timestamp`
to +/-0.14 ms; test a window edge at +/-59 and +/-61 ms, never at 60; record each tap's pointerdown target (taps
below the field canvas land on buttons). The late gate `handlePointer` ignores `elapsed >= flightMs + 60`
(`index.html:6946`): it must follow the new window (call 5) from the one home of that value.

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin` (branch
  tin-look) and `E:/dev/tin-league`.
- In `E:/dev/baseball-game-tin`, read every source with `git show HEAD:<path>`: another session has uncommitted edits
  in that worktree, and HEAD is the reviewed version.
- Headless Chrome only; never touch a visible Chrome window or resize anything; never run `chrome.exe --version`.
  Never commit; never add `anim/*.glb` to anything. Never run Python from stdin.

## What to port (Tin game, `scripts/game/`, all at HEAD; read the comments, they hold the owner's rulings)
- `hit_oval.gd`: the constants (ASPECT, BARREL_HALF, TAPER_X, CORE_WORST/BEST, TIMING_RADIUS, TIMING_FULL),
  `size_from`, `read`, `slide`. Not the drawing (258-337).
- `oval_gate.gd`: `gate` (the hit / miss decision and what a read carries). `is_tip` is NOT ported (call 6).
- `contact.gd` (the Tin game's, not TLsim's): the timing tiers SOLID 20 / WEAK 50 / FOUL 90 ms and their scaling by
  swing-type speed and by plate position `(1 - 0.30*|x|/halfplate)`.
- `hitter.gd` `contact_reach`, `sweet_half`; `swing_types.gd` `window`, `size_oval` for the NORMAL type;
  `aim_modes.gd` `clamp_to_reach` (the centre pinned to the plate width and zone height, margin 0).
- Replace the disc test in the Count's `Contact.resolve` (index.html about 1385-1420: `TIMING_WINDOW` 0.060 s,
  `Swing.disc_radius` + `Bat.BALL_R`). The disc's values and code go if nothing else reads them (grep first, say what
  each reader does now). One home for every value.

## Calls made by the orchestrator (vetoable by the owner; build them as written)
1. **One average hitter:** vision 0.5, contact 0.5 (rx 0.1685 m = 6.6 in, ry 0.58 x rx, taper to 1.75 x rx sideways
   only). The same oval at every level (Tin's values are MLB-tuned; a per-level size is a later decision). The
   Count's `BATTER` contact 50 maps to contact 0.5.
2. **NORMAL swing type only**, right-handed, swing-plane tilt 0 (no attack-angle tilt of the oval). No swing-type
   choice, no aim modes, no ghost ring, no auto aim.
3. **The aim is the plain tap** (Tin's MANUAL): the tap's point on the judge plane is the oval's centre, clamped by
   `clamp_to_reach`. The Count's existing margin rejection of far-off taps (`SWING_MARGIN_ZONE_WIDTH`) stays as is.
4. **The tap is the contact moment** (bb-1454, unchanged): timing delta = tap time minus the ball's arrival at the
   judge plane; do NOT add Tin's swing duration.
5. **Timing:** the delta slides the oval along the bat axis, 0.1685 m per 30 ms, capped at 3 radii (Tin's `slide`).
   The tiers set the outer window only: beyond the scaled FOUL limit is a miss. SOLID vs WEAK is not used, because the
   Count's physics computes the batted ball from the collision. Fouls still come from the Count's own spray.
6. **Hand-off to the Count's physics (unchanged after contact):** the oval's `off.y` is the collision's vertical
   offset `u.y` (Tin states this equivalence, batted_ball.gd:364-367); `off.x` is `u.x`, clamped to the barrel
   (|u.x| <= 1). A ball in the taper (off the barrel, inside the taper) keeps its direction and its exit speed is
   lerped toward Tin's 55 mph floor by the read's `taper` (batted_ball.gd:562, EV_FLOOR :103). The Count's own foul
   tip / foul back rules on `u.y` stay; Tin's `is_tip` is not ported.
7. **Nothing new on screen.** The oval is not drawn (owner). The existing tap marker stays exactly as it is.
   Expose the read on the swing result (`off`, `taper`, `sweet`, `onBarrel`, `slide_m`, timing delta) for checks.

8. **Rulings on the lead's plan-10 v0 questions (orchestrator, 2026-12-14, vetoable):**
   - Q1 (a): the ideal-tap proof covers every pitch the clamp can reach; the 24 low chases more than ry = 3.85 in
     under the zone are listed as EXPECTED misses (Tin has the same cliff, aim_modes.gd: 8.7 in below = 0%).
     My sheet's "every pitch" was wrong.
   - Q2 (B): the taper only ever lowers exit speed - lerp toward 55 mph only when the exit is above 55; at or under
     55 it is unchanged. Tin's intent is that the taper is weaker contact, never harder.
   - Q3 (a): one average-hitter record (vision 0.5, contact 0.5, rx 0.1685 m); the batter's contact rating goes if
     nothing else reads it (power stays).
   - Q4 (b): when the slide alone caused the miss (the tap was on the ball's crossing within the reach at zero
     delta), the miss reads with the timing phrase, so the player is told the truth about why.
   - The lead's readings stand: late-tap gate at plate + 90 ms (Tin at_bat.gd:2137) with swing-rig re-run; "the
     clamp" mutant = clamp_to_reach; run both 3.2 and 3.3 in above.

## MUST-PLAN (the lead decides, states each in the plan and the report)
- Where the ported pieces live in the page (inside the `TL` section or beside `Contact`), and the one home for each
  value.
- How Tin's oval frame (x along the plate, y up, at the plate's front edge) maps onto the Count's judge plane and axes,
  including the sign of a late swing's slide (Tin: late slides toward the outside, batted_ball.gd:705-707).
- How the existing CONTACT and PHYSICS checks change: which rows tested the disc and become oval rows, with each new
  row's expected value computed from Tin's formulas (written out), never read back from the new code.
- How each requirement is shown by a check that can fail, including mutants.

## Proof
- `contact-probe.mjs` re-run on the new page: the ideal tap connects on every pitch; the timing-offset table and the
  position-offset table match the oval's geometry computed by hand (state the predicted edge for each row: vertical
  miss just past ry = 3.85 in, horizontal hit out to about 11.6 in, timing edge where the slide carries the ball past
  the taper or past the scaled FOUL window). Print today's table (from `build-10/probe-results.txt`) beside the new one.
- `node shoot.mjs physics` and the swing, play, pitch, backstop and home checks all PASS with 0 console errors;
  report the new counts beside today's (PHYSICS 725, CONTACT 72, PLAY 85, PITCH 10, BACKSTOP 28) and say why each
  moved.
- Mutants, each removing one rule (ASPECT, TAPER_X, the slide, the FOUL window, the clamp, the taper exit-speed
  floor), each failing for the right reason.
- A swing-by-location sweep like Tin's (aim_modes.gd:332-340: in zone, 1.3 and 4.2 in off the plate, 3.3 and 8.7 in
  below and above), 40 ideal-timed swings a cell, each tap on the ball as a player would (the clamp then pins the centre), printed beside Tin's measured rates.
- Report: the MUST-PLAN answers, the tables above, anything not asked about.
