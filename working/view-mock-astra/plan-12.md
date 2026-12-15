# Plan 12 v2b - the Count's pitcher throws like Tin League's rated computer pitcher (SHEET-12)

Lead: SHEET-12 lead (successor), chain c20261215T005806ef6824. v1 = `artifacts/SHEET-12/plan-review-1/kept/plan.md`
(sha 7c17617d, FAIL: `artifacts/SHEET-12/plan-review-1/review.md`). v2 applies that review and the orchestrator's
rulings (`build-12/orchestrator-rulings.md`: finding 3 = Branch A; F3's one-row slice confirmed; `## Placement` gate).
v2b applies plan review 2 (v2 sha 6cb4774d, kept at `build-12/plan-12.v2-review2.md`, FAIL:
`artifacts/SHEET-12/plan-review-2/review.md`): its finding 1 by `build-12/r6-check.mjs` (section "R6 removal check"),
and its ten non-blocking items.
Base: commit 8877528 (CF committed); `index.html` sha256 de56f69e0b3db25e231874b52de3249dab7381a99ebb46e8d58821ea9e5aacb4
(7325 lines; the CF change moved lines, so every page line below is named by its TEXT, line numbers are at this sha).
Tin: `E:/dev/baseball-game-tin` @ 148e8f15, read only with `git show 148e8f15:<path>` / `git rev-parse 148e8f15:<path>`.
Plan-time probes (lead, node only, no Chrome), all in `build-12/`: `lead12_probe1.mjs`, `lead12_probe2.mjs`,
`lead-probe3.mjs`, `lead-probe4.mjs` (each imports `lead12_port.mjs` = lines 1-843 of the frozen measurement script plus
one export line) and their outputs `lead-probe1.txt`, `lead-probe2.txt`, `lead-probe4.txt` (probe 3 prints to the
console; its numbers are quoted under K-DRAWS); and `lead-probe5.mjs` -> `lead-probe5.txt` (a stand-alone prototype of
the generic `cut` and a `li` port, read against Tin's full table by `git show`).
The test plan's one home is `build-12/test-plan.md` (v3.1: v2 from plan review 1, v2.1/v2.2 lead changes, v3 from plan review 2, v3.1 from plan review 3); this plan cites its row
ids (T0-T21) and does not repeat the table.

## Facts the plan rests on (each measured or traced)
- F1. The measurement's port reproduces `results.txt` exactly at LI 1 (80/80, 5000 at-bats per level, seeds
  `s|pitch|<n>`): youth 58.0/0.2, 13U 54.3/0.2, HS 54.2/0.1, MLB 54.2/0.1; HS mean 1.64 in, <=3 in 81.6, <=6 in 93.4
  (`lead-probe1.txt`). Exact tallies (`lead-probe2.txt`, LI 1): youth 25847 pitches / 14990 strikes / 10 walks,
  13U 27624/14989/11, HS 27656/14993/7, MLB 27650/14995/5 (5000 PAs each).
- F2. Tin cases the measurement did NOT run pass on its port (`lead-probe1.txt`): U20 (`ReachBack.big_spot`),
  U22 (`control_2b_cases.gd:1043-1089`: `choose`, `tired`, `ceiling`, the hand oracle), the mph part of
  2a-L7 (`mph` at MAX == `now`), and L9's `reach_mph` dial moves `mph(95, 92, 1.25)` (94 -> 94.5). No STOP.
- F3 (orchestrator: CONFIRMED, one row). A pitch is only ever thrown at outs 0 with the bases empty: `game.outs` is set
  to 1 only in the strikeout and the out branches, both `terminal: true`; `advance()` sends a terminal result to
  `nextAtBat()`, which resets `outs: 0` before the next `startPitch`; `makePitch` always passes
  `TL.Regulation.EMPTY_BASES`. The slice is ONE row: inning 1, top (0), outs 0, bases mask 0, diff 0, 12 counts.
- F4. Tin's table (`data/pitch_leverage.json` @ 148e8f15, git blob ad3bf68479239678b59f7b3fe0054368db06e361):
  counts `0-0 ... 3-2` (12), diff -10..10, innings 9, 432 rows. Row `1,0,0,0` at diff 0 (list index 10):
  0.51 0.747 0.804 0.81 0.933 1.01 1.099 1.225 1.326 0.951 1.664 2.007.
- F5. At those LIs the page differs from the LI-1 measurement, slightly (`lead-probe2.txt`, same seeds, exact):
  youth 25853/14984/16 (57.96% zone, 0.32% walks, mean 1.666 in), 13U 27636/14989/11 (54.24, 0.22, 1.678),
  HS 27668/14992/8 (54.19, 0.16, 1.680), MLB 27662/14995/5 (54.21, 0.10, 1.680). Why: `MeterLaw.pressure` is 1.0 at
  LI <= `li_calm` 1.0 and grows above it (1.0778136 at LI 2.007, composure 80: `lead-probe4.txt`), which speeds the
  accuracy marker (`speed_mult`) and so widens the click scatter at the counts whose LI is above 1.
- F6. Uniforms the throw draws after `choose`'s three (`lead-probe2.txt`, 108k pitches): 8 in band; 6 + 4k past
  the band (k = the landing's tries, 1..`MAX_DRAWS`); seen 8, 10, 14, ... 38.
- F7. Today's readers of the retired miss (the R6 removal grep below, run at de56f69e): index.html (`PitchMiss`'s
  `MEAN_MISS_IN`, `EXCESS_KURTOSIS`, `NU`, `ANGLE_STEPS`, `_unit_mean`, `mean_m`, `offset`, `unit_mean`,
  `angular_mean`, `angular_average`, `oval_radius`, `t_mean`; the four LEVELS rows' `command:` and the `command`
  comment line; `makePitch`), pitch-check.mjs (P6's offset half, P7, `missShape`, `OFFSET_RANDFN`, `OFFSET_UNIFORMS`,
  `MISS_*`), shoot.mjs (:1517, S6 :1645-1647), strategy-cases.mjs (`MISS_TOL` :76, `LEAGUE_MISS_IN` :79,
  `LEVEL_LEAGUE` :80), and the RECORD `artifacts/pitcher-measure/tin-pitcher-measure.mjs` (`countLanding` :752-755,
  `countLevels` :671-684, both reached only in its `all` mode, :862).
- F8. `TAU`: tl-physics defines it among "GDScript built-ins the ported code calls" (index.html:416
  `const TAU = 2.0 * Math.PI;`) and exports those built-ins once, "shared with tl-play so each has one home"
  (:1628-1629 `Builtins: Object.freeze({ clampf, deg_to_rad, rad_to_deg })`). TAU is a GDScript built-in constant.
- F9. The page is one self-contained file: the browser harness serves the page's own source for EVERY URL
  (shoot.mjs:1983-1987: `createServer((req,res)=>{` ... `const source=readFileSync(PAGE_FILE,'utf8');` ... `res.end(`), and outside code joins the page by a verbatim
  paste kept equal by a check (park-home.js, index.html:5273, backstop-check K8). So a separate `.js` file cannot hold
  page code; a page job's "own file" is its own `<script>` block.

## Rulings applied (orchestrator, 2026-12-14, `build-12/orchestrator-rulings.md`)
- Finding 3 = Branch A: `artifacts/pitcher-measure/` is a RECORD, not live code. R6's removal applies in full:
  `PitchMiss.offset` and its helpers, `LEVELS.command`, pitch-check P6's offset half, P7 and `missShape`,
  `LEAGUE_MISS_IN`, `LEVEL_LEAGUE` and `MISS_TOL`. The artifact's `parity` mode keeps running; its `all` mode stops,
  and a new `artifacts/pitcher-measure/NOTE.md` says so (B1 step 9).
- F3: one row (above).

## Rulings 7-10 applied during the build (orchestrator, 2026-12-15; lead 4's record, after plan review 3's PASS)
- Ruling 7 (after B0's STOP): the stale swing shots are bb-q1238; B2 judges every shot against B0's
  `build-12/base-shots/` and adopts its own captures (sheet-B2 "Shots").
- Rulings 8-10 (after B2's STOP on S5): S5 is rewritten for the new pitcher. RETIRED: SHEET-8's `BAND_STEP_MIN = 3`
  (strategy-cases.mjs), the at-least-3-points step of the heart and waste shares between intents. Why: it held only
  with the retired wide miss (base run smallest step 5.57 at HS, `build-12/base-strategy.txt:27`); the ported 80/80
  pitcher lands about 1.68 in from its aim, so each intent stays in its own band and the step is 0.00
  (`build-12/B2-strategy.txt:27`). New S5 (shoot.mjs `strategyRun`): each (intent, kind, aimed band) group lands most
  often in the band its own aim is in, the aim read from the page through `band_of` (reading 2, ruling 9; the
  positional reading fails at Youth by Tin's design, `build-12/s5/strategy.txt`); the heart share falls strictly and
  the waste share does not fall along `BAND_ORDER`; the heart/attack half (`sameAims` within POINTS) unchanged.
  Measured on index.html ba018e53 (`build-12/s5/r2-strategy.txt`): 52 PASS, 0 FAIL; smallest aimed-band share 87.0
  (youth), 88.5 (13u), 90.4 (hs), 91.1 (mlb). Can fail (ruling 10, `build-12/mutants/`): MU-s5-edge (EDGE aimed at
  CHASE) fails S5 at all four levels on the heart fall AND the waste hold (`build-12/s5/mu-edge.txt`); MU-s5-miss20
  (`makePitch`'s miss x 20, the aim untouched) fails S5 at all four levels on the own-band clause alone
  (`build-12/s5/mu-miss20.txt`). The ruling's example factor 10 does NOT fail S5 (smallest aimed-band share 44.5,
  `build-12/s5/mu-miss10.txt`): the bands are wide enough that a 16.8 in mean miss still lands most in the aimed band.
  Patch: `build-12/s5/lead4_s5_r2_patch.py` (from reading 1's a5546179 to 732b9af4).

## Placement (gates g-1508 and g-1510)
Job counts are counted on the file at de56f69e. "Block" = one `<script id>` of index.html (F9: a page job's own file).
| Responsibility | Lands in (file / block, function) | What it already owns (jobs, counted) | Why this is its home | Generic over (and what it fixes, with the reason) |
|---|---|---|---|---|
| `TAU` exported | index.html `tl-physics`, the `Builtins` export line (`Builtins: Object.freeze({ clampf, deg_to_rad, rad_to_deg })` -> add `TAU`) | tl-physics: 18 exported objects, one per ported Tin League physics file, plus `Builtins` (3 GDScript built-ins) | F8: TAU is a GDScript built-in already defined there; `Builtins` is the one shared home of built-ins. Not a new job: one more member of an existing one. tl-pitching reads it as `const { deg_to_rad, TAU } = TL0.Builtins;` | every block that ports GDScript; fixes nothing |
| Port of bisect.gd | `tl-pitching`, new object `Bisect` | tl-pitching: 8 objects, ONE per Tin file (`Count`, `PitchFeel`, `Pitch`, `AttackZones`, `PitchRoles`, `PitchingPlans`, `Pitcher`, `PitchMiss`) - the block's one job is "Tin League's pitching code", its unit one object per Tin file | SHEET-12 R6 names `tl-pitching`; orchestrator ruling 3: a Tin port goes in its matching tl-* block beside the object of the Tin file it ports. Each port below is a new object = a new Tin file, the block's own unit of ownership | line-for-line port of scripts/core/bisect.gd, generic as Tin is (any monotone function, any bracket) |
| Port of pitch_spot.gd | `tl-pitching`, new `PitchSpot` | as above | as above | line-for-line port of pitch_spot.gd, generic as Tin is |
| Port of pitcher_ratings.gd | `tl-pitching`, new `PitcherRatings` | as above | as above | line-for-line port of pitcher_ratings.gd (only `REACH_BACK_UNRATED`, R6), generic as Tin is |
| Port of stamina.gd | `tl-pitching`, new `Stamina` | as above | as above | line-for-line port of stamina.gd, generic as Tin is (any tiredness f; the Count passes 0, R2) |
| Port of meter_law.gd | `tl-pitching`, new `MeterLaw` | as above | as above | line-for-line port of meter_law.gd, generic as Tin is (any rating, f, LI, composure, dials) |
| Port of computer_meter.gd | `tl-pitching`, new `ComputerMeter` | as above | as above | line-for-line port of computer_meter.gd, generic as Tin is |
| Port of reach_back.gd | `tl-pitching`, new `ReachBack` | as above | as above | line-for-line port of reach_back.gd, generic as Tin is (any bases array; `Regulation.EMPTY` for Tin's null, the page's base convention) |
| Port of leverage.gd, with the slice | `tl-pitching`, new `Leverage` (`BASE_BITS`, `bases_mask`, `li`, and the generated `TABLE` + `SITUATION` lines) | as above | as above; `TABLE`/`SITUATION` are Tin's data cut by `leverage-slice.mjs`, pasted from its output (one home: the script's `COUNT_SITUATION` and `COUNT_SLICE`) | `li`/`bases_mask`: line-for-line port of leverage.gd, generic over any table in Tin's format and any state. The pasted DATA is fixed to R3's one row: the sheet orders "only the slice of the table the Count can reach"; a wider slice is one re-run of the script with another slice |
| Port of session.gd's computer throw (`meter_arm_for`, `velocity_choice`, `computer_clicks`, the `:576-585` computer branch as `throw`) | `tl-pitching`, new `ComputerPitch` | as above | as above; session.gd is not one of the block's files today, and its computer-throw functions get their own object (the session's other jobs are not ported) | generic over any card (control per kind, composure, tilt, reach-back), f, LI, count, bases, rated speed, dials and uniform stream; fixes nothing to the Count |
| Port of pitcher.gd `mph_for` | `tl-pitching`, the existing `Pitcher` object (pitcher.gd's), new member `mph_for(rated_mph, tiredness)` | as above | the object of the Tin file it ports (ruling 3), under Tin's own name; it takes his rated speed as an argument where Tin reads `rated_mph(kind)`, because the Count's rated speed is the level's (R4) | line-for-line port of pitcher.gd:162-163, generic over any rated speed and tiredness |
| Retired miss removed (Branch A) | `tl-pitching` `PitchMiss` (12 members out; `LONG_SD_IN`, `SHORT_SD_IN`, `AXIS_RATIO`, `POOLED_TILT_DEG`, `turned` stay: the port reads them) | as above | deletion only | n/a (deletion) |
| Cut and emit an LI slice | NEW file `leverage-slice.mjs` (beside the checks) | new: one job | its own file: a Tin-data cutter used by B1 and by pitcher-check; no existing file cuts Tin data | generic over the slice and the source: `cut(table, slice)` takes any `{ innings, halves, outs, masks, diff_min, diff_max }` inside Tin's table, `sliceSource(table, blob, slice, situation, source)` any situation, and `tinTable(repo, commit, path)` / `tinBlob(repo, commit, path)` any source; the CLI reads optional `--slice` / `--situation` JSON. Fixed, each as ONE named default with its reason (MUST-PLAN 2): `COUNT_SITUATION` and `COUNT_SLICE` = R3's row (F3, orchestrator ruling 2), and `TIN_SOURCE` = R7's pinned source (the record the page comment and K-LI-TABLE compare). Proven generic by K-LI-TABLE's second slice |
| The throw's node checks (parity, LI, draws, mph) | NEW file `pitcher-check.mjs` | new: one job | pitch-check.mjs already owns the plan/aim/zone rows (P0-P9); the throw is a separate job, so its own check file (MUST-PLAN 4) | generic over the page (`argPage`, as every check); its rows are fixed cases by design (Tin's test literals and the lead probes' numbers) |
| P6's offset half, P7, `missShape` removed | `pitch-check.mjs` | plan/aim/zone node checks (one job) | deletion only | n/a (deletion) |
| The Count's pitcher card (R1), fresh arm (R2), meter dials (`PITCHER_CARD`, `PITCHER_TIREDNESS`, `METER_DIALS`) | index.html app module (`<script type="module">`, :4831-7320), its TUNING CONSTANTS section, beside `PITCH_TYPES` | the app module: about 2,490 lines doing at least 8 jobs (rendering, camera, input, swing, fielders, look-around, HUD, the Count's pitch making: `LEVELS` speeds, `PITCH_TYPES`, `makePitch`) | Why no new file fits: (1) F9, no outside file can hold page code; (2) a new block would split the Count's per-pitch data - `PITCH_TYPES`' speed ratios and `LEVELS`' mph, which the throw reads as his rated speed (R4) - across two blocks while `makePitch` reads all of it; the card is the Count's own data (bb-1503), not a Tin port, so no tl-* block owns it. It adds data to the existing "pitch making" job, not a new job | the card is DATA in Tin's card shape, keyed by pitch kind (any kind list; the three are `PITCH_TYPES`' kinds); fixed to one card at every level by R1 (bb-1503; IQ and full-speed cards wait, bb-q1209/q1210). Tiredness fixed at 0 by R2 (no pitch count yet). Dials are Tin's defaults |
| The Count's bases at a pitch (`PITCH_BASES`, replacing the `TL.Regulation.EMPTY_BASES` literal in `makePitch`) | app module, beside the card | as above | as above; one home of "the Count pitches with the bases empty", read by `makePitch` (twice) and `pitchLeverage` | fixed to empty bases by F3 (the Count has no runners); a runner model would replace this one constant |
| The Count's leverage now (`pitchLeverage(outs, balls, strikes)`, the Count's form of session.gd:439-447 `leverage_now`/`_leverage_at`) | app module, directly above `makePitch` | as above | it is the Count's form of Tin's session-level `leverage_now`: it binds the Count's fixed bases (`PITCH_BASES`) and the slice's `SITUATION` for `makePitch`, whose callers pass outs and the count; Tin's own form is a session function, not a Leverage member. Same "why no new file" as the card | generic over outs and count; inning, half and score read from `TL.Leverage.SITUATION` (the slice's own record), bases from `PITCH_BASES` |
| `makePitch` throws by `ComputerPitch.throw` (changed) | app module, `makePitch` (existing) | as above | existing function, existing job; the change only swaps its miss call and speed | generic over level, count, pitch number, kinds, outs and an optional LI (the proof's LI 1) |
| `LEVELS.command` removed and its comment line | app module `LEVELS` | as above | deletion only | n/a (deletion) |
| Strategy rows S12-S14 (browser), S6 narrowed | `shoot.mjs` `strategy` spec (existing rows S1-S11 of the pitcher's strategy) | shoot.mjs: the browser harness (Chrome, CDP, page server, proof hook) plus about 22 specs - many jobs | Why no new file fits: S12-S14 call `makePitch`, which exists only in a browser page (module scope, exposed by the harness's proof hook, shoot.mjs:1983-1987); the harness is not exported, so a new file would copy it (contact-probe.mjs's own copy at :370 is old debt, not a model). The rows join the spec that already checks this pitcher | generic over every level in `LEVELS` (loop, not a level list); the at-bat count and seed key are the measurement's (5000, `s|pitch|<n>`), fixed so the tallies compare exactly |
| S12-S14's expected values (`PITCHER_LI1`, `PITCHER_PAGE_LI`, `measureRow`) | `strategy-cases.mjs` | one job: "the ONE home of the pitcher-strategy checks' expected values" (its header, :1-4) | S12-S14 are strategy rows; their expected values belong to that one stated job | `measureRow(level, section)` reads any level's row of results.txt by its label; the tallies are fixed literals from `lead-probe2.txt` (expected values by design) |
| `MISS_TOL`, `LEAGUE_MISS_IN`, `LEVEL_LEAGUE` removed | `strategy-cases.mjs` | as above | deletion only | n/a (deletion) |
| The R6 removal check (T17) | NEW file `build-12/r6-check.mjs` (lead-written at plan time; builders run it, never edit it) | new: one job (read the live files for any retired name still referenced or defined, and check `TL.PitchMiss`'s members at run time) | its own file: a one-job check of this sheet's removal, kept with the job's records; no existing check reads for retired names (pitch-check P0 only asserts `PitchMiss` exists, K0 only the new members). Fails loudly: an unknown stage throws `r6-check: stage must be one of b1,b2`, a missing file throws from `readFileSync`, every hit is printed as file:line, last line `R6: FAIL <n> hits` with exit 1 | generic over the stage (`b1`: index.html and pitch-check.mjs; `b2`: all four live files, from `STAGE_FILES`) and the J folder (optional second argument, default the folder above the script), so it runs unchanged on scratch copies (`lead-r6-sim.txt`). Fixed to Branch A's retired names (`RETIRED_MEMBERS`, `RETIRED_METHODS`, the pitch-check constants) and the five kept `PitchMiss` members, each list named once at the top: the names ARE the job (F7, orchestrator ruling 1) |
| A pitch's landing, aim and their bands (`pitchPlace`, added by lead 4 for S5, ruling 9) | `shoot.mjs`, new top-level function `pitchPlace(p, L, zone)` beside `strategyRun`, sent into the page as source like `aimRingError` | shoot.mjs: as the row above (the harness plus about 22 specs) | its two readers are both strategy-spec page functions (`strategyRun` S4-S7, `strategyShot`), which run in the page from source, so it must be a function of this file sent with them; it replaces `strategyShot`'s own inline `bands` copy of the same rule, so the rule has one home | generic over any pitch, level and zone; fixes nothing |
| The record's status line | NEW `artifacts/pitcher-measure/NOTE.md` | new | orchestrator ruling 1 (the folder has no README) | a one-line record of this folder; nothing generic to it |

## Failure behavior (g-1511, "No silent failure")
Each new piece, what it raises or records on bad input; every fallback is Tin's own, stated in a comment, and leaves a
trace.
| Piece | Bad input or edge | What happens (and where it shows) |
|---|---|---|
| `leverage-slice.mjs` `tinTable`/`tinBlob` | repo, commit or path wrong; git missing | `execFileSync` throws with git's stderr; the CLI exits non-zero; nothing is printed to paste |
| `leverage-slice.mjs` `cut` | a slice key not in Tin's table, a diff range outside it, a slice field missing or not an integer list | throws `Error("leverage-slice: <what> outside the table: <key or range>")` (prototype: `build-12/lead-probe5.mjs`) |
| `leverage-slice.mjs` CLI | `--slice`/`--situation` not valid JSON | `JSON.parse` throws; exit non-zero |
| `Leverage.li` | an outs, mask or count off the pasted slice | Tin's stated fallback (leverage.gd:35-36 "A missing row or count is an error, and reads as the average pitch, 1.0"): `console.error("Leverage: no LI for row <key> count <b>-<s>")` and 1.0. Trace: the console line; every browser spec fails on `Console errors` > 0, and K-LI-READ asserts an off-slice read (outs 1) returns 1.0 AND logs exactly that line (console.error captured in the row) |
| `ComputerPitch.meter_arm_for` / `velocity_choice` | a kind with no entry in `card.control`; a card missing `composure`, `tilt_deg` or `reach_back` (not a finite number) | throws `Error("ComputerPitch: the card has no control for <kind>")` / `Error("ComputerPitch: the card's <field> is not a number")` (the card replaces Tin's `rating_of`, so its lookup must not return `undefined` into the math) - a K0 sub-check calls it with "slider" and expects that error |
| `MeterLaw.landing_in` past the band | 40 tries (`MAX_DRAWS`) all inside the oval | Tin's rule, ported line for line (meter_law.gd:95, :398): the last try is pushed out past the oval, so a past-band landing is always outside it. Not silent in the record: K-DRAWS (b) prints how many of its 10,000 throws reached k = 40 (F6: the largest k in 108k pitches was 8) |
| `MeterLaw.gauss` | a uniform of exactly 0 | redrawn (meter_law.gd:358-365), Tin's rule; K-DRAWS counts the draws |
| `Bisect.solve` | a predicate that never changes over the bracket | converges on the end it never leaves and returns that, as Tin's does (bisect.gd:12-19); callers are Tin's ported ones only, on brackets Tin's own tests cover (2a rows) |
| `makePitch` | `plan.kind` not in `PITCH_TYPES` | unchanged from today: `type` is undefined and `type.speedRatio` throws a TypeError before the throw (loud, the page's console error) |
| `pitchLeverage` | an outs or bases state off the slice | reaches `Leverage.li`'s console error above |
| `pitcher-check.mjs` | any row throwing | `checker()`'s `row` records it as `[FAIL]` with the stack's first lines (tl-blocks.mjs:91-109, `checker()` and its `function row(name, body)`); last line `PITCHER: FAIL <ids>`, exit 1 |
| `NOTE.md` / the record | `all` mode run after the removal | throws at `countLevels` ("LEVELS row ... lacks curves or command"); recorded by B1 step 9 |

## Base run (g-1511, "Checks stay true") - B0, before any change
Every check this job runs after its change is run first on the UNCHANGED page (index.html de56f69e), so a failure that
exists before SHEET-12 is named, not inherited: the four node checks plus `pitch-check`, and the capped specs
`strategy`, `swing`, `check`, `look`, `owner` and `contact-probe.mjs youth 2 A` (the sheet's Proof set; contact-probe
reads `index.html` by name, contact-probe.mjs:372, so the base run must happen before B1 edits it). Known before the
run: `follow` crashes (open-list item bb-q1230) and is not run, before or after. Any other base failure is a STOP:
the lead reports it to the orchestrator with its log, to be tied to an open-list item (or fixed by a ruling) before B1
starts. B0's captures (`build-12/base-shots/`) are the pre-change captures B2 compares against.

## MUST-PLAN 1 - where each port lives, and the draw order
All new ports go in the `tl-pitching` block, after `PitchMiss` (they read `PitchMiss.AXIS_RATIO`, `turned`,
`POOLED_TILT_DEG`), each member with its Tin file:line at 148e8f15, copied from the measurement script's port (its
lines are cited; R6 "reuse its code"), and exported through the block's one `Object.freeze(Object.assign(...))`.
`gauss` reads `TAU` from `TL0.Builtins` (F8): the block's destructuring line `const { deg_to_rad } = TL0.Builtins;`
becomes `const { deg_to_rad, TAU } = TL0.Builtins;`.
| Object | Members (Tin source, scripts/game/ unless named) | From the measurement script |
|---|---|---|
| `Bisect` | `solve` (scripts/core/bisect.gd:12-19) | :86-99 |
| `PitchSpot` | `RATING_MIN`, `RATING_MAX`, `PERCENT` (pitch_spot.gd:18,19,22) | :48-53 less `DEFAULT_RATING` (unread) |
| `PitcherRatings` | `REACH_BACK_UNRATED` 0.5 (pitcher_ratings.gd:33) | :56 |
| `Stamina` | `MISS_AT_EMPTY` (:18), `MPH_AT_EMPTY` 3.0 (:16), `miss_scale` (:64-65), `mph_loss` (:53-54) | :78-84 + `mph_loss` new |
| `MeterLaw` | every constant and function of the measurement's :102-308, plus `MPH_EASE` 0.12 (meter_law.gd:75), `reach_mph: 2.0` in `dials()` (:126), `over` (:199-200), `mph` (:320-321) | :102-308 |
| `ComputerMeter` | :311-366 as is | :311-366 |
| `ReachBack` | :369-416, with `big_spot(strikes, bases)` ported line for line from reach_back.gd:51-52 (counts the bases that are not `Regulation.EMPTY`, where Tin counts non-null) | :369-416 (its `big_spot` took a runner count) |
| `Leverage` | `BASE_BITS` [1,2,4] (leverage.gd:11), `bases_mask` (leverage.gd:25-30, `!== Regulation.EMPTY` for Tin's `!= null`), `li` (leverage.gd:37-45: clamps, then `console.error` and 1.0 on a missing row or count, as Tin's `push_error` and 1.0), and the two generated lines `SITUATION` and `TABLE` (MUST-PLAN 2) | new |
| `ComputerPitch` | `meter_arm_for(card, kind, f, li, d)` (scripts/exhibition/session.gd:454-456), `velocity_choice(card, f, strikes, bases, d, uniform)` (:472-478), `computer_clicks(card, kind, f, li, target, ceiling, d, uniform)` (:462-466), `throw(card, kind, f, li, strikes, bases, rated_mph, d, uniform)` (session.gd:576-585 computer branch, and `EffortThrower.mph_for` meter_law.gd:188-189) | `computerLanding` :426-436 split into Tin's three session functions |
`throw` returns `{ shift: [x, y] metres (landing_in / Units.M_TO_IN, session.gd:585), effort: c.effort, mph:
MeterLaw.mph(rated_mph, Pitcher.mph_for(rated_mph, f), c.effort, d) }`. `Pitcher.mph_for(rated_mph, tiredness)`
(pitcher.gd:162-163) joins the existing `Pitcher` object: `maxf(0, rated_mph - Stamina.mph_loss(tiredness))`.
The card (R1) is `{ control: {kind: rating}, composure, tilt_deg, reach_back }`; `meter_arm_for` reads
`card.control[kind]` where Tin reads `pitcher.rating_of(kind)`, and `card.tilt_deg` where Tin reads the arm slot.

The block header (`<script id="tl-pitching">` comment) gains: the new objects' source commit 148e8f15 (the old members
stay at 1841a2a0 / e2fa660c^), the measurement script as the port's reference, and the deliberate differences:
`big_spot`/`bases_mask` on `Regulation.EMPTY`; one seeded stream where Tin has `pitcher_rng` and `cpu_meter_rng`;
`Pitcher.mph_for` takes his rated speed as an argument where Tin reads `rated_mph(kind)` (the Count's rated speed is
the level's, R4);
`throw` is an EXTRACTION of session.gd:576-585's computer branch (Tin has no function of that name); the card object
stands in for `rating_of` / the arm slot. Its "Not ported" list loses `PitchSpot` and gains what stays unported
(PitchMeter, cost, reach_scale, `reach_cost`, `reach_stamina`, effort_at, velocity_at/time, oval_axes_in,
EffortThrower.flight_spin/miss_for, `PitchSpot.DEFAULT_RATING`, `SLOT_TILTS`/`tilt_deg`). The two header sentences
about `PitchMiss.offset` (the "miss draw ... the Count's pitcher still throws by it" sentence and the
"`PitchMiss.mean_m(league)` takes the league" difference) are replaced by one: "The retired league-mean miss
(pitch_miss.gd@e2fa660c^ `offset`) was removed by SHEET-12 (bb-1500); `PitchMiss` keeps only the oval shape and tilt
the meter law reads." (wording must not contain the text `PitchMiss.offset`, so the removal grep reads 0.)

Draw order per pitch: ONE stream `TL.PlayCount.Rng(seededRandom(\`${seed}|pitch|${number}\`))` (unchanged), uniforms
through `rng.randf`:
1. `PitchingPlans.choose`: randf (role), randf (kind), randi (cell) - 3 uniforms (unchanged, pitch-check P6).
2. `velocity_choice`: `u_reach`, then `u_push` - always both (session.gd:472-478).
3. `ComputerMeter.clicks`: `gauss` for the velocity click, then `gauss` for the accuracy click - 2 uniforms each
   (a uniform of exactly 0 is redrawn, meter_law.gd:358-365).
4. `landing_from_click`: `glide` draws nothing at f 0 (< `exhausted_f`); `landing_in` draws one `gauss` in band, or
   two per try past the band (up to `MAX_DRAWS` tries).
So 3 + 8 in band, 3 + 6 + 4k past it (F6). Tin's two streams become one, choose's draws first, as the measurement did.

## MUST-PLAN 2 - the LI slice
- Cut by a new script `leverage-slice.mjs` (beside the checks), generic over the source and the slice (Placement):
  - `tinTable(repo, commit, path)` (`git -C <repo> show <commit>:<path>`, parsed) and `tinBlob(repo, commit, path)`
    (`git -C <repo> rev-parse <commit>:<path>`).
  - `cut(table, slice)` with `slice = { innings, halves: [...], outs: [...], masks: [...], diff_min, diff_max }` ->
    a table in Tin's own format holding exactly Tin's rows for innings 1..`innings` x halves x outs x masks, each row
    cut to diffs `diff_min..diff_max`: `{ counts: table.counts, diff_min, diff_max, innings, rows }` (keys built from
    the slice in Tin's `"<inning>,<half>,<outs>,<mask>"` form, never typed; a slice outside the table throws). Tin's
    clamps then read the cut table as they read the full one inside its range, and any read outside it is a missing
    row (`console.error` + 1.0).
  - `sliceSource(table, blob, slice, situation, source)` -> the page lines: the comment naming the source (repo,
    commit, path, blob) and this script; `SITUATION: <JSON of situation>,`; `TABLE: <JSON.stringify(cut(table,
    slice))>,`.
  - ONE named default each, with its reason: `TIN_SOURCE = { repo: "E:/dev/baseball-game-tin", commit: "148e8f15",
    path: "data/pitch_leverage.json" }` (R7's pinned source); `TOP_HALF = 0` (scripts/game/rules.gd:32
    `const TOP := 0`); `COUNT_SITUATION = { inning: 1, half: TOP_HALF, diff: 0 }` (R3: inning 1, top, tied;
    orchestrator ruling 2); `COUNT_SLICE` built FROM `COUNT_SITUATION` plus F3's `outs: [0]`, `masks: [0]`
    (`{ innings: S.inning, halves: [S.half], outs: [0], masks: [0], diff_min: S.diff, diff_max: S.diff }`, comment:
    F3's trace).
  - CLI: `node leverage-slice.mjs [--slice '<json>'] [--situation '<json>']` prints `sliceSource(...)` with the
    defaults for what is not given. `build-12/leverage-slice.txt` keeps the default run's output and the builder pastes
    it verbatim into `Leverage`. The situation's one home is `COUNT_SITUATION` in this script (v1's page-side
    `PITCH_SITUATION` and `Leverage.TOP` are gone).
- Stored: `TL.Leverage.SITUATION` and `TL.Leverage.TABLE`. With innings 1 and diff 0..0, Tin's clamps read every
  inning as the first and every score as tied; an outs or mask off the slice is a missing row: `console.error` + 1.0
  (Tin's contract), which the browser specs count as a console error.
- Read: `pitchLeverage(outs, balls, strikes)` in the app module = `TL.Leverage.li(S.inning, S.half, outs,
  TL.Leverage.bases_mask(PITCH_BASES), S.diff, balls, strikes)` with `S = TL.Leverage.SITUATION` (session.gd:445-447's
  argument order).
- Proof (T4, T5): the page's `TL.Leverage.TABLE` deep-equals `cut(tinTable(TIN_SOURCE...), COUNT_SLICE)` and
  `TL.Leverage.SITUATION` deep-equals `COUNT_SITUATION`; `tinBlob(...)` equals the blob in the page comment and
  ad3bf684...; for each of the 12 counts `TL.Leverage.li(S.inning, S.half, 0, 0, S.diff, b, s)` equals the FULL
  table's `rows["1,0,0,0"][S.diff - diff_min][i]` (index never typed); `bases_mask` gives 0 for `EMPTY_BASES` and 5
  for `[7, EMPTY, 9]`; and `cut` on a second slice (`{ innings: 2, halves: [0, 1], outs: [0, 2], masks: [0, 7],
  diff_min: -1, diff_max: 1 }`) equals the full table on every one of its 16 rows x 3 diffs x 12 counts (the
  generic path, not only the Count's row; `build-12/lead-probe5.txt`: 576 reads, 0 differ); and an off-slice read
  (`li` at outs 1) returns 1.0 AND logs exactly one `console.error` line "Leverage: no LI for row 1,0,1,0 count 0-0"
  (K-LI-READ captures console.error for that call); and `cut` with `outs: [3]` throws (Failure behavior).

## MUST-PLAN 3 - makePitch and every reader of the pitch object
New module constants beside `PITCH_TYPES` (one home each; Placement rows): `PITCHER_CARD` (R1, comment quoting
bb-1503: `{ control: { "four-seam": 80, changeup: 80, curveball: 80 }, composure: 80, tilt_deg:
TL.PitchMiss.POOLED_TILT_DEG, reach_back: TL.PitcherRatings.REACH_BACK_UNRATED }`), `PITCHER_TIREDNESS = 0` (R2:
fresh arm, no pitch count yet), `METER_DIALS = TL.MeterLaw.dials()` (Tin's defaults, as a session's `dials`),
`PITCH_BASES = TL.Regulation.EMPTY_BASES` (F3); function `pitchLeverage` directly above `makePitch`.
`makePitch(level, balls, strikes, number, kinds = [], outs = 0, li = pitchLeverage(outs, balls, strikes))`:
the same stream and `choose` call (bases `PITCH_BASES`); `type` found from `plan.kind` BEFORE the throw; then
`const thrown = TL.ComputerPitch.throw(PITCHER_CARD, plan.kind, PITCHER_TIREDNESS, li, strikes, PITCH_BASES,
level.mph * type.speedRatio, METER_DIALS, rng.randf)`; `miss = thrown.shift`; x, y from `aimM + miss` exactly as
today; the pitch is `{ type, x, y, speed: thrown.mph, effort: thrown.effort, number, situation, intent, role, aim,
miss }`, then `inZone` as today. `li` is a parameter so a proof can throw at LI 1 (S12). Callers today pass 4 to 6
arguments (shoot.mjs:596 passes 4: `makePitch(levelData,1,2,n)`, outs defaults to 0); none passes `li`, so every one
gets the Count's own LI. The comment above `makePitch` is rewritten to say this. `LEVELS` loses `command:` in its four
rows and the `command` comment line.
Readers (grep `\.speed\b`, `\.miss\b`, `inZone`, `pitch\.x`, `makePitch` over index.html, shoot.mjs,
contact-probe.mjs):
- `speed`: `throwPitch` -> `TL.PitchPath.make(..., pitch.speed, ...)` (the flight) and the review text
  `${pitch.type.name}, ${speed} mph` - both now get Tin's effort speed (e.g. MLB fastball 93.63 at effort 0.95, 95.0
  on a 1.10 reach-back). `shoot.mjs` :612 and :753 print it; `contact-probe.mjs` :106 records and :121 replays it
  (self-consistent). Fixture pitches that set their own speed (`index.html` rig `throwPitch({... speed: L.mph})`,
  `shoot.mjs` `startMiddle` :1031 and `throwAt` :1036, and :706, :736) are unchanged; `L.fastballMs` and the guide
  line stay the level's rated speed.
- R15 (shoot.mjs:1355-1357) is a RULE on speed, not a print: "the latest tap on the level's slowest pitch" thrown by
  `throwAt` at the RATED speed (:1036). A thrown pitch can now be slower (down to `MeterLaw.mph(R, R, EFFORT_FLOOR)`,
  about 0.916 R). R15 is unchanged (out of this sheet's settled scope); B2 records each level's R15 margin (today about
  1.0-1.26 s) beside S14's minimum mph per kind, and FOR THE BACKLOG proposes R15 read the floor speed (P3).
- `miss`: stays, `[x, y]` metres, now Tin's landing (`thrown.shift`). Its one reader, S6's residual
  (`shoot.mjs` :1610), still holds to EXACT.
- `x`, `y`, `inZone`: same meaning, new values (the landing moved); readers unchanged.
- `effort`: new, read by S14.
- S6's mean-miss part compared against the RETIRED league mean: it goes (Branch A); S6 keeps the residual and prints
  the mean.

## MUST-PLAN 4 - parity rows
A NEW check file `pitcher-check.mjs` (Placement), same kit as pitch-check: `argPage`, `loadTL(["tl-physics","tl-play",
"tl-pitching"], page)`, `checker().row`, last line `PITCHER: PASS n` / `PITCHER: FAIL <ids>`, exit 1 on a failure.
It imports `leverage-slice.mjs` for the LI rows. Rows (test-plan.md T1-T8, T16, T17; expected values are Tin's test
literals, copied from the measurement's `parityRows` :459-665 where it has them, else from the Tin case cited or the
lead probe named, never from the code under test):
K0 load (`TL.MeterLaw`, `ComputerMeter`, `ReachBack`, `Stamina`, `Bisect`, `Leverage`, `ComputerPitch`, `PitchSpot`,
`PitcherRatings` present; `TL.Builtins.TAU === 2 * Math.PI`; `ComputerPitch.meter_arm_for` on the card with kind
"slider" throws "ComputerPitch: the card has no control for slider"; the same call on a copy of the card with
`composure` deleted throws "ComputerPitch: the card's composure is not a number" (review 3, T7 v3.1)); 2a-L1, 2a-L2, 2a-L3, 2a-L4 (room part), 2a-L5, 2a-L6,
2a-L7 (mph part: `mph(rated, now, 1.0)` == `now` for Tin's slider at velocity 0.7, f 0.6 - rated from the Tin row's own
inputs is not portable, so the row uses rated 90, now = `Pitcher.mph_for(90, 0.6)` = 88.2 and states it; cost skipped),
2a-L9 (16 of 18 dials: the defaults AND the moves of the 16 dials in the ported `dials()` - the measurement's 15 plus
`reach_mph`, whose output is `mph(95, 92, 1.25)`; `reach_cost` and `reach_stamina` are NOT ported (no reader, R6) and
not checked: the row names them as skipped), RC-R2, RC-U1, RC-U6, 2b-U1, 2b-U2, 2b-U4, U20 (bases arrays with
`Regulation.EMPTY` for null), U22 (literals and the hand oracle `_red_edge` from control_2b_cases.gd:1018-1021,
1043-1089; its id is "U22", `_u22` :1087), plus lead rows:
- K-MPH: `mph(95, 92, 0.5)` = 86.3 and `mph(95, 92, 1.25)` = 94 (meter_law.gd:318-321's mock formula, literals
  0.12 and 2), `Pitcher.mph_for(95, 0)` = 95, `Pitcher.mph_for(95, 1)` = 92 (stamina.gd:16), to 1e-12.
- K-LI-TABLE, K-LI-READ: MUST-PLAN 2.
- K-DRAWS: (a) a scripted stream through `ComputerPitch.throw(card 80/80, "four-seam", 0, 1.0, 2 strikes,
  EMPTY_BASES, 90, dials)`: [0.1, 0.9, 1, 1, 1, 1, 1, 1] (u_reach 0.1 < 0.5 in a big spot -> reach; each gauss pair
  (1, 1) gives 0) - want 8 draws, effort exactly 1.10 (C9_REACH), mph 90 + 2 x 0.4 = 90.8 to 1e-12, |shift| <= 1e-12 m
  (`lead-probe3.mjs` on the measurement port: 8 draws, effort 1.1, shift ~1e-29 in);
  (b) 10,000 seeded throws (mulberry32) at strikes 0-2: every draw count is 8 or 6 + 4k with 1 <= k <= 40, and the
  row prints how many reached k = 40 (Tin's push-out rule ran; Failure behavior).
- K-LI-PRESS (T8): one scripted stream, the 16 values of `lead-probe4.mjs`'s `STREAM` cycled, through
  `ComputerPitch.throw(card 80/80, "four-seam", 0, li, 2 strikes, EMPTY_BASES, 90, dials)` at li 1.0 and at li
  2.007: `shift[i] * Units.M_TO_IN` equals, to 1e-12 in, (0.017232328459905973, -0.11482251970335834) at 1.0 and
  (0.020018489834928800, -0.13338728128648561) at 2.007 (`lead-probe4.txt`, sha256 aba0465f..., the measurement's
  port at those LIs: 8 draws each); and the two differ.
Mutants (scratch copies `build-12/mutants/<id>/index.html`, one exact-text replacement each, which must match once;
killed only by the named `[FAIL]` line):
| id | change | must fail |
|---|---|---|
| MU-band | `SHRINK: 0.4` -> `0.5` | 2a-L2 |
| MU-landing | `LATE_IN_PER_PX: 0.12` -> `0.13` | 2a-L6 |
| MU-clicks | in `clicks`, `/ v + ComputerMeter.sigma_s(` -> `/ v - ComputerMeter.sigma_s(` | 2b-U4 |
| MU-reach | `REACH_EFFORT: 1.10` -> `1.05` | U22 |
| MU-order | in `velocity_choice`, the two lines `const u_reach = uniform();` and `const u_push = uniform();` swapped | K-DRAWS |
| MU-li | `li`'s count key `` `${balls}-${strikes}` `` -> `` `${strikes}-${balls}` `` | K-LI-READ |
| MU-table | `1.664,2.007]` -> `1.664,2.008]` (the pasted TABLE) | K-LI-TABLE |
| MU-press | `throw`'s whole `meter_arm_for(` call line as written, its `li` argument -> `1.0` | K-LI-PRESS |
| MU-units | `throw`'s whole `shift` line as written, its `/ Units.M_TO_IN` removed (the bare text also matches tl-physics :636, :637, :1155, so the pattern is the full line) | K-LI-PRESS |
| MU-mph | `MPH_EASE: 0.12` -> `0.10` | K-MPH |
| MU-stamina | `MPH_AT_EMPTY: 3.0` -> `2.0` | K-MPH |
A mutant line that matches 0 or 2+ times is a builder STOP (the text above follows the measurement's code; the builder
prints each pattern's count before writing the copy). `1.664,2.007]` matches 0 times at de56f69e (lead grep), so it
matches only the pasted TABLE.

## R6 removal check (T17; lead-written, run on HEAD and on three scratch variants)
`build-12/r6-check.mjs <b1|b2>` (lead-written at plan time; builders run it, never edit it) reads non-zero while any
retired name is still REFERENCED or still DEFINED, and checks at run time that `TL.PitchMiss` holds exactly
`AXIS_RATIO LONG_SD_IN POOLED_TILT_DEG SHORT_SD_IN turned`:
- index.html: `PitchMiss.<retired>` references; a retired member's definition (`^\s*(MEAN_MISS_IN|EXCESS_KURTOSIS|NU|
  ANGLE_STEPS|_unit_mean):`) or method (`^\s*(mean_m|offset|unit_mean|angular_mean|angular_average|oval_radius|
  t_mean)\(`); `command: "`.
- pitch-check.mjs: `PitchMiss.<retired>`; `^const (OFFSET_RANDFN|OFFSET_UNIFORMS|MISS_[A-Z_]+|DEG)\b`; `missShape`,
  `LEAGUE_MISS_IN`, `LEVEL_LEAGUE`, `MISS_TOL`.
- shoot.mjs and strategy-cases.mjs (stage b2 only): `LEAGUE_MISS_IN`, `LEVEL_LEAGUE`, `MISS_TOL` (and `missTol`).
Last line `R6: PASS` or `R6: FAIL <n> hits`, exit 1 on a failure; every hit printed as file:line.
Proven at plan time (`build-12/lead-r6-head-b1.txt`, `lead-r6-head-b2.txt`, `lead-r6-sim.txt`, built by
`build-12/lead-r6-sim.py` from index.html de56f69e and pitch-check.mjs f8c3adc6):
- HEAD: b1 `R6: FAIL 56 hits`, b2 `R6: FAIL 62 hits` (every hit a retired item; F7).
- scratch `clean` (every retired item removed, the makePitch comment and header sentences reworded): `R6: PASS`, rc 0.
- scratch `keep_t_mean` (only `t_mean(nu) {...}` left in `PitchMiss`): the scratch copy's `t_mean(nu) {` line and the
  members line, `R6: FAIL 2 hits`, rc 1 (line numbers in `lead-r6-sim.txt` are the scratch copy's, not de56f69e's).
- scratch `keep_deg` (only `const DEG` left in pitch-check): the scratch copy's `const DEG = 180 / Math.PI;` line,
  `R6: FAIL 1 hits`, rc 1.
After B1: `r6-check.mjs b1` PASS. After B2: `r6-check.mjs b2` PASS. Whole-repo report (R6 "grep the whole repo"): the
pattern `PitchMiss\.(MEAN_MISS_IN|EXCESS_KURTOSIS|NU|ANGLE_STEPS|_unit_mean|mean_m|offset|unit_mean|angular_mean|
angular_average|oval_radius|t_mean)\b|\b(missShape|LEAGUE_MISS_IN|LEVEL_LEAGUE|MISS_TOL|missTol)\b` (one line,
`grep -rnE` with `--include` for `*.html *.mjs *.js *.py *.md *.txt`; at HEAD it lists 172 files, lead dry run
2026-12-15) over `E:/dev/defensive-iq`, hits outside the four files listed by folder (`.proof-*`, `build-*`,
`artifacts/`, `index-v*.html`: records and frozen copies, not edited).

## Builders (sequential; one file owner each; no two run at once)
B0 (Chrome, capped; the base run, BEFORE any change) - writes: records in `build-12/` only (`base-*`,
`base-shots/`, `B0-progress.txt`, `B0.done`); and, only as copies that are put back (step 4), `shots/`,
`build-10/probe-results-oval.txt` (TRACKED, SHEET-10's record), new `build-10/probe-run-<stamp>.jsonl` files and
`.proof-8/strategy-table.txt` (SHEET-8's record). Sheet: `build-12/sheet-B0.md`. Steps:
1. `date -u` into `build-12/B0-progress.txt`; index.html sha256 must be de56f69e... (else STOP). Snapshot `shots/` to
   `build-12/shots-before/` (record `git status --short shots` and `git status --short build-10`). Copy
   `build-10/probe-results-oval.txt` to `build-12/probe-results-oval.before.txt` and `.proof-8/strategy-table.txt` to
   `build-12/strategy-table.before.txt`, sha256 of each into progress; list `build-10/probe-run-*.jsonl` into
   `build-12/probe-runs-before.txt`.
2. Node checks on the unchanged page: `node physics-check.mjs`, `node play-check.mjs`, `node pitch-check.mjs`,
   `node backstop-check.mjs` into `build-12/base-<name>.txt` (last line of each into progress); the record's
   `node artifacts/pitcher-measure/tin-pitcher-measure.mjs parity` into `build-12/base-measure-parity.txt` (want
   `parity: 13 passed, 0 failed, 4 skipped`); `git -C E:/dev/baseball-game-tin status --short` into
   `build-12/base-tin-status.txt` (T18's before).
3. Capped runs, one at a time, each: `rm -f build-12/base-<spec>.rc`, then `powershell -NoProfile -ExecutionPolicy
   Bypass -File build-10/run-capped.ps1 -Log build-12/base-<spec>.txt -Err build-12/base-<spec>.err -Rc
   build-12/base-<spec>.rc -NodeArgs "shoot.mjs <spec>" > build-12/base-<spec>.watch.txt 2>&1` with
   `run_in_background`, waited on the rc file (CPU-CAP-RULE): `strategy`, `swing`, `check`, `look`, `owner`, then
   `<spec>` = `probe` with `-NodeArgs "contact-probe.mjs youth 2 A"`. Per run: `[FAIL]` count, `Console errors`, rc,
   the oracle-disagreement count (probe), the watch file's first and last lines. `follow` is not run (bb-q1230).
4. Keep the base captures and put the other records back, each by COPY (never git), sha256 checked against step 1:
   copy `shots/` to `build-12/base-shots/`, then list every file in `base-shots/` whose bytes differ from
   `shots-before/` into `build-12/base-shots-moved.txt`, each compared per pixel by the B2 step 6 rule (render noise
   is not a move) (a reference the UNCHANGED page no longer reproduces is a
   stale check: STOP item below), then restore `shots/` from `shots-before/`; the new `build-10/probe-results-oval.txt`
   to `build-12/base-probe-results-oval.txt`, then restore it; every `build-10/probe-run-*.jsonl` not in
   `probe-runs-before.txt` MOVED into `build-12/` (full absolute paths); `.proof-8/strategy-table.txt` to
   `build-12/base-strategy-table.txt`, then restore it. `git status --short shots build-10` must equal step 1's.
5. `build-12/B0.done`: one line per check, `<check> <pass>/<rows> FAIL <ids or none> console <n> rc <n>`, plus
   `shots moved on the unchanged page: <n>`.
STOP (lead reports to the orchestrator; B1 does not start): any base `[FAIL]`, console error, non-zero rc, oracle
disagreement or moved shot. Each is a pre-existing failure to be tied to an open-list item (or ruled) first.
B1 (node only, NO Chrome; starts after B0.done is checked and any base failure is tied off) - writes: `index.html`
(tl-physics `Builtins` export line; the tl-pitching block; `LEVELS`'
four `command:` fields and the `command` comment line; the module constants beside `PITCH_TYPES`; `pitchLeverage`;
`makePitch` and its comment), `pitch-check.mjs` (deletions only, below), new `leverage-slice.mjs`, new
`pitcher-check.mjs`, new `artifacts/pitcher-measure/NOTE.md`, records in `build-12/`. Sheet: `build-12/sheet-B1.md`.
Steps:
1. `date -u` into `build-12/B1-progress.txt`; copy `index.html` to `build-12/index-before.html` and record both
   sha256 (must be de56f69e... or STOP); B0's `build-12/base-<name>.txt` last lines are "today's" node counts.
2. Write `leverage-slice.mjs`; run it into `build-12/leverage-slice.txt`.
3. tl-physics: add `TAU` to the `Builtins` export. tl-pitching: port per MUST-PLAN 1 (paste `leverage-slice.txt`
   verbatim into `Leverage`), the header comment, the export list; remove `PitchMiss`'s 12 retired members (F7) and
   the `PitchMiss.NU = ...` line (keep `AXIS_RATIO`'s line).
4. App module per MUST-PLAN 3 (constants, `pitchLeverage`, `makePitch`, `LEVELS` `command` out).
5. pitch-check.mjs: P6 keeps its choose half (`log.join() === "randf,randf,randi"`) and drops the offset half (the
   `league` line, both `offset` calls and their expects, the `counted` stream, the recorder's `randfn` member) and its
   title's "offset 16 randfn, 32 uniforms"; P7 and `missShape` are deleted with every constant only they read
   (`OFFSET_RANDFN`, `OFFSET_UNIFORMS`, `MISS_DRAWS`, `MISS_TILT_DEG`, `MISS_LONG_SD_IN`, `MISS_SHORT_SD_IN`,
   `MISS_KURTOSIS`, `MISS_MEAN_REL_TOL`, `MISS_AXIS_TOL_DEG`, `MISS_RATIO_REL_TOL`, `MISS_KURTOSIS_TOL`, and `DEG`
   with its "for P7's axis angles" comment - lead grep at f8c3adc6: P6, P7 and `missShape` are their only readers)
   and their comments (the P6 `offset` comment and the P7 comment above them). The import of strategy-cases stays
   (other rows read it).
6. `pitcher-check.mjs` per MUST-PLAN 4; `node --check`; run it into `build-12/B1-pitcher.txt`: every row PASS.
7. `node artifacts/pitcher-measure/tin-pitcher-measure.mjs parity` into `build-12/B1-measure-parity.txt`: 13 passed.
   This proves only that the frozen record's own port still runs against the page's shared TL (the members it reads,
   `PitchMiss.AXIS_RATIO`/`turned`/`POOLED_TILT_DEG`, stay); it does NOT test the page's port (pitcher-check does).
8. The four node checks again into `build-12/B1-after-<name>.txt`: physics, play and backstop the same PASS counts as
   B0's base run; pitch-check one row fewer (P7 gone) and every remaining row PASS, its P6 detail showing only choose's draws.
9. Write `artifacts/pitcher-measure/NOTE.md`, one line: "SHEET-12 (Branch A, orchestrator 2026-12-14) removed
   `TL.PitchMiss.offset`, its helpers and `LEVELS.command` from index.html in the commit that adds this note:
   `node tin-pitcher-measure.mjs parity` still runs; its `all` mode (the default) now stops at `countLevels`; the
   saved results (`results.txt`, `results-run1-b095d2c6.txt`, `zone-rate-game-5000.txt`) stay as the record." Then
   run `node artifacts/pitcher-measure/tin-pitcher-measure.mjs all 1` into `build-12/B1-measure-all.txt` and record its
   exit code and error line (expected: non-zero, "countLevels: LEVELS row ... lacks curves or command").
10. Mutants per the table into `build-12/B1-mut-<id>.txt` and a summary `build-12/B1-mutants.txt` (id, the matched
   count, the [FAIL] lines, KILLED/SURVIVED). Restore nothing in `index.html` (mutants are copies).
11. Grep its own diff for duplicates (the ports exist ONCE in the page; `computerLanding`'s logic only in
   `ComputerPitch`; `2.0 * Math.PI` not retyped in the new code); `node build-12/r6-check.mjs b1` into
   `build-12/B1-r6.txt` (`R6: PASS`); `git status --short` into progress, then `build-12/B1.done`.
B2 (Chrome, capped) - writes: `shoot.mjs` (strategy spec: S6 and the new S12-S14, the `strategyCases` line :1517),
`strategy-cases.mjs`, `shots/` references, records in `build-12/`; and, only as copies that are put back (step 5),
`build-10/probe-results-oval.txt` (TRACKED, SHEET-10's record), new `build-10/probe-run-<stamp>.jsonl` files and
`.proof-8/strategy-table.txt` (SHEET-8's record). Sheet: `build-12/sheet-B2.md`. Steps:
1. `date -u` into `build-12/B2-progress.txt`. Check, without writing: `shots/` equals B0's `build-12/shots-before/`
   file for file (B0 restored it), and `build-10/probe-results-oval.txt` / `.proof-8/strategy-table.txt` have the
   sha256 B0's progress recorded (else STOP); list `build-10/probe-run-*.jsonl` into
   `build-12/B2-probe-runs-before.txt`. B0's snapshot and `*.before.txt` copies are B2's restore sources.
2. `strategy-cases.mjs`: delete `MISS_TOL`, `LEAGUE_MISS_IN`, `LEVEL_LEAGUE` and their comments (:74-80 region, by
   text); add `PITCHER_LI1` and `PITCHER_PAGE_LI` exact tallies per level from `build-12/lead-probe2.txt` (comment cites
   the file and its sha256), and `measureRow(level, section)`, a reader of `artifacts/pitcher-measure/results.txt` (`section` "1b": the
   "== 1b" LI 1 `80/80` row; `section` "1": section 1's LI 1 `80  80` row; a row not found throws) - read, never
   typed. The file header (:1-4) is rewritten to say SHEET-12 hand-edited it (the retired miss constants removed,
   the pitcher rows added) and that `.proof-8/lead_make_cases.py` is SHEET-8's record, no longer its source.
3. `shoot.mjs` strategy: the `strategyCases` line loses `missIn`/`missTol`; S6 keeps the residual and prints the mean.
   New rows run once on a page loaded `?level=hs&seed=s` (the measurement's key `s|pitch|<n>`):
   S12 - per level, 5000 never-swing at-bats through `makePitch(L, b, s, n, kinds, 0, 1)` (n from 1 across the
   at-bats, kinds per at-bat, strike iff `p.inZone`): exact tallies equal `PITCHER_LI1`, and `zone%/walk%`
   (`toFixed(1)`) equal results.txt's 1b LI 1 80/80 row; HS also equals section 1's five columns. S13 - the same
   loop with the page's own LI (6 arguments): exact tallies equal `PITCHER_PAGE_LI`; prints both rows side by side
   with F5's reason. S14 - every S12/S13 pitch: `p.speed === TL.MeterLaw.mph(R, R, p.effort, TL.MeterLaw.dials())`
   with `R = L.mph * p.type.speedRatio` (fresh: now = rated), every effort in [EFFORT_FLOOR, EFFORT_END], at least
   one effort > 1 per level; prints min/mean/max mph per kind per level. (S14 is the row that catches a speed left at
   the rated speed; S12's landing never reads mph.)
4. Capped runs, one at a time, each: `rm -f build-12/B2-<spec>.rc`, then `powershell -NoProfile -ExecutionPolicy
   Bypass -File build-10/run-capped.ps1 -Log build-12/B2-<spec>.txt -Err build-12/B2-<spec>.err -Rc
   build-12/B2-<spec>.rc -NodeArgs "shoot.mjs <spec>" > build-12/B2-<spec>.watch.txt 2>&1` with `run_in_background`,
   waited on the rc file (CPU-CAP-RULE): `strategy`, `swing`, `check`, `look`, `owner`, then `<spec>` = `probe` with
   `-NodeArgs "contact-probe.mjs youth 2 A"` (0 oracle disagreements). Each: 0 `[FAIL]`, `Console errors: 0`, the
   watch file's first and last lines checked, R-EPERM applies; `follow` is not run (pre-existing crash, bb-q1230).
   Each run's counts are written beside B0's base run of the same spec.
5. Put back the other sheets' records, each by COPY (never git) with its sha256 checked against B0's step-1 value:
   the new `build-10/probe-results-oval.txt` is first copied to `build-12/B2-probe-results-oval.txt`, then
   `build-12/probe-results-oval.before.txt` restores it; every `build-10/probe-run-*.jsonl` not in
   `B2-probe-runs-before.txt` is MOVED into `build-12/` (full absolute paths); `.proof-8/strategy-table.txt` is copied
   to `build-12/B2-strategy-table.txt`, then `build-12/strategy-table.before.txt` restores it.
   `git status --short build-10` must equal B0's step-1 output.
6. Shots: list every file in `shots/` that differs from `build-12/shots-before/`. Each one that moved because the
   pitch lands elsewhere or flies at a new speed is kept as the new reference, listed with what is SEEN in it. Any
   other change is compared directly against B0's capture of the UNCHANGED page (`build-12/base-shots/<file>`,
   `build-10/B4-pxdiff.py`-style per-pixel diff of the region, never max delta alone); noise is restored from
   `build-12/shots-before/` with a copy, never git; a real change not explained by the pitch is a STOP.
7. `node build-12/r6-check.mjs b2` into `build-12/B2-r6.txt` (`R6: PASS`) and the whole-repo report into
   `build-12/B2-r6-grep.txt`; `git -C E:/dev/baseball-game-tin status --short` equal to `base-tin-status.txt`; the R15
   margins per level and S14's min mph into `build-12/B2-r15.txt`; `build-12/B2.done`.

## Test plan
`build-12/test-plan.md` (v3.1) - the one home of the rows; review 1's TEST PLAN v2 with the lead's v2.1 changes
(T1's L9 per finding 1, T8 with lead-probe4's literals, T17 per Branch A, T19 pitch-check after the removal, T20 the
record's parity mode and NOTE, T21 the other sheets' records put back), v2.2 (T0, g-1510/g-1511) and review 2's v3
(T15, T17 on `r6-check.mjs`, T18). Its change log names each version.

## Stop rules (SHEET-12, word for word)
"An ambiguity, a Tin function whose behavior the measurement's port does not match, or a reader of the pitch object
that the change would break in a way this sheet does not settle: STOP and report. Never commit. Never Python from
stdin. No uncapped Chrome."
