# SHEET 15 - the Count's fair window is Tin League's: foul line at +-50 ms (P1)

## Why (owner rulings, read each in the decision log)
- bb-1525: *"I lean towards forgiving for playability. Maybe +/-50ms"*, then *"Yes"* to porting it from tin-look, the
  live Tin League. The owner's report that started it: *"That's better but it's hard to get things fair."* Their own
  phone screens fit today's rule: 35 ms late and 38 ms early went foul, 8 ms early stayed fair.
- bb-1501: Tin League's logic, copied; nothing invented in the Count.
- bb-1503: *"fun, not unpredictable"*. One window at every level. (A window by difficulty is later, bb-q1242; not here.)
- g-1508/1509/1510/1511: the plan carries a `## Placement` table; generic; no silent failure; checks stay true (base
  run first).
- Research behind the number: `artifacts/fair-window-research/fair-window-findings.md` (real fair window about +-10-16
  ms; +-50 is a deliberate playability choice, the owner's).

## What is wrong today (read, file:line)
The Count's spray (`index.html` `Contact._spray`, :1572-1575, constants :1478-1480) is the OLD tin-league sim rule
(`E:/dev/tin-league`, untuned "STARTING VALUES"), ported by mistake:
`spray = pull * (SPRAY_PER_MS 1.6 * (-dt_ms) + SPRAY_PER_HALF_PLATE 20 * x_inside)`. At mid-plate that reaches the
45 deg foul line at +-28 ms.

## What it becomes: tin-look's rule (read-only, `E:/dev/baseball-game-tin`, `git show HEAD:<path>`, HEAD 148e8f15)
- `scripts/game/batted_ball.gd:230-233` `timing_spray(delta, t)`: `u = delta / max(0.001, Contact.window_for(
  WINDOW_CONTACT, t))`, `sign(u) * FOUL_LINE_DEG * |u|^SPRAY_TIMING_SHAPE`. `FOUL_LINE_DEG` 45 (:37),
  `SPRAY_TIMING_SHAPE` 1.0 (:225), `WINDOW_CONTACT` 0.050 (`scripts/game/contact.gd:74`), `window_for` = base /
  `SwingTypes.speed(t)` (contact.gd:109-110; the Count's normal swing speed is `HitOval.NORMAL_SPEED`, index.html
  :1411). So 0.9 deg/ms, the foul line exactly at +-50 ms. NOT narrowed by `window_scale` (tin-look does not).
- `batted_ball.gd:287-288` `location_spray(contact_x)` = `contact_x / PLATE_HALF * SPRAY_PER_PLATE_HALF` 22.0 (:253).
- `batted_ball.gd:256-280` `bat_angle` = `clamp(timing_spray + location_spray, -MAX_SPRAY_DEG, MAX_SPRAY_DEG)`,
  `MAX_SPRAY_DEG` 75 (:38). Timing and location ADD (the fade was tried and reverted, :258-278).
- `timing_shift` / `TIMING_PER_PLATE_HALF` were REMOVED in tin-look (:290-313, "DO NOT REINTRODUCE IT"). Nothing of
  them is ported.
- Tin's own cases for this rule: `tests/physics/cases.gd:300-530` (incl. `_foul_agreement` :479) and
  `tests/game/actions/swinging.gd:220-290`.

## Rulings (all settled; none is the lead's to change)
- R1 The Count's spray is tin-look's `bat_angle` for a NORMAL swing: timing term, location term, clamp, each constant
  and function with its tin-look file:line. Old `SPRAY_PER_MS` and `SPRAY_PER_HALF_PLATE` are removed (grep the whole
  repo, report every reader; the `artifacts/` and `build-*/` copies are records and are not edited).
- R2 `WINDOW_CONTACT` 0.050 enters the Count only as the spray's width; the Count's tiers stay as SHEET-10 set them
  (FOUL tier window 0.090, `foul_window`, `LATE_TAP_MS`). Its comment says so.
- R3 The tap timing (bb-1506, contact judged at tap + 50 ms) is unchanged.
- R4 One window at every level (bb-1503). No difficulty knob.
- R5 Tin is read-only. Another session has uncommitted files in `E:/dev/baseball-game-tin`: never edit, stage, check
  out or revert anything in it.

## MUST-PLAN (the lead's plan answers each; the plan is reviewed before any worker starts)
1. Sign and handedness: how tin-look's (right-handed, `contact_x` meters, negative inside = pull = negative spray)
   maps onto the Count's `(dt_ms, x, bats)` with `Field.batter_side`, for both hands. Show four worked rows (R/L x
   early/late) with numbers.
2. Where each ported value and function lives (the `## Placement` table, 5 columns: responsibility, file/function,
   that file's existing jobs, why it is the home, what it is generic over), and whether `tl-blocks.mjs` /
   `tl-physics` need to change with it (one home per value).
3. Parity: which of Tin's cases (the two files above) become node rows, in which check file, plus one mutant per
   term (timing slope, location slope, clamp, sign) that fails its own row.
4. The base run and which `shoot.mjs` specs show a batted ball's direction (those shots move); how each moved shot is
   judged.

## Proof
- Base run FIRST, before any edit: every node check with its counts (physics-check, play-check, pitch-check,
  pitcher-check, backstop-check, stats-check, strategy-cases, tap-timing-proof, leverage-slice), saved in `build-15/`.
  Any check that fails before the change is listed with its evidence (g-1511), not fixed here unless it is this rule.
- After: the same checks pass, counts printed beside the base. Rows that pinned the old 1.6 deg/ms or 20 deg values
  are rewritten to tin-look's numbers, each listed.
- A sweep table in `build-15/`: spray at mid-plate and at each plate edge, both hands, dt -60..+60 ms in 5 ms steps,
  marking fair/foul. Mid-plate must be fair from -50 to +50 ms and foul beyond.
- CPU cap (owner rule, `build-10/CPU-CAP-RULE.md`): every node and Chrome run through `build-10/run-capped.ps1`
  (relative paths in -NodeArgs), one at a time, rc file deleted first. Capped `shoot.mjs` runs of the specs MUST-PLAN
  4 names, plus the probe smoke (`contact-probe.mjs youth 2 A`; its oracle must show 0 disagreements). Snapshot
  `shots/` first; each moved shot gets a new reference with what you SEE in it; anything else that moved is compared
  against the pre-change capture directly and restored if it is noise. R-EPERM (`build-10/sheet-B4-r2.md`) applies.
  The `hit-*` shots are already stale (bb-q1240): do not regenerate them, list them as not run.
- Records in `build-15/`.

## Stop rules
An ambiguity, a tin-look function whose behavior the port cannot match, or a reader the change would break in a way
this sheet does not settle: STOP and report. Never commit. Never Python from stdin. No uncapped Chrome. One headless
Chrome at a time on this machine.
