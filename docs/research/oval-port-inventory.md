# Tin League hit-oval port inventory (for the Count)

Researcher output, read-only pass, 2026-12-14. Marks: READ = I opened that file:line and saw it; INFERRED = worked out (basis stated).
Paths: Tin = E:/dev/baseball-game-tin (the oval lives here, under scripts/game/). TLsim = E:/dev/tin-league (the sim SHEET-5 ports; it has NO oval). Count = E:/dev/defensive-iq/working/view-mock-astra/index.html.
Every Tin file:line below was printed by line number (`awk 'NR==n'` or a numbered read) before I wrote it. Nothing was run; nothing in the Count folder was opened except `index.html`, `SHEET-5.md`, and a grep of `tl-physics.js`.
Lookups: the task named about 8 starting files; I opened about 25 because the oval's hand-off runs through `oval_gate.gd`, `swing_types.gd`, `batted_ball.gd` and `contact.gd`, none of which the task listed.

THE ONE FACT TO READ FIRST (INFERRED from sections 1-3): the Count already runs a different aim-and-timing gate. SHEET-5 ported TLsim `contact.gd`, a circular "sweet-spot disc" plus a 60 ms timing window (Count index.html:1589-1593; TLsim contact.gd:52-82). The Tin oval is the Tin game's OLDER answer to the same question (aim + timing -> hit/miss, launch, spray, exit speed). Porting the oval means choosing a second contact model, not filling a gap.

---------------------------------------------------------------------------------------------------

## 1. What the oval decides (shape, size, outcomes, hand-off)

### 1a. Shape and size formulas (hit_oval.gd unless noted). READ

| name | value | file:line | what it is |
|---|---|---|---|
| ASPECT | 0.58 | hit_oval.gd:33 | ry = rx * 0.58 ("the bat is a line": wide, short) |
| BARREL_HALF | 0.076 m | hit_oval.gd:47 | half the barrel, ADDED to the hitter's reach |
| TAPER_X | 1.75 | hit_oval.gd:55 | multiplier on rx only (neck); ry untouched |
| CORE_WORST / CORE_BEST | 0.26 / 0.52 | hit_oval.gd:57-58 | core as a fraction of the outer ring, across contact 0..1 |
| TIMING_RADIUS | 0.1685 m | hit_oval.gd:195 | fixed reference radius for the timing slide |
| TIMING_FULL | 0.030 s | hit_oval.gd:206 | slide of one TIMING_RADIUS per 30 ms |
| TIP_OFF_Y | 0.90 | oval_gate.gd:14 | `|off.y|` at or above this = foul tip |

`size_from(reach, sweet, contact)` (hit_oval.gd:109-120):
- rx = max(0.02, reach + BARREL_HALF) (:110); ry = rx * ASPECT (:111).
- f = lerp(CORE_WORST, CORE_BEST, clamp(contact, 0, 1)) (:112); core_rx = min(rx*f, rx*0.8) (:116); then core_rx = min(core_rx + sweet*0.15, rx*0.8) (:119); core_ry = core_rx * ASPECT (:120).

Inputs and ranges (READ):
- `reach` = `hitter.contact_reach()` = lerp(0.070, 0.115 m, vision) with vision 0..1 (hitter.gd:94-95, 138-139). Reached through `SwingTypes.size_oval` = `hitter.contact_reach() * window(t)` (swing_types.gd:90-91).
- `sweet` = `hitter.sweet_half()` = lerp(0.06, 0.16, contact) with contact 0..1 (hitter.gd:101-102, 143-144).
- `contact` 0..1 (hitter.gd:50). Ratings are 0..1 about 0.5 (hitter.gd:43).
- Swing type scales reach: WINDOW = CONTACT 1.12, NORMAL 1.00, POWER 0.88 (swing_types.gd:64; Statcast whiff reasoning in the comment :54-63).
- Swing type also tilts the oval: TILT = CONTACT -4, NORMAL 0, POWER +4 deg (swing_types.gd:38), and `tilt` rotates `read()` itself, not just the drawing (hit_oval.gd:69-78, 142).

Worked sizes, NORMAL swing, no tilt (INFERRED, arithmetic on the constants above):

| vision | rx | ry | taper edge (1.75 rx) |
|---|---|---|---|
| 0 | 0.146 m = 5.75 in | 0.085 m = 3.3 in | 10.1 in |
| 1 | 0.191 m = 7.5 in | 0.111 m = 4.4 in | 13.2 in |

Core at contact 0.5 (f = 0.39, sweet = 0.11): core_rx = 0.39*rx + 0.0165 m -> vision 0: 0.0735 m (2.9 in); vision 1: 0.091 m (3.6 in); core_ry = 0.58 * that (INFERRED). The in-code comments say "5.8-7.5 in" (at_bat_coverage.gd:188) and "rx 7.7, ry 4.4, TAPER_X carries it to 13.2" (aim_modes.gd:343-344), which agree with my vision-1 row to rounding.

Unit quirk to check (INFERRED): `sweet_half()` is documented as a "fraction of the bat" (hitter.gd:142) but `size_from` adds `sweet*0.15` to a length in meters (hit_oval.gd:107-108, 119), so it adds at most 0.024 m. Not wrong, just a unit mix a port should keep or fix on purpose.

### 1b. What a tap inside / in the taper / outside produces: `read(ball)` (hit_oval.gd:140-166). READ

`rel` = (ball - centre) rotated by -tilt (:142). Then:
- dx = rel.x/rx, dy = rel.y/ry, d = sqrt(dx^2+dy^2) (:143-145); `off` = (dx, dy) (:159).
- Taper distance td = sqrt((rel.x/(rx*1.75))^2 + dy^2) (:149-150).
- `hit` = td <= 1.0 (:158). `on_barrel` = d <= 1.0 (:162). `quality` = clamp(1-d, 0, 1) (:164). `sweet` = ball inside the core ellipse (:165).
- `taper` = 0 on the barrel; if d > 1, clamp((td - 1/1.75) / (1 - 1/1.75), 0, 1), so 0 at the barrel's edge rising to 1 at the far end of the neck (:154-156).

| where the ball is | hit | what it costs / does | where (READ) |
|---|---|---|---|
| core (`sweet` true) | yes | full quality; the only place SOLID survives | oval_gate.gd:62-64 |
| barrel, outside core (d <= 1, not sweet) | yes | a SOLID timing tier is demoted to WEAK; `quality` multiplied into the outcome quality | oval_gate.gd:62-65 |
| taper (d > 1, td <= 1) | yes | exit speed lerps toward EV_FLOOR 55 mph by `taper`; direction is NOT changed | hit_oval.gd:151-153; batted_ball.gd:562; EV_FLOOR :103 |
| outside (td > 1) | no | MISS carrying the read | oval_gate.gd:41-50 |
| `|off.y|` >= 0.90 on a hit | yes | foul tip, a strike; no batted ball. Called ONLY by the exhibition session, not by batting practice | oval_gate.gd:14,19-20; exhibition/session.gd:1039-1043 (the only caller of `is_tip`, grep) |

Taper is horizontal only by design: a bat missed along its length still touches it, missed vertically it does not (hit_oval.gd:49-55). Because ry*0.58 is small, "outside" is mostly a vertical failure (INFERRED from the shape).

### 1c. Timing moves the oval (hit_oval.gd:228-231). READ
`slide(delta_s)`: shift = clamp(delta_s/0.030, -3, 3) * 0.1685 m (:229); centre moves by (cos tilt, sin tilt) * shift, i.e. along the bat's tilted axis, not world x (:230, comment :216-227). So 30 ms off = one reference radius (16.9 cm, 6.6 in) of slide; the cap is 3 radii = 90 ms (INFERRED arithmetic). Late (positive delta) slides toward the outside (batted_ball.gd:705-707; hit_oval.gd:174-176). The gate slides the oval, reads, then restores the centre (oval_gate.gd:36-39) and does NOT clamp after the slide (comment :30-35).
Possibly stale comment (INFERRED): hit_oval.gd:226-227 quotes "the same 4.4 in of slide"; the live constants give 6.6 in per 30 ms (0.1685 m), so that figure does not match them.

### 1d. How the read reaches launch / spray / exit speed. READ
Chain: `Contact.resolve` grades timing (tier) -> `_gate_by_oval` places and slides the oval and calls `OvalGate.gate` -> `BattedBall.place(outcome)` (at_bat_contact.gd:513-524, :192; batted_ball.gd:669-782).
`BattedBall.place` returns null if the tier is not SOLID/WEAK/FOUL (:670-672) and logs an error if the outcome has no `"oval"` (:698-701).
- LAUNCH: `launch_for(off.y, attack_deg, vba_miss)` = clamp(28 deg/in * offset_in - 6 + 0.6*attack_deg + 0.6*vba_miss, -65, 75) (batted_ball.gd:431-444, 983-984, 1073), with offset_in = off.y * (BAT_R 0.033 + BALL_R 0.037 m) * 39.37 = off.y * 2.76 in (scripts/game/bat.gd:40-41; INFERRED arithmetic), so off.y = +-1 moves launch by about +-77 deg before the -6 and the attack terms. The comment at :364-367 says this is exactly asin(off.y) in the collision model.
- EXIT SPEED: `exit_mph(off, power, contact, taper, contact_x, attack_deg, pitch_mph)` (batted_ball.gd:487-562): `off.x` only costs energy, `square = 1 - |off.x|*0.35` (:99, 501); `off.y` enters through `plane_match` against the attack angle (:393-397, 542); ceiling = 106 + (power-0.5)*22 (:111, 143) + pitch speed share + inside/outside bonus (:447-449, 508-521); result lerped to the 55 mph floor by `taper` (:562).
- SPRAY: NOT from `off.x`. `bat_angle(delta, type, contact_x)` = timing spray + location spray (batted_ball.gd:256-286, 703-717): timing spray is linear to +-45 deg at the swing type's contact window (:230-233, 225); location adds 22 deg per plate half-width (:253). The note at :703-717 says using `off.x` for spray was a sign error that sprayed every ball backwards.
- So the oval hands over (off.x, off.y, taper, sweet, quality) and the timing delta; spray ignores the oval's x entirely. READ (the lines above), INFERRED (the one-line summary).

### 1e. What sets the oval's centre (the aim). READ
- Manual/Assist: the player's tap, clamped to the zone (`_move_oval`, at_bat_coverage.gd:195-218); frozen once the swing commits (`_oval_movable`, :160-161).
- Auto: `barrel_target(assisted(pitch, vision, plane))`, a point UNDER the ball's projected crossing by SWING_AIM_UNDER {ground 0.13, line 0.28, fly 0.44} * exec_share(contact) * ry (aim_modes.gd:139, 197-201, 184-185; EXEC 0.70..1.0 at :179-180). Default intent is HIT_LINE (at_bat.gd:167).
- Final clamp before judging: `clamp_to_reach` pins the centre to the plate width and zone height with margin r = 0.0 (aim_modes.gd:356-375, r at :372); the oval's SIZE is not clamped, so contact out of the zone comes from rx and the taper (aim_modes.gd:343-347).

---------------------------------------------------------------------------------------------------

## 2. Dependencies, and what the Count has or lacks

### 2a. The two routes, and which is the default. READ
Resolution branch order in `_resolve_outcome` (at_bat_contact.gd:482-525):
1. `_hit_mode == SEGMENT`: "THE BAT DECIDES, AND NOTHING ELSE DOES. No oval, no timing window" (:491-495).
2. `_geom` true: geometric collision model (:496-501).
3. `elif true:` the oval route: `Contact.resolve` then `_gate_by_oval` (:502-524).
Defaults: `_hit_mode` starts at `HitMode.ARCADE` (at_bat.gd:924), `_geom` starts false (at_bat.gd:588); so the oval route (called "arcade" in the code, HIT_MODE_NAME "arcade: timing", at_bat.gd:907) is the default. The owner chose "one model and it is the oval" on 2026-09-04 (at_bat.gd:908-913) and "arcade is the only mode we ship" on 2026-09-01 (at_bat_contact.gd:440-443).
How the other routes are reached: `geom=1` command-line arg sets `_geom` (at_bat.gd:1429-1430); `seg=1` sets SEGMENT (at_bat.gd:1487-1488); and the main menu's `chose_segment` button also sets SEGMENT (at_bat.gd:2311-2320). That last one contradicts the comment at at_bat.gd:914-916 ("Nothing sets this any more: no hit= argument, no HUD button, no key") - the menu button does. INFERRED reading: the segment route is live from the menu; I did not trace `_resolve_segment` (at_bat_contact.gd:908).
The exhibition (the Tin game's second mode) always uses the oval: `Contact.resolve` then `OvalGate.gate` (exhibition/session.gd:1031-1037); it shares the same `OvalGate` and `SwingTypes.size_oval` (oval_gate.gd:2-7; swing_types.gd:88-91). READ.

### 2b. Dependency table

| dependency | what the oval needs | Tin file:line (READ) | Count today | Count mark |
|---|---|---|---|---|
| vision rating 0..1 | oval width via contact_reach 0.070-0.115 m; Auto's read time lerp(0.55, 0.88) of flight | hitter.gd:94-95,138; aim_modes.gd:289,305-306 | none. Count batter is `{bats:"R", contact:50, power:50}` | index.html:456 READ |
| contact rating 0..1 | core fraction 0.26-0.52; sweet 0.06-0.16; exec share 0.70-1.0; plane falloff 68-112 deg; adapt 0.4-1.2 | hit_oval.gd:57-58; hitter.gd:101-102; aim_modes.gd:179-180; batted_ball.gd:340-341,1102-1103 | has contact 50, but used only as TLsim's disc scale (0.85x..1.15x) | index.html:456; TLsim swing.gd:24-26,33-35 READ |
| power rating 0..1 | exit ceiling 106 +- 11 mph | batted_ball.gd:111,143 | has power 50, used as TLsim bat speed -4..+4 mph | index.html:456; swing.gd:27-29 READ |
| eye | NOT used by the player's swing (AI decision only) | hitter.gd:38-41 | none | READ |
| swing type (contact/normal/power) | window 1.12/1.00/0.88, tilt -4/0/+4, speed 0.8/1/1.2, trade -0.15/0/+0.15 | swing_types.gd:18,38,52,64,70 | one swing (TLsim NORMAL, with the level's bat mph) | SHEET-5.md:41; index.html:1561-1566 READ |
| swing-plane tilt / attack | rotates the oval and its slide; `attack_for` = swing_tilt + type tilt - 4*zone_y*adapt - 3*(x/halfplate)*adapt, clamped -6..24 +- head | at_bat_coverage.gd:303-322,334-337; batted_ball.gd:990-991,1004,1021,1117-1127 | none. TLsim has a fixed attack angle per type (9 deg normal) | swing.gd:20 READ |
| handedness | `tilt_sign(bats_right)`; the game is right-handed only | hit_oval.gd:254-255; hitter.gd:55 | right-handed only | SHEET-5.md:41 READ |
| bat tilt (vertical bat angle) | `vba_for`: -32.2 deg league, per hitter, clamped -42..-23 | hitter.gd:78; batted_ball.gd:1040,1035-1036,1090-1097 | TLsim has `Launch.VBA_LEAGUE` -32.2 | tin-physics-port-inventory.md:53 READ |
| aim modes | MANUAL / ASSIST / AUTO (default AUTO); ghost ring; HIT_GROUND/LINE/FLY | aim_modes.gd:47,131; at_bat.gd:877 | none. The tap IS the aim; no ghost, no assist, no auto, no intent | index.html:1889-1899 READ; grep "ghost\|assist\|vision" found none (index.html) |
| plane | oval drawn and judged at the plate's FRONT edge / zone plane, `_plate_front_z = Pitch.zone_plane_z()`; ball read at flight progress 1.0 | hit_oval.gd:23-25; at_bat.gd:102; at_bat_coverage.gd:562-564 | tap judged on the plate-plane at Count z = 0, which is TLsim's FRONT_Z (-17 in) | index.html:1555-1559, 1894-1896 READ |
| timing, step 1 (tier) | `Contact.resolve`: delta = release_t + secs - meet_t; SOLID <= 20 ms, WEAK <= 50, FOUL <= 90 (each / type speed, * (1 - 0.30*|x|/halfplate)); `meet_t` is when the ball reaches the barrel | contact.gd:73-75,88,128-174; at_bat_contact.gd:512 | TLsim: one window, 60 ms, with the tap as the contact moment | contact.gd:26 (TLsim); index.html:454 READ |
| timing, step 2 (slide) | oval slides 0.1685 m per 30 ms | hit_oval.gd:228-231 | TLsim: timing enters the offset as dt * velocity of the ball, with the attack angle's cancellation | TLsim contact.gd:92-106 READ |
| timing, step 3 (spray) | 0.9 deg/ms linear to 45 deg at the type's contact window, plus 22 deg per plate half-width | batted_ball.gd:225-233,253 | TLsim: 1.6 deg/ms, 20 deg per half-plate | TLsim contact.gd:35-36,127-133 READ |
| pitch descent / location terms | `_location_terms` feeds zone_y, contact_x, descent, tilt, swing type | at_bat_coverage.gd:117,580-586 | TLsim reads descent from the pitch path directly | TLsim contact.gd:148-149 READ |

Notes on the table (INFERRED): the Count has no per-hitter rating other than a fixed contact 50 / power 50, so the oval's vision/contact scaling would collapse to constants (rx 0.168 m, i.e. 6.6 in, at vision 0.5 and NORMAL) unless the owner adds hitter ratings. That value is INFERRED from lerp(0.070, 0.115, 0.5) = 0.0925 + 0.076 = 0.1685, which is also `TIMING_RADIUS`'s value (hit_oval.gd:195, "an average hitter's radius", :194).

---------------------------------------------------------------------------------------------------

## 3. Port surface

Line counts are the function's own lines as printed (comments included unless stated). "Pure" = no Godot types in the body. SHEET-5 pieces are TLsim files named in SHEET-5.md:34 (`swing`, `contact`, `bat`, `launch`, `flight`).

### 3a. The oval itself
| piece | file:line | lines | pure? | connects to / overlaps (SHEET-5) |
|---|---|---|---|---|
| 7 constants (ASPECT, BARREL_HALF, TAPER_X, CORE_WORST/BEST, TIMING_RADIUS, TIMING_FULL) | hit_oval.gd:33,47,55,57-58,195,206 | 7 | yes | none direct; replaces the disc radius `Swing.disc_radius` (swing.gd:33-35) as the aim tolerance |
| `size_from` | hit_oval.gd:109-120 | 12 | yes | overlaps `Swing.disc_radius` (4.5 in * 0.85..1.15, circular) |
| `read` | hit_oval.gd:140-166 | 27 | yes | overlaps the hit test and `u` in `Contact.resolve` (`d.length() > reach`, `u = d/reach`, contact.gd:59-64) |
| `slide` | hit_oval.gd:228-231 | 4 | yes | overlaps `meet_offset` timing term (contact.gd:102-106) |
| `zone_y`, `tilt_sign` | hit_oval.gd:236-239, 254-255 | 4 + 2 | yes | none |
| ellipse/glow drawing | hit_oval.gd:258-337 | 80 | no (Godot ImmediateMesh) | Count draws a 2D canvas overlay; its `drawSweetSpot` (index.html:1773-1781) draws a short tilted bar at the tap, not a hit zone |
| `gate` + `is_tip` | oval_gate.gd:19-20, 27-71 | 2 + 45 (about 20 code) | yes | overlaps `Contact.resolve`'s kind decision (contact.gd:63-82) |
| `_gate_by_oval` (live part only: place, read, merge location terms) | at_bat_coverage.gd:60-118 | 59 (the `_demo` branches :67-77 are test harness) | engine-coupled to `ab` | feeds `BattedBall.place`; replaces TLsim `resolve`'s middle |

### 3b. Dependencies the oval pulls in
| piece | file:line | lines | pure? | note |
|---|---|---|---|---|
| `contact_reach`, `sweet_half` + 4 constants | hitter.gd:94-95,101-102,138-139,143-144 | 8 | yes | needs a hitter object with vision and contact; Count has none |
| `SwingTypes.WINDOW/TILT/TRADE`, `window`, `tilt_deg`, `size_oval`, `trade_ratings` | swing_types.gd:38,64,70,81-91,94-96 | about 20 | yes | overlaps TLsim `Swing.TYPES` (swing.gd:19-22): two different swing-type tables |
| `AimModes.clamp_to_reach` | aim_modes.gd:356-375 | 20 (4 code) | yes | none in Count; the Count instead rejects taps beyond a margin (SWING_MARGIN_ZONE_WIDTH 0.5, index.html:401,1897-1898) |
| `AimModes.barrel_target`, `exec_share`, `SWING_AIM_UNDER`, `EXEC_*` | aim_modes.gd:139,179-185,197-201 | about 12 | yes | only for Auto/aim help; no Count counterpart |
| `AimModes.assisted`, `read_progress`, READ_* | aim_modes.gd:241-291,305-309 | about 55 | needs a pitch path with `PitchTrajectory.crossing` / spin-free refly | would need TLsim `pitch_trajectory` (a SHEET-5 port) and a no-spin refly the port may not expose (not checked) |
| `ghost_at`, `aimed` | aim_modes.gd:73-77,86-96 | 17 | needs `fly_no_spin` | Count has no ghost ring |
| `_effective_tilt`, `_apply_tilt`, `attack_for`, `vba_for` | at_bat_coverage.gd:303-322,334-337; batted_ball.gd:1090-1097,1117-1127 + consts 990-1040,1102-1103 | about 60 | yes | overlaps TLsim fixed `attack_deg` (swing.gd:20) |
| `_move_oval` (zone clamp of the centre) | at_bat_coverage.gd:195-218 | 24 | engine-coupled | the Count's tap is the aim directly (index.html:1896-1899) |

### 3c. The hand-off consumers (the oval's read is only useful through these)
| piece | file:line | lines | pure? | connects to / overlaps (SHEET-5) |
|---|---|---|---|---|
| `BattedBall.place` | batted_ball.gd:669-782 | 114 | yes | replaces TLsim `Contact.resolve`'s exit/launch/spray block (contact.gd:63-82) and then calls `launch_state` |
| `exit_mph` + its constants | batted_ball.gd:487-562, 99,103,111,143,147,447-449 | 76 + about 8 | yes | overlaps TLsim `_head_on` + `Bat.exit_speed` (contact.gd:119-124), which computes exit speed from a collision, not a curve |
| `launch_for`, `plane_match`, `centre_line_deg` | batted_ball.gd:438-444, 393-397, 374-375 + consts 340-341,353,359,431-435 | 7 + 5 + 2 | yes | overlaps TLsim `launch = attack + 1.1*phi` (contact.gd:72) |
| `bat_angle`, `timing_spray`, `location_spray` | batted_ball.gd:230-233, 256-286, (location_spray follows 287) | 4 + 31 + about 3 | yes | overlaps TLsim `_spray` (contact.gd:129-133) |
| `Contact.resolve` (Tin game's) with its windows | contact.gd:73-75,88,97-99,109-110,128-188 | about 70 | yes | overlaps TLsim `Contact.resolve` timing window 60 ms (contact.gd:26,63) |
| `launch_state`, `_carry_of_state` | batted_ball.gd:606-650, 651-668 | 45 + 18 | yes | ALREADY in SHEET-5: TLsim `launch.gd:3` says `launch_state` was borrowed from baseball-game `batted_ball.gd`; same signature (launch.gd:59-60 vs batted_ball.gd:606-607). I did not diff the bodies, so "same code" is INFERRED |

Total pure math if everything above were ported (INFERRED, sum of the lines above, rounded): about 7+12+27+4+6+45+8+20+20+12+55+17+60+114+84+14+38+70 = about 613 lines of source with comments, which is the same order as the 642 code lines already ported for the TLsim chain (tin-physics-port-inventory.md:79). The oval proper (3a, without drawing and `_gate_by_oval`) is about 100 lines.

### 3d. Where the oval and SHEET-5's `contact.gd` disagree (questions for the owner, not resolved)
Both are READ unless marked INFERRED.
1. Two timing graders. Tin: tier windows SOLID 20 / WEAK 50 / FOUL 90 ms, scaled by swing type and plate position (contact.gd:73-75, 88-99, 169-174), PLUS a slide of 0.1685 m per 30 ms (hit_oval.gd:229), PLUS spray 0.9 deg/ms (batted_ball.gd:230-233). TLsim: one 60 ms window, `dt` folded into the offset (contact.gd:26, 63, 102-106) and spray 1.6 deg/ms (contact.gd:35). The Count uses the TLsim one (index.html:454, 1591).
2. Two aim tolerances. Tin: ellipse rx 5.75-7.5 in, ry 0.58 of it, taper to 1.75x horizontally (hit_oval.gd:33,47,55,109-111). TLsim: a circle of radius 4.5 in * (0.85..1.15) + ball radius 1.45 in (swing.gd:20,24-26,33-35; contact.gd:59). Horizontally the oval's barrel edge is 5.75-7.5 in against the disc's 4.5*0.85+1.45 = 5.3 to 4.5*1.15+1.45 = 6.6 in (about 1.1x), its taper edge is 10.1-13.2 in (about 2x), and vertically the oval is SHORTER (3.3-4.4 in against the disc's 5.3-6.6 in). So the oval is wider and flatter, the disc rounder (INFERRED arithmetic from the constants; not measured).
3. Two launch models. Tin: 28 deg per inch of offset, -6 at center (batted_ball.gd:431-433). TLsim: `attack + 1.1 * asin(u.y)` in degrees (contact.gd:32,67,72). They give different launch for the same offset (INFERRED from the two formulas; not run).
4. Two exit-speed models. Tin: a power/pitch-speed curve with an energy floor 55 mph and a taper (batted_ball.gd:487-562). TLsim: a rigid-body collision, `Bat.exit_speed(...) * cos(phi)` (contact.gd:71, 119-124). SHEET-5 asks for "the collision offset" and "exit speed from the collision and the bat" (SHEET-5.md:38-40), which is the TLsim one.
5. Spray: Tin deliberately does not use `off.x` for spray (batted_ball.gd:703-717); TLsim has no `u.x` term in spray either (contact.gd:129-133) but spends `u.x` on exit speed (contact.gd:71). Same idea, different constants (22 vs 20 deg per half-plate; 0.9 vs 1.6 deg/ms).
6. Foul tip and foul back: Tin foul tip at |off.y| >= 0.90, only in the exhibition (oval_gate.gd:14; session.gd:1039). TLsim foul tip above 0.95, foul back above 0.75 (contact.gd:39-40, 74-78), and the Count already uses its foul-tip result (index.html:1676-1678).
7. Frame of the tap: SHEET-5 says the tap is the contact moment and NOT to add the 0.200 s swing time (SHEET-5.md:37-38); Tin's `delta` is `release_t + secs - meet_t` (contact.gd:149-150), i.e. it does add a swing duration (0.15 s fallback, :65, or a per-hitter value passed in). Different conventions for what "the tap time" means (INFERRED from the two lines).
8. Which plane: both put the judge plane at the plate's front edge (hit_oval.gd:23-25; TLsim `Field.FRONT_Z`, contact.gd:88), matching the Count (index.html:1555-1559). No disagreement, listed so nobody rechecks it.

---------------------------------------------------------------------------------------------------

## OPEN QUESTIONS for the owner (none resolved here)
1. Which contact model is the Count's: TLsim's disc (already running, SHEET-5) or the Tin oval? They cannot both grade timing and aim (3d items 1-4). If the oval is wanted, is it a replacement for `Contact.resolve`'s hit test only (keep TLsim's collision for exit speed), or the whole Tin chain (`BattedBall.place` and its curves)?
2. Does the Count get hitter ratings (vision, contact, power per player)? Without them the oval collapses to one fixed size (about 6.6 in rx at an average hitter, INFERRED section 2b).
3. Aim modes: should the Count have Manual/Assist/Auto and a ghost ring, or is the plain tap the only aim? (Tin's default is AUTO, at_bat.gd:877; the Count has only the tap.)
4. Swing-plane tilt: the oval tilts with the swing plane (hit_oval.gd:69-78). TLsim has one fixed attack angle per type (swing.gd:20). Should the Count add a plane choice?
5. Is the segment route (bat decides) wanted at all? It is reachable from the Tin main menu even though a comment says it is not (at_bat.gd:914-916 vs :2311-2320); I did not read `_resolve_segment`.
6. The Tin oval's tests and tuning are against Tin's own batted-ball model (at_bat_selftest.gd, tests/physics). If the oval is paired with TLsim's collision instead, its measured contact rates (about 80-85% in zone, aim_modes.gd:332-350) no longer hold. Not measured here.
7. Not checked: whether TLsim `launch.gd` and Tin `batted_ball.gd` `launch_state` bodies are identical today (launch.gd:3 says borrowed at commit c54c57a from E:\dev\baseball-game, a third checkout from `baseball-game-tin`). A diff would settle whether the downstream is really shared.
