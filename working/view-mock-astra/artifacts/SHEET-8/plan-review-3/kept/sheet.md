# SHEET 8 - the Count: a pitcher with a strategy (P1)

Owner, 2026-12-14, bb-1473: *"I also want the pitcher to pitch intelligently. I want him to have a strategy"*, with
bb-1472 (*"Go with your recs if anything comes up that needs me"*). The recommendation it took: port Tin League's
computer-pitcher plans and replace the Count's `COUNT_MIX` table. Base: the commit that lands SHEET-7 (the swing).
Before editing, copy `index.html` to `index-v7.html` and `shots/` to `shots-v7/` (kept reference).

## Fence
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin` (branch
  tin-look) and `E:/dev/tin-league`.
- In `E:/dev/baseball-game-tin`, read every source with `git show HEAD:<path>`: another session has uncommitted edits
  in that worktree (`pitcher.gd` among them), and HEAD is the reviewed version.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
  `anim/*.glb` to anything.

## What to port (all at HEAD; read the comments, they hold the owner's rulings)
- `scripts/game/pitching_plans.gd` (181 lines): `situation` (PUT_AWAY, CHANGE_SPEEDS, BEHIND, FIRST_PITCH, EVEN; the
  first that applies), `intent` (ATTACK, WASTE, EXPAND, EDGE, HEART), `intent_target`, `away_sign`, `_along`,
  `_in_its_way`, `pick`, `choose` (exactly three draws in order: role, kind, cell).
- `scripts/game/pitch_roles.gd` (133): `ROLE_PCT`, `weights`, `_shift`, `kinds_in`, `roles_of`.
- `scripts/game/attack_zones.gd` (89): the bands and rings (64-bit floats; mind its float32 warning, which does not
  apply to JS numbers but its arithmetic must be kept as written).
- `scripts/game/pitch_spot.gd` (77) and `scripts/game/pitch_miss.gd` (113): the miss oval (bivariate t, `NU` 14,
  axes 10.8 x 6.8 in, tilt by arm slot) and the spot. In Tin League no computer pitch draws this miss any more (the
  meter replaced it); the Count needs the draw (call 4 below).
- What these read from `pitch.gd`, `pitcher.gd` (`PRACTICE_ROLES` :87-89, `best_pitch`), `pitch_feel.gd` and
  `count.gd`: port the pieces they call, through the existing `TL` physics section where a piece already exists there
  (`TL.Arsenal`, `TL.PitchPath` ...); never a second copy of anything already ported.
- Replace `COUNT_MIX` and the aim part of `makePitch` (index.html ~4156-4172 and ~5255-5280). `TARGET` and
  `PITCH_TYPES`' `away`/`low`/`missVertical` go if nothing else reads them (grep first, say what each reader does now).

## Calls made by the orchestrator (vetoable by the owner; build them as written)
1. **Roles** from Tin League's `PRACTICE_ROLES` (pitcher.gd:87-89): four-seam MAIN, curveball OUT, changeup PACE. At
   Youth (no curveball, `curves: false`) the pitcher has no OUT pitch, and `weights` spreads over the roles he has,
   as Tin League's step 2 does.
2. **His make-up:** style Balanced (no style move), NORMAL feel on every pitch, best pitch the four-seam, a fresh arm.
3. **The game state he reads:** the Count's bases are always empty; outs as the page keeps them; times through the
   order 0 (the Count is one batter, not a lineup). `kinds_this_pa` is the pitches thrown so far in this at-bat.
4. **The miss:** each pitch lands at its intent target plus one draw from Tin League's miss oval, right-handed, arm
   slot `NO_SLOT` (pooled tilt 55 deg). Mean 2-D miss per level: MLB `pro` 10.9 in; HS, 13U and Youth `college`
   12.3 in, marked UNCALIBRATED in a comment. Before building, spend at most 10 lookups on published youth or high
   school pitch-command data (mean miss from the target, in inches, with the source); if one is found, report it
   with its source and DO NOT use it - the owner rules on it in the morning.
5. **Nothing new on screen.** The plan and intent are not shown to the player in this job; expose them on the pitch
   object (`situation`, `intent`, `role`) so checks can read them. A way to show the strategy is a later decision.
6. **Speeds** stay the Count's (`level.mph * speedRatio`); only the choice and the aim change.

## MUST-PLAN (the lead decides, states each in the plan and the report)
- Where the ported pieces live in the page (inside the `TL` section or beside `makePitch`), and the one home for
  each value.
- How the seeded random stream feeds `choose`'s three draws and the miss draw, keeping every pitch reproducible by
  `seed|pitch|number` as today.
- How `Pitch.zone_point`/`zone_cell`/`aim_cell` and the call zone map onto the Count's per-level `zone` and
  `throwPitch`'s target.
- How each requirement is shown by a check that can fail, including mutants.

## Proof
- `node shoot.mjs physics` all PASS with 0 console errors. Its seeded pitches change with `makePitch`, so its case
  counts may move: report the new counts beside 725 / 72 / 85 and say why each moved.
- `follow` and the SHEET-7 swing check still PASS.
- A new seeded `strategy` check over at least 2,000 pitches per level: the situation at every count matches
  `situation`'s order (spot-check 3-2, 0-2, two fastballs in a row); the role shares per situation within 2
  points of `ROLE_PCT` at MLB/HS/13U (and the Youth spread with no OUT pitch); the intent per count; the share of
  pitches landing in each attack-zone band per intent; the mean 2-D miss within 5% of the level's value. Print the
  per-count table (pitch mix and zone share) beside today's `COUNT_MIX` so the owner sees what changed.
- Mutants, each removing one rule (situation order, an intent, the away side, the miss, a role share), each failing
  for the right reason.
- Shots: `strategy-table.png` or a text table in the report; one view-B shot each of a 0-2 EXPAND pitch and a 3-0
  ATTACK pitch at the plate.
- Report: the MUST-PLAN answers, the lookup result of call 4, the measured tables, anything not asked about.
