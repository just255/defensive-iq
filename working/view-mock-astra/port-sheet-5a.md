# Sub-sheet 5a: port Tin League's batting physics chain to JavaScript (+ baseline CSV checks)

Part of job sheet `SHEET-5.md` (this folder). The orchestrator integrates your output into `index.html` afterwards; you
do NOT touch the page.

## Fence
- Write ONLY these two files in `E:/dev/defensive-iq/working/view-mock-astra/`: `tl-physics.js`, `physics-check.mjs`.
- Read-only: `E:/dev/tin-league/` (the source). Do not edit `index.html`, `shoot.mjs`, or anything else. No Chrome,
  no browser. No commits. Node is available (`node`).
- Never invent a number. Every constant comes from the Tin League file you port; keep the reasons from TL's comments
  where they explain a value (shortened is fine, cite `file.gd:line`).

## Read first
- `E:/dev/defensive-iq/docs/research/tin-physics-port-inventory.md` (the inventory: files, inputs, traps).
- The TL files below, in full.

## What to port (line for line where the source is pure math)
Into ONE classic browser script `tl-physics.js` (no `import`/`export`, no three.js, no DOM): an IIFE that sets
`globalThis.TL = { Vec2, Vec3, Units, Field, Air, Arsenal, PitchTrajectory, PitchPath, Spin, Bat, Teams, Swing,
Contact, Launch, Flight, Park, BallType }`. Same function names as TL (snake_case kept, so the port reads against
the source). Files:
- `sim/physics/units.gd` (the `s_*` string helpers may be skipped), `sim/field.gd` (all pure parts: plate, zone,
  release point, hand signs, `fair_territory`, `beyond_bases` if pure), `sim/physics/arsenal.gd`,
  `sim/physics/pitch_trajectory.gd`, `sim/pitching/pitch_path.gd` (an object/class with the same methods:
  `time_at_z`, `position_at`, `velocity_at`, `plate_speed`, `descent_deg`, `spin_in`, ... everything it has),
  `sim/physics/spin.gd`, `sim/physics/bat.gd`, `sim/teams.gd` (`rating`, `RATING_MAX` only), `sim/batting/swing.gd`,
  `sim/batting/contact.gd`, `sim/physics/launch.gd`, `sim/physics/flight.gd`, `sim/play/ball_type.gd`.
- `sim/physics/air.gd`: only `still()` and whatever `Flight`/`Launch` read from an air object.
- `sim/physics/park.gd`: the pure fence part only - `FENCE`, `FENCE_H`, `CAP_DEPTH`, `solve`, `radius_at`, `clears`,
  `over_top`, `wall_at` and what they need. Skip the `PackedVector2Array` polygon tables (FOUL_WALL, DUGOUT_LIPS,
  FIELD) unless something you port needs them.
- **One deliberate extension:** `Launch.clears_fence(state, air, park)` and `Launch.wall_at` take an optional
  `park` object (default: the ported TL `Park`) exposing the same members they use (`radius_at(bearing)`,
  `FENCE_H`, `CAP_DEPTH`, `clears`/`over_top` as needed). The Count will pass its own per-level park. Nothing else
  changes behavior.

Vectors: write small `Vec2`/`Vec3` helpers with Godot's semantics - immutable-style ops (`add`, `sub`, `mul`,
`dot`, `cross`, `length`, `normalized` (ZERO vector -> zero, not NaN), `rotated(axis, angle)` (Rodrigues, axis
normalized as Godot requires), `lerp`, `distance_to`, ...) - only what the ported code calls. Port every guard
(length checks before normalize, clamps, asserts can become thrown Errors or be dropped if debug-only - say which).
Godot Vector3 stores float32; do NOT emulate float32 - use doubles, and the checks below use a tolerance.

## The checks: `physics-check.mjs`
A Node script (`node physics-check.mjs`) that loads `tl-physics.js` through `vm` (read the file text, run it in a
context, take `TL`). Put the source loading in one function `loadPhysicsSource()` - the orchestrator will repoint it
at a section of `index.html` later.
For each of these 8 baseline files in `E:/dev/tin-league/tests/physics/baseline/`: `launch_velocity.csv`,
`flight.csv`, `spin_of_contact.csv`, `spin_of_pitch.csv`, `pitch_movement.csv`, `pitch_travel.csv`, `bat.csv`,
`wall_at.csv` (725 rows) - reproduce every row by calling the ported functions EXACTLY as TL's generator does (read
`tests/physics/sweeps.gd`, `sweep.gd`, `csv.gd`: which function, which fixed arguments, unit conversions, rounding),
and compare every output column.
- Tolerance (state it in the script and the report): a value passes if `|js - csv| <= max(1e-3 * |csv|, 2e-3)`
  (CSV values are rounded to 4 decimals; Godot rounds Vector3 to float32). For an output quantized by the integrator
  step (`Flight.STEP` 1/120 s, e.g. hang time, travel time), also allow one step's worth of difference IF the
  quantity is a step count times STEP - say which columns get that and why. Do not loosen anything else to pass;
  a row that fails is reported with its inputs, both values and your read of the cause.
- Print per file: rows, columns checked, worst absolute and relative error (with the row), failures. Exit 1 on any
  failure. Last line: `PHYSICS: PASS n/725` or `PHYSICS: FAIL ...`.

Also add a small set of contact checks ported from `tests/batting/contact_cases.gd` (its pure invariants, test
batter all ratings 50): at least the `perfect`, `offset_y` (low on the ball -> higher launch / ball met high ->
lower launch: state the sign as TL has it), `timing` and `foul_bands` groups, with TL's tolerances. Report which
groups you ported and which you skipped.

## Acceptance
- `node physics-check.mjs` ends `PHYSICS: PASS 725/725` plus the contact groups passing, or you report exactly
  which rows fail and why (do not hide them).
- `tl-physics.js` runs in a browser as a classic script (no Node-only APIs) - it is pasted into the page later.

## Report (short)
Files and line counts; per TL file what was ported and what skipped (with reason); every place you changed
behavior or guessed (should be none besides the `park` parameter); the per-CSV worst errors; the contact groups;
any trap found. End with LESSONS.
