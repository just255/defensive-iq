# SHEET 6 - the Count: follow the batted ball like Tin League (P1)

Owner, 2026-12-14: *"I want the camera to show where the ball goes when put into play, similar to how tin league does
it"*. Tin League's default live camera is "O", the original game's ball follow (`field_camera.gd:19-21` ROWS, first
= default; it calls `at_bat_camera.gd` `follow_want`). Port that behavior into the Count's page. Base: commit 962565a
(v5, physics). Before editing, copy `index.html` to `index-v5.html` and `shots/` to `shots-v5/` (kept reference).

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin`
  (branch tin-look, the source), `E:/dev/tin-league`.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything.
- Never commit; never add `anim/*.glb` to anything.

## The behavior to port (source: `E:/dev/baseball-game-tin/scripts/game/at_bat_camera.gd`)
Read `begin_follow` (:273), `end_follow`, `tick_follow` (:~300-337), `follow_want` (:343-359) and the landing-ring
code after :376, with the comments - the owner's rulings are quoted there and are the requirements:
1. **Starts at contact of a ball in play** (fair or foul in flight), and MOVES from wherever the camera is - no cut.
2. **Heading latched once at contact** from the ball's horizontal velocity; never re-read (a ball off the wall must
   not whip the camera round).
3. **Aims at the ground under the ball** (its shadow point), following it the whole way; not at the ball, not at the
   predicted landing.
4. **Sits on an orbit** behind that ground point along the latched heading: `FOLLOW_ANGLE_DEG` 22.5 looking down,
   `FOLLOW_RANGE` 21.0 m, easing at `FOLLOW_EASE` 6.0 per second (frame-rate independent). Values verbatim, not scaled
   per level.
5. **Held at the fence:** never more than `FOLLOW_PAST_WALL` 8.0 m past the outfield wall at that bearing, still
   looking at the ball. The Count's wall comes from its own park (`TL.PlayCount.park_of` / the level's `wallFt`), not
   Tin League's.
6. **Landing ring:** the circle on the ground where the ball will come down, predicted ballistically WITHOUT spin and
   updated as the ball curves (owner, quoted in the source); hidden when there is nothing to show. Match the source's
   look as closely as the Count's renderer allows.
7. **Ends** when the play ends: the camera returns to the view the player had chosen (A, B or Look around).

## Calls made by the orchestrator (vetoable by the owner; build them as written)
- The follow runs whichever view was chosen, then returns to it at the play's end, before the result card.
- Slow x4 slows the follow with the ball (it is driven by the play's clock, like `showPlay`).
- A foul ball that is caught or lands in flight is followed like any ball in play; a foul tip into the mitt is not.

## MUST-PLAN (builder decides, states in the report)
Where the follow hooks into the frame loop and `showPlay`; how the ring is drawn (three.js mesh vs overlay); how the
return to the chosen view reuses `selectCamera`/`lookAround` without duplicating them; Godot -> three.js frame
conversion through the page's existing `fromTL` (no second conversion).

## Proof
- `node shoot.mjs physics` still `PHYSICS: PASS 725/725`, `CONTACT: 72/72`, `PLAY: PASS 85`, 0 console errors.
- New `shoot.mjs` run `follow` (seeded) that asserts, for a fly ball, a grounder and a popup: the camera's look-down
  angle within 2 degrees of 22.5 once settled; its distance from the ball's ground point within 1 m of 21 once settled
  (or held at the fence + 8 m); the heading unchanged after a wall rebound (a deep drive off the wall); the camera back
  on the chosen preset after the play. Each assertion must fail if its rule is removed - say how you checked one.
- Shots: `follow-fly.png` (mid-flight, ring visible), `follow-grounder.png`, `follow-wall.png` (held at the fence),
  `follow-return.png` (back on view B with the result card). Open each and say what it shows.
- Report: short, plain, with the MUST-PLAN answers and any rule you could not meet. Stop and report on any ambiguity.
