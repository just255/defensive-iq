# plan-8 - the Count's pitcher strategy (SHEET-8, bb-1473)

claim_check: `claims: C1 25 citations, 0 snippets, 1 skipped, 7 flags, 0 unparsed, 0 bare; C2 22 names, 22 no definition; C3 19 paths, 12 missing`. The 7 FLAGs are Tin League paths (pitch.gd, exhibition/run.gd) outside the root; each was printed with `git show HEAD:` and holds the cited text. The 12 missing paths are files this job creates.

Lead successor of a53d226d (wrapped). Sheet `SHEET-8.md`, 70 lines, sha256 2627d45f... Base 4aef979; HEAD is now
ee2c170, which changes only `NOTES-tests.md`. `index.html` sha256 b075c4e9... and `shoot.mjs` 058825137e... are still
at base. Kept copies are made and checked: `index-v7.html` has the same hash as `index.html`, and `shots-v7/` holds 33
files, the same count as `shots/`.

Tin League sources are read with `git -C E:/dev/baseball-game-tin show HEAD:<path>` at commit 1841a2a0, branch
tin-look. The prototype of the ported block is `.proof-8/lead_tl-pitching.js` (sha256 c4c88fe4...).

Probes and their evidence:
- `.proof-8/lead_probe1.txt`: per level, 84k pitches; miss, bands per intent and lowest aims.
- `lead_probe2.txt`: the low-aim floor.
- `lead_probe3.txt`: the first pitches of the fixed seeds.
- `lead_probe4.txt`: the JS weights against Python, and the draw counts.
- `lead_weights.py` and `lead_weights.txt`: an independent Python copy of `PitchRoles.weights`. The successor
  widened it to the Count's whole input set: 2 pitch lists x 5 situations x 3 out counts = 30 cases, plus 8 practice
  cases.

## Fence (copied from the sheet)
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin` (branch
  tin-look) and `E:/dev/tin-league`.
- In `E:/dev/baseball-game-tin`, read every source with `git show HEAD:<path>`: another session has uncommitted edits
  in that worktree (`pitcher.gd` among them), and HEAD is the reviewed version.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
  `anim/*.glb` to anything.

Added by the job prompt:
- Another job's files are off limits: `park-*`, `artifacts/SHEET-9/`, `plan-9.md`, `astra-prompt-9-1.md` and
  `park-astra/`.
- Only the lead runs `shoot.mjs`. Builders run node scripts only.

## MUST-PLAN answers

### 1. Where the pieces live, with one home per value
- **A new classic block `<script id="tl-pitching">`** goes right after the `tl-play` block's `</script>` (index.html
  line 4118 at base) and before `<script type="module">`.
  - Its body is the prototype, verbatim. It loads after `tl-play` and replaces `globalThis.TL` with a frozen copy
    that adds Count, PitchFeel, Pitch, AttackZones, PitchRoles, PitchingPlans, Pitcher and PitchMiss. This is the
    same pattern `tl-play` uses at index.html:4114-4117.
  - Every function keeps its Tin League name and cites its source lines.
- **What it reuses instead of copying:** `TL.Vec2`, `TL.Bat.BALL_R` (the call zone's ball radius, 0.037 m, the same
  value as pitch.gd:121), `TL.Regulation` (`EMPTY`, `OUTS_PER_HALF`), `TL.Units.M_TO_IN` and
  `TL.Builtins.deg_to_rad`. Pitch physics stays in `TL.Arsenal` and `TL.PitchPath`; `Pitch.KINDS` holds only each
  kind's aim cells.
- **Its 8 KINDS and FAMILY_OF rows are a full port.** The Count throws 3 of the kinds. The other 5 are read by P5,
  which checks Tin League's own 8-kind practice cases. Without them, those cases could not run.
- **One addition to tl-play's `Rng`:** `randi() { return Math.floor(uniform() * 4294967296); }`, Godot's `randi`
  (uint32). It is documented in the block's "Random" comment at index.html:1562-1565, and it is the only edit to
  `tl-play`.
- **Page glue lives in the module script, beside `makePitch`.** Each piece has one job:
  - `pitchesOf(level)`: the level's pitches, which is `PITCH_TYPES` without the curveball when `!level.curves`. It is
    the one home of that filter, and shoot.mjs:1280 calls it through `proof`.
  - `zoneOf(level)`: `{half_width: PLATE_W / 2, bottom: level.zone[0], top: level.zone[1]}`, Tin League's zone shape.
  - `cellOf({x, y})`: `[x, (1 - y) / 2]`, from the Count's (x, y) to a Tin League cell.
  - `pitchXY([ax, ay])`: `{x: ax, y: 1 - 2 * ay}`, the inverse of `cellOf`.
  - `plateTarget(pitch, level)`: `new TL.Vec2(...TL.Pitch.zone_point(...cellOf(pitch), zoneOf(level)))`.
  - `inCallZone(pitch, level)`: `TL.Pitch.in_zone(plateTarget(pitch, level), zoneOf(level))`.
- **Values and their homes:**
  - The miss means stay in `TL.PitchMiss.MEAN_MISS_IN`.
  - Each level gets `command: "pro"` (MLB) or `"college"` (HS, 13U, Youth) in `LEVELS`. The three college levels
    carry an `// UNCALIBRATED (SHEET-8 call 4)` comment.
  - `BALLS_FOR_WALK = TL.Count.BALLS_FOR_WALK` and `STRIKES_FOR_STRIKEOUT = TL.Count.STRIKES_FOR_OUT` become
    references and keep their names, so the 4 readers are unchanged.
  - The batter's side comes from `BATTER.bats === "R"`.
  - Bases come from `TL.Regulation.EMPTY_BASES` (index.html:1614).
  - The tilt is `TL.PitchMiss.POOLED_TILT_DEG`.

### 2. The seeded stream
`makePitch(level, balls, strikes, number, kinds = [], outs = 0)`:
```js
const rng = TL.PlayCount.Rng(seededRandom(`${seed}|pitch|${number}`));
const zone = zoneOf(level);
const plan = TL.PitchingPlans.choose({ balls, strikes }, kinds, 0, zone, rng,
  TL.Pitcher.practice(pitchesOf(level).map(t => t.kind)), TL.Regulation.EMPTY_BASES, outs, BATTER.bats === "R");
const miss = TL.PitchMiss.offset(TL.PitchMiss.mean_m(level.command), TL.PitchMiss.POOLED_TILT_DEG, rng);
const aimM = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, zone);
const { x, y } = pitchXY(TL.Pitch.zone_cell(aimM[0] + miss[0], aimM[1] + miss[1], zone));
const type = PITCH_TYPES.find(t => t.kind === plan.kind);
const pitch = { type, x, y, speed: level.mph * type.speedRatio, number,
  situation: plan.situation, intent: plan.intent, role: plan.role, aim: plan.aim, miss };
pitch.inZone = inCallZone(pitch, level);
return pitch;
```
- **Draw order:** `choose`'s three draws come first (`randf` role, `randf` kind, `randi` cell), then `offset`'s 32
  uniforms. Of those, 2 `randfn` for the axes plus 14 for chi2 make 16 `randfn`, and each takes 2 uniforms.
- **Reproducibility:** a pitch still depends only on `seed|pitch|number` and its inputs (the count, the at-bat's
  kinds, outs). S8 checks this.
- **`game.kinds`:**
  - It is `[]` in the `game` literal (index.html:5351) and in `nextAtBat`'s `Object.assign` (index.html:5967).
  - `startPitch` passes `game.kinds` and `game.outs`, then pushes `pitch.type.kind`.
  - `makePitch` copies nothing and mutates nothing it is given.
- **The page's `outs`** are always 0 at pitch time, because the Count resets them each at-bat. Bases are empty. So
  outs move nothing, as Tin League's rule says: the third-base and first-base shifts need runners. P5 checks this for
  outs 0, 1 and 2.

### 3. The mapping
- **The Count's pitch frame is unchanged:**
  - `x` is in plate half-widths, with + toward first base, away from the right-handed batter.
  - `y` is in zone half-heights, with + low.
  - This keeps `throwPitch`, the R13 sets and every forced test pitch (`hitCase`, `ownerSwing`, rig `throwAt`) as
    they are.
- **Tin League's cell `[ax, ay]`:**
  - `ax` is in half-widths of the drawn zone, the same as `x`.
  - `ay` runs from 0 at the zone's bottom to 1 at its top, so `ay = (1 - y) / 2`.
  - `zoneOf(level)` is the drawn zone: the 17 in plate by the level's `zone`. Tin League's `zone_point` and
    `zone_cell` (pitch.gd:294-307) then map it exactly.
- **`throwPitch`** gets its target from `plateTarget(pitch, level)`. This equals today's
  `(x * PLATE_W / 2, middle - y * half)` algebraically. The `check` spec's "Plate target" (shoot.mjs:555-556, 1 mm) keeps
  pinning it.
- **The call zone is Tin League's: the drawn zone grown by `Bat.BALL_R` on every side** (pitch.gd:318-327). This is
  lead call C1. Today's rule is `max(|x|, |y|) <= 1`, the ball's center over the plate. The change adds about 1.46 in
  per side.
- **A landing below 3 in** crosses at 3 in through `PitchPath.MIN_TARGET_Y` (index.html:1046 and 1159), and
  `lead_probe2.txt` shows it. This is lead call C2.
  - Tin League's WASTE-low aim (ring -7/3) is under the ground on every Count zone, at -0.013 to -0.033 m
    (`lead_probe1.txt`).
  - The ball then sinks 0.08 to 0.18 m below ground before the mitt (`lead_probe2.txt`). No bounce is modeled.
- **Old landings were clamped to `TARGET.maxX` / `maxY` (1.36 / 1.67); new landings are not.**
  `lead_probe1.txt` shows landings out to |x| 1.51 m and y -1.43 to 2.73 m. The ball is still thrown there.
- **Readers that change:**
  - `hitCase` at shoot.mjs:687 holds a copy of the old in-zone rule. It calls `proof.inCallZone` instead.
  - Everything else that sets `inZone` sets a literal.

### 4. Checks that can fail
The tables are below. The node rows run in `physics`, the browser rows in a new `strategy` spec. Mutants N1-N10 run
in node and are the builder's; M1-M7 run in the browser and are the lead's.

## Removals (grep done at base; each reader and what it does now)
- **`COUNT_MIX` (index.html:4161).** Its one reader is `makePitch:5384`. Afterwards the `strategy` spec prints it for
  the owner, read by regex from `index-v7.html`, and nothing else reads it.
- **`weightedIndex` (5373).** Its one reader is `makePitch`. `TL.Pitch.weighted_index` replaces it.
- **`TARGET` (4175).**
  - Readers in index.html are `makePitch` only.
  - In shoot.mjs, `rigView`'s R13 sets read it (shoot.mjs:1296 and 1304-1305), and so does the `window.proof`
    string (:1443).
  - R13 reads `maxX` and `maxY` from `index-v7.html` through the same `keptV7(name)` helper as the table. That makes
    the old box R13's own fixture, under lead call C4.
  - `TARGET` comes out of the proof string, or the proof page throws a ReferenceError.
- **`PITCH_TYPES`' `away`, `low` and `missVertical`.** Their readers are `makePitch:5388-5394` only (the grep shows no
  other `.away`, `.low` or `missVertical` in either file). `name`, `kind`, `color` and `speedRatio` stay.
- **`clamp` (index.html:5355) stays.** grep finds other callers (B1 confirms before leaving it).

## Builders
Each sheet is a section below. Builders never run `shoot.mjs`, never touch a file outside their write list, and
write `build-8/B<n>.done` last. Every edit is an exact-text Edit; no whole-file Write to `index.html` or `shoot.mjs`.

### B1 - the port, the page glue and the node checks
**Write list:** `index.html`, new `pitch-check.mjs`, new `strategy-cases.mjs`, `build-8/B1-progress.txt`,
`build-8/B1.done`, and scratch under `.proof-8/b1/`.

**Steps:**
1. **The `tl-pitching` block.** Insert it after `tl-play`'s `</script>` (text anchor: the `})();` / `</script>` pair
   that ends the block holding `Play, PlayEnd, Scorer, PlayCount,`). Its body is `.proof-8/lead_tl-pitching.js`
   VERBATIM, tab-indented as there.
   - After the insert, the block text must hash the same as the prototype. Check with
     `node -e` over the page match `<script id="tl-pitching">\n([\s\S]*?)\n</script>`.
2. **tl-play's `Rng`.** Add the `randi` line after `randfn` and its sentence in the "Random" comment:
   "`randi` is `floor(uniform * 2^32)`, Godot's uint32".
3. **The page module:**
   - Add `command` to each `LEVELS` row, with the UNCALIBRATED comment on the three college levels.
   - Turn `BALLS_FOR_WALK` / `STRIKES_FOR_STRIKEOUT` into references.
   - Delete `COUNT_MIX`, `TARGET`, `weightedIndex`, and `away` / `low` / `missVertical`.
   - Add `pitchesOf`, `zoneOf`, `cellOf`, `pitchXY`, `plateTarget` and `inCallZone` beside `makePitch`, under one
     comment line each.
   - Replace `makePitch` with section 2's body.
   - Change `throwPitch`'s first two lines to `const target = plateTarget(pitch, level);`.
   - Make the `game.kinds` edits from section 2.
   - Fix the TUNING comment at index.html:4124-4125: pitch selection and aim are now Tin League's
     (`tl-pitching`); the speed ratios stay the Count's.
4. **`strategy-cases.mjs`.** This is the ONE home of the expected tables, and pitch-check.mjs and the `strategy`
   spec both import it. It holds literals only, each citing where it comes from:
   - `SITUATION[count]`: `[no two fastballs, last two fastballs]` for the 12 counts.
   - `INTENT[count]`.
   - `ROLE_SHARE[list][situation]`: the 10 Count rows of `.proof-8/lead_weights.txt` (12 decimals). Cite it.
   - `AIM_RING[intent][way]`: the expected ring of every aim.
     - HEART/ATTACK: ring 1/3, along the cell.
     - EDGE: 1, along the cell.
     - EXPAND: the fastball family high at y-ring +1; the rest low at -5/3.
     - WASTE: the four-seam high at +5/3; the rest low at -7/3.
     - x: |rings x| ends as-is, with the sign +.
   - `HISTORIES`: the cells the `strategy` spec walks.
   - `POINTS`, the 2-point tolerance, and `MISS_TOL`, 0.05 (both from the sheet).
5. **`pitch-check.mjs`** (node; `node pitch-check.mjs [page]`; the page defaults to `index.html`).
   - It loads the three blocks with play-check.mjs's own `loadSource` pattern and prints one `[PASS]` / `[FAIL]`
     line per row. The last line is `PITCH: PASS n` or `PITCH: FAIL ...`, and the exit code is 1 on any failure.
   - It must not copy `loadSource`. Export it from a new `tl-blocks.mjs` (a function `loadSource(name, page)`) and
     make physics-check.mjs and play-check.mjs import it. Before the change, grep both files for their copies:
     play-check.mjs:24-32 (`loadSource`) and physics-check.mjs:31-38 (`loadPhysicsSource`) each hold one. P0 then checks that both still print
     their old counts (725 / 72 / 85).
   - The rows are listed below under "Node rows".
6. **The `physics` spec** runs `pitch-check.mjs` as a third script. That is a one-line edit in shoot.mjs:171, and
   B2 makes it, because B2 owns shoot.mjs.
7. **Run the node mutants N1-N10** in `.proof-8/b1/mut/<id>/index.html`, a copy with one exact-text change each, as
   `node pitch-check.mjs <that page>`.
   - Each must print a `[FAIL]` on its named row and exit 1.
   - Log each command, its FAIL line and the page's hash to `build-8/B1-mutants.txt`.
   - The clean run must exit 0 and print every row PASS.

**B1 STOPS:**
- If the prototype does not parse in the page.
- If any Tin League case in P1-P4 fails on the prototype as written. That is a port bug, and the lead fixes the
  prototype.
- If any other reader of a removed name turns up.
- If a mutant survives.

### B2 - shoot.mjs
**Write list:** `shoot.mjs`, `build-8/B2-progress.txt` and `build-8/B2.done`. B2 starts after B1's done file, but
does not need B1's runs.

**Edits:**
1. **`physics`** adds `'pitch-check.mjs'` to its script list. Its filter already passes PASS and FAIL lines.
2. **`check`** goes to `?level=13u&seed=check`. `lead_probe3.txt` shows that seed's four 0-0 first pitches all land
   in the touch area. The `seed=atbats` and `seed=rules` lines are there for reference.
3. **The proof string (:1443)** drops `TARGET` and adds `pitchesOf, zoneOf, inCallZone, plateTarget`.
4. **`hitCase` (:687)** sets `inZone:proof.inCallZone({x,y},LEVELS[level])`.
5. **R15 (:1280)** uses `proof.pitchesOf(L)` in place of its filter.
6. **R13 (:1296, 1304-1305)** reads the box through `keptV7(name)`.
   - `keptV7` is a new node-side helper at shoot.mjs top level. It reads `index-v7.html`, matches
     `const <name> = {...};` or `[...]`, and returns the object, parsed with `Function('return ' + text)()`.
   - The spec passes the box into the page as an argument to `rigView`, replacing the `TARGET` it destructures
     today.
   - Read how `rigView` is called (:827, `group(...)`) and extend that call. Do not reach into `window`.
7. **The new `strategy` spec.** Add it to the specs list, the default list and the `runTests` list. It passes `N`
   (10,000) and the cases from `strategy-cases.mjs`, imported at shoot.mjs top. For each level in `LEVELS` order it
   does `go(testPage+'?level=<key>&seed=strategy')` and evaluates `strategyRun(cases, N)`:
   - **The loop:** for every count (12) and every history `HISTORIES[count]`, call
     `makePitch(L, b, s, n, hist, 0)` for `n = base + 1..N`, with a distinct `base` per cell.
   - **Per cell it tallies** situation, intent, role, kind and the band of the landing
     (`TL.AttackZones.band_of(plateTarget(p,L), zoneOf(L))`). It also tallies the band and ring of the aim, the
     share in the call zone, the mean 2-D miss in inches and aim x >= 0.
   - **The rows** below under "Browser rows" are printed with `printRow`; any FAIL throws at the end, as `swing`
     does.
   - **The table:** per level, per count, the old `COUNT_MIX` (via `keptV7('COUNT_MIX')`) beside the new mix and the
     new in-zone share. It is printed and also written to `.proof-8/strategy-table.txt` through `writeOut`.
   - **The shots:** at 13U, camera B, seed `strategy`. For counts 0-2, 1-2 and 3-0:
     - Set `game.balls` and `game.strikes`.
     - Find the first `n` whose `makePitch(L,b,s,n,[],0)` landing band equals the band of its aim, so that it hit its
       spot's band.
     - Set `game.pitchNumber = n - 1` and click `action`.
     - Step to `windupAt + 1000*RELEASE + flightMs` with `hitCase`'s `stop` / `animatePitch` pattern, and shoot
       `strategy-0-2-waste`, `strategy-1-2-expand` and `strategy-3-0-attack`.
     - Log each pitch's `situation`, `intent`, `role`, `kind`, `x`, `y` and band.
8. **S11 (the at-bat path) in `strategy`.**
   - It reuses `testRules`' `sim` pattern (`action.click(); stop(); Object.assign(game.pitch, {inZone}); finishPitch()`),
     so move `sim` and its helpers into a shared top-level `atBatHelpers()` that both functions call. Never copy it.
   - Throw three balls, then check that `game.kinds` holds the three pitches' kinds in order, and that each pitch's
     `situation` equals `TL.PitchingPlans.situation` of its count and the kinds before it.
   - Then walk: check that the next at-bat's first pitch has `situation === 'first_pitch'` and that `game.kinds`
     has length 1.

**B2 checks** (node only):
- `node --check shoot.mjs`.
- A grep shows no `TARGET` and no `COUNT_MIX` left in shoot.mjs except inside `keptV7('...')` calls.
- `node -e` imports `strategy-cases.mjs` and prints its key counts.

The lead runs every `shoot.mjs` spec.

## Node rows (pitch-check.mjs)
Every row runs over its whole input set; each mutant names the wrong version it must catch.

| row | checks | input set | wrong version caught |
|---|---|---|---|
| P0 | the shared `loadSource` is used: physics-check and play-check still exit 0 | - | a broken extract |
| P1 | `situation` against `SITUATION`, plus Tin League's cases at exhibition/run.gd:4868-4880 | 12 counts x every history of length 0-3 over the Count's 3 kinds (40) = 480, plus every length-2 history over all 8 kinds x 12 counts (768) | N1, N2 |
| P2 | `intent` against `INTENT`, plus run.gd:790-802 | all 12 counts | N3, N4 |
| P3 | `intent_target`: Tin League's cases at run.gd:4905-4946 and 998-1033 on DEFAULT_ZONE; then, on each Count zone, every aim's ring against `AIM_RING`, x >= 0, and ring x == 0 only for cells with ax 0 | 4 levels x 5 intents x 3 kinds x every aim cell (5+3+3) = 220 | N5 |
| P4 | AttackZones band edges and the to/from round trip, run.gd:708-731 and 770-787 | Tin League's points, plus each Count zone's 4 edges | - |
| P5 | `weights`: the 8 practice cases and the 30 Count cases of `lead_weights.txt`, at 1e-12 | 38 | N7, N8 |
| P6 | draws: `choose` takes exactly 3 (randf, randf, randi in order) and `offset` exactly 32 uniforms; counted by a counting uniform | every situation x both lists | N10 |
| P7 | the miss: 200k offsets per league. Mean 2-D length within 1% of `mean_m`; principal long-axis direction within 1 deg of the expected one (toward -x, +y at 55 deg from -x per `turned`); axis SD ratio within 2% of 6.8/10.8; long-axis marginal excess kurtosis within 0.6 +/- 0.2 | pro, college | N6, N6b |
| P8 | `in_zone` at the edges: each of the 4 grown edges, exactly on it (strike) and 1e-9 m past it (ball), at its middle and both corners | 4 levels x 4 edges x 3 points x 2 | N9 |
| P9 | `unit_mean` / `t_mean` against values printed by an independent Python (`.proof-8/b1/miss_consts.py`, written by B1 from pitch_miss.gd's formulas) | NU 14, ratio 6.8/10.8 | - |

N-mutants (B1; one exact-text change each):
- N1 swaps the PUT_AWAY and CHANGE_SPEEDS tests.
- N2 makes CHANGE_SPEEDS read the last pitch only.
- N3 drops the 0-ball WASTE, so 0-2 becomes EXPAND.
- N4 drops the EDGE branch.
- N5 drops the away-sign line.
- N6 makes `offset` return `[0, 0]`.
- N6b drops `w` (the chi2 scale).
- N7 swaps PUT_AWAY's 38 and 45.
- N8 drops the BEHIND lean.
- N9 builds the call zone without `BALL_R`.
- N10 moves `aim_cell`'s `randi` before the kind's `randf`.

## Browser rows (`strategy` spec, 4 levels, 21 cells, 10,000 pitches each = 210,000 per level)
| row | checks | wrong version caught |
|---|---|---|
| S1 | every pitch's `situation` == `SITUATION[count][history]` | M2 |
| S2 | every pitch's `intent` == `INTENT[count]` | - (P2) |
| S3 | per level x situation, the kind shares within 2 points of `ROLE_SHARE`; Youth never throws a curveball | M3, M7 |
| S4 | every aim's ring == `AIM_RING` (1e-9), aim x >= 0 | M5 |
| S5 | landing band shares per intent; per level, the heart share falls HEART ~ ATTACK > EDGE > EXPAND > WASTE, and the waste share rises in the same order (gaps from `lead_probe1`: smallest 3.5 points, EXPAND to WASTE heart at 13U) | M5 |
| S6 | mean 2-D miss per level within 5% of `MEAN_MISS_IN[level.command]` | M1, M4 |
| S7 | every pitch's `inZone` == `TL.Pitch.in_zone(plateTarget(p), zoneOf(L))`, recomputed in the page | M6 |
| S8 | reproducible: pitch n made twice is deep-equal; n and n+1 differ | - |
| S11 | the at-bat path: `game.kinds` pushed and cleared, and each live pitch's situation follows its history | M2 |
| table | old `COUNT_MIX` beside the new mix and zone share, per level and count | printed |

M-mutants (lead; mirrors under `.proof-8/mut/<id>/` hold `index.html`, `shoot.mjs`, `strategy-cases.mjs`,
`tl-blocks.mjs`, `index-v7.html` and `anim/`):
- M1: MLB `command` set to "college".
- M2: `startPitch` stops pushing to `game.kinds`.
- M3: `pitchesOf` ignores `curves`.
- M4: the landing is the aim, with the miss unused.
- M5: `intent_target`'s away line is dropped.
- M6: `inZone` keeps the old `max <= 1` rule.
- M7: one `ROLE_SHARE` literal is moved by 3 points (the list itself).

Each must FAIL its row in a `[FAIL]` line.

## Lead runs after B2
1. `physics`: pitch-check's count, and 725 / 72 / 85 unchanged. The sheet expects these to move, and they can't:
   physics-check.mjs:33 and play-check.mjs:27 read only the tl blocks, never `makePitch`.
2. `strategy`.
3. `check`.
4. `swing`. It plays live at-bats on `seed=atbats` with up to 8 pitches each, so the new aims reach it. If it fails
   on an unreachable pitch, that is a P1 STOP-and-look, not a seed hunt.
5. `swing-rig`, `follow`, `test` and `B-13u`.
6. The M-mutants.

The shots are `shots/strategy-*.png`, opened and looked at.

## Lead calls (logged in OVERNIGHT-CALLS.md, "## Pitcher strategy (SHEET-8)")
- C1: the call zone is Tin League's.
- C2: the 3 in floor; no bounce.
- C3: 0-2 is WASTE by Tin League's rule, so the shots are 0-2 WASTE, 1-2 EXPAND and 3-0 ATTACK.
- C4: R13 stays on the old box. 35-44% of pitches now land outside it; backlog P2.
- Not ported: arm-slot tilt, `trip`, `PitchSpot`, the feel's start, score and miss scale, and `outside_m`.
- Call 4's lookup (not used): Kawamura et al., ISBS 2015, puts the mean miss at about 15.6 in at age 13, 12.9 in at
  high school and 9.5 in for Japanese pros. These were read by eye off bar charts.
