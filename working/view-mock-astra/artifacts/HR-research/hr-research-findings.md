# HR research: why no batted ball reaches a wall (bb-1489)

Written 2026-12-14. File is `hr-research-findings.md` (not `findings.md`): the engine refuses a subagent .md named findings*.
Marks: READ = I opened the file:line / URL. MEASURED = I ran the page's own code in node. INFERRED = I worked it out (basis stated).
Page = `E:/dev/defensive-iq/working/view-mock-astra/index.html` (7326 lines when read; other agent is editing; the node runs hashed it as sha1 2c5a5847dd). TL-sim = `E:/dev/tin-league` HEAD 0b64936 (the repo the page's `sim/physics/*.gd` cites point to). Tin game = `E:/dev/baseball-game-tin` HEAD 1841a2a (`scripts/game/*.gd`, the older game; the page's SHEET-10 oval cites it). Both read only with `git show` / `git grep` on HEAD.

NOTE ON SOURCES: the brief named only baseball-game-tin. The page's physics cites (`sim/physics/flight.gd:27-31`, `bat.gd`, `spin.gd`, `contact.gd`) do NOT exist in baseball-game-tin HEAD (it has `scripts/game/flight.gd` etc., `git ls-tree`), they are in `E:/dev/tin-league`. I read that repo the same way (git show on HEAD, no worktree file opened). Tell me if that was out of bounds.

## Summary (the numbers that matter)
1. MEASURED: best carry per level with the page's own chain (NORMAL swing, best barrel point and undercut) vs its wall: Youth 165 ft / 225 (74%), 13U 253 / 300 (84%), HS 330 / 380 (87%), MLB 377 / 400 (94%). Matches the builder's 378 ft.
2. MEASURED: the flight model is NOT short. Count's integrator at 103 mph, 27 deg, 2000 rpm backspin = 396 ft (28 deg: 398 ft); Nathan's published case is 400 ft (THT 2016). TL's own doc says 401 ft. Distance rises about 4.5-5 ft per mph of exit speed (Nathan: "about five feet for each one mph").
3. MEASURED: what is short is exit speed. MLB best-carry contact leaves at 100.1 mph, 31.5 deg; a 400-ft wall with the 3.0 m fence needs the ball to land about 410 ft (INFERRED: a 407 ft landing is only 2.59 m high at the wall). With the page spin that takes about 108 mph at 30 deg (hr_need.mjs: bat 76 mph gives EV 108.1, 410 ft; 105 mph gives 402 ft but only 0.80 m high at the wall); with Nathan-like 2000 rpm backspin, 105 mph clears. The inputs behind the 100 mph: bat speed 70 mph (MLB average 71.5, fast swing >= 75) and a cos(phi) penalty of 6.8 mph (106.9 head-on -> 100.1 at the launch angle that carries farthest).
4. MEASURED, one input at a time (MLB, other inputs the page's): removing cos(phi) alone -> 413 ft and clears; bat speed 70 -> 76 mph -> 410 ft and clears; Tin-league POWER swing + power rating 99 -> 429 ft; forced 2000 rpm backspin -> only 388 ft (+8); DRAG_K x0.9 -> 398 ft, x0.8 -> 418 ft.
5. MEASURED (Q4): swing type is a real lever. MLB NORMAL 377 ft; TL-sim POWER (74 mph, attack 13) 407 ft landing but 2.59 m at the wall (still short of the 3.04 m needed); POWER + rating 99 -> 429 ft, clears; Tin game POWER (x1.2 bat speed) -> 462 ft, clears at MLB, HS (412 ft), 13U (324 ft); Youth reaches 220 ft vs a 225 ft wall (not clear).

## Q1. The batted ball in the Count, input by input

### Chain (all in `<script id="tl-physics">`, index.html:392-1633)
| Step | Formula / value | file:line | TL cite | mark |
|---|---|---|---|---|
| Pitch speed in | `Contact._head_on(type,batter,u_x, pitch.plate_speed())`; plate speed is what the pitch has at the front plane, NOT release speed: release 94.2 -> 85.5 mph MLB, 81.5 -> 74.1 HS, 65 -> 59.5, 60 -> 55.1 | index.html:1525-1526, 1563-1569, 1136-1138 | contact.gd:71, 119-124 | READ + MEASURED (hr_sim.mjs) |
| Release speed per level | Youth 60, 13U 65, HS 81.5, MLB 94.2 mph | index.html:4865-4872 | Count's own | READ |
| Bat speed (sweet spot) | `Swing.bat_speed_mph = TYPES[type].bat_mph - 4 + 8*power/99`; BATTER power 50 -> +0.04 mph | index.html:1184-1187, 4891 | swing.gd:44-45 (tin-league) | READ |
| Bat speed per level | Youth 46, 13U 54, HS 65, MLB 70 (TL NORMAL). Level value copied into a `normal-<label>` swing type; "midpoint of Blast Motion's range" (11-12: 40-52, 13-14: 46-62, HS varsity 60-70) | index.html:4856-4860, 4865-4872, 6583-6588 | swing.gd:20 | READ (Blast page itself NOT re-read: Cloudflare-blocked) |
| Bat | Youth 30 in / 20 oz, HS 33 in / 30 oz; 13U and MLB = TL reference bat 34 in (0.864 m) / 32 oz (0.907 kg) | index.html:4865-4872, 6589-6592, 607-608 | bat.gd:58-59 | READ |
| Collision | `exit = e_a*v_pitch + (1+e_a)*v_bat`, `e_a=(BBCOR - q)/(1+q)`, `q = M_BALL/effective_mass(z)`; BBCOR_WOOD 0.50, M_BALL 0.145, CM_FRAC 0.62 | index.html:560-563, 572-580, 599-604 | bat.gd:41-50, Nathan's formula bat.gd:155-159 | READ |
| Implied efficiency | MLB head-on 106.9 mph with bat 70 / pitch 85.5 -> e_a = 0.237 (Nathan's typical q = 0.2 gives 101.1) | arithmetic on measured values | spin.gd:70 Q=0.2 | INFERRED |
| Glancing-hit penalty | `exit_mph = head_on * cos(phi)`, `phi = asin(u.y)`; launch = attack + 1.1*phi. TL's comment: "a deliberately simple model, pessimistic at large angles ... J7 may tune it" | index.html:1522-1527 | contact.gd:69-72 (tin-league) | READ |
| Neck taper | exit falls toward 55 mph by oval taper; never raises | index.html:1472-1474, 1556-1558 | batted_ball.gd:100-103 (Tin game) | READ |
| Attack angle | NORMAL 9 deg, POWER 13 deg | index.html:1174-1175, 1188 | swing.gd:20-21 | READ |
| Launch spin | `Spin.of_contact`: GRIP 0.40, MU 0.55, REST 0.5, Q 0.2; incoming pitch backspin (four-seam 2300 rpm x 0.97 x cos25) reverses and subtracts. Result at the best-carry contact: MLB 908 rpm, HS 689, 13U 458, Youth 239 | index.html:823-885; numbers MEASURED | spin.gd:39-70 | READ + MEASURED |
| Flight | `a = -g - DRAG_K*rho*v^2 * v_hat + Magnus`; DRAG_K 0.0064; LIFT_K 0.0029 at SPIN_REF 209 rad/s (2000 rpm); SPIN_HALF 0.17; STEP 1/120; ground y 0.02 | index.html:735-820 (740, 742, 744, 746, 747, 748) | flight.gd:23-56. "FITTED to real carries to an rms of 4.9 m" (flight.gd:27-31) | READ |
| Air | still, density 1.0 (sea-level standard, TL RHO_STANDARD 1.225), no wind, no park elevation | index.html:1193-1198 | air.gd:48 | READ |
| Contact height | ball starts at 0.765 m at the plate | MEASURED (`contact_at.y`, hr_need.mjs) | | MEASURED |
| Fence test | ball's lowest point (centre - 0.037 m) >= `fenceH` where it crosses radius `wallFt`; fence is a circle of radius wallFt about the plate's back point, 3.0 m high; CAP_DEPTH is not read by the play | index.html:2001, 2019-2029, 2398, 4876, 6679, 1995 | park.gd:41 FENCE_H 2.4384 (TL) | READ |

### Fences per level (index.html:4865-4872 wallFt, same all around the arc: `radius_at()` returns R, index.html:2023-2025)
| Level | wall (ft) | wall (m) | height | notes |
|---|---|---|---|---|
| Youth | 225 | 68.6 | 3.0 m (9.84 ft) | bases 70 ft |
| 13U | 300 | 91.4 | 3.0 m | bases 90 ft |
| HS | 380 | 115.8 | 3.0 m | matches the builder's 115.8 m |
| MLB | 400 | 121.9 | 3.0 m | TL's own park is 395 ft CF (120.396 m) and 2.4384 m (8 ft), park.gd:41, 66 |
READ. The LF/RF are the same as CF: a single circle (no LF/RF difference exists to report).

### MEASURED best carry per level (NORMAL swing, scan of barrel point u_x -1..1 and undercut u_y -0.75..0.75; `hr_sim.mjs`, output in q3q4_output.txt)
| Level | pitch plate speed | head-on max EV (u_y=0, launch 9 deg) | best-carry EV / launch / backspin | carry (landing, from plate back point) | % of wall | apex |
|---|---|---|---|---|---|---|
| Youth | 55.1 mph | 61.9 | 56.7 / 34.9 / 239 rpm | 165.4 ft | 74% | 33.8 ft |
| 13U | 59.5 | 81.0 | 75.1 / 33.2 / 458 | 252.6 ft | 84% | 51.6 |
| HS | 74.1 | 97.0 | 90.9 / 31.5 / 689 | 329.5 ft | 87% | 67.8 |
| MLB | 85.5 | 106.9 | 100.1 / 31.5 / 908 | 376.9 ft | 94% | 81.9 |
"Best possible exit speed" = the head-on column; the best CARRY is at a lower EV because the launch angle costs cos(phi): 5.2 / 5.9 / 6.1 / 6.8 mph (hr_need.mjs). The shortfall to the wall: Youth 60 ft, 13U 47 ft, HS 50 ft, MLB 23 ft; to CLEAR a 3.0 m fence the ball also needs ~10 ft more landing than the wall (INFERRED from the rows with y@wall below 3.04 m).

## Q2. Published references (kind labelled)
| Item | Value | Source (kind) | mark |
|---|---|---|---|
| MLB average bat speed | 71.5 mph (2024 full season); fast swing = 75+ mph; 2025 top averages 77.6-78.8 | WebSearch summary of baseballsavant.mlb.com bat-tracking pages (SECONDARY, summary; the Savant page and the MLB glossary are JavaScript shells, I could not open the table) | summary only, NOT READ at source |
| Flight at 103 mph / 27 deg | 400 ft at 2000 rpm backspin; 395 ft at 1500, 403 at 2500; saturates above ~1500 rpm; "distances increase ... about five feet for each one mph" | Alan Nathan, "Going Deep on Goin' Deep", Hardball Times 2016-04-06, https://tht.fangraphs.com/going-deep-on-goin-deep/ (PRIMARY author, analysis of Statcast flyballs + his model; fetched raw text) | READ |
| 100 mph / 26 deg | mean 405 ft (HITf/x-era analysis; he says it is over 20 ft above the Statcast analysis) | same page | READ |
| Best launch angle | 25-30 deg, decreasing slightly with exit speed | same page | READ |
| Lift coefficient | C_L about 0.20 for spin parameter S = 0.15-0.30 (2000 rpm = S 0.17), v = 50-110 mph | Nathan, Hopkins, Chong, Kaczmarski, "The Effect of Spin on the Flight of a Baseball", arXiv physics/0605041 (PRIMARY paper, text extracted; the "0.20" is read off its Fig. 3 prose, line "tightly clustered around 0.20") | READ |
| Drag coefficient | NOT obtained. That paper discusses C_D only qualitatively (no drag crisis at 70-90 mph; roughly agrees with RKA). I did not find a quoted value | | OPEN |
| Barrel | at least 98 mph, 26-30 deg at 98 mph, widening with speed | quoted in the page itself, index.html:4892-4894, citing mlb.com/glossary/statcast/barrel (I did not re-open) | READ (page comment) |
| Real 12U-18U exit speed (live/BP medians, Rapsodo): MLB 90.5, college 81.0, 18U 78.7, 16U 72.2, 14U 66.3, 12U 57.0 mph; tee: MLB 83.4, 18U 71.3, 16U 68.6, 14U 62.2, 12U 51.2. Top Ohio HS player in 2019 BP: 100.9 mph | Prep Baseball Report Ohio, 2019-10-04, https://prepbaseballreport.com/news/OH/Top-Exit-Velos-From-This-Summer-2108473695 (SECONDARY, vendor data relayed by a scouting site, medians only) | READ |
| Real HS bat speed, 13U bat speed | not obtained from a primary source; the page's 46/54/65 come from Blast Motion practice-swing ranges (Blast page is Cloudflare-blocked to me) | index.html:4856-4860 | OPEN |
| Statcast average HR exit speed | not obtained (searches returned no figure; Savant tables are JS-rendered; I did not script Savant because its terms bar scraping) | | OPEN |
| TL's own real-HR benchmark | "routine HR, 103 mph / 28 deg: ~400 ft" and "at 103 mph, 28 deg, 2000 rpm ... we carry 401 ft against a published ~400 ft ... 9 ft per 1000 rpm" | `E:/dev/baseball-game-tin` docs/library/at-bat/the-air.md:46, 137-150 (Tin game doc, secondary to Nathan) | READ |

## Q3. Page vs published, one input at a time (MEASURED, `hr_q3q4.mjs`; MLB unless noted; launch angle re-optimized per row; "carry" = landing distance)
Baseline: MLB 379.6 ft at its re-scanned best (EV 100.1, page spin 908 rpm); HS 334.7.

| Input swapped | Page value | Published / swap | Count's carry | change |
|---|---|---|---|---|
| Flight sanity (exit 103, LA 27/28, 2000 rpm) | | Nathan 400 ft | 396.1 / 398.0 ft | -4 / -2 ft: the flight model matches |
| Backspin | 908 rpm (contact model) | 1500 / 2000 / 2500 rpm | 385.1 / 388.0 / 390.1 | +5 / +8 / +10 ft (Nathan: saturates) |
| Exit speed (page spin) | 100.1 mph | 105 / 110 mph | 402.0 / 424.7 | +22 / +45 ft; clears 3.0 m fence at 110 (9.0 m at wall), NOT at 105 (0.80 m) |
| Exit speed + 2000 rpm | | 105 / 110 | 410.5 / 433.0 | clears at 105 (3.8 m) |
| DRAG_K | 0.0064 | x0.9 / x0.8 | 397.5 / 417.6 | +18 / +38 ft |
| LIFT_K | 0.0029 | x1.25 | 384.5 | +5 ft |
| cos(phi) penalty | 6.8 mph at best carry | removed | 412.9 ft, clears (5.04 m at wall) | +36 ft |
| Bat speed (NORMAL) | 70 mph | 76 mph | 410.3, clears | +33 ft; the smallest bat speed that clears is ~76 (hr_need.mjs, step 0.5 mph) |
| Bat speed needed per level | Youth 46, 13U 54, HS 65, MLB 70 | Youth 59.5, 13U 64, HS 75.5, MLB 76 | each just clears its wall | +13.5 / +10 / +10.5 / +6 mph |

INFERRED reading: per-mph value is about 4.5 ft of carry (MLB 100 -> 105 mph = +22 ft). The flight law and its lift are not what leaves the ball short; drag is within a plausible band and its 10% is worth 18 ft but I have no published C_D to say the page is off. The two inputs that are far from "average MLB reality + Nathan" are (a) exit speed at the launch angle that carries (100 vs the 103-105 a 400-ft HR needs) and (b) the level bat speeds against the walls (Youth/13U/HS need +10 to +13 mph over the page's bat speeds at their own walls).

### Does Tin League produce home runs?
- TL-sim (tin-league HEAD): NO test or doc shows a HR coming out of its swing chain. `tests/physics/ball_cases.gd:41` has a HOME_RUN fixture `[110 mph, 28 deg, 0, 2200 rpm]` that is launched directly, not from a swing (READ). `docs/backlog.md:280-282` mentions "sim HR" rows in oracle stats (READ; I did not trace how the sim produces them, so whether they come from the swing physics is OPEN). With TL's own constants and its 2.4384 m / 395 ft CF park, my run of the same chain would give: MLB NORMAL 377 ft (cannot reach 395 ft); POWER 407 ft landing (y 2.59 m at 400 ft vs 2.44+0.037 m needed at TL's lower fence, so a HR there) - INFERRED, I did not run TL's park.
- Tin game (baseball-game-tin): `docs/library/at-bat/the-air.md:43-47` lists "hardest ball possible 120.0 mph; longest possible 477 ft; routine HR 103 mph/28 deg 396 ft". Its NORMAL swing is 74 mph bat, "109 mph exit", POWER 89 mph bat "126 mph exit" (`scripts/game/swing_types.gd:11-13`). READ.

### Does the Count's port differ from TL in these inputs?
- IDENTICAL (diffed by listing `^const` lines in tin-league HEAD against the page): G 9.80665, DRAG_K 0.0064, LIFT_K 0.0029, SPIN_REF 209, SPIN_HALF 0.17, STEP 1/120, GROUND_Y 0.02 (flight.gd:23-56); M_BALL 0.145, BALL_R 0.037, BAT_R 0.033, BBCOR 0.50, CM_FRAC 0.62, MOI -0.30, REF 0.864/0.907/50 (bat.gd:41-60); GRIP .40, MU .55, REST .5, Q .2, SIDE 2100, VBA .25 (spin.gd:63-307); BARREL_REACH .10, LAUNCH_PER_PHI 1.1, SPRAY, FOUL_TIP .95, FOUL_BACK .75 (contact.gd:29-42); VBA_LEAGUE -32.2 (launch.gd:231); NORMAL swing 70 mph / 9 deg, POWER 74 / 13 (swing.gd:20-21). READ both sides.
- DIFFERENT (Count additions): level bat speeds 46/54/65 (MLB 70), level bats (index.html:4865-4872, 6583-6592), level pitch speeds, and a circular 3.0 m fence at wallFt (225/300/380/400) instead of TL's 2.4384 m arc with CF 395 ft (park.gd:41, 66); the page swings NORMAL only (index.html:1410, 6583-6588). Window logic is Tin game's oval, not TL-sim's disc (index.html:1380-1460).

## Q4. Swing types (owner's hypothesis: "probably the swing type")
### What exists at HEAD
| Repo | Types | Per-type values | Pick | file:line |
|---|---|---|---|---|
| TL-sim (what the page ported) | NORMAL, POWER only (no contact swing, no bunt) | NORMAL: click-to-contact 0.200 s, bat 70 mph, attack 9 deg, disc 4.5 in; POWER: 0.230 s, 74 mph, 13 deg, disc 3.2 in; rating adds -4..+4 mph | player: `_power` flag -> `{"type": POWER if _power else NORMAL}`; AI: power chance 0.15 + 0.35*power rating, minus 0.25 with two strikes | sim/batting/swing.gd:19-22, 27-29; player_input.gd:43; batter_ai.gd:35-37, 56, 81-83 (tin-league) |
| Tin game | CONTACT, NORMAL, POWER | bat speed x0.80 / 1.00 / 1.20; swing length x0.80/1/1.20; tilt (attack) -4 / 0 / +4 deg; oval window x1.12 / 1.00 / 0.88; rating trade -0.15 / 0 / +0.15 (power up, contact down for POWER); header: contact 59 mph / 91 mph exit, normal 74 / 109, power 89 / 126 | held keys: Shift = POWER, Ctrl = CONTACT, power wins if both; computer: 2 strikes = CONTACT, 2-0, 3-0, 3-1 = POWER | scripts/game/swing_types.gd:11-13, 18, 38, 52, 64, 70, 108-113, 119-124; input at scripts/game/at_bat_input.gd:377, scripts/exhibition/main.gd:560 |
| Bunt (Tin game) | Not a swing type: separate state, B or right mouse held squares around, rolled ball with Q_BUNT 0.30 | exit 23-45 mph | `session.set_bunt_held(...)` | scripts/game/bunt.gd:16-23; exhibition/main.gd:569 |
| The Count | NORMAL only; `Swing.TYPES` already carries `power` (index.html:1173-1176) and `POWER_MPH_*` | | | index.html:1173-1176, 1410, 6583-6588 |

### MEASURED best carry per level by swing (`hr_q3q4.mjs`). Level bat speed + the type's change; "TL-sim POWER" = +4 mph and attack 13 on top of the level's NORMAL (INFERRED mapping: TL's 74 vs 70); "Tin game POWER" = level bat x1.2, attack 13 (9+4); power rating 64 = 0.50+0.15 trade = 0.65 of 99.
| Swing | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|
| NORMAL, power 50 (today) | 165 | 253 | 330 | 377 |
| NORMAL, power rating 99 (+4 mph) | 186 | 276 | 352 | 399 |
| TL-sim POWER | 192 | 284 | 361 | 407 (2.59 m at wall: no) |
| TL-sim POWER + rating 99 | 214 | 307 (2.31 m: no) | 383 (1.17 m: no) | 429 clears |
| Tin-game POWER x1.2 | 220 | 324 clears | 412 clears | 462 clears |
| Tin-game POWER + trade | 227 (0.49 m: no) | 331 clears | 418 clears | 468 clears |
(ft, landing distance; "clears" = lowest point of ball >= 3.0 m at the wall radius.) So: the TL-sim POWER type alone does not make a HR at any level; it gets within 5% at 13U/HS and past the wall at MLB landing but still 0.45 m short of the fence top. The Tin game x1.2 type does, at 13U, HS and MLB, but not Youth.
Exit speeds in these rows: MLB 100.1 / 104.7 / 106.7 / 111.4 / 119.5 mph (read from q3q4_output.txt).

## Scratch files (all under this folder)
`hr_sim.mjs` (extracts `<script id="tl-physics">` from the page verbatim, runs it; baseline), `hr_q3q4.mjs` (swaps and swing types), `hr_need.mjs` (needed bat speed, flight check, cos penalty), `q3q4_output.txt`, `need_output.txt`. The page was only read. Level constants in `hr_sim.mjs` are copied from index.html:4865-4872 and 4876.

## OPEN QUESTIONS
1. Real C_D for a baseball at 100 mph (no value read). Needed only to say whether DRAG_K 0.0064 is high.
2. Statcast average HR exit speed/launch angle and HS / 13U bat-speed means from a primary source (Savant JS-only, Blast Cloudflare-blocked).
3. Whether the cos(phi) penalty is deliberate for the Count: TL calls it "pessimistic at large angles" (contact.gd:69-70). Removing it alone makes MLB clear; I did not test that against real 28-31 deg barrels (their real EV at those angles is 98-105 mph).
4. How TL-sim's "sim HR" oracle rows arise (not traced).
5. Real HS and 13U fence distances were not looked up: the page walls are HS 380 ft, 13U 300 ft, Youth 225 ft and I have no source on whether those are typical.
6. The page was possibly being edited while I worked; all runs (including Q5, re-run 2026-12-14) hashed it sha1 2c5a5847dd, 7326 lines, so it did not change under me.

## Q5. Candidates x levels x batter power (50 and 99)
Re-run 2026-12-14 against the current page: `sha1sum index.html` = 2c5a5847dd (same as every earlier run; 7326 lines), so the page was unchanged. The earlier "md5 7087a9d425" in OPEN QUESTION 6 is just a different hash function, not a change.

### How each number is made (scripts `hr_q5.mjs`, `hr_q5_table.mjs`; output `q5_output.txt`, `q5_table.md`)
- (a) Best carry: the same grid as Q1 (barrel point u_x -1..1 step 0.1, undercut u_y -0.75..0.75 step 0.025, 651 contacts), per candidate; "y" = height of the ball's centre where it crosses the wall radius; "-" = it lands short of the wall; CLEARS = the best-carry ball's lowest point is >= 3.0 m at the wall. MEASURED (page's own Flight/Bat/Spin/Contact code extracted from index.html).
- (b) Home-run share: INFERRED proxy for real play. 20,000 draws per (level, power, candidate), the SAME draws for every cell (seed 12345). Each draw: the ball's offset from the oval centre is uniform in the hit region (the ellipse with semi-axes 1.75*rx = 0.295 m across and ry = 0.098 m up, i.e. the oval plus its neck, `HitOval.read` hit test, index.html:1440-1449); the timing dt is uniform over -90..+90 ms (Contact.WINDOW_FOUL, index.html:1470). The page's own `Contact.resolve` then decides miss / foul / in play (so the timing slide and window narrowing apply) and gives u, taper, spray, launch. Exit speed is then recomputed with the candidate's glancing factor: full = cos(phi), half = 1 - 0.5*(1-cos phi), none = 1, then the page's neck taper. The ball is flown with the page's Flight from the page's contact point to the wall radius. HR = lowest point >= 3.0 m at the wall radius, fair (|spray| <= 45 deg).
- Denominators: contacts = every draw the oval accepts (includes foul-back and foul-tip rows, 8,951); BIP = in-play, fair (3,943); FB = BIP with launch 25-50 deg (911 under NORMAL, 973 under the +4 deg-attack POWER candidates). Cells below read "HR/FB % / HR/BIP % / HR/contact %".
- Not applied: the Tin game's POWER also shrinks the oval (x0.88) and speeds the timing window (/1.2) (`swing_types.gd:64`, `contact.gd:110`), and its +0.15 rating trade; the TL-sim POWER's disc and 0.230 s swing time. Only bat speed and attack angle are changed, as asked. Contact geometry is identical in every cell, so the level and candidate columns differ only through exit speed, launch and the wall.
- Why a uniform spread is a proxy: real contacts are not uniform over the oval (hitters aim for the middle), so the share of fly balls (23-25% of BIP) and of hard-hit balls here is not a prediction of play. It compares candidates against each other.

### Table (best carry ft; y at wall in m; HR/FB / HR/BIP / HR/contact in %)
| power | candidate | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|---|
| 50 | 1 today NORMAL | 165; -; 0/0/0 | 253; -; 0/0/0 | 330; -; 0/0/0 | 377; -; 0/0/0 |
| 50 | 2 TL-sim POWER | 192; -; 0/0/0 | 284; -; 0/0/0 | 361; -; 0/0/0 | 407; 2.59 (short); 0/0/0 |
| 50 | 3 Tin-game POWER x1.2, 13 deg | 220; -; 0/0/0 | 324; 7.21 CLEARS; 19/4.7/2.1 | 412; 10.21 CLEARS; 25.6/6.3/2.8 | 462; 18.38 CLEARS; 42.9/10.6/4.7 |
| 50 | 4 NORMAL, penalty halved | 179; -; 0/0/0 | 269; -; 0/0/0 | 347; -; 0/0/0 | 394; -; 0/0/0 |
| 50 | 5 TL-sim POWER, penalty halved | 204; -; 0/0/0 | 297; -; 0/0/0 | 374; -; 0/0/0 | 420; 7.21 CLEARS; 11.1/2.7/1.2 |
| 50 | 6a NORMAL, penalty removed | 196; -; 0/0/0 | 289; -; 0/0/0 | 367; -; 0/0/0 | 413; 5.04 CLEARS; 5.0/1.2/0.5 |
| 50 | 6b TL-sim POWER, penalty removed | 218; -; 0/0/0 | 313; 4.73 CLEARS; 5.9/1.4/0.6 | 388; 3.25 CLEARS; 1.1/0.3/0.1 | 433; 12.82 CLEARS; 32.8/8.1/3.6 |
| 99 | 1 today NORMAL | 186; -; 0/0/0 | 276; -; 0/0/0 | 352; -; 0/0/0 | 399; -; 0/0/0 |
| 99 | 2 TL-sim POWER | 214; -; 0/0/0 | 307; 2.31 (short); 0/0/0 | 383; 1.17 (short); 0/0/0 | 429; 9.81 CLEARS; 22.7/5.6/2.5 |
| 99 | 3 Tin-game POWER x1.2, 13 deg | 242; 4.85 CLEARS; 7.8/1.9/0.8 | 347; 13.29 CLEARS; 44.0/10.9/4.8 | 434; 16.51 CLEARS; 40.0/9.9/4.3 | 483; 23.83 CLEARS; 48.4/11.9/5.3 |
| 99 | 4 NORMAL, penalty halved | 200; -; 0/0/0 | 293; -; 0/0/0 | 370; -; 0/0/0 | 416; 5.72 CLEARS; 8.2/1.9/0.8 |
| 99 | 5 TL-sim POWER, penalty halved | 226; 0.23 (short); 0/0/0 | 321; 6.66 CLEARS; 17.4/4.3/1.9 | 396; 5.77 CLEARS; 7.9/2.0/0.9 | 441; 13.63 CLEARS; 37.4/9.2/4.1 |
| 99 | 6a NORMAL, penalty removed | 218; -; 0/0/0 | 313; 4.83 CLEARS; 7.8/1.8/0.8 | 389; 3.73 CLEARS; 1.1/0.3/0.1 | 435; 12.99 CLEARS; 36.7/8.5/3.7 |
| 99 | 6b TL-sim POWER, penalty removed | 241; 5.39 CLEARS; 10.4/2.6/1.1 | 336; 11.94 CLEARS; 42.3/10.4/4.6 | 411; 11.34 CLEARS; 28.8/7.1/3.1 | 455; 18.99 CLEARS; 49.7/12.3/5.4 |
MEASURED (best carry, y) and INFERRED-proxy (HR shares). "short" = reaches the wall radius but below 3.04 m. Sampling noise at 20,000 draws: a share of 5% of 911-973 flies has a standard error near 0.7 points; the 1.1% cells (HS 6a/6b) rest on 10-11 balls.

### Reading (INFERRED from the table)
- At batter power 50: candidates 1, 2 and 4 give 0% at every level. Candidate 3 (Tin-game POWER) clears at 13U (19% of fly balls), HS (25.6%) and MLB (42.9%), not Youth. Candidate 5 clears at MLB only (11.1%). Candidate 6a clears at MLB only (5.0%). Candidate 6b clears at 13U (5.9%), HS (1.1%, 11 balls) and MLB (32.8%).
- Youth clears only at power 99: candidate 3 (7.8%) and candidate 6b (10.4%). Candidate 5 at power 99 reaches Youth's wall at 226 ft but 0.23 m high (no HR).
- HS is the hardest wall for the penalty candidates: at power 50 only 6b (1.1%); at power 99 candidate 5 gives 7.9%, 6a 1.1%, 6b 28.8%, candidate 4 0%, candidate 2 0% (383 ft, 1.17 m at the wall), candidate 3 40.0%.

### Published yardsticks
| What | Value | Source (kind) | mark |
|---|---|---|---|
| MLB HR/FB, typical | Library table: Excellent 20.0%, Great 15.0%, Above Average 12.5%, Average 9.5% (the page says the chart is an estimate and league average varies by year) | FanGraphs Library, "HR/FB" (offense), Piper Slowinski, 2010-02-19, https://library.fangraphs.com/offense/hrs/ (reference glossary; the pitching page https://library.fangraphs.com/pitching/hrs/ gives the same definition) | READ |
| HR/FB definition | HR/FB = all home runs / fly balls; "Please note that the home run value used is all home runs, not just home runs hit on fly balls" (so it is slightly higher than a pure fly-ball share) | same pages | READ |
| MLB league HR/FB by season | 2015 11.4%, 2016 12.8%, 2017 13.7% (average of players with >= 60 batted-ball events; fly-ball+line-drive average exit speed 91.7 / 91.9 / 91.9 mph; fly-ball share 33.8 / 34.6 / 35.5%) | FanGraphs Fantasy article "Batter HR/FB Rate and Statcast Metrics - A History", https://fantasy.fangraphs.com/batter-hr-fb-rate-and-statcast-metrics-a-history/ (secondary: writer's table of Baseball Savant data) | READ |
| 2018 12.7%, 2019 15.1% | from a search summary only; not opened | | NOT READ |
| High school or Little League HR rate | NOT FOUND. Searches returned only top-hitter leader lists (e.g. Kentucky association stat PDFs list individual HR/AB, which I opened: leaders only, no league totals) and college figures (D1 home runs per game fell after the BBCOR bat standard in 2011; Penn State Russell page https://www.acs.psu.edu/drussell/bats/ncaa-stats.html says so in words but shows the numbers only in plots; 0.52 per game 2011 is from a Baseball America search summary, not opened) | | OPEN |
Comparison (INFERRED): MLB shares at power 50 are 0% (1, 2, 4), 5.0% (6a), 11.1% (5), 32.8% (6b), 42.9% (3). Against the 9.5%-13.7% MLB band only candidate 5 (11.1%) is inside it; 6a is below it; 6b and 3 are 3-4x above it. At power 99: 8.2% (4), 22.7% (2), 36.7% (6a), 37.4% (5), 48.4% (3), 49.7% (6b). The proxy samples contacts uniformly, so it overstates hard contact against real hitters; read it to the order of magnitude only. Youth, 13U and HS have no published HR/FB to compare with.

## Q6. Power rating mapped to each level's Blast range (candidates 4 and 5)
Script `hr_q6.mjs` (helpers copied from `hr_q5.mjs`; same method, same 20,000 draws, seed 12345, same denominators); output `q6_output.txt`, table `q6_table.md`. Page sha1 2c5a5847dd (unchanged). The ranges are the ones quoted at index.html:4856-4859 (11-12: 40-52, 13-14: 46-62, HS varsity 60-70 mph); I did not re-open the Blast page (Cloudflare-blocked).

Mapping used (MEASURED by running the page's own `Swing.bat_speed_mph`, index.html:1184-1187, which adds -4..+4 mph by rating): power 50 = the midpoint, exactly today's value (Youth 46, 13U 54, HS 65; the page adds +0.04); power 99 = the range top (Youth 52, 13U 62, HS 70). To land on the top at power 99 the type's bat speed is set to top - 4 (the page adds +4 there), i.e. an extra +2 (Youth), +4 (13U), +1 (HS) mph over the Q5 power-99 value. MLB unchanged (70 at power 50, 74 at power 99). POWER adds +4 mph and 13 deg attack on top. Sweet-spot bat speeds in the table's third column.

| power | candidate | sweet-spot bat mph Youth / 13U / HS / MLB | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|---|---|
| 50 | 4 NORMAL, penalty halved | 46 / 54 / 65 / 70 | 179 ft; y -; 0 / 0 / 0 | 269 ft; y -; 0 / 0 / 0 | 347 ft; y -; 0 / 0 / 0 | 394 ft; y -; 0 / 0 / 0 |
| 50 | 5 TL-sim POWER, penalty halved | 50 / 58 / 69 / 74 | 204 ft; y -; 0 / 0 / 0 | 297 ft; y -; 0 / 0 / 0 | 374 ft; y -; 0 / 0 / 0 | 420 ft; y 7.21 CLEARS; 11.1 / 2.7 / 1.2 |
| 99 | 4 NORMAL, penalty halved | 52 / 62 / 70 / 74 | 211 ft; y -; 0 / 0 / 0 | 317 ft; y 5.29 CLEARS; 10.1 / 2.3 / 1.0 | 375 ft; y -; 0 / 0 / 0 | 416 ft; y 5.72 CLEARS; 8.2 / 1.9 / 0.8 |
| 99 | 5 TL-sim POWER, penalty halved | 56 / 66 / 74 / 78 | 237 ft; y 3.68 CLEARS; 2.4 / 0.6 / 0.3 | 344 ft; y 13.43 CLEARS; 46.4 / 11.4 / 5.0 | 402 ft; y 7.68 CLEARS; 15.5 / 3.8 / 1.7 | 441 ft; y 13.63 CLEARS; 37.4 / 9.2 / 4.1 |
Cells: best carry; y at the wall (m; "-" = lands short); HR/FB % / HR/BIP % / HR/contact %. MEASURED (carry, y) and INFERRED proxy (shares; uniform contact, see Q5).

Change against Q5 at power 99 (Q5 values: candidate 4 = 200 / 293 / 370 / 416 ft; candidate 5 = 226 / 321 / 396 / 441 ft; INFERRED by subtraction):
- Candidate 4: Youth +11 ft, 13U +24 ft (now clears, 10.1% of fly balls), HS +5 ft (still 0%), MLB unchanged.
- Candidate 5: Youth +11 ft (now clears: 2.4%, 23 balls, y 3.68 m is just over the 3.04 m needed), 13U +23 ft (17.4% -> 46.4%), HS +6 ft (7.9% -> 15.5%), MLB unchanged (37.4%).
- Power 50 is identical to Q5 (sanity check: same carries and shares).
