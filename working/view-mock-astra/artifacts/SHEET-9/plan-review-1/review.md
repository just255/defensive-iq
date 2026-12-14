FAIL
review-record: 1
review-agent: afb494494a7fbfb88
review-description: [SHEET-9|plan-review|r1] review park plan
review-agent-start: 2026-12-14T10:40:58.392Z
review-saved: 2026-12-14T10:50:51.671586Z
review-state: kept
review-input: plan d4ecbefbccc0395b983dda99fc44f6ac025846751d2ecef8f8b214e6ad86a2a0 kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


Plan 9 v1 checked against SHEET-9, index.html's physics, the harness and the Astra prompt. Every per-level geometry number re-derives correctly. Eight blocking findings: three in the phase-2 physics design, two in how phase-2 checks B1 and B2 are specified, one in Astra's kit, one open phase-2 choice, and one set of code-standard hits in the harness.

**State graded (unchanged from start to verdict, 2026-12-14T10:49Z):**
- SHEET-9.md d781d792…
- plan-9.md 94004978…
- astra-prompt-9-1.md 21d3f45a…
- park-shoot.mjs 6312fdad…
- park-preview-build.mjs 8bb38661…
- park-home.js ae8e1565…
- index.html = park-astra/base-index.html = index-v6.html 87d0d606…

## Blocking

**1. `park_of` has callers outside the plan's fence, and they would put the ball at NaN.**
- The plan's only field change is "`playField(level)` passes `backstopFt`" (plan.md:90).
- Other callers build their own field objects without it:
  - play-check.mjs:430-433 (`LEVELS`), used at :486 and :522-523;
  - shoot.mjs:254 (`park_of({baseFt,wallFt,fenceH:3,tlSpots:false})`);
  - `shoot.mjs physics` runs play-check (shoot.mjs:156).
- With D = `undefined / U.M_TO_FT`, the shared `foul_crossing` body treats every step as a crossing. I reproduced it in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv9_nan.mjs`: a center-field step (0,-10)->(0,-11) returns `{"edge":0,"t":null}`, i.e. NaN.
- Rule broken: "every caller of anything it changes is inside the fence". The sheet's proof, "physics all PASS", cannot hold.
- What must be true: the plan names every caller and how it gets `backstopFt`, or says what `park_of` does without it. It also states whether play-check's expected outcomes still hold.

**2. The `in_field` strip does not match the drawn stand, and its stated property is false.**
- The plan (plan.md:96-98) excludes only `|x| <= halfWidth, z >= D` and claims "a fielder is never placed behind the wall".
- The prompt lets the stand extend to `|x| <= 12.95 + z` (astra-prompt:68).
- Example: the point (12.5, D+1) is inside the drawn stand but is in the field. A ball there is live, a fielder can run there, and a ball over the net near an end comes back into play once it leaves the strip (index 2355-2358).
- "`nearest_in_field` clamps to it" does not say which edge it clamps to. A true nearest-point rule sends points near the ends to the strip's sides, which are behind the wall line.
- No check row covers `nearest_in_field` or `FieldClamp.feet` (rule (d)).
- What must be true: the plan decides either the excluded region or a bound on the stand's flanks, defines the clamp, and gives each a check that can fail.

**3. B2's tolerance sits exactly on the boundary, and its fixture does not make M3 fail.**
- The wall event is placed at `at + n*(Bat.BALL_R + Surface.BALL_CLEAR)` (index 2018), with `BALL_CLEAR: 0.02` (index 1952).
  - "within `BALL_R + 0.02` m of D" is therefore exactly the offset, so float rounding can fail correct code.
  - The 0.02 retypes `Surface.BALL_CLEAR`, which already has a home.
- "Peak under NET_H" does not fix the height at which the ball crosses the wall. A ball crossing under SIDE_WALL_H (1.2192 m) bounces under both the real rule and M3, so M3 survives.
  - Nothing else checks that a ball between 4 ft and 24 ft rebounds: B3's ball goes over the net under M3 too.
- What must be true: a tolerance that references `Surface.BALL_CLEAR`, with a margin, and a crossing-height window strictly between SIDE_WALL_H and NET_H (allowing for the ball radius).

**4. B1 does not say how it measures "the drawn field face" or "the drawn width".**
- The contract names only `backstop-net`. Steelwork boxes share one InstancedMesh, so "home's padding" cannot be found by name.
- `fit()` (H1/H2) is deleted in phase 2 (plan.md:86-87).
- If B1 reads `home.position.z`:
  - a padding offset inside park-home.js passes;
  - M6 passes when the retyped 12.0 sits in the shared BACKSTOP that both sides read.
- What must be true: B1's measuring rule is stated (for example `fit()`'s minZ and face coverage, moved into `shoot.mjs`), and each mutant M1-M6 is shown to fail under that rule.

**5. Duplicated and unused members in the phase-2 `park_of`.**
- Only `foul_crossing`'s body is moved into `ParkGeom` (plan.md:94-95). `out_normal(k)` and `behind(p,k)` would be second copies of TL_PARK's bodies (index 1807-1813).
- `behind` is read only for OUT_LIP (index 2362), and `DUGOUT_*` only for dugout edges (index 2320, 2345). The Count has neither in stage 1.
- Rules broken: "Shared logic lives in one place" and "Nothing left behind".

**6. Astra's kit leaves out page code it needs, so copies are certain.**
- `bleachers()` and its crowd-row builder sit inside a block scope (index 4379-4468) that the kit cannot reach. That builder carries the atlas layout: `floor(rand*8)/8`, `.124`, `/21`.
- The lamp glow material (index 4518) and `mesh()` are not in the kit either.
- The prompt asks for crowds "as on the page's stands" and lamps "in the page's light-tower style", and phase 2 pastes Astra's file verbatim. The result is a second implementation in index.html, against Lead call 1's "no helper is copied".
- What must be true: the plan decides which helpers the phase-2 patch extracts and passes in `kit`.

**7. Lead call 3 leaves a phase-2 choice open.**
- "Phase 2 should stop the orbit … recommended, not built" (plan.md:139-141) is a Look-around control change outside the sheet's stage-1 fence.
- The orchestrator's order is that this plan fixes phase 2's design.
- What must be true: either the orchestrator rules on it (it is recorded as a rec in OVERNIGHT-CALLS.md:76-79) and the plan carries it as a step with a check, or the plan states it as a limit.
- This is the one lead call that is owner-level. Calls 1, 2 and 4 are within the lead's remit.

**8. Code-standard hits in the harness.**
- park-preview-build.mjs:19: `WALL_FT` retypes `LEVELS` `wallFt` (index 4143-4149).
- park-shoot.mjs:241-253 and :255-269: the same 8-corner traversal is written twice in `geometry()`.
- :180-191 and :209-216: the per-instance unit-box walk appears in both `homeEffect` and `fit`.
- `setView`'s `withHome` is `true` at both call sites (:324, :332), so it is a dead parameter.
- `-0.78 * w.wall` is written out three times (:31, :39, :41).

## Non-blocking: 9

FOR THE BACKLOG
- Defect, Major: nothing shows park-shoot.mjs can start Chrome inside Astra's Codex sandbox.
  - run-v1/run.jsonl shows `node shoot.mjs` failing there with "Chrome failed to start"; runs v2 and v3 used `--no-sandbox` and a downloaded `CHROME`.
  - park-shoot.mjs reads `--no-sandbox` as a view word and would shoot 0 views.
  - The prompt gives Astra no fallback.
- Defect, Major: `fit()` and the clearance check in `homeEffect` assume every InstancedMesh is the page's unit `cube` (index 4209). Any other instanced geometry escapes H1, H2 and H3.
- Defect, Minor (P2): the MUST-PLAN 5 stand-step grep fails correct code in index.html. `.34` occurs at 1942, 4374, 4528, 4529, 4950 and 5810 for other reasons.
- Defect, Minor (P2): H5 skips B-mlb, though shots/B-mlb.png exists.
- Defect, Minor (P2): H2 counts any ground part whose field face is at z = 0, not specifically the padding.
- Idea, Minor (P2): H4's `meanChange <= 40` has not been shown to pass on a real alpha net.
- Defect, Minor: MUST-PLAN 2 says the phase-2 patch "IS homeEdits()", then moves BACKSTOP into PlayCount, so the rehearsal is not the same patch.
- Defect, Minor: the sheet's shot names (`home-backstop-<level>`, `home-stands`, `home-press-box`, `home-night`) are not mapped to harness views.
- Defect, Minor (P3): a ball that crosses the line beside the strip and then drifts behind it stays live inside the strip (it is never marked out).

## Coverage

**Geometry, re-derived from geometry.json (c = along·√2 + bz):**

| | Youth | 13U | HS | MLB |
|---|---|---|---|---|
| c (m) | 12.95 | 25.40 | 27.30 | 27.78 |
| Look camera (y, z) | 18.76, 14.70 | 25.02, 11.61 | 31.69, 19.70 | 33.36, 21.73 |
| Lowest orbit z | 17.71 | 15.62 | 24.78 | 27.07 |
| Turf ends (z) | 14.45 | 3.78 | 3.78 | 3.78 |

- All match the plan.
- Backstop distances 7.62 and 18.288 m are correct.
- The baseline ranges match baseline-numbers.json.
- H1, H2, H3, H5 and H4 are shown failing in the probe outputs.
- The prompt's cited line ranges are correct.

**Not done:** I did not run park-shoot.mjs; I read its probe outputs instead. Nothing ran in phase 2 (by design).

## TEST PLAN (v2, from plan 9)

| id | P | check | wrong version it must catch |
|---|---|---|---|
| T1 | P1 | B1 drawn face, measured from geometry, = D = backstopFt·FT within 1 cm, all levels | M1, M4, padding offset inside park-home.js |
| T2 | P1 | B1 drawn width, from geometry, = 2·halfWidth within 1 cm | M6 inside park-home.js |
| T3 | P1 | B2 ball crossing between SIDE_WALL_H+r and NET_H−r: wall event at D−(BALL_R+BALL_CLEAR), with margin; ends stopped, z<D | M2, M3 |
| T4 | P1 | B3 ball over the net: out_of_play with out_mode net, behind D | M5 |
| T5 | P1 | every park_of caller passes backstopFt; play-check and shoot.mjs physics PASS | NaN wall (rv9_nan.mjs) |
| T6 | P1 | in_field / nearest_in_field near the strip ends, unit level, two candidate edges | clamp to the side edge, behind the wall |
| T7 | P1 | H5 / phase-2 pixel compare: A-* and B-13u, B-mlb at 0 | probe-h5 |
| T8 | P2 | H3 and the orbit decision; H4 | probe-h3; opaque net |
| T9 | P2 | H6 / perf before and after against the stated bound | — |
| T10 | P2 | one home: grep confined to park-home.js and STAND_STEP; no crowd-row or glow copies | retyped .81 |

FOR TASK.MD: play-check.mjs:424-523, shoot.mjs:156 and :254, run-v1/run.jsonl (Chrome failing in Codex's sandbox), OVERNIGHT-CALLS.md:65-79.

LESSONS
- A plan that adds a field to a record must be checked against the check scripts' hand-built copies of that record too. play-check.mjs:430-433 and shoot.mjs:254 build `park_of` fields by hand, and a missing key becomes a NaN wall (rv9_nan.mjs: `{"edge":0,"t":null}`).
- Earlier Astra runs show Chrome failing in Codex's workspace-write sandbox (run-v1/run.jsonl "Chrome failed to start"; v2 and v3 added `--no-sandbox` and a downloaded `CHROME`). A new harness for Astra should be proven inside that sandbox before round 1.