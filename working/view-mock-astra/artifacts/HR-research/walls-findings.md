# Walls research (bb-1489 / bb-1496): fence depth by bearing, per level

Written 2026-12-14. Marks: READ = I opened the file:line / URL. MEASURED = I ran the page's own code in node. INFERRED = worked out (basis stated).
File is `walls-findings.md` (not `findings*`). Earlier work: `hr-research-findings.md` (Q1-Q6), scripts copied from `hr_sim.mjs`, `hr_q5.mjs`, `hr_q6.mjs` (those are untouched).
Page = `E:/dev/defensive-iq/working/view-mock-astra/index.html` (read only). Repos read only with `git show HEAD:` / `git grep` (tin-league HEAD, baseball-game-tin HEAD).
Bearing convention (all tables): 0 = center field, negative = left field (LF), positive = right field (RF), foul lines at +-45. READ: park.gd/make_park.py say "bearing (deg, atan2(x, -z), negative = left field)" (tin-league `tools/park/make_park.py` line "The fence: distance from home (ft) by bearing"); the page's launch velocity is x = sin(spray), z = -cos(spray) with "negative = left field" (index.html:1276-1281, 1572). So the page's spray_deg IS the bearing. A right-handed batter pulls to LF (negative).

## Summary
1. READ/MEASURED: Tin League's wall is 13 points, 325 ft at the LF line, 385 at -7.5, 395 at CF, 386 at +7.5, 330 at the RF line (gaps 365 at -22.5 and 368 at +22.5), 2.4384 m (8 ft) high; identical in `tin-league data/park.json` and `baseball-game-tin data/exhibition_park/field.json`. The Tin game's physics fence is a different 7-point symmetric shape (330 line / 389 / 400 CF).
2. READ: published fences are floors: OBR 2.01 250 ft minimum, 320/400 preferable, 325/400 for pro parks built after 1958 (no fence height in the rule); NFHS 1-2-5 new fields at least 300 lines / 350 CF; Little League recommends 200 ft (Majors and below, Intermediate) and 300 ft (Junior/Senior). No 13U-on-90-ft tournament spec found.
3. MEASURED: on today's circle at power 50 no swing homers at Youth, 13U, HS (POWER at MLB: 9.2% of fly balls). With Tin League's shape scaled to CF = wallFt, power 50: NORMAL 0 / 1.4 / 4.1 / 17.8% of fly balls (Youth / 13U / HS / MLB), POWER 1.0 / 16.4 / 15.8 / 36.7%. All of these HRs are pull (LF) and oppo (RF), none to center except MLB POWER.
4. MEASURED: bat-speed multiplier for POWER swing, power 50, profile (ii), to land in 9.5-13.7% HR/FB: Youth x1.060-1.078, 13U x0.971-0.986, HS x0.969-0.989, MLB x0.903-0.920 (NORMAL swing: Youth x1.162-1.182, 13U x1.055-1.073, HS x1.037-1.057, MLB x0.958-0.981). Below 1 = already above the band.
5. Method note: counting a ball that crosses the wall past the foul line (|bearing| > 45) as foul lowers today's-circle shares versus hr_q6 (e.g. POWER P99 13U 46.4 -> 39.5); with that filter off the circle column reproduces hr_q6 exactly.

## Q1. Tin League's wall (READ)

### Profile by bearing (distance from home plate, ft; computed from the meter points, hypot(x,z) * 3.280839895; MEASURED arithmetic on READ points)
| Bearing | TL-sim `data/park.json` wall (13 pts) | Tin game exhibition `data/exhibition_park/field.json` wall | Tin game SIM `scripts/game/park.gd` FENCE (7 pts) |
|---|---|---|---|
| -45 (LF line / pole) | 325.0 | 325.0 | 330.0 |
| -37.5 | 338.3 | 338.3 | - |
| -30 (LF gap-ish) | 351.7 | 351.7 | 364.9 |
| -22.5 | 365.0 | 365.0 | - |
| -15 | 375.0 | 375.0 | 389.2 |
| -7.5 | 385.0 | 385.0 | - |
| 0 (CF) | 395.0 | 395.0 | 400.0 |
| +7.5 | 386.0 | 386.0 | - |
| +15 | 377.0 | 377.0 | 389.2 |
| +22.5 | 368.0 | 368.0 | - |
| +30 | 355.3 | 355.3 | 364.9 |
| +37.5 | 342.7 | 342.7 | - |
| +45 (RF line / pole) | 330.0 | 330.0 | 330.0 |
Height: 2.4384 m (8 ft) in all three. Poles 13.716 m (45 ft).

### Sources
- TL-sim: 13 points in `E:/dev/tin-league` `data/park.json` line 2 (`"wall"`), `"wall_h": 2.4384` line 3, `"poles"` line 4; the same 13 points are `Park.FENCE` in `sim/physics/park.gd` (the `const FENCE` block, 13 Vector2 lines) and `FENCE_H := 2.438400` (park.gd:41). READ.
- Its definition, in feet: `tools/park/make_park.py`: `FENCE_INNER_FT = [(-22.5, 365.0), (0.0, 395.0), (22.5, 368.0)]`, `LEFT_LINE_FENCE_FT = 325.0`, `RIGHT_LINE_FENCE_FT = 330.0`, `FENCE_STEP_DEG = 7.5`, `WALL_FT = 8.0`; its comment: "Linear in distance between these ... deeper in right-center than left-center by 3 ft". `docs/PLAN.md:88`: "Tin League Park, 325 ft left, 395 ft center, 330 ft right, an 8 ft tin wall." READ.
- Park comment `sim/physics/park.gd` header: the arc is OPEN, foul pole to foul pole, -45 to +45; a foul wall (`FOUL_WALL`, 10 points round the backstop) closes it. READ.
- Tin game exhibition park: `E:/dev/baseball-game-tin` `data/exhibition_park/field.json:1125` (`"wall"`) and `:1179` (`"wall_h": 2.4384`), `:1180` (`"poles"`). I compared the two `wall` arrays in a script: identical (True) to the 6 decimals. It also holds the drawn surfaces (fair_grass, warning_track, chalk, shortstop ...). READ + MEASURED. `data/exhibition_park/p1_park.json` has no wall (enclosure, stands, trees, bases).
- Tin game SIM fence (what its ball physics tests against): `E:/dev/baseball-game-tin` `scripts/game/park.gd:28` `FENCE_H := 2.438400`, `:45-53` `FENCE` = 7 points, symmetric, poles at 330 ft, 400 ft at CF, +-30 deg 364.9, +-15 deg 389.2; `radius_at(bearing)` at `:123`. READ + MEASURED. So the Tin game repo holds TWO different fence shapes (the physics one 330/400 symmetric; the drawn one 325/395/330). tin-league's header says this is exactly the "two descriptions" it fixed (park.gd header: old smooth curve "up to 8.2 ft TOO DEEP" vs the drawn fence). INFERRED: the exhibition park drawing was updated to the 325/395/330 shape and tin-league holds the single source of truth.
- The earlier research said "TL's own park is 395 ft CF and 2.4384 m, park.gd:41, 66": consistent (hr-research-findings.md Q1 table).

### Which is a full park shape
READ: tin-league `data/park.json` is the full park (13-point fence, poles, closed foul wall with backstop 7.3152 m net, dugouts, home circle, mound, infield, warning track; keys list in the file). baseball-game-tin `field.json` has the same fence plus surfaces; `scripts/game/park.gd` is a fence-only 7-point symmetric shape. The wall profile that is both asymmetric and sampled at 7.5-degree steps is the 13-point one (identical in both repos).
Shape facts (MEASURED arithmetic): LF line 325 -> CF 395 is +70 ft, CF 395 -> RF line 330 is -65 ft. The gap between CF and the line loses 10 ft per 7.5 deg near the line and 10 ft per 7.5 deg near CF (385 at -7.5). The RF side is 3 ft deeper than the LF side at the +-22.5 bearing (368 vs 365).

## Q2. Published fence depths per level

| Level | Lines | Center | Height | Source (kind) | mark |
|---|---|---|---|---|---|
| MLB, OBR 2.01 | at least 250 ft to the nearest fence anywhere; 320 ft lines and 400 ft CF "preferable"; for a professional park built after June 1, 1958: minimum 325 ft lines, minimum 400 ft CF (2.01 Note (a)) | 400 | no fence height in the rule (grep of the whole 2024 rulebook text for fence height found none) | 2024 Official Baseball Rules PDF (primary rulebook; copy hosted on baseball.ca) https://www.baseball.ca/uploads/files/2024%20Rules/2024%20MLB%20Official%20Rules%20-%20EN.pdf, rule 2.01 text and NOTE (a) (pdftotext lines 262-322). MLB glossary paraphrase https://www.mlb.com/glossary/rules/field-dimensions (secondary) | READ |
| High school, NFHS rule 1-2-5 | "should be at least 300 feet down the foul lines and at least 350 feet to center field" for a NEW field | 350 | none found | NFHS 2017 Baseball Rules Book (primary rulebook, a league's mirror https://media.hometeamsonline.com/photos/baseball/CVBA/2017-NFHS_RULES.pd.pdf, Rule 1-2-5, pdftotext lines 106-108); baseballrulesacademy.com (secondary) quotes the same sentence. I did not find the 2026 edition | READ |
| High school, typical | "HS center field is typically 350-400 ft"; 4-8 ft fence | | | legionreport.com (secondary) | search summary only, NOT READ at source |
| Little League Majors and below (11-12; 60 ft bases, 46 ft mound) | recommended 200 ft "from the back of home plate to the outfield fence" (local option) | same single number | none | Little League International, Field Specifications https://www.littleleague.org/league-officials/field-specifications (primary league page) | READ |
| Little League Intermediate (50/70) | 200 ft | | | same page | READ |
| Little League Junior and Senior League (13+; 90 ft bases up to; 60 ft 6 in mound) | 300 ft recommended | | | same page; "See playing rules for tournament distances" (the tournament rules PDF https://littleleague.org/downloads/tournament-rules-baseball has no fence-distance line I could find) | READ |
| 225 ft for LL | third-party only (coversports.com says 200-225); official pages say 200 | | | secondary | NOT READ at source |
| Babe Ruth / Pony | Pony: 250 ft (300 optional), bases 80 ft; Cal Ripken 5-12 and Babe Ruth 13-15 bases 90 ft and 60 ft 6 in | | | Pioneer Athletics sheet https://pioneerathletics.com/media/wysiwyg/pdf-files/baseball_field_dim.pdf (vendor sheet, secondary; no Babe Ruth fence number on it) | READ |
| 13U on 90 ft diamond | NOT FOUND as a published tournament spec. Closest primary figure: Little League Junior/Senior 300 ft recommended (13+, 90 ft diamond allowed). A municipal "13U or older" diamond with 302/385/315 ft is reported by a search summary only (Fort Dodge, Iowa parks PDF; the link returned a Cloudflare page, so NOT READ) | | | | OPEN |
Note: the Count's levels versus these (READ index.html:4864-4871): Youth 225 ft (LL recommends 200), 13U 300 ft (LL Junior/Senior 300), HS 380 ft (NFHS floor 300/350), MLB 400. A search result also shows many organizations put 13U on 70 ft bases / 48 ft (sportngin Field_Distances.pdf https://cdn2.sportngin.com/attachments/document/0073/5160/Field_Distances.pdf, a youth league's own sheet) - the 90 ft diamond for 13U is not universal. READ.
"Typical" depths differ from published minimums: published lines are floors (HS 300/350, MLB 325/400); real parks are deeper in the gaps (not found in a primary source here). OPEN.

## Q3. Measurements (MEASURED with the page's own physics; shares are an INFERRED proxy, see method)

### Method
- Script `hr_walls.mjs` (helpers copied from `hr_q6.mjs`/`hr_q5.mjs`/`hr_sim.mjs`; the old scripts are untouched). It extracts `<script id="tl-physics">` from the page verbatim (page sha1[0:10] 2c5a5847dd, 7326 lines, unchanged since the earlier runs) and runs its Contact/Bat/Spin/Flight. Raw output: `walls_output.txt` (strict foul rule), `walls_output_nofoul.txt`; multiplier runs `hr_walls_mult.mjs`, `walls_mult_POWER.txt`, `walls_mult_NORMAL.txt`.
- Sampling = hr_q6: seed 12345, 20,000 draws, ball offset uniform in the hit ellipse (1.75*rx by ry), timing uniform +-90 ms, `Contact.resolve` decides miss/foul/in play. Denominators (identical in every cell): contacts 8,951; balls in play (fair, in play) 3,943; fly balls = launch 25-50 deg: 911 under NORMAL, 973 under POWER (attack 13). HR = lowest point of the ball >= 3.0 m (the page's fence height, index.html:4876) where the flown ball crosses the wall.
- Candidate A: TL-sim POWER (sweet-spot bat +4 mph, attack 13 deg) or NORMAL; glancing-hit penalty halved (exit = head-on * (1 - 0.5*(1 - cos phi))), then the page's neck taper; power rating spread over each level's Blast range exactly as hr_q6 (power 50 = range midpoint: Youth 46, 13U 54, HS 65, MLB 70; power 99 = range top: 52 / 62 / 70, MLB 74). POWER adds +4 mph on top (so POWER P50: 50 / 58 / 69 / 74; P99: 56 / 66 / 74 / 78).
- Each fly ball is flown once with its path stored; every profile reads the same path (the flight does not depend on the wall). The wall crossing is where the ball's distance from the plate back point first reaches the profile's radius AT THAT POINT'S BEARING (bearing = atan2(x, -z); negative = LF = pull for the right-handed batter the harness uses; `Field.batter_side("R")` printed -1, index.html:652, spray comment :1571). HR split: pull = crossing bearing < -15, center -15..+15, oppo > +15.
- STRICT FOUL RULE (new vs hr_q6): a ball that crosses the wall at |bearing| > 45 is not a HR (foul past the pole). READ: the page's fence returns -1 beyond FOUL_LINE_DEG (index.html:2020). hr_q6 counted only launch |spray| <= 45. With the filter off (`NOFOUL=1`) the circle column reproduces hr_q6 exactly (NORMAL P99: 13U 10.1 / MLB 8.2; POWER P99: Youth 2.4 / 13U 46.4 / HS 15.5 / MLB 37.4 percent HR/FB; POWER P50 MLB 11.1), checked in `walls_output_nofoul.txt`. With the filter on those cells fall (NORMAL P99: 13U 8.9, MLB 7.1; POWER P99: Youth 2.0, 13U 39.5, HS 12.8, MLB 31.2; POWER P50 MLB 9.2; Table 1) because hooking pulled flies cross the circle past the line.
- Profiles. (i) today: circle of radius wallFt (index.html:2020-2025, :4865-4871). (ii) Tin League's 13-point profile (Q1, `tin-league data/park.json:2`) with every radius multiplied by wallFt/395 so CF = wallFt (so the lines are 82-84% of CF: LF line 0.823, RF line 0.835). (iii) published: Youth = 200 ft flat (LL recommended, single number), 13U = 300 ft flat (LL Junior/Senior recommended, single number; so (iii) = (i) at 13U, it is the same radius), HS = NFHS floor 300 ft lines / 350 ft CF, MLB = OBR 2.01 Note (a) 325 ft lines / 400 ft CF, the gap shape between lines and CF borrowed from Tin League's normalized shape (INFERRED shape: no published rule gives the gaps). Fence height 3.0 m in all; with TL's 2.4384 m, (ii) rises by 0.5-2.4 percentage points of fly balls (last section).
- Why shares are a proxy (carried over from the earlier Q5): contacts are sampled uniformly over the oval, so hard contact is over-represented against real hitters; read the shares to the order of magnitude and for comparing profiles with each other. Sampling noise: share of 5% of 911-973 flies has a standard error near 0.7 points; cells with n < 15 are noisy.

### Table 1. HR share, per level (cells: HR/FB % / HR/BIP % / HR/contact %; HR counts pull-center-oppo; n = HR count) - strict foul rule
**NORMAL swing, power 50**
| profile | Youth (225) | 13U (300) | HS (380) | MLB (400) |
|---|---|---|---|---|
| (i) circle (today) | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |
| (ii) TL shape, CF=wallFt | 0 / 0 / 0 | 1.4 / 0.3 / 0.15; 13-0-0 (n=13) | 4.1 / 0.9 / 0.41; 27-0-10 (n=37) | 17.8 / 4.1 / 1.81; 100-0-62 (n=162) |
| (iii) published | 0 / 0 / 0 (200 flat) | 0 / 0 / 0 (300 flat) | 13.8 / 3.2 / 1.41; 76-0-50 (n=126) (300/350) | 20.4 / 4.7 / 2.08; 105-0-81 (n=186) (325/400) |
| best carry ft (EV mph / launch deg) | 178.6 (58.6 / 38.4) | 269.1 (77.1 / 36.7) | 346.7 (92.9 / 34.9) | 393.9 (103.0 / 33.2) |
| mean fly-ball exit speed, mph | 55.8 | 70.5 | 81.6 | 88.8 |

**NORMAL swing, power 99**
| profile | Youth | 13U | HS | MLB |
|---|---|---|---|---|
| (i) circle | 0 / 0 / 0 | 8.9 / 2.1 / 0.9; 29-41-11 (n=81) | 0 / 0 / 0 | 7.1 / 1.6 / 0.73; 31-28-6 (n=65) |
| (ii) TL shape | 4.2 / 1.0 / 0.42; 27-0-11 (n=38) | 37.7 / 8.7 / 3.83; 142-85-116 (n=343) | 17.8 / 4.1 / 1.81; 99-2-61 (n=162) | 35.1 / 8.1 / 3.58; 139-68-113 (n=320) |
| (iii) published | 0.9 / 0.2 / 0.09; 1-7-0 (n=8) | 8.9 / 2.1 / 0.9 (= circle) | 39.6 / 9.2 / 4.03; 139-103-119 (n=361) | 37.3 / 8.6 / 3.8; 141-75-124 (n=340) |
| best carry ft (EV / launch) | 211.0 (65.6 / 36.7) | 316.5 (87.1 / 34.9) | 375.3 (99.4 / 33.2) | 415.8 (107.7 / 33.2) |
| mean fly-ball exit speed | 61.0 | 77.5 | 85.9 | 92.3 |

**POWER swing (TL-sim: +4 mph, 13 deg), power 50**
| profile | Youth | 13U | HS | MLB |
|---|---|---|---|---|
| (i) circle | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 9.2 / 2.3 / 1.01; 36-38-16 (n=90) |
| (ii) TL shape | 1.0 / 0.3 / 0.11; 10-0-0 (n=10) | 16.4 / 4.1 / 1.79; 102-0-58 (n=160) | 15.8 / 3.9 / 1.72; 96-0-58 (n=154) | 36.7 / 9.1 / 3.99; 149-89-119 (n=357) |
| (iii) published | 0 / 0 / 0 | 0 / 0 / 0 | 37.7 / 9.3 / 4.1; 153-96-118 (n=367) | 37.5 / 9.3 / 4.08; 149-94-122 (n=365) |
| best carry ft (EV / launch) | 203.6 (64.1 / 37.2) | 296.9 (83.2 / 35.5) | 373.7 (99.2 / 33.9) | 419.7 (108.8 / 33.9) |
| mean fly-ball exit speed | 60.0 | 75.1 | 86.6 | 94.0 |

**POWER swing, power 99**
| profile | Youth | 13U | HS | MLB |
|---|---|---|---|---|
| (i) circle | 2.0 / 0.5 / 0.21; 9-10-0 (n=19) | 39.5 / 9.7 / 4.29; 139-149-96 (n=384) | 12.8 / 3.2 / 1.4; 50-49-26 (n=125) | 31.2 / 7.7 / 3.4; 110-116-78 (n=304) |
| (ii) TL shape | 26.4 / 6.5 / 2.87; 131-36-90 (n=257) | 52.1 / 12.9 / 5.66; 185-165-157 (n=507) | 38.1 / 9.4 / 4.14; 155-93-123 (n=371) | 44.5 / 11.0 / 4.84; 165-131-137 (n=433) |
| (iii) published | 37.1 / 9.2 / 4.03; 129-136-96 (n=361) | 39.5 / 9.7 / 4.29 (= circle) | 49.4 / 12.2 / 5.37; 172-156-153 (n=481) | 46.0 / 11.4 / 5.01; 167-131-150 (n=448) |
| best carry ft (EV / launch) | 236.8 (70.8 / 37.2) | 344.3 (92.9 / 35.5) | 401.9 (105.2 / 33.9) | 441.4 (114.1 / 32.2) |
| mean fly-ball exit speed | 65.1 | 82.4 | 91.1 | 97.6 |

Best carry is the landing distance of the best ball in the hr_q6 grid (barrel point u_x -1..1 step 0.1, undercut u_y -0.75..0.75 step 0.025) with the halved penalty, launched at spray 0. It matches hr_q6's carries (e.g. POWER P99: 237 / 344 / 402 / 441 ft; q6_table.md). It does not depend on the wall.

### Table 2. Best carry by direction (the best-carry ball above flown at each bearing; cell = wall ft / carry ft / clears the 3.0 m wall?)
Carry changes little with bearing (side spin only): within 5-15 ft across -45..+45 (e.g. MLB POWER P99 441 at -15 and 0, 427 at +45). The wall is what varies.
POWER swing, power 50, profile (ii):
| level | -45 (LF line) | -30 | -15 | 0 (CF) | +15 | +30 | +45 (RF line) |
|---|---|---|---|---|---|---|---|
| Youth | 185/202/Y | 200/202/n | 214/203/n | 225/204/n | 215/202/n | 202/200/n | 188/199/Y |
| 13U | 247/293/Y | 267/295/Y | 285/297/Y | 300/297/n | 286/294/Y | 270/291/Y | 251/288/Y |
| HS | 313/369/Y | 338/371/Y | 361/374/Y | 380/374/n | 363/370/Y | 342/365/Y | 317/362/Y |
| MLB | 329/415/Y | 356/417/Y | 380/420/Y | 400/420/Y | 382/416/Y | 360/412/Y | 334/407/Y |
POWER swing, power 50, profile (iii) published: Youth 200 flat: 0 of 7 clear (carry 199-204); 13U 300 flat: 0 of 7 (carry 288-297); HS (300 / 319 / 336 / 350 / 336 / 319 / 300): all 7 clear (carry 362-374); MLB (325 / 354 / 379 / 400 / 379 / 354 / 325): all 7 clear (carry 407-420).
POWER swing, power 99, (ii) and (iii): every level clears at every bearing (Youth 231-237 ft against 185-225 ft (ii) or 200 (iii); 13U 334-344; HS 389-402; MLB 427-441).
NORMAL swing, power 99, (ii): Youth clears only at -45, -30, +45; 13U all 7; HS all except dead center (380 vs 375); MLB all 7. (iii): Youth 200 clears only at -15 and 0; 13U 300 clears at every bearing but +45 (carry 307 ft vs a 300 ft wall, yet the ball is still under 3.0 m there: field `y` in `walls_output.txt`); HS and MLB all 7.
Further per-cell rows are in `walls_output.txt` (field `byBearing`).

### Table 3. Bat-speed multiplier that brings an average (power 50) batter to MLB's HR/FB band, profile (ii), strict foul rule (script `hr_walls_mult.mjs`; `walls_mult_POWER.txt`, `walls_mult_NORMAL.txt`)
Band = FanGraphs MLB HR/FB 9.5% (library "Average") to 13.7% (2017 league average), hr-research-findings.md Q5 "Published yardsticks" (FanGraphs library https://library.fangraphs.com/offense/hrs/; https://fantasy.fangraphs.com/batter-hr-fb-rate-and-statcast-metrics-a-history/). m multiplies the swing's sweet-spot bat speed at power 50 (bat_mph - 4 + 8*50/99, index.html:1184-1187); the fly-ball, in-play and contact sets are unchanged (resolve does not depend on bat speed: contacts 8,951 and balls in play 3,943 are identical in all 16 cells, and fly balls are 911 (NORMAL) or 973 (POWER), whatever the bat speed). Found by 9-step bisection, so each m is the smallest in its interval with share >= target (shares land 0.0-0.6 points above the target). "Exit x" = ratio of the mean fly-ball exit speed to its value at m = 1.
| Level (CF = wallFt) | swing | share at m = 1 | m for 9.5% | m for 13.7% | sweet-spot bat at those m, mph (m = 1 value) | mean fly-ball exit at those m, mph (exit x) |
|---|---|---|---|---|---|---|
| Youth (225) | POWER | 1.0% | 1.060 | 1.078 | 53.0 / 53.9 (50.04) | 62.6 / 63.3 (x1.042 / x1.055) |
| 13U (300) | POWER | 16.4% | 0.971 | 0.986 | 56.4 / 57.2 (58.04) | 73.6 / 74.4 (x0.980 / x0.990) |
| HS (380) | POWER | 15.8% | 0.969 | 0.989 | 66.9 / 68.3 (69.04) | 84.6 / 85.9 (x0.977 / x0.992) |
| MLB (400) | POWER | 36.7% | 0.903 | 0.920 | 66.8 / 68.1 (74.04) | 87.4 / 88.6 (x0.930 / x0.943) |
| Youth | NORMAL | 0.0% | 1.162 | 1.182 | 53.5 / 54.4 (46.04) | 62.2 / 63.0 (x1.116 / x1.129) |
| 13U | NORMAL | 1.4% | 1.055 | 1.073 | 57.0 / 58.0 (54.04) | 73.1 / 73.9 (x1.037 / x1.049) |
| HS | NORMAL | 4.1% | 1.037 | 1.057 | 67.5 / 68.8 (65.04) | 83.7 / 84.9 (x1.026 / x1.040) |
| MLB | NORMAL | 17.8% | 0.958 | 0.981 | 67.1 / 68.7 (70.04) | 86.2 / 87.6 (x0.971 / x0.987) |
A multiplier below 1 means the swing is already ABOVE the band at that level. Bat speed moves exit speed less than one-for-one (the collision law exit = e_a*v_pitch + (1+e_a)*v_bat, index.html:560-563, 599-604): a +6.0% bat speed (Youth POWER) is +4.2% mean fly-ball exit speed.
Hard bound: the proxy overstates hard contact (uniform oval), so the absolute m values are not a calibration against real hitters; they say where, in the page's own sampled population, the share crosses the band.

### Reading (INFERRED from the tables)
- On today's circle (i) at power 50 no swing produces a home run at Youth, 13U or HS and only POWER at MLB does (9.2%): the best ball's carry (Table 1) is below wallFt at every level and swing at power 50 except MLB POWER (420 vs 400 ft).
- Moving to Tin League's shape (ii) at power 50 turns on HRs with the NORMAL swing at 13U (1.4%), HS (4.1%) and MLB (17.8%), not Youth (0%: best carry 179 ft against a 185 ft wall at the LF line); POWER gets 16.4% (13U), 15.8% (HS), 36.7% (MLB), 1.0% (Youth). The HRs at power 50 under (ii) are all to the pull side (LF, bearing < -15) and the oppo side (RF), none to center except MLB POWER (89 of 357): at 13U, HS, and for NORMAL everywhere, the center wall (wallFt) is out of reach while the lines are 82-84% of it.
- Published fence floors (iii): the HS floors (300 / 350) and MLB floors (325 / 400) make HRs for HS at power 50 (13.8% NORMAL, 37.7% POWER) - far more than the 380 ft circle gives. Youth 200 ft flat gives 0% at power 50 (both swings: best carry 179 / 204 ft), 0.9% NORMAL P99 and 37.1% POWER P99; the Youth best ball carries 179-237 ft.
- Against the 9.5-13.7% band, profile (ii), power 50: POWER swing is above it at 13U, HS and MLB and below it at Youth (1.0%); NORMAL swing is above it at MLB only (17.8%), below it at Youth, 13U (1.4%) and HS (4.1%) (Table 3 has the multipliers).
- MLB, (i) vs (iii): same 400 ft CF, only the lines and gaps differ (325 ft at the lines vs 400 flat): 0% vs 20.4% for NORMAL P50.

### Sensitivity: fence height 2.4384 m (Tin League's) instead of 3.0 m on profile (ii), HR/FB % (3.0 m -> 2.4384 m)
| swing, power | Youth | 13U | HS | MLB |
|---|---|---|---|---|
| NORMAL 50 | 0 -> 0 | 1.4 -> 1.9 | 4.1 -> 4.7 | 17.8 -> 18.7 |
| NORMAL 99 | 4.2 -> 5.6 | 37.7 -> 39.1 | 17.8 -> 18.8 | 35.1 -> 36.3 |
| POWER 50 | 1.0 -> 1.6 | 16.4 -> 17.7 | 15.8 -> 17.7 | 36.7 -> 37.6 |
| POWER 99 | 26.4 -> 28.8 | 52.1 -> 52.7 | 38.1 -> 38.6 | 44.5 -> 45.6 |
(The check is on the ball's lowest point at the crossing against 2.4384 m; MEASURED, field `hrFbTLh` in `walls_output.txt`.)

## OPEN QUESTIONS
1. 13U on a 90 ft diamond: no published tournament fence spec was found (Perfect Game, USSSA, Babe Ruth 13-15 and Cal Ripken fence numbers not obtained; the Fort Dodge municipal PDF was blocked by Cloudflare and its 302/385/315 appears only in a search summary). Little League's own 300 ft (Junior/Senior, recommended) is the only primary figure; Table 1 (iii) at 13U is therefore the same as today's circle.
2. Real gap depths for HS/13U fields: published numbers are floors (HS 300 / 350, MLB 325 / 400); I did not find a primary source for typical built depths (Legion Report says HS CF is typically 350-400, secondary, not opened). Shape between lines and CF in (iii) is Tin League's, not a published rule.
3. NFHS wording is the 2017 rule book mirrored on a league site; not checked against the 2026 edition. State-association fence numbers (the task allowed one) were not looked up (the IESA PDF I opened is a field diagram with no fence number).
4. How the page's play scores a ball that crosses the fence at |bearing| > 45: I read only `solve()` returning -1 there (index.html:2020), not the call site's handling; the strict foul filter assumes foul.
5. Hit direction uses a right-handed batter only (the harness batter is "R"); a left-handed batter mirrors pull/oppo and the TL profile's 5 ft RF/LF asymmetry would flip.
6. The Tin game repo holds two fence shapes (SIM 330/389/400 symmetric vs exhibition drawing = TL's 325/395/330). Which one the owner means by "tin-league's depths" is read as the TL-sim one (the page's physics cites tin-league); say so if the Tin game's symmetric shape was meant.
7. Real Blast bat speeds, FanGraphs band applicability to youth levels (no published HR/FB for Youth/13U/HS; hr-research-findings.md Q5), and the uniform-oval proxy remain as in the earlier file.
