# Plan 9 - park stage 1, behind home plate (SHEET-9), v1

Lead: chain c20261214T1026252ef26c. Sheet: `SHEET-9.md` (md5 in the review request). Research:
`E:/dev/defensive-iq/docs/research/park-behind-home.md`.

## Scope of this run (the orchestrator's order) and of phase 2
- **Phase 1 (this run):** this plan and its review; Astra builds `park-home.js` (models and look) against the lead's
  preview harness; preview shots in `park-astra/`. STOP before any edit to `index.html`, `shoot.mjs`, `shots/`, or
  making `index-v8.html` / `shots-v8/`; `shoot.mjs` is not run (the SHEET-7 swing lead is running it).
- **Phase 2 (a later lead, after SHEET-7 and SHEET-8 are committed):** the merge, the physics wall, the checks, the
  numbers, the shots. Its steps are fixed below so phase 1's harness rehearses exactly that merge.

Sheet fence, verbatim: "Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Astra runs with
`--sandbox workspace-write` and `--cwd` that folder. Read-only: `E:/dev/baseball-game-tin`, `E:/dev/tin-league`."
"Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
`anim/*.glb` to anything." Phase 1 adds: headless Chrome through the lead's own `park-shoot.mjs` (its own profile
folder, device-metrics emulation as `shoot.mjs` does, no window resized).

## What exists now (measured, phase 1 harness)
- `park-astra/base-index.html`: a frozen copy of `index.html` taken 2026-12-14T10:31Z, md5
  `87d0d60691691daa3b49ba8e3c27aa96` (= `index-v6.html`; the swing lead had not edited `index.html` yet).
- `park-preview-build.mjs`: builds `park-home-preview.html` = frozen page + the PHASE-2 PATCH (`homeEdits()`) +
  `park-home.js` inlined + a preview-only hook (`window.parkPreview`), and `park-astra/base-preview.html` = frozen page
  + the hook only (baseline). Every edit is anchored by text that must occur exactly once (checked on HEAD: all 10
  anchors count 1).
- `park-shoot.mjs`: its own headless Chrome; per view the draw calls and triangles with the group and on the baseline
  page, the pixels the group adds, whether a SOLID part (all but the mesh named `backstop-net`) covers the plate or a
  point 1.5 m over it, the mean color change there, and the camera's clearance from every part. Writes
  `park-astra/numbers.json`, `park-astra/geometry.json`, `park-astra/<view>.png`. Run on a lead stub (a box wall and
  an opaque net, `park-astra/stub-shots/`): 24 views, 0 console errors, 18 s; the stub's opaque net covered the plate
  in `look-youth` (`plate.solid` 81 of 81) and nothing anywhere in A/B (`pixels` 0) - the checks can fail and pass.
- Measured fit inputs (`artifacts/SHEET-9/lead9_numbers.txt`, from `geometry.json` by `lead9_numbers.py`), in the
  group frame (origin = backstop field face on the center line, z behind it):
  - foul-line stands' near end: `|x| <= c + z`, c = 12.95 (Youth), 25.40 (13U), 27.30 (HS), 27.78 (MLB); one design
    must fit Youth, so c = 12.95. Gap from the 80 ft backstop's ends: 0.76 / 13.21 / 15.10 / 15.59 m.
  - Look-around default camera: Youth (0, 18.76, 14.70), 13U (0, 25.02, 11.61), HS (0, 31.69, 19.70),
    MLB (0, 33.36, 21.73). Lowest orbit point at the default distance: z 17.71 / 15.62 / 24.78 / 27.07 m behind the
    backstop at 5.73 / 7.65 / 9.69 / 10.20 m high, i.e. INSIDE any real stand (see Lead calls 3).
  - the turf ends 14.45 m (Youth) / 3.78 m (others) behind the backstop: the stand brings its own floor.
- Baseline per view (`artifacts/SHEET-9/baseline-numbers.json`, phone 390x844 DPR 2 unless desktop): A views 49-50
  calls, 77,264-80,792 triangles; B-13u 62 / 99,560; Look around default 63-65 / 103,088-103,112; center field 47-49 /
  72,848-76,388.

## MUST-PLAN 1 - Astra's prompt
File: `astra-prompt-9-1.md` (round 1). It gets: the dimensions (`kit.BACKSTOP`, `kit.STAND_STEP`, the per-level
distances, the fit numbers above), the page's helpers by line in the frozen copy (steelwork, spectators, bleachers,
light towers, `bloom`), today's stands (`shots/look-home.png`, `shots/look-center.png`, `refs/*.jpg`), and the preview
harness (`node park-shoot.mjs`). It must deliver `park-home.js` = exactly one `function parkHome(kit)` returning a
`THREE.Group` in the group frame, the net as one mesh named `backstop-net` and see-through, the bowl rows from
`STAND_STEP`, suites, a press box at the top centered behind home, night lamps and lit windows, a closed back; the
INFERRED sizes in a header comment and its final message; a final harness run with 0 console errors.
Acceptance numbers (stated before building; each read from `numbers.json`):
| # | Check | Pass |
|---|---|---|
| H1 | footprint | every part within `|x| <= 12.95 + z`, none at `z < 0` (lead's bounding check, below) |
| H2 | backstop face | padding field face at `z = 0` within 1 cm across the width (lead's check) |
| H3 | Look camera clear | `cameraClearance >= 2` m in `look-youth/13u/hs/mlb` |
| H4 | plate and batter seen | `plate.solid == 0`, `over15m.solid == 0`, `plate.meanChange <= 40` in every `look-*` |
| H5 | batting views | `pixels == 0` in `A-youth/13u/hs/mlb`, `B-13u` |
| H6 | perf | `added` <= 8 calls and <= 40,000 triangles in every view; <= 3 and <= 3,000 in A-* and B-13u |
| H7 | console | 0 errors |
| H8 | look | the lead opens every PNG; look problems go back to Astra with the shot |
H1/H2 are `numbers.json` `fit` (in `park-shoot.mjs`, `fit()`): every part's box in the group frame (each steelwork
instance exactly, other meshes by their bounding box); H1 = `minZ >= -0.005` and `flankMax <= 12.95`; H2 =
`faceCoverage >= 0.99`, the share of `[-halfWidth, halfWidth]` covered by parts on the ground whose field face is at
z = 0 within 1 cm. Proven able to fail on HEAD (`artifacts/SHEET-9/probes/`, broken copies of the stub run with
`PARK_HOME=<file>`): probe-h3 (a part at the Youth Look camera) gives `look-youth` clearance 0; probe-h5 (a part 20 m
on the field side) gives `A-youth` pixels 9999 and `minZ` -20.5, `flankMax` 21; probe-h2 (padding moved 5 cm back)
gives `faceCoverage` 0, `minZ` 0.05. The clean stub: `minZ` 0, `flankMax` 12.192, `faceCoverage` 1, A-youth pixels 0. Rounds: at most 3 `agent_run.py` calls (`--cli codex --model
gpt-6.2-astra --sandbox workspace-write --cwd <folder> --out-dir run-9-<n>`), prompt files `astra-prompt-9-<n>.md`.
Rounds 2-3 carry only the failed numbers and the shots with what is wrong in them. A look problem still open after
round 3 is reported, not fixed by the lead (sheet: "Claude does not restyle Astra's pieces").

## MUST-PLAN 2 - the merge (phase 2)
The phase-2 patch IS `park-preview-build.mjs`'s `homeEdits()` applied to the new base `index.html` by the same
anchors (re-counted on that base first; a count other than 1 stops the builder):
1. `LEVELS` rows gain `backstopFt` (Youth 25, 13U/HS/MLB 60) with the source comment: the one table.
2. `const STAND_STEP = Object.freeze({rise:.34, run:.81})` before the spectator atlas; `bleachers()` reads it
   (`const step=STAND_STEP.rise, run=STAND_STEP.run, ...`), so the stand step has one home.
3. `park-home.js` pasted verbatim before the noise-tile block (after `bloom`), then `BACKSTOP` and
   `const home=parkHome({...}); sky.add(home);` - built ONCE at load.
4. `selectLevel()` MOVES it: `home.position.z=L.backstopFt*FT;` (`sky` sits at the plate's back point, so z is the
   backstop distance). Nothing is rebuilt on a level change.
5. Batching: Astra's `steelwork(...).finish()` batches (one per area, culled by the frustum) and one atlas mesh.
Phase 2 moves `BACKSTOP`'s derivation into tl-play's `PlayCount` (next to `park_of`) so the drawing and the physics
read one home; the page passes `TL.PlayCount.BACKSTOP` in the kit. `park-shoot.mjs`/`park-preview-build.mjs` and the
generated pages are deleted in phase 2 once their views are `shoot.mjs` shots (no second harness left behind).

## MUST-PLAN 3 - the backstop in the physics park (phase 2)
- `playField(level)` passes `backstopFt: level.backstopFt`; `park_of(field)` gains the Count's one foul-wall edge from
  `TL.PlayCount.BACKSTOP`: `FOUL_WALL = [(+halfWidth, D), (-halfWidth, D)]` (D = backstopFt / U.M_TO_FT, the same
  orientation as TL's edge 4->5 in `PARK_JSON.foul_wall`), `FOUL_WALL_KIND = ["backstop"]`, the kind names and
  `SIDE_WALL_H`, `NET_H`, `DUGOUT_*` from the same constants TL_PARK uses (extracted to one shared object, not
  retyped), `out_normal(k)`, `behind(p, k)`, and `foul_crossing(a, b)` from ONE helper shared with TL_PARK's (today's
  body at `TL_PARK.foul_crossing` moved into `ParkGeom`, taking the wall and its out-normal).
- `in_field(p)` also excludes the strip behind the backstop (`|x| <= halfWidth`, `z >= D`), and `nearest_in_field`
  clamps to it, so a ball over the net is `OUT_NET` then `out_of_play` (`Ball._boundary_dead`), and a fielder is never
  placed behind the wall (`FieldClamp.feet`).
- `Ball._foul_wall` (unchanged): below `NET_H` the ball rebounds off the wall (`Surface.foul_wall_bounce`, TL's
  `WALL_RESTITUTION` 0.35) and drops; above it, `OUT_NET`.
- Check `backstop` (a new `shoot.mjs` spec, phase 2), for each level: (B1) the drawn field face
  (`home`'s padding, world z) - `PLATE_DEPTH` equals `park_of(playField(L)).FOUL_WALL[0].y` and `L.backstopFt * FT`
  within 1 cm, and the drawn width equals `2 * halfWidth` within 1 cm; (B2) a foul pop launched from the plate at
  the backstop with its peak under `NET_H`: a `wall` event within `BALL_R + 0.02` m of D, then the ball ends
  `stopped` in front of the wall (z < D); (B3) a ball over the net: `out_of_play` with `out_mode` `net`, behind D.
- Mutants (each must print a `[FAIL]` line): M1 Youth `backstopFt` 25 -> 60 in `playField` only (B1);
  M2 Count `foul_crossing` returns null (B2: no wall event); M3 `_top` for backstop returns `SIDE_WALL_H` (B2 ball goes
  over); M4 `home.position.z` + 0.05 (B1); M5 `in_field` without the strip (B3 ball live behind the wall);
  M6 `halfWidth` drawn from a retyped 12.0 (B1 width).

## MUST-PLAN 4 - performance budget
Today (measured above): 47-65 draw calls, 72,848-103,112 triangles per view on the phone emulation. Bound, stated
before building: the group adds at most 8 draw calls and 40,000 triangles in any view, and at most 3 calls and 3,000
triangles in the batting views A and B (every level). Phase 2 re-measures before/after on the merged page with the
same `renderer.info` read (`shoot.mjs` spec) and reports against this bound.

## MUST-PLAN 5 - every requirement shown by a check that can fail
| Requirement | Check | Can fail (shown or mutant) |
|---|---|---|
| backstop distance per level, one table | B1 | M1, M4 |
| drawn = physics line within 1 cm | B1 | M4, M6 |
| ball reaching it stops / drops | B2 | M2, M3 |
| over the net is out of play | B3 | M5 |
| A/B unchanged (call 6) | phase 2: pixel compare with `shots-v8/`; phase 1: H5 | probe-h5: A-youth pixels 9999 |
| plate visible through netting | H4 | the stub's opaque net: `plate.solid` 81 |
| no orbit-default camera inside | H3 | probe-h3: clearance 0 |
| footprint, face at z = 0 | H1, H2 | probe-h5 (minZ -20.5, flankMax 21), probe-h2 (faceCoverage 0) |
| perf bound | H6 + phase-2 before/after | n/a (a measured number against a bound) |
| rows use the page's step | grep: `.34`/`.81` appear only in `STAND_STEP` (phase 2 and in `park-home.js`) | a retyped `.81` in park-home.js is a hit |
| suites/press box INFERRED | header comment + report | - |
| existing suites: physics, follow, swing, strategy PASS, 0 console errors, `file://` | phase 2 `node shoot.mjs physics follow swing strategy ...` | - |

## Lead calls (recorded in OVERNIGHT-CALLS.md, "Park behind home (SHEET-9), running order")
1. The preview page is GENERATED from a frozen page copy plus `park-home.js` (the sheet has Astra write
   `park-home-preview.html`): Astra's pieces are seen with the page's own helpers, stands and lights, and no helper is
   copied. Astra writes `park-home.js` only.
2. The bowl's flanks are bounded by the Youth foul stands (45 deg lines, c = 12.95 m). At 13U-MLB the same design then
   sits 13.2-15.6 m from those stands; stage 2's dugouts and side walls fill that gap.
3. Look around can be dragged INSIDE any real stand behind home at every level (lowest orbit point 15.6-27.1 m behind
   the backstop at 5.7-10.2 m high). Phase 1 asks Astra for a closed back and underside; phase 2 should stop the orbit
   at the stand (raise its floor behind home only); recommended, not built in phase 1.
4. The netting is drawn see-through: at Youth (25 ft) it stands between the Look-around default camera and the plate.

## Phase 1 steps
1. This plan, `claim_check.py`, `review_keep.py`, plan review by `reviewer`; fix and re-review on FAIL.
2. (done before review) the H1/H2 `fit()` probe in `park-shoot.mjs`; H1, H2, H3, H5 shown failing on broken stubs.
3. Astra round 1 (`astra-prompt-9-1.md`); the lead runs `node park-shoot.mjs`, reads `numbers.json`, opens every PNG.
4. Rounds 2-3 if any H fails or a look problem shows; prompts `astra-prompt-9-2.md`, `-3.md`.
5. Report: plan and review paths, rounds (prompt, `run-9-<n>/summary.json` tokens), the shots, phase-2 needs.
