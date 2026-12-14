# Tin League physics port inventory (for the Count)

Researcher output, read-only pass, 2026-12-13. Marks: READ = I opened that file:line; INFERRED = worked out (basis stated).
TL = E:/dev/tin-league. Count = E:/dev/defensive-iq/working/view-mock-astra/index.html.
Line numbers were taken from `grep -n` / numbered reads of each file on its own (not `cat -n a b`, which counts across files).
Budget: the task said about 25 lookups; I used about 40 because three questions each needed the whole chain. Nothing was run (no Godot).

Summary of what the owner must decide is in OWNER DECISIONS at the end. Everything else is fact.

---------------------------------------------------------------------------------------------------

## 1. INPUTS

### 1a. Pitch path: `PitchPath.make(throws, row, release_mph, rpm_scale, target)` (TL sim/pitching/pitch_path.gd:47); `standard(throws, name, target)` (:94) is `make` with the kind's own mph and rpm_scale 1.0 (:97). READ.

| input | where it comes from in TL | Count has it today? |
|---|---|---|
| `throws` "R"/"L" | argument. Sets release x side (field.gd:75-82) and a lefty is solved as a righty then mirrored in x (pitch_path.gd:65-74). READ | NO. Count has no handedness; its pitch has a `release` vector and mirrors by sign of `pitch.x` (Count:1742-1765). READ |
| `row` = an `Arsenal.KINDS` row: `name`, `mph`, `rpm`, `tilt`, `efficiency` (the last three asserted present, pitch_path.gd:51-52) | arsenal.gd:41-64: seven kinds. four-seam 95 mph/2300 rpm/tilt 25/eff 0.97; sinker 93/2150/62/0.92; slider 85/2450/262/0.30; cutter 89/2400/340/0.40; splitter 86/1400/95/0.40; changeup 84/1800/68/0.90; curveball 79/2550/204/0.78. READ | PARTLY. Count has 3 types (Fastball, Changeup, Curveball) with only `speedRatio, away, low, missVertical, break` (Count:429-433), no spin data. READ |
| `release_mph` | the pitcher AI: kind mph + (velocity-50)/50*3 mph (pitcher_ai.gd `next_pitch`, `VELOCITY_MPH := 3.0`); `standard` uses the row mph | PARTLY. Count: `level.mph * type.speedRatio` (Count:1544), levels youth 60 / 13u 65 / hs 81.5 / mlb 94.2 mph (Count:414-419). TL kind speeds are MLB-scale |
| `rpm_scale` | pitcher's `stuff` rating: 0.92 (stuff 0) to 1.08 (stuff 99) (pitcher_ai.gd `RPM_SCALE_MIN/SPAN`). READ | NO |
| `target` (x, y) m on plane z = FRONT_Z | pitcher AI target plus a normal miss, sigma 9 in (control 0) to 3 in (control 99) (pitcher_ai.gd `execute`, `MISS_SIGMA_IN`); y floored at 3 in (pitch_path.gd:29,59). READ | YES, other units. Count `pitch.x, pitch.y` are zone-normalized (+-1 = zone edge) (Count:1534-1545). Needs a conversion to meters (plate half 8.5 in field.gd:18; zone 1.60-3.45 ft field.gd:25-26, Count's zone is per level `L.zone`) |
| release point | `Field.release_point(throws)` = (arm_side*1.5 ft, 6.0 ft high, 60.5-6.3 ft from the back point) (field.gd:33-36,80-82). One MLB-average release for every pitcher. READ | PARTLY. Count has per-level `rubberFt, extFt, pitcherH` (Count:414-419) |
| air density, wind | NOT inputs to a pitch. `solve`/`sample` take `density`, `wind` with defaults 1.0 and zero (pitch_trajectory.gd:29-30,44-45) and `make` never passes them (pitch_path.gd:69,75). Header says "M1 plays in still, standard air" (pitch_path.gd:14). READ | n/a |
| plane | `Field.FRONT_Z` = -17 in from the plate's back point (field.gd:21) | Count judges at z = 0 of its own frame (Count:410 PLATE_DEPTH 17 in; Count:1822-1830). Frames need a mapping (see OPEN QUESTIONS) |
| integrator | `Flight.STEP` = 1/120 s (flight.gd:55); samples run to FRONT_Z + 5 m (pitch_path.gd:27,75) | n/a |

Pitcher ratings that feed the pitch, all from the AI layer, not `make` itself: `throws`, `velocity`, `stuff`, `control`, `arsenal` (pitcher_ai.gd `next_pitch`). READ.

Count's own pitch path is a closed-form curve (`pitchPoint`, Count:1742-1765: projected-perspective ease, a `break` bend, quadratic z), NOT an integrated ball; there is no velocity query, no plate speed, no descent angle, no spin. TL's chain needs all four (see 1b). INFERRED from reading pitchPoint.

### 1b. Contact: `Contact.resolve(pitch, swing, batter)` (TL sim/batting/contact.gd:52). READ.

| input | where it comes from in TL | Count has it today? |
|---|---|---|
| `pitch` | 1a. Resolve calls `pitch.time_at_z(FRONT_Z)`, `position_at`, `velocity_at`, `plate_speed()`, `descent_deg()`, `spin_in()` (contact.gd:87-89,148-149; pitch_path.gd:105-170). READ | see 1a |
| `swing.type` "normal"/"power" | player: right mouse held when the pitch is released (player_input.gd:23-26,43); AI: chance 0.15+0.35*power, minus 0.25 with two strikes (batter_ai.gd:34-37,80-84). READ | NO. Count has one swing |
| `swing.click_t` (s after release) | player's click time (player_input.gd:30-35); AI: ideal time plus normal noise sigma 32 ms (contact 0) to 18 ms (contact 99) (batter_ai.gd:44-45,60-62). Contact time is `click_t + swing_time(type)` (contact.gd:55). READ | PARTLY. Count has `timingMs = elapsed - flightMs` at the tap (Count:1830), i.e. time relative to plate arrival. TL's quantity is the CLICK, 0.200 s (normal) / 0.230 s (power) BEFORE contact. See OWNER DECISION A |
| `swing.aim` (x, y) m on the contact plane | player's disc position at the click (player_input.gd:35); AI: crossing point plus 2-D normal noise 4.5 in (contact 0) to 2.5 in (contact 99) (batter_ai.gd:42-43,58-59). READ | YES. Count `swing.point` is a plate-plane point (Count:1822-1830). READ |
| `batter.bats` | teams.json via Teams. Used for barrel side, spray sign, bat tilt (contact.gd:65,122-124,131-133,149). READ | NO. Count: "The hitter is right-handed" (Count:1611). READ |
| `batter.contact` 0-99 | disc scale 0.85x (0) to 1.15x (99): `DISC_SCALE_MIN/SPAN` (swing.gd:25-26), `disc_radius` (:33-36). READ | NO |
| `batter.power` 0-99 | bat speed -4 to +4 mph: `POWER_MPH_MIN/SPAN` (swing.gd:28-29), `bat_speed_mph` (:44-46). READ | NO |
| `batter.eye` | NOT read by `resolve`; only the AI's swing-or-take decision (batter_ai.gd:26-28,71). READ | NO (not needed by resolve) |
| swing TYPES values | swing.gd:19-22: normal {disc 4.5 in, time 0.200 s, bat 70 mph, attack 9 deg}; power {disc 3.2 in, time 0.230 s, bat 74 mph, attack 13 deg}. Header says every value is "a starting value that J7 tunes" (swing.gd:7-9). READ | NO |
| contact constants | contact.gd:26-42: TIMING_WINDOW 0.060 s; BARREL_REACH 0.10 m; LAUNCH_PER_PHI 1.1; SPRAY_PER_MS 1.6 deg/ms; SPRAY_PER_HALF_PLATE 20 deg; FOUL_TIP 0.95; FOUL_BACK 0.75; REPORT_FOUL_SPRAY 45. Marked "STARTING VALUES, every one tuned in J7". READ | NO. Count's analogs: CONTACT_WINDOWS barrel 24 ms/2.0 in, solid 48/3.6, weak 69/5.1, foul 100/6.4 (Count:439-441) |
| bat length / mass | NOT an input. `_head_on` does `Bat.new()` = reference bat 34 in / 32 oz (contact.gd:120; bat.gd:58-59,62-64). `Bat.make(length, mass)` exists (bat.gd:71) but contact.gd never calls it. READ | NO |
| air density / wind | NOT an input to `resolve` or `in_play_state`. They are arguments only of `Launch.carry_of_state(state, air)` and `Launch.clears_fence(state, air)`, default still (launch.gd:104,144); `Air.conditions(elevation_ft, temp_f, humidity, wind_mph, wind_to_deg, pressure_inhg)` builds one (air.gd:112). The game plays in still standard air (play.gd:11,154 `Air.still()`). READ | NO |
| pitcher handedness | enters only through the pitch (spin, release mirrored) | NO |
| balls/strikes/outs | not read by `resolve` | n/a |

Derived values `resolve` computes from the pitch (so the Count's pitch model must supply them): plate crossing time/position/velocity (contact.gd:87-89), plate speed (`|v|` at plane; used in the bat collision, :71,123), descent angle (pitch_path.gd:163-165, signed, negative = falling), backspin the pitch carries (`Spin.of_pitch`, rpm*eff*cos(tilt), spin.gd:92-96; via pitch_path.gd:170-171). READ.

### 1c. Rest of the chain after contact: `Contact.in_play_state` (contact.gd:145) -> `Launch.launch_state` (launch.gd:59). Inputs: exit mph, launch deg, spray deg, off_y (collision offset), pitch speed, attack angle, descent angle, pitch backspin, bat tilt = `Launch.VBA_LEAGUE` (-32.2 deg, launch.gd:231) mirrored for a lefty (contact.gd:149). Spin constants in spin.gd:39-73 (GRIP 0.40, MU 0.55, REST 0.5, Q 0.2) and `SIDE_AT_RIGHT_ANGLES` 2100 rpm (spin.gd:245), `VBA_AXIS_SHARE` 0.25 (spin.gd:307). Flight constants flight.gd:23-56 (G 9.80665, DRAG_K 0.0064, LIFT_K 0.0029, SPIN_REF 209 rad/s, SPIN_HALF 0.17), fitted to real carries "to an rms of 4.9 m" (flight.gd:27-30). READ.

---------------------------------------------------------------------------------------------------

## 2. PORTABILITY

### 2a. Which files are pure math, which touch the engine

Method: preload graph followed from contact.gd:14-19 and pitch_path.gd:16-22 (READ), then a grep of the whole chain for `FileAccess`, `JSON`, `Node`, `PackedVector2Array`, `RandomNumberGenerator`, `Engine`, `OS`, `SceneTree` (READ, results below). "Code lines" = non-blank, non-comment-only lines (my count, `grep -v '^\s*##\?'`); the files are heavily commented (about 2/3 of lines).

CORE CHAIN, pure, nothing but floats/Vector2/Vector3 (every `static func`, `extends RefCounted`):

| file | total lines | code lines | notes |
|---|---|---|---|
| sim/batting/contact.gd | 165 | 74 | `resolve`, `at_plate`, `meet_offset`, `_head_on`, `_spray`, `in_play_state`, `off_y_for_launch` |
| sim/batting/swing.gd | 50 | 22 | TYPES table + 4 lookups. Needs `Teams.rating` (one-line, 26-line file) |
| sim/pitching/pitch_path.gd | 171 | 83 | an object holding the sample array; uses `assert`, `push_error` (debug only) |
| sim/physics/pitch_trajectory.gd | 57 | 49 | aim solve (10 Newton-style iterations), `crossing`, `sample` |
| sim/physics/arsenal.gd | 69 | 21 | KINDS table, `travel_seconds` |
| sim/physics/flight.gd | 173 | 67 | `step`, `predict` (landing/hang/apex/distance), `_magnus` |
| sim/physics/spin.gd | 341 | 77 | `of_pitch`, `of_contact`, `pitch_axis`, `tilt_by_bat`, `vector_full`, `side_of_contact` |
| sim/physics/bat.gd | 181 | 64 | collision model, `sweet_spot` (a 61-point search, bat.gd:164-174) |
| sim/physics/launch.gd | 231 | 77 | `launch_velocity`, `launch_state`, `carry_of_state`, `clears_fence`, `outcome_origin`; preloads Park (launch.gd:11) only for the fence |
| sim/field.gd | 157 | 60 | plate/zone/release constants, hand signs, fair territory |
| sim/physics/units.gd | 85 | 36 | conversions (the `s_*` string helpers are display only) |
| sim/teams.gd | 26 | 12 | only `rating` and `RATING_MAX` are needed; `load_teams` (teams.gd:16-17) uses `FileAccess` + `JSON` = engine, not needed |
| TOTAL | 1,706 | 642 | READ (counts), INFERRED (sum: 74+22+83+49+21+67+77+64+77+60+36+12 = 642) |

CONDITIONAL, pure but only needed for some outputs:
- sim/physics/park.gd (340 lines, 182 code): `solve(bearing)` ray vs the 13-point `FENCE` polyline (park.gd:59-72, 148-175), `radius_at` (clamps bearing to +-45 deg, returns 100 if no hit, :214-217), `clears` (:203), `FENCE_H` 2.4384 m (:41), `CAP_DEPTH` 0.35 (:55). Needed ONLY for `Launch.clears_fence`/`wall_at`. The same file also holds `PackedVector2Array` polygon tables (`FOUL_WALL`, `DUGOUT_LIPS`, `FIELD`, park.gd:90-120) which are engine types and are used only by `Ball`/`Surface`, not the chain. Portable subset is about 75 lines.
- sim/physics/air.gd (122 lines, 41 code): pure; needed only if park/weather conditions become inputs (air.gd:64-122).

NOT in the chain, and engine-touching or engine-shaped:
- sim/physics/ball.gd (355 / 198 code), bounce.gd (444 / 156), surface.gd (634 / 234): the ground game (bounce, roll, walls, foul wall). surface.gd reads a JSON file with `FileAccess` (surface.gd:306-314) and builds `PackedVector2Array`; ball.gd preloads Surface/Park/Bounce (ball.gd:48-53). contact.gd and pitch_path.gd do not preload any of them (contact.gd:14-19, pitch_path.gd:16-22), so the chain does not need them. READ.
- sim/scatter.gd (13 lines): `RandomNumberGenerator.randfn`; batter_ai.gd and pitcher_ai.gd use `RandomNumberGenerator` (`randf`, `randfn`, `rand_weighted(PackedFloat32Array)`). The decision logic is plain math but its RNG calls are Godot's; a JS port needs an RNG with a normal draw. READ.
- sim/pitching/umpire.gd (35 lines, 15 code): pure ball/strike/HBP rule on the crossing point (umpire.gd:24-35 region); useful as the ball/strike call, needs Field only.
- sim/batting/player_input.gd (43 lines): pure state holder (Vector2 only).

Behavior differences a line-for-line port must handle (INFERRED, from reading the code and the team brief):
1. Vector3 in Godot holds 32-bit floats while GDScript floats are 64-bit (team-brief.md:320 TL-T145, READ). The pitch `samples` (pitch_path.gd:40) and everything stored in a Vector3 are float32-rounded in TL; JS doubles will differ at about 1e-7 relative. Test vectors need tolerances. TL's own tests keep an `F32` helper (tests/f32.gd) for this.
2. `Vector3.normalized()` of a zero vector returns zero in Godot (NaN in three.js); `Spin.pitch_axis`, `vector_for` and `tilt_by_bat` guard some cases by length checks (spin.gd:282-283, 330-334, 312). Port the guards, not just the formulas.
3. `lerp`, `rotated(axis, angle)`, `cross`, `clampf`, `maxf`, `rad_to_deg`, `atan2`, `asin` all have direct JS/three.js equivalents; `Vector3.rotated` = `applyAxisAngle`.
4. The pitch's z axis: TL pitch travels toward +z, -z is center field, x is first-base side (field.gd:8-11). Count's pitch also runs from -depth to 0 in z (Count:1758). Handedness of x in the Count was not verified (see OPEN QUESTIONS).

### 2b. Test material that could become JS test vectors

Finding: TL's unit suites are NOT input->expected-output tables. They are property/invariant checks whose expected values are formulas, published relations (e.g. Statcast bat-tracking 1.23*bat+0.23*pitch within 1.5 mph, contact_cases.gd:46-50) or the case's own inputs (contact_cases.gd header :7-11). READ. Only the committed baseline CSVs are input->output tables, and those are recorded outputs of the code itself (tests/physics/sweeps.gd:3-18 header: "the committed CSV is the point... records what the physics ACTUALLY DOES"), so they prove a faithful port, not correctness. READ.

Baseline CSVs relevant to the chain (tests/physics/baseline/, header + one-axis-at-a-time sweeps; row counts = file lines minus header, and they agree with `_index.csv`; READ):

| CSV | rows | inputs -> outputs | chain stage |
|---|---|---|---|
| launch_velocity.csv | 65 | mph, launch_deg, spray_deg -> vx, vy, vz, speed (mph) | `Launch.launch_velocity` |
| flight.csv | 140 | mph, launch_deg, spray_deg, backspin_rpm, height_ft -> distance_ft, hang_s, apex_ft | `Flight.predict` |
| spin_of_contact.csv | 153 | undercut_in, pitch_mph, exit_mph, attack_deg, descent_deg, spin_in_rpm -> backspin_rpm | `Spin.of_contact` |
| spin_of_pitch.csv | 66 | rpm, tilt, efficiency -> spin_rpm | `Spin.of_pitch` |
| pitch_movement.csv | 83 | mph, rpm, tilt_deg, efficiency -> ride_in, run_in, break_in, travel_s | `PitchTrajectory` + `Flight` (pitch flight vs a spinless ball) |
| pitch_travel.csv | 46 | mph -> travel_s, reaction_ms | `Arsenal.travel_seconds` |
| bat.csv | 111 | length_in, mass_oz, z_in, strength, pitch_mph -> eff_mass_oz, efficiency, omega, exit_mph, sweet_spot_frac, sweet_spot_in | `Bat` |
| wall_at.csv | 61 | bearing -> wall_ft | `Park.radius_at` (fence) |
| SUBTOTAL | 725 | (65+140+153+66+83+46+111+61) | |
| air_density.csv | 65 | elevation/temp/humidity -> density | `Air` (only if conditions become inputs) |
| air_carry.csv | 66 | density, wind -> carry_ft, hang_s | `Air` + `Flight` |

Out of scope for the chain: bounce.csv 128, bounce_glancing.csv 128, ground_roll.csv 37 (ground game). Total of all baselines is 1,240 lines (wc -l, includes headers). READ.

Not covered by any baseline or table: `Contact.resolve` and `PitchPath.make` end to end. Their tests (below) assert invariants only. To get end-to-end input->output vectors someone must run TL's code (Godot) and record them; I did not and may not. Name this as a gap.

Case files for the chain (invariant style; counts below are structural, INFERRED from `grep -c 'out.append(\[' ` and `grep -c '^static func _'`, and each site may loop over several inputs, so true case counts are higher):

| file | lines | what | append-sites / helper funcs |
|---|---|---|---|
| tests/batting/contact_cases.gd | 429 | 11 groups listed in `all()` (contact_cases.gd:66-79): perfect, barrel, spray, offset_y, plane, power, timing, edge, foul_bands, inverse, tilt_mirror. Uses a fixed test batter, all ratings 50 (:83-85), pitches four-seam 94 mph / changeup 85 / curveball 79 (:43-45), tolerances EXIT_TOL 0.001 mph, LAUNCH_TOL 0.0001 deg, PLANE_TOL 1e-9 m (:53-58) | 33 / 13 |
| tests/batting/input_cases.gd | 85 | player-input / ratings cases | 7 / 2 |
| tests/pitching/pitch_cases.gd | 221 | `PitchPath`: release speed, solve at zone corners and center for several kinds and both hands, lefty = mirrored righty at every sample, interpolation vs `Flight.step`, clamps, ground clamp (:34-44, 61-210) | 21 / 9 |
| tests/pitching/umpire_cases.gd | 121 | ball/strike/HBP | 4 / 4 |
| tests/physics/cases.gd | 474 | 8 pure-physics groups (flight, spin, bat, launch shape) with real-world carry references | 37 / 12 |
| tests/physics/ball_cases.gd | 632 | ball in play on the ground game (engine-side, mostly out of scope) | 14 / 37 |
| tests/physics/park_cases.gd | 419 | fence geometry | 5 / 17 |

Suite totals quoted by the team brief (dated 2026-10-15): batting "all 85 passed", physics "all 74 passed", pitching "all 165 passed" (team-brief.md:20). READ, but that row is a snapshot and may be stale.

Statistical bands, not vectors: tests/batting/ai_report.gd (102 lines) prints REPORT lines of computer-batter rates against MLB bands (whiffs, contact), never fails (team-brief.md:20). Could serve as calibration targets for the owner's tuning, not as exact tests.

---------------------------------------------------------------------------------------------------

## 3. OUTPUT TO RESULT

### 3a. What the chain returns at the end

`Contact.resolve` returns one Dictionary (contact.gd:52-82; keys documented :45-50). READ:
- `kind`: "swinging_strike", "foul" or "in_play". A miss = `|dt| > TIMING_WINDOW (60 ms)` or `|d| > reach` (contact.gd:63-64). A struck ball with `|off_y| > 0.95` stays "swinging_strike" with `contact` true (a foul tip = a strike) (:74-75); `|off_y| > 0.75` is "foul" (foul straight back) (:76-78); otherwise "in_play" (:79-81).
- `contact` (bool), `dt_ms` (negative = early), `u` (Vector2, offset in units of the contact reach = disc radius + ball radius 0.037 m, :60), `off_y`.
- `exit_mph` = head-on bat model speed * cos(phi) where phi = asin(u.y) (:67,71). `launch_deg` = attack + 1.1 * phi_deg (:72). `spray_deg` = batter_side * (1.6 * -dt_ms + 20 * x_inside) (:73, 129-133).
- `state` (only when in_play): `Launch.launch_state` = {velocity Vector3 (m/s), spin Vector3 (rad/s), spin_rpm (backspin), side_rpm} plus `contact_at` (ball position at meeting, p + v*dt) (contact.gd:145-152; launch.gd:83-88).
- `t_contact` = `click_t + swing_time` on the pitch clock (contact.gd:55,61).

After that, still pure and portable: `Flight.predict(pos, vel, max_seconds=12, spin, density, wind)` returns {landing Vector3, hang s, apex m, distance m (horizontal from home)} flying in air only until y <= 0.02 m (flight.gd:101-126), and `Launch.carry_of_state` returns just `distance` from it (launch.gd:104-110). `Launch.clears_fence` flies the same ball and returns bool: at the step where horizontal distance >= `wall_at(bearing) - CAP_DEPTH`, is the ball's centre at least one ball radius above the 2.4384 m fence (launch.gd:144-188; Park.clears park.gd:203-204, over_top :179). READ.

Landing point therefore exists without any ground game: `Flight.predict(...)["landing"]`. It is the FIRST air landing; bounce/roll after it is `Ball`/`Bounce`/`Surface` (engine-shaped, not in the chain).

Cautions from reading `clears_fence`/`radius_at` (INFERRED): `radius_at` clamps the bearing to +-45 deg (park.gd:214-217), so a ball sprayed beyond the foul line is compared to the fence at 45 deg; the function is not fair/foul-aware. `Field.fair_territory(p)` (field.gd:135-136) is the fair test and is separate.

### 3b. How Tin League turns that into a play result (hit vs out)

Nothing in contact.gd or launch.gd decides hit vs out, and fair/foul is explicitly not decided there: "FAIR OR FOUL IS NOT DECIDED HERE. An `in_play` result is a ball leaving the bat; J5 flies it (`Ball.step`) and judges it" (contact.gd:11-12). READ. The game loop: `Contact.resolve` -> if "in_play", `Play.make(contact["state"], contact["t_contact"], situation, defense, rng)` (sim/game/match.gd:176-180). READ.

`Play` (sim/play/play.gd, 760 lines) then:
1. Flies the whole batted ball once with `Ball.fly` in still air (play.gd:154; header :11). READ.
2. Rulings in order (play.gd:20-30 header, :392-425): caught; over the fence or a pole = `home_run` (Ball.OVER_FENCE/POLE -> HOME_RUN, :398-399); wall; first landing judged by `Field.beyond_bases`; `foul`; `ground_rule_double`; `fielded`. READ.
3. The out/hit decision is FIELDING: `Read.primary` (read.gd:102-117) finds, per fielder, the earliest ball sample he can reach standing, diving, or at pickup, given his start spot (`Defense.place`, defense.gd:48), his speed rating (top speed 25-30 ft/s, body.gd:19-20), a random reaction time (outfielder normal mean 0.6464 s sd 0.1527; infielder 0.25/0.08, body.gd:45-50,122-125), reach 0.9 m, standing catch height <= 2.4 m, dive 1.5 m (body.gd:55-58), and his running curve (TAU 0.7887 s, body.gd:29). READ. `Read.options` loop is read.gd:72-100.
4. After a fielder fields it: throws (throw.gd 177 lines), runners (runners.gd 469), outs rules (outs.gd 96), then the scorer's rule list, hit value by bases (scorer.gd:1-86; `Regulation.hit_for_bases`). The "hit" label itself is set by the batter's reached base after runners/throws, not by the ball alone. READ for the files and rule order.
Size of that layer: sim/play/*.gd = 2,174 lines (`wc -l`). It is also using Godot types: `RandomNumberGenerator` (body.gd:122, play.gd constructor takes `rng`) and the rules engine (sim/rules/). READ.

The reaction time is random, so the same ball can be a hit or an out (team-brief.md:386 TL-T173 notes ties are common). READ.

### 3c. Can any piece classify a batted ball without fielders?

All of these are facts about what each piece can and cannot say. Whether to use one is the owner's decision.

| piece | what it can classify | fielder-free? | evidence |
|---|---|---|---|
| `Contact.resolve` `kind` | swinging strike / foul back / foul tip / in play | YES. Does NOT say fair or foul by spray | contact.gd:74-81 |
| `BallType.of(launch_deg)` | ground ball < 10 deg, line drive < 25, fly ball <= 50, popup > 50 (Statcast thresholds) | YES, 28-line pure file | sim/play/ball_type.gd:15-28 |
| `Launch.clears_fence` | home run (ball over fence, with ball radius) | YES for the fence; not fair/foul-aware (clamp, above). 13-point park, 2.4384 m wall | launch.gd:144-188; park.gd:59-72,214-217 |
| `Field.fair_territory(p)` on `Flight.predict` landing | fair/foul by landing point (a ball that would be caught in foul ground is a different thing) | YES | field.gd:135-136 |
| `Launch.carry_of_state` / `Flight.predict` | landing distance, hang time, apex | YES. Gives distance, not an outcome; no fielder position, no ground bounce. Hang time is the number a fielder-less rule could use against a fixed "reach" | launch.gd:104-110; flight.gd:121-126 |
| `Read.options`/`primary` | whether any fielder reaches it | NO: needs fielder spots, speed, reaction | read.gd:72-117 |
| docs/oracle/batted_balls_2025.txt | nothing per ball | NO. It is 24 lines of counts and checks only ("counts and figures, no rows", line 1). Totals for the 20,000-ball sample: real OUT 13,564, 1B 4,220, 2B 1,216, 3B 111, HR 889 (line 24); 122,009 kept rows from 182,926 pulled (lines 6-14) | docs/oracle/batted_balls_2025.txt |
| data/oracle/batted_balls_2025.csv (LOCAL, gitignored) | per ball: real outcome (OUT/1B/2B/3B/HR) with launch_speed, launch_angle, spray_deg, bb_type, stand, runners, outs; 20,000 rows. An empirical table P(outcome | exit speed, launch angle, spray) could be built from it, which is what Count's BATTED_BALL_ODDS stands in for | The file exists but is not committed (`.gitignore` line 30 `data/oracle/`). Source is Baseball Savant; MLB's terms of use restrict scripted collection and redistribution (prior research note, E:/dev/defensive-iq/docs/research/data-and-13u-level.md:47-48, READ; whether aggregates are allowed is unsettled there) | TL data/oracle csv header read; tests/play/real_balls.gd:13-16,42 |

Where Tin League compares its sim to real outcomes it does so through the full play (fielders) in tests/play/real_balls.gd (`run.cmd report-play`, 5,000 balls 3 m 9 s, team-brief.md:22), not through a fielder-free classifier. READ. No fielder-free hit/out classifier exists in TL. (Searched: sim/ for `classify`/`outcome` was not exhaustive; I read sim/play file headers, scorer.gd, read.gd, and grepped the callers of the oracle files, which are only tests/play/real_balls.gd and tools/oracle/sample_batted_balls.py.) INFERRED.

---------------------------------------------------------------------------------------------------

## OWNER DECISIONS (inputs the Count does not have; values not chosen here)

A. What the tap means in time: today `timingMs` = tap time minus plate arrival (Count:1830). TL's `resolve` takes a CLICK and adds a swing time (0.200 s normal / 0.230 s power) to get contact time (contact.gd:55). Options include: treat the tap as the contact moment (dt = tapTime - plateTime, swing_time not applied), or keep a click + swing time. Either changes what the player must anticipate.
B. Swing types: one swing, or normal/power with the values in swing.gd:19-22 (disc 4.5/3.2 in, 0.200/0.230 s, 70/74 mph, 9/13 deg attack). And whether power is player-chosen.
C. Batter ratings (contact, power; eye only matters for a computer batter): none exist in the Count. Fixed average (50) like TL's test batter (contact_cases.gd:83-85), or per-level, or per player.
D. Batter handedness: Count is right-handed only (Count:1611); TL supports both with a mirrored spin/tilt (contact.gd:141-152).
E. Pitcher handedness and release point: TL has one MLB-average release (field.gd:33-36); the Count has per-level rubber distance and extension (Count:414-419).
F. Pitch kinds and spin: TL has 7 kinds with rpm/tilt/efficiency (arsenal.gd:41-64); the Count has 3 with a `break` factor. Which kinds, which rpm/tilt/efficiency, and the speed of each at each level (TL's are MLB speeds; Count levels run 60-94.2 mph).
G. Per-level calibration: every TL constant is MLB-tuned (swing/contact "starting values", flight fitted to MLB carries, rms 4.9 m). The Count has four levels (youth/13u/hs/mlb). INFERRED sanity check: a perfect normal swing at rating 50 has bat speed 70.04 mph (swing.gd:44-46) and, by TL's own Statcast relation (contact_cases.gd:46-50), exit near 1.23*70 + 0.23*pitch speed, about 105 mph for an MLB pitch. That is far above any 13U exit speed, so bat speed (and probably bat mass/length) need per-level values or a scale.
H. Bat length/mass: fixed reference 34 in / 32 oz in TL (bat.gd:58-59). Per-level or per-batter bats would need `Bat.make` wired in (bat.gd:71).
I. Air/park: still standard air in TL's game (play.gd:154). Whether the Count uses weather. For home runs: TL's 13-point MLB-style park and 2.4384 m fence (park.gd:41,59-72) vs the Count's per-level `wallFt` (225/300/380/400, Count:414-419).
J. Contact judging: TL judges with a sweet-spot disc radius (4.5 in x 0.85-1.15, plus ball radius 1.46 in) and a 60 ms window (contact.gd:26,60-64; swing.gd:25-26). Count's windows are 24/48/69/100 ms and 2.0/3.6/5.1/6.4 in (Count:439-441). INFERRED: at contact 50 the TL reach is about 4.5 + 1.46 = 5.97 in and the miss window is 60 ms; the Count's foul window is wider (100 ms, 6.4 in). Whether TL's graded outcome comes from `u`/`off_y`/`dt` (continuous) instead of four bands is implied by replacing the odds table, but the quality labels (weak/solid/barrel) have no TL equivalent: TL grades by exit speed and angle.
K. Hit vs out with no fielders (3c): no TL piece does it. Choices that exist: use TL's full `Play` layer with fielders (2,174 lines, RNG, rules engine), write a new rule on top of landing point / hang time / ball type / `clears_fence`, or build an empirical table from the local Savant CSV (licensing question in 3c). The owner has said the odds table is replaced; what replaces the hit/out decision is not settled in anything I read.
L. Foul balls: `resolve` returns "foul" only for off_y > 0.75; spray beyond +-45 deg foul is decided later from where the ball lands (contact.gd:11-12,161-165). The Count needs fair_territory on the landing point or a spray rule.
M. Random draws: TL's reaction and noise use Godot's `randfn`; the Count has `seededRandom`. Needed only if a fielder or AI layer is ported.

## OPEN QUESTIONS (not verified)
1. Frame mapping: TL x is first-base side +, plate back point at origin, FRONT_Z = -0.4318 m (field.gd:8-11,21). I did not verify the Count's x sign for a right-handed batter or whether Count z = 0 corresponds to the plate's front edge (Count:410,1759). Needed before any x-dependent value (spray sign, inside/outside) is ported.
2. Whether TL's chain gives sensible numbers at 13U speeds (60-70 mph pitch, lower bat speed). The pitch solve and flight accept any speed (baseline pitch_movement and pitch_travel sweep from 60 mph and up), but contact constants are untested below MLB. Needs a run, which I did not do.
3. End-to-end input->output vectors for `Contact.resolve` / `PitchPath.make` do not exist as files; generating them needs Godot. `ai_report.gd` REPORT lines and the baseline CSVs are the nearest.
4. Test-case counts per file are structural estimates (append sites), not run counts. The only run counts are the brief's snapshot totals (team-brief.md:20).
5. I did not read the remainder of the team brief (lines 576-852 of 852) because it is trap/rule text; nothing there was needed for this inventory.

## COUNTS (recounted from the lists above)
- Portable core files: 12 (contact, swing, pitch_path, pitch_trajectory, arsenal, flight, spin, bat, launch, field, units, teams); 1,706 total lines, 642 code lines. Conditional: park (340 / 182, about 75 needed) and air (122 / 41).
- Baseline CSVs for the chain: 8 files, 725 rows; plus 2 air files, 131 rows (65+66).
- Claims in this file: roughly 75 marked READ, 12 marked INFERRED (the INFERRED ones are labelled in line).
