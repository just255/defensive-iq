# Sub-sheet 5b: port the part of Tin League's play layer that decides hit or out, bases empty

Part of job sheet `SHEET-5.md` (this folder; read its section 2). The orchestrator integrates your output into
`index.html` afterwards; you do NOT touch the page.

## Fence
- Write ONLY `tl-play.js` and `play-check.mjs` in `E:/dev/defensive-iq/working/view-mock-astra/`.
- Read-only: `E:/dev/tin-league/` and this folder (`tl-physics.js` is being written NOW by another agent from
  `port-sheet-5a.md`; never edit it). No Chrome, no browser, no commits. Node is available.
- Never invent a number: every constant is ported from TL (cite `file.gd:line`, keep the reasons from its comments);
  where TL has no value for something you need, stop that piece and report it.

## Read first
- `SHEET-5.md` section 2 and `E:/dev/defensive-iq/docs/research/tin-physics-port-inventory.md` section 3b/3c.
- `E:/dev/tin-league/sim/play/play.gd` (the whole play), then `read.gd`, `body.gd`, `defense.gd` (+ `data/defense.json`),
  `throw.gd`, `runners.gd`, `choice.gd`, `covers.gd`, `outs.gd`, `scorer.gd`, `play_end.gd`, `field_clamp.gd`,
  `ball_type.gd`; `sim/physics/ball.gd`, `bounce.gd`, `surface.gd` (+ `data/park.json`), the rules they call.

## Goal
`tl-play.js`: a classic browser script (no import/export, no DOM, no three.js) loaded AFTER `tl-physics.js`; it adds
to `globalThis.TL` and uses the ported chain from it (`TL.Flight`, `TL.Field`, `TL.Launch`, `TL.Vec3`, ...). Wait for
`tl-physics.js` to exist and for `node physics-check.mjs` to print `PHYSICS: PASS` before you rely on it; read it to
learn its exact names (it keeps TL's snake_case). If it lacks something you need, report it; do not duplicate it.

Port only what this needs: with the BASES EMPTY and one batter, from the launch state at contact, decide the play the
way TL does - caught in the air (fly, line drive, popup; fair or foul), home run, foul, ground-rule double, or fielded
and then the batter-runner against the throw (out at first, or safe; and how many bases he takes) - and give the page
everything it needs to animate it. Follow TL's play loop (`Play.make` -> `run`) for the bases-empty case: one
`Ball.fly` path, `Read.primary`, covers, the primary's pickup or catch, `Choice`/`Throw.delivery` for the throw, the
batter-runner's `Runners` motion and decisions, `Outs`, the scorer's hit value. Paths that cannot occur with the
bases empty (force plays at 2B/3B/home, retouches by runners on base, double plays) may be left out - list them.

### The level's field (the Count has four)
The Count's park per level, in TL's frame (x = first-base side +, y up, z: -z toward center field, origin at the
plate's back point - the Count's frame is TL's shifted by +17 in in z, the page converts):
- Bases: `baseFt` 70 (Youth) or 90 (13U, HS, MLB). `TL.Field` keeps the base-path length as a settable property
  (ask the code; the builder was told to make it so) - set it per level, do not copy Field.
- Fence: a CIRCLE of radius `wallFt` (225 / 300 / 380 / 400 ft) around the plate's back point, height 3.0 m (the
  drawn padding), no foul wall, no poles drawn. Make the fence/wall functions `Ball` needs take a park object (the
  same idea as `Launch.clears_fence(state, air, park)` in `tl-physics.js`), with TL's park as the default.
- Surfaces: if `Ball`/`Bounce` need a surface map, port TL's surface data and scale it with the base distance (state
  how); or, if that cannot be done cleanly, use TL's own fallback surface and report it. Say which.
- Fielder start spots: TL's `Defense.place` for bases empty, 0 outs, a right-handed batter. For a level whose field
  differs from TL's (Youth bases 70 ft; fences 225/300/380 ft), scale each infield spot (P, C, 1B, 2B, 3B, SS) by
  `baseFt / 90` and each outfield spot (LF, CF, RF) by `wallFt / (TL's fence distance at that spot's bearing, from
  the ported Park)`; MLB uses TL's spots unchanged. This rule is the orchestrator's, reported to the owner as such.
- Ratings: every fielder and the batter-runner rating 50 (speed, arm) - TL's league average.
- Random: TL draws reactions etc. from `RandomNumberGenerator` (`randf`, `randfn(mean, sd)`). Take an injected
  uniform generator `rng()` in [0,1) (the page passes its seeded one) and build `randfn` from it with Box-Muller;
  keep TL's draw ORDER (positions 1-9, then runner draws). Also keep TL's test seam for fixed reactions.

### Interface (the page calls exactly this)
```
TL.PlayCount.simulate({ launch: {velocity, spin, contact_at},   // TL frame, from TL.Contact.in_play_state
                        t_contact,                              // s, pitch clock
                        field: { baseFt, wallFt, fenceH },      // the level
                        rng,                                    // () => [0,1)
                        reactions })                            // optional test seam, nine values
-> { ruling,            // TL's: caught | home_run | foul | ground_rule_double | fielded | error
     fair, hit, bases,  // bases the batter reached safely (0 = out), from TL's scorer / runner
     out_how,           // e.g. "caught" | "thrown out at first" | "" ; and who caught/fielded it (position)
     fielder, ball_type,// TL BallType of the launch
     t_end,             // s on the pitch clock when the play is over
     sample(t)          // -> { ball: TL Vec3 (where to draw it: path, held, or thrown),
                        //      fielders: [9 x {position, pos}], batter: pos, holder, phase }
   }
```
`sample(t)` must be cheap enough to call every frame (precompute per step, then index). Positions in TL's frame.

## Checks: `play-check.mjs`
Node: load `tl-physics.js` then `tl-play.js` through `vm`. For each level (Youth, 13U, HS, MLB), run a fixed set of
batted balls given as (exit mph, launch deg, spray deg, backspin rpm) through `TL.Launch` -> `simulate` with TL's
league-average reactions through the seam: a popup (~60 deg), a high fly to center, a line drive up the middle, a
grounder to short, a slow roller, a deep fly that clears the fence at MLB, a ball pulled foul. Print the ruling,
result, fielder, hang/pickup time, t_end. Port any TL play test case from `tests/play/` that is a bases-empty
input->expected output, with its tolerance, and run it. Exit 1 on a failed ported case. Last line
`PLAY: PASS n` or `PLAY: FAIL ...`.

## Report (short)
What you ported (TL file: lines/functions), what you left out and why (bases-empty reductions; anything TL needs
that you could not port, and what simplest ported piece decides it instead), the per-level outputs table, the
ported TL test cases, every place behavior differs from TL. End with LESSONS.
