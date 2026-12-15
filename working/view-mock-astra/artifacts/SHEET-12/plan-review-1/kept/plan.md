# Plan 12 - the Count's pitcher throws like Tin League's rated computer pitcher (SHEET-12)

Lead: SHEET-12 lead, chain c20261215T005806ef6824. Base: commit 8877528 (CF committed), `index.html` sha256
de56f69e0b3db25e231874b52de3249dab7381a99ebb46e8d58821ea9e5aacb4 (7325 lines). Tin: `E:/dev/baseball-game-tin` @
148e8f15, read only with `git show 148e8f15:<path>` / `git rev-parse 148e8f15:<path>`.
Plan-time probes (lead, node only, no Chrome): `build-12/lead-probe1.mjs`, `build-12/lead-probe2.mjs` (they import
`build-12/lead12_port.mjs` = lines 1-843 of the frozen measurement script plus one export line) and their outputs
`build-12/lead-probe1.txt`, `build-12/lead-probe2.txt`.

## Facts the plan rests on (each measured or traced)
- F1. The measurement's port reproduces `results.txt` exactly at LI 1 (80/80, 5000 at-bats per level, seeds
  `s|pitch|<n>`): youth 58.0/0.2, 13U 54.3/0.2, HS 54.2/0.1, MLB 54.2/0.1; HS mean 1.64 in, <=3 in 81.6, <=6 in 93.4
  (`lead-probe1.txt`). Exact tallies (`lead-probe2.txt`, LI 1): youth 25847 pitches / 14990 strikes / 10 walks,
  13U 27624/14989/11, HS 27656/14993/7, MLB 27650/14995/5 (5000 PAs each).
- F2. Tin cases the measurement did NOT run pass on its port (`lead-probe1.txt`): U20 (`ReachBack.big_spot`),
  U22 (`control_2b_cases.gd:1043-1089`: `choose`, `tired`, `ceiling`, the hand oracle), the mph part of
  2a-L7 (`mph` at MAX == `now`), and L9's `reach_mph` dial moves `mph(95, 92, 1.25)` (94 -> 94.5). No STOP.
- F3. A pitch is only ever thrown at outs 0 with the bases empty. `startPitch` (`index.html` "function startPitch()")
  passes `game.outs`; `game.outs` is set to 1 only in `strikeResult`'s strikeout branch and `ballInPlay`'s out branch,
  both `terminal: true`, and `advance()` sends a terminal result to `nextAtBat()`, which resets `outs: 0` before the
  next `startPitch`. `makePitch` always passes `TL.Regulation.EMPTY_BASES`. So the LI slice the Count can reach is ONE
  row: inning 1, top (0), outs 0, bases mask 0, diff 0, 12 counts.
- F4. Tin's table (`data/pitch_leverage.json` @ 148e8f15, git blob ad3bf68479239678b59f7b3fe0054368db06e361):
  counts `0-0 ... 3-2` (12), diff -10..10, innings 9, 432 rows. Row `1,0,0,0` at diff 0 (list index 10):
  0.51 0.747 0.804 0.81 0.933 1.01 1.099 1.225 1.326 0.951 1.664 2.007.
- F5. At those LIs the page differs from the LI-1 measurement, slightly (`lead-probe2.txt`, same seeds, exact):
  youth 25853/14984/16 (57.96% zone, 0.32% walks, mean 1.666 in), 13U 27636/14989/11 (54.24, 0.22, 1.678),
  HS 27668/14992/8 (54.19, 0.16, 1.680), MLB 27662/14995/5 (54.21, 0.10, 1.680). Why: `MeterLaw.pressure` is 1.0 at
  LI <= `li_calm` 1.0 and grows above it (to 1 + 0.30 x 0.5035 x (1 - 0.6 x 80/99) = 1.078 at 3-2, LI 2.007), which
  speeds the accuracy marker (`speed_mult`) and so widens the click scatter at 1-2, 2-0, 2-1, 2-2, 3-1, 3-2.
- F6. Uniforms the throw draws after `choose`'s three (`lead-probe2.txt`, 108k pitches): 8 in band; 6 + 4k past
  the band (k = the landing's tries, 1..`MAX_DRAWS`); seen 8, 10, 14, ... 38.
- F7. Readers of `TL.PitchMiss.offset` / `mean_m` / `MEAN_MISS_IN` / `LEVELS.command` outside the dead copies under
  `.proof-*`, `build-*`, `artifacts/SHEET-*`, `index-v*.html` (Grep over `E:/dev/defensive-iq`, 2026-12-15 01:0xZ):
  `index.html` `makePitch` (the call this sheet replaces), `pitch-check.mjs` P6 (`:242`, `:248`) and P7 (`:258-267`,
  `missShape` `:331`), `shoot.mjs` `strategyCases` (`:1517`, S6 `:1645-1647`, via `strategy-cases.mjs`
  `LEAGUE_MISS_IN`/`LEVEL_LEAGUE`/`MISS_TOL` `:76-80`), and the TRACKED measurement script
  `artifacts/pitcher-measure/tin-pitcher-measure.mjs` (`countLanding` `:752-755` reads `offset`/`mean_m`;
  `countLevels` `:671-684` throws when a LEVELS row lacks `command`).

## Q1 (reported to the orchestrator; the plan follows the sheet's literal rule meanwhile)
R6: "`TL.PitchMiss.offset` and its constants are removed if nothing else reads them". By F7 something else does: the
tracked measurement script's section 3 and its `countLevels`. So this plan KEEPS `offset`, `mean_m`, `MEAN_MISS_IN`,
`EXCESS_KURTOSIS`/`NU`/the mean helpers, `LEVELS.command`, and pitch-check P6/P7 that test them; only `makePitch`
stops calling them, and their comments say so. If the orchestrator rules the frozen artifact does not count, the
removal is one small follow-up (delete those members and `command`, P6's offset half, P7 and `missShape`,
`LEAGUE_MISS_IN`/`LEVEL_LEAGUE`; the measurement's `parity` mode keeps working, its `all` mode stops).

## MUST-PLAN 1 - where each port lives, and the draw order
All new ports go in the `tl-pitching` block, after `PitchMiss` (they read `PitchMiss.AXIS_RATIO`, `turned`,
`POOLED_TILT_DEG`), each member with its Tin file:line at 148e8f15, copied from the measurement script's port (its
lines are cited; R6 "reuse its code"), and exported through the block's one `Object.freeze(Object.assign(...))`.
| Object | Members (Tin source) | From the measurement script |
|---|---|---|
| `Bisect` | `solve` (scripts/core/bisect.gd:12-19) | :86-99 |
| `PitchSpot` | `RATING_MIN`, `RATING_MAX`, `PERCENT` (pitch_spot.gd:18,19,22) | :48-53 less `DEFAULT_RATING` (unread) |
| `PitcherRatings` | `REACH_BACK_UNRATED` 0.5 (pitcher_ratings.gd:33) | :56 |
| `Stamina` | `MISS_AT_EMPTY` (:18), `MPH_AT_EMPTY` 3.0 (:16), `miss_scale` (:64-65), `mph_loss` (:53-54) | :78-84 + `mph_loss` new |
| `MeterLaw` | every constant and function of :102-308, plus `MPH_EASE` 0.12 (meter_law.gd:75), `reach_mph: 2.0` in `dials()` (:126), `over` (:199-200), `mph` (:320-321) | :102-308 |
| `ComputerMeter` | :311-366 as is | :311-366 |
| `ReachBack` | :369-416, with `big_spot(strikes, bases)` ported line for line from reach_back.gd:51-52 (counts the bases that are not `Regulation.EMPTY`, the Count's empty base, where Tin counts non-null) | :369-416 (its `big_spot` took a runner count) |
| `Leverage` | `TABLE` (the slice, MUST-PLAN 2), `BASE_BITS` [1,2,4] (leverage.gd:11), `TOP` 0 (rules.gd:32, the table's half 0), `bases_mask` (leverage.gd:25-30, `!== Regulation.EMPTY` for Tin's `!= null`), `li` (leverage.gd:37-45: clamps, then `console.error` and 1.0 on a missing row or count, as Tin's `push_error` and 1.0) | new |
| `ComputerPitch` | `meter_arm_for(card, kind, f, li, d)` (session.gd:454-456), `velocity_choice(card, f, strikes, bases, d, uniform)` (:472-478), `computer_clicks(card, kind, f, li, target, ceiling, d, uniform)` (:462-466), `now_mph(rated, f)` (pitcher.gd:162-163 `mph_for` with his rated speed given), `throw(card, kind, f, li, strikes, bases, rated_mph, d, uniform)` (session.gd:576-585 computer branch, and `EffortThrower.mph_for` meter_law.gd:188-189) | `computerLanding` :426-436 split into Tin's three session functions |
`throw` returns `{ shift: [x, y] metres (landing_in / Units.M_TO_IN, session.gd:585), effort: c.effort, mph:
MeterLaw.mph(rated_mph, now_mph(rated_mph, f), c.effort, d) }`.
The card (R1) is `{ control: {kind: rating}, composure, tilt_deg, reach_back }`; `meter_arm_for` reads
`card.control[kind]` where Tin reads `pitcher.rating_of(kind)`.

The block header (index.html `<script id="tl-pitching">` comment) gains: the new objects' source commit 148e8f15 (the
old members stay at 1841a2a0 / e2fa660c^), the measurement script as the port's reference, the two deliberate
differences (`big_spot`/`bases_mask` on `Regulation.EMPTY`; one seeded stream where Tin has `pitcher_rng` and
`cpu_meter_rng`), and its "Not ported" list loses `PitchSpot` and gains what stays unported (PitchMeter, cost,
reach_scale, effort_at, velocity_at/time, oval_axes_in, EffortThrower.flight_spin/miss_for, `PitchSpot.DEFAULT_RATING`,
`SLOT_TILTS`/`tilt_deg`). The `PitchMiss.offset` sentence becomes: "the Count's pitcher threw by it until SHEET-12;
kept while artifacts/pitcher-measure reads it (SHEET-12 R6, Q1)".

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
- Cut by a new script `leverage-slice.mjs` (beside the checks). It exports `TIN_REPO`, `TIN_COMMIT` "148e8f15",
  `TABLE_PATH` "data/pitch_leverage.json", `SLICE` `{ inning: 1, half: 0, outs: [0], masks: [0], diff: 0 }` (F3,
  with a comment giving F3's trace), `tinTable()` (`git show`), `tinBlob()` (`git rev-parse <commit>:<path>`),
  `cut(table)` -> a table in Tin's own format holding only the slice: `{ counts: table.counts, diff_max: 0,
  diff_min: 0, innings: 1, rows: { "1,0,0,0": [ table.rows["1,0,0,0"][0 - table.diff_min] ] } }` (keys built from
  SLICE, never typed), and `sliceSource(table, blob)` -> the two page lines (the comment naming commit, path, blob and
  the script, then `TABLE: <JSON.stringify(cut)>,`). Run as `node leverage-slice.mjs` it prints `sliceSource`;
  `build-12/leverage-slice.txt` keeps that output and the builder pastes it verbatim into `Leverage`.
- Stored: `TL.Leverage.TABLE`. With innings 1 and diff 0..0, Tin's clamps read every inning as the first and every
  score as tied (R3's situation); an outs or mask off the slice is a missing row: `console.error` + 1.0 (Tin's
  contract), which the browser specs count as a console error.
- Read: module function `pitchLeverage(outs, balls, strikes)` = `TL.Leverage.li(PITCH_SITUATION.inning,
  PITCH_SITUATION.half, outs, TL.Leverage.bases_mask(PITCH_BASES), PITCH_SITUATION.diff, balls, strikes)`, with
  `PITCH_SITUATION = { inning: 1, half: TL.Leverage.TOP, diff: 0 }` (R3) and `PITCH_BASES = TL.Regulation.EMPTY_BASES`
  (the Count's at-bats are bases-empty; replaces the literal in `makePitch`).
- Proof (pitcher-check rows K-LI-TABLE, K-LI-READ): the page's `TL.Leverage.TABLE` deep-equals `cut(tinTable())`,
  `tinBlob()` equals the blob in the page comment and ad3bf684...; for each of the 12 counts
  `TL.Leverage.li(1, TL.Leverage.TOP, 0, 0, 0, b, s)` equals `tinTable().rows["1,0,0,0"][10][i]` read from the FULL
  table (index from `diff_min`, never typed); `bases_mask` gives 0 for `EMPTY_BASES` and 5 for `[7, EMPTY, 9]`.

## MUST-PLAN 3 - makePitch and every reader of the pitch object
New module constants beside `PITCH_TYPES` (one home each): `PITCHER_CARD` (R1, comment quoting bb-1503:
`{ control: { "four-seam": 80, changeup: 80, curveball: 80 }, composure: 80, tilt_deg: TL.PitchMiss.POOLED_TILT_DEG,
reach_back: TL.PitcherRatings.REACH_BACK_UNRATED }`), `PITCHER_TIREDNESS = 0` (R2: fresh arm, no pitch count yet),
`METER_DIALS = TL.MeterLaw.dials()` (Tin's defaults, as a session's `dials`), `PITCH_SITUATION`, `PITCH_BASES`,
function `pitchLeverage`.
`makePitch(level, balls, strikes, number, kinds = [], outs = 0, li = pitchLeverage(outs, balls, strikes))`:
the same stream and `choose` call (bases `PITCH_BASES`); `type` found from `plan.kind` BEFORE the throw; then
`const thrown = TL.ComputerPitch.throw(PITCHER_CARD, plan.kind, PITCHER_TIREDNESS, li, strikes, PITCH_BASES,
level.mph * type.speedRatio, METER_DIALS, rng.randf)`; `miss = thrown.shift`; x, y from `aimM + miss` exactly as
today; the pitch is `{ type, x, y, speed: thrown.mph, effort: thrown.effort, number, situation, intent, role, aim,
miss }`, then `inZone` as today. `li` is a parameter so a proof can throw at LI 1 (S12); every caller today passes 6
arguments and gets the Count's own LI. The comment above `makePitch` is rewritten to say this.
Readers (grep `\.speed\b`, `\.miss\b`, `inZone`, `pitch\.x`, `makePitch` over index.html, shoot.mjs,
contact-probe.mjs):
- `speed`: `throwPitch` -> `TL.PitchPath.make(..., pitch.speed, ...)` (the flight) and the review text
  `${pitch.type.name}, ${speed} mph` - both now get Tin's effort speed (e.g. MLB fastball 93.63 at effort 0.95, 95.0
  on a 1.10 reach-back). `shoot.mjs` :612, :753, :1357 print it; `contact-probe.mjs` :106 records and :121 replays it
  (self-consistent). Fixture pitches that set their own speed (`index.html` rig `throwPitch({... speed: L.mph})`,
  `shoot.mjs` :706, :736, :1031) are unchanged; `L.fastballMs` and the guide line stay the level's rated speed.
- `miss`: stays, `[x, y]` metres, now Tin's landing (`thrown.shift`). Its one reader, S6's residual
  (`shoot.mjs` :1610), still holds to EXACT.
- `x`, `y`, `inZone`: same meaning, new values (the landing moved); readers unchanged.
- `effort`: new, read by S14.
- S6's mean-miss part compared against the RETIRED league mean (`LEAGUE_MISS_IN`): it goes; S6 keeps the residual
  and prints the mean. `MISS_TOL` then has no reader and is deleted (its comment at strategy-cases.mjs:74 updated);
  `LEAGUE_MISS_IN`/`LEVEL_LEAGUE` stay for P6/P7 (Q1).

## MUST-PLAN 4 - parity rows
A NEW check file `pitcher-check.mjs` (pitch-check already holds the plan/aim/zone rows; this is the throw), same kit:
`argPage`, `loadTL(["tl-physics","tl-play","tl-pitching"], page)`, `checker().row`, last line
`PITCHER: PASS n` / `PITCHER: FAIL <ids>`, exit 1 on a failure. It imports `leverage-slice.mjs` for the LI rows.
Rows (expected values are Tin's test literals, copied from the measurement's `parityRows` :459-665 where it has them,
else from the Tin case cited, never from the code under test):
K0 load (`TL.MeterLaw`, `ComputerMeter`, `ReachBack`, `Stamina`, `Bisect`, `Leverage`, `ComputerPitch`, `PitchSpot`,
`PitcherRatings` present); 2a-L1, 2a-L2, 2a-L3, 2a-L4 (room part), 2a-L5, 2a-L6, 2a-L7 (mph part: `mph(rated, now,
1.0)` == `now` for Tin's slider at velocity 0.7, f 0.6 - rated from the Tin row's own inputs is not portable, so the
row uses rated 90, now = `now_mph(90, 0.6)` = 88.2 and states it; cost skipped), 2a-L9 (16 of 18: `reach_mph` now
ported, its output `mph(95, 92, 1.25)`; `reach_cost`, `reach_stamina` defaults checked, moves skipped), RC-R2,
RC-U1, RC-U6, 2b-U1, 2b-U2, 2b-U4, U20 (bases arrays with `Regulation.EMPTY` for null), U22 (literals and
the hand oracle `_red_edge` from control_2b_cases.gd:1018-1021, 1043-1089), plus lead rows:
- K-MPH: `mph(95, 92, 0.5)` = 86.3 and `mph(95, 92, 1.25)` = 94 (meter_law.gd:318-321's mock formula, literals
  0.12 and 2), `now_mph(95, 0)` = 95, `now_mph(95, 1)` = 92 (stamina.gd:16), to 1e-12.
- K-LI-TABLE, K-LI-READ: MUST-PLAN 2.
- K-DRAWS: (a) a scripted stream through `ComputerPitch.throw(card 80/80, "four-seam", 0, 1.0, 2 strikes,
  EMPTY_BASES, 90, dials)`: [0.1, 0.9, 1, 1, 1, 1, 1, 1] (u_reach 0.1 < 0.5 in a big spot -> reach; each gauss pair
  (1, 1) gives 0) - want 8 draws, effort exactly 1.10 (C9_REACH), mph 90 + 2 x 0.4 = 90.8 to 1e-12, |shift| <= 1e-12 m (`build-12/lead-probe3.mjs` on the measurement port: 8 draws, effort 1.1, shift ~1e-29 in);
  (b) 10,000 seeded throws (mulberry32) at strikes 0-2: every draw count is 8 or 6 + 4k with 1 <= k <= 40.
Mutants (scratch copies `build-12/mutants/<id>/index.html`, one exact-text replacement each, which must match once;
killed only by the named `[FAIL]` line):
| id | change | must fail |
|---|---|---|
| MU-band | `SHRINK: 0.4` -> `0.5` | 2a-L2 |
| MU-landing | `LATE_IN_PER_PX: 0.12` -> `0.13` | 2a-L6 |
| MU-clicks | in `clicks`, `/ v + ComputerMeter.sigma_s(` -> `/ v - ComputerMeter.sigma_s(` | 2b-U4 |
| MU-reach | `REACH_EFFORT: 1.10` -> `1.05` | U22 |
| MU-order | `velocity_choice` draws `u_push` before `u_reach` (swap the two lines) | K-DRAWS |
| MU-li | `li`'s count key `` `${balls}-${strikes}` `` -> `` `${strikes}-${balls}` `` | K-LI-READ |
| MU-mph | `MPH_EASE: 0.12` -> `0.10` | K-MPH |
| MU-stamina | `MPH_AT_EMPTY: 3.0` -> `2.0` | K-MPH |
A mutant line that matches 0 or 2+ times is a builder STOP (the text above follows the measurement's code; the builder
prints each pattern's count before writing the copy).

## Builders (sequential; one file owner each; no two run at once)
B1 (node only, NO Chrome) - files: `index.html` (tl-pitching block, LEVELS comment, the module constants, makePitch),
new `leverage-slice.mjs`, new `pitcher-check.mjs`, records in `build-12/`. Steps:
1. `date -u` into `build-12/B1-progress.txt`; copy `index.html` to `build-12/index-before.html` and record both
   sha256 (must be de56f69e... or STOP); run `node physics-check.mjs`, `node play-check.mjs`, `node pitch-check.mjs`,
   `node backstop-check.mjs` into `build-12/B1-before-<name>.txt` (their last lines are "today's" counts).
2. Write `leverage-slice.mjs`; run it into `build-12/leverage-slice.txt`.
3. Port into tl-pitching per MUST-PLAN 1 (paste `leverage-slice.txt` verbatim), header comment, export list.
4. Module constants and makePitch per MUST-PLAN 3; the LEVELS comment line for `command` says the page no longer reads
   it and why it stays (Q1).
5. `pitcher-check.mjs` per MUST-PLAN 4; `node --check`; run it into `build-12/B1-pitcher.txt`: every row PASS.
6. `node artifacts/pitcher-measure/tin-pitcher-measure.mjs parity` (the frozen port against the new page's shared
   TL) into `build-12/B1-measure-parity.txt`: 13 passed.
7. The four node checks again into `build-12/B1-after-<name>.txt`: same PASS counts as step 1 (physics-check
   CONTACT 94 / PHYSICS 725 or whatever step 1 printed), `pitch-check` unchanged.
8. Mutants per the table into `build-12/B1-mut-<id>.txt` and a summary `build-12/B1-mutants.txt` (id, the matched
   count, the [FAIL] lines, KILLED/SURVIVED). Restore nothing in `index.html` (mutants are copies).
9. Grep its own diff for duplicates (the ports exist ONCE in the page; `computerLanding`'s logic only in
   `ComputerPitch`), `git status --short` into progress, then `build-12/B1.done`.
B2 (Chrome, capped) - files: `shoot.mjs` (strategy rows), `strategy-cases.mjs`, `shots/` references, records in
`build-12/`. Steps:
1. Snapshot `shots/` to `build-12/shots-before/` (the committed tree's working copy at start; record `git status
   --short shots`).
2. `strategy-cases.mjs`: delete `MISS_TOL`, fix the comment at its tolerances; add `PITCHER_LI1` and
   `PITCHER_PAGE_LI` exact tallies per level from `build-12/lead-probe2.txt` (comment cites the file and its sha256),
   and a `measureRow(level)` reader of `artifacts/pitcher-measure/results.txt` (the "== 1b" LI 1 `80/80` row and
   section 1's LI 1 `80  80` row) - read, never typed.
3. `shoot.mjs` strategy: S6 loses the mean comparison (`missIn`, `missTol` out of `strategyCases`), keeps the residual,
   prints the mean. New rows run once on a page loaded `?level=hs&seed=s` (the measurement's key `s|pitch|<n>`):
   S12 - per level, 5000 never-swing at-bats through `makePitch(L, b, s, n, kinds, 0, 1)` (n from 1 across the
   at-bats, kinds per at-bat, strike iff `p.inZone`): exact tallies equal `PITCHER_LI1`, and `zone%/walk%`
   (`toFixed(1)`) equal results.txt's 1b LI 1 80/80 row; HS also equals section 1's five columns. S13 - the same
   loop with the page's own LI (6 arguments): exact tallies equal `PITCHER_PAGE_LI`; prints both rows side by side
   with F5's reason. S14 - every S12/S13 pitch: `p.speed === TL.MeterLaw.mph(R, R, p.effort, TL.MeterLaw.dials())`
   with `R = L.mph * p.type.speedRatio` (fresh: now = rated), every effort in [EFFORT_FLOOR, EFFORT_END], at least
   one effort > 1 per level; prints min/mean/max mph per kind per level.
4. Capped runs, one at a time, rc file deleted first (`build-10/run-capped.ps1`, CPU-CAP-RULE): `strategy`, `swing`,
   `check`, `look`, `owner`, then `contact-probe.mjs youth 2 A` (0 oracle disagreements). Each: 0 `[FAIL]`,
   `Console errors: 0`, R-EPERM applies; `follow` is not run (pre-existing crash bb-q1230).
5. Shots: list every file in `shots/` that differs from `build-12/shots-before/`. Each one that moved because the
   pitch lands elsewhere or flies at a new speed is kept as the new reference, listed with what is SEEN in it. Any
   other change: re-run that spec on `PAGE=build-12/index-before.html` (capped) and compare the two captures
   directly (`build-10/B4-pxdiff.py`-style per-pixel diff of the region, never max delta alone); noise is restored
   from `build-12/shots-before/` with a copy, never git.
6. `build-12/B2.done`.

## Test plan (row id - what it checks - the wrong version it must catch)
| id | checks | catches | written by |
|---|---|---|---|
| 2a-L1..L6, L9, RC-R2, RC-U1, RC-U6, 2b-U1, U2, U4 | the measurement's 13 Tin rows on the page's port | any drift from Tin in band, marker, glide, landing, dials, sigma, erf, clicks | B1 |
| 2a-L7 (mph), K-MPH | `mph`, `over`, `MPH_EASE`, `reach_mph`, `now_mph`, `mph_loss` | MU-mph, MU-stamina | B1 |
| U20, U22 | big spot, choose, tired, ceiling | MU-reach | B1 |
| K-LI-TABLE, K-LI-READ | slice == Tin's table at the pinned blob; `li` reads it | MU-li; a retyped or stale slice | B1 |
| K-DRAWS | the throw's draw order and counts | MU-order | B1 |
| S12 | the page's makePitch at LI 1 == the measurement (exact tallies and results.txt) | card, rated speed or stream wiring wrong | B2 |
| S13 | the page's own LI gives the lead probe's exact tallies | LI not read, read at the wrong state | B2 |
| S14 | speed = Tin's effort speed of the level's rated speed | speed left at `level.mph * speedRatio` | B2 |
| S6 | landing - aim == miss (EXACT) | `miss` not the landing used | B2 |
| physics/play/pitch/backstop-check | unchanged counts | collateral damage | B1 |

## Stop rules (SHEET-12, word for word)
"An ambiguity, a Tin function whose behavior the measurement's port does not match, or a reader of the pitch object
that the change would break in a way this sheet does not settle: STOP and report. Never commit. Never Python from
stdin. No uncapped Chrome."
