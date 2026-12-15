# SHEET 12 - the Count's pitcher throws like Tin League's rated computer pitcher (P1)

## Why (owner rulings, read each in the decision log)
- bb-1500: *"the random miss is what I have an issue with. i feel like you're always chasing averages instead of stats
  driving behavior"*.
- bb-1501, option A: port Tin League's current computer pitcher. *"I don't want to diverge from what tin-league is
  building, so I'd like to keep the same logic"*. Standing rule: new logic is built in Tin League first, then copied;
  only IQ-specific work is built in the Count.
- bb-1503: *"I honestly don't think the level should differ other than speed and maybe distances and break. The game
  should be fun, not unpredictable"*.
- Measurement this sheet rests on: `artifacts/pitcher-measure/` (SHEET.md, `tin-pitcher-measure.mjs` sha256
  4c47996e..., `results.txt`). Its Tin port passed 13 of Tin's own law cases (L1-L6, L9, RC-R2, RC-U1, RC-U6, and
  `control_2b_cases.gd` U1, U2, U4).

## What changes
Today `makePitch` (`index.html` ~:6559-6575) adds `TL.PitchMiss.offset` (Tin's RETIRED league-mean miss, 12.3 in at
Youth/13U/HS, 10.9 in at MLB) to the aim. After this sheet, the miss is Tin's computer pitcher's: the reach-back
velocity choice, his two meter clicks (`ComputerMeter.clicks`) and the landing (`MeterLaw.landing_from_click`), exactly
as Tin's `scripts/exhibition/session.gd:576-592` throws (call chain in the measurement report: `:582`
`velocity_choice` -> `ReachBack.choose`, `:583` `computer_clicks` -> `meter_arm_for` -> `.pressed(leverage_now(),
composure, dials)`, `:585` landing / `U.M_TO_IN`, `:592` `Pitch.make`).

## Rulings (all settled; none is the lead's to change)
- R1 **One pitcher card at every level** (bb-1503): control 80 on each of the Count's three pitches (four-seam,
  changeup, curveball), composure 80. No arm slot: Tin's unrated tilt, `PitchMiss.POOLED_TILT_DEG` 55 (as today).
  Reach-back tendency: Tin's unrated default, 0.5 (`pitcher_ratings.gd:33`). The card lives in ONE place in the page,
  as data, with a comment naming bb-1503. (Separate IQ and full-speed cards wait for those modes, bb-q1209/q1210.)
- R2 **Fresh arm**: tiredness f = 0 on every pitch (the Count has no game pitch count yet). Port whatever the throw
  calls with f (for example `Stamina.miss_scale`), so the code reads against Tin's.
- R3 **Pressure**: Tin's LI (`Leverage.li`, `data/pitch_leverage.json`) for inning 1, top half, a tied game, with the
  Count's own outs, bases and count. The page carries only the slice of the table the Count can reach (every outs and
  bases mask the Count can be in, tie, inning 1 top, all 12 counts), cut from Tin's committed table by a script in the
  repo that records the table's git blob hash; never retyped.
- R4 **Pitch speed follows Tin's effort**: the velocity click's effort sets the mph by Tin's rule (`MeterLaw.mph` and
  what it reads), with today's level speed for that pitch (`level.mph * speedRatio`) as his rated speed. Levels still
  differ in speed (bb-1503).
- R5 The aim stays the Count's `TL.PitchingPlans.choose` exactly as today; only the miss and the speed change.
- R6 Port only what the throw needs, line for line, each function with its Tin file:line, into the `tl-pitching`
  block (one home per value). The measurement script's port is the reference; reuse its code, not a second copy.
  `TL.PitchMiss.offset` and its constants are removed if nothing else reads them (grep the whole repo and report).
- R7 Tin is read-only: `E:/dev/baseball-game-tin`, `git show HEAD:<path>` (HEAD 148e8f15). Another session has
  uncommitted files there: never edit, stage, check out or revert anything in it.

## MUST-PLAN (the lead's plan answers each; the plan is reviewed before any worker starts)
1. Where each ported function and constant lives in `tl-pitching`, and how the random stream is drawn (Tin uses a plan
   stream and a meter stream; the Count draws one seeded stream per pitch: choose's draws first, as the measurement
   did). State the exact draw order.
2. How the LI slice is cut, stored and read (R3), and how a check proves it equals Tin's table.
3. How the page's `makePitch` changes, every reader of the pitch object (`speed`, `miss`, `x`, `y`, `inZone`) and what
   each now gets; whether `pitch.miss` stays (and what it holds).
4. How the parity rows are carried into the node checks (a new check file or a group in `pitch-check.mjs`).

## Proof
- Parity: the 13 Tin cases from the measurement run as node rows in the repo's checks, plus a mutant per ported
  function family (band, landing, clicks, reach-back, LI read) that each fails on its own row.
- The page's `makePitch` gives exactly the measurement's 80/80 numbers on the same seeds: zone and never-swing walk
  rate per level (`results.txt` "By level" 80/80 row: Youth 58.0/0.2, 13U 54.3/0.2, HS 54.2/0.1, MLB 54.2/0.1) at LI 1.
  If R3's LI makes the page differ from the LI-1 measurement, print both and explain the difference.
- Every node check passes with its counts printed beside today's (physics-check CONTACT 94 / PHYSICS 725, play-check,
  pitch-check, backstop-check).
- CPU cap (owner rule, `build-10/CPU-CAP-RULE.md`): every Chrome run through `build-10/run-capped.ps1`, one at a time,
  rc file deleted first. Capped `shoot.mjs` runs: `strategy` (the pitcher's plan shots), `swing`, `check`, `look`, `owner`, plus the probe smoke
  (`contact-probe.mjs youth 2 A`; its oracle must still show 0 disagreements). Snapshot `shots/` first; shots that
  move because pitches now land elsewhere get new references, each listed with what you SEE in it; anything else that
  moved is compared against the pre-change page's capture directly (never by max delta alone) and restored if it is
  noise. R-EPERM (`build-10/sheet-B4-r2.md`) applies.
- Records in `build-12/`.

## Stop rules
An ambiguity, a Tin function whose behavior the measurement's port does not match, or a reader of the pitch object
that the change would break in a way this sheet does not settle: STOP and report. Never commit. Never Python from
stdin. No uncapped Chrome.
