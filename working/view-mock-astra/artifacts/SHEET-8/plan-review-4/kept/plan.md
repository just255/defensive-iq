# plan-8 v4 - the Count's pitcher strategy (SHEET-8, bb-1473)

Lead successor of a53d226d (wrapped). Sheet `SHEET-8.md`, 70 lines, sha256 2627d45f... Base 4aef979; HEAD is ee2c170,
which changes only `NOTES-tests.md`. `index.html` (b075c4e9...) and `shoot.mjs` (058825137e...) are at base. The kept
copies are made: `index-v7.html` is byte-identical to `index.html`, and `shots-v7/` holds 33 files, the same as
`shots/`.

Tin League sources are read with `git -C E:/dev/baseball-game-tin show HEAD:<path>` (commit 1841a2a0).

v2 answered plan review 1 (`artifacts/SHEET-8/plan-review-1/review.md`, FAIL, 8 blocking; review 2 found all 8
RESOLVED). v3 answers plan review 2 (`artifacts/SHEET-8/plan-review-2/review.md`, FAIL, 3 new blocking): see "Review 2
map" at the end. v1 and v2 are kept at `build-8/plan-8.v1.md` and `build-8/plan-8.v2.md`. v4 answers plan review 3
(`artifacts/SHEET-8/plan-review-3/review.md`, FAIL, 2 new blocking): see "Review 3 map". v3 is `build-8/plan-8.v3.md`.

## Lead-made inputs (all run, not hand-worked)
- **The block's prototype:** `.proof-8/lead_tl-pitching.js`, sha256 4158aed8...
  - v2 keys `CHOICE_WEIGHT` by `PitchFeel.GOOD` / `NORMAL` / `OFF` (finding 8).
  - It also documents that `Pitch.in_zone` replaces `Field.in_zone` (finding 7).
  - v1 is kept as `.proof-8/lead_tl-pitching.v1.js`.
- **The ONE home of every expected value:** `strategy-cases.mjs`, written by `.proof-8/lead_make_cases.py`. It holds:
  - `COUNTS`, `FASTBALL_KINDS`, `SITUATION`, `INTENT` and `histories(count)` (21 cells);
  - `BAND_MIDDLES` (the one literal of the four band middles), `AIM_RING` (built from `BAND_MIDDLES`), `BAND_ORDER`,
    `BAND_STEP_MIN`, `POINTS`, `MISS_TOL`, `LEAGUE_MISS_IN` and `LEVEL_LEAGUE` (the sheet's call 4) and `N_PER_CELL`;
  - `FAMILY_OF` (all 8 kinds, pitching_plans.gd);
  - `BALL_R_M` and `DEFAULT_ZONE`;
  - `PITCH_LIST`;
  - `WEIGHT_CASES`: 38 rows, run through lead_weights.py's independent Python `weights`;
  - `kindShares(level, situation)`, which reads `WEIGHT_CASES`, so the shares have one home.

  B1 appends `TL_CASES`, Tin League's own rows, below the file's marker line and nowhere else in it.
- **A dry run of those tables against the prototype:** `node .proof-8/lead_check_cases.mjs` prints `ALL OK`
  (`.proof-8/lead_check_cases.txt`):
  - `situation`: 480 inputs (12 counts x 40 histories of length 0-3 over the Count's 3 kinds);
  - `intent`: all 12 counts;
  - aims: 275 (5 zones, `DEFAULT_ZONE` and the 4 levels, x 3 kinds x their 11 cells x 5 intents), worst ring error
    1.11e-15, x >= 0;
  - weights: 38 cases, worst 0.
- **The S5 gaps:** `.proof-8/lead_gaps.py` gives `lead_gaps.txt`. The smallest band-order step is 5.30 points (MLB heart
  share, EXPAND to WASTE).
- **Earlier probes:** `lead_probe1-4.txt`. `lead_probe4.mjs` reads `lead_weights.txt` by row, which now has 38 rows,
  so it is stale. `lead_check_cases.mjs` replaces it.

claim_check (v1): its 7 FLAGs were Tin League paths outside the root. Each was printed with `git show HEAD:` and holds
the cited text.

## Fence (copied from the sheet)
- Write ONLY inside `E:/dev/defensive-iq/working/view-mock-astra/`. Read-only: `E:/dev/baseball-game-tin` (branch
  tin-look) and `E:/dev/tin-league`.
- In `E:/dev/baseball-game-tin`, read every source with `git show HEAD:<path>`: another session has uncommitted edits
  in that worktree (`pitcher.gd` among them), and HEAD is the reviewed version.
- Headless Chrome only (`shoot.mjs`); never touch a visible Chrome window or resize anything. Never commit; never add
  `anim/*.glb` to anything.

The job adds:
- Another job's files are off limits: `park-*`, `artifacts/SHEET-9/`, `plan-9.md`, `astra-prompt-9-1.md` and
  `park-astra/`.
- Only the lead runs `shoot.mjs`.

## MUST-PLAN answers

### 1. Where the pieces live; one home per value
- **A new classic block `<script id="tl-pitching">`** goes right after `tl-play`'s `</script>` and before
  `<script type="module">`.
  - Its body is the prototype, verbatim.
  - It adds Count, PitchFeel, Pitch, AttackZones, PitchRoles, PitchingPlans, Pitcher and PitchMiss to a frozen
    `globalThis.TL`, in `tl-play`'s pattern.
  - It reuses `TL.Vec2`, `TL.Bat.BALL_R`, `TL.Regulation`, `TL.Units` and `TL.Builtins`.
  - Pitch physics stays in `TL.Arsenal` and `TL.PitchPath`. `Pitch.KINDS` holds only the aim cells.
  - The 8 KINDS and FAMILY_OF rows are a full port, and P5's 8-kind practice cases read them.
- **The grown-zone test has one home: `TL.Pitch.call_zone` / `in_zone`**, which take the zone as an argument.
  - tl-physics' `Field.in_zone` (index.html:650-654) tests Tin League's one fixed zone and has no caller. A grep of
    the folder's `*.mjs` and `*.html`, minus the kept copies, other jobs' files and run folders, finds only its
    definition.
  - B1 deletes it with its comment line. tl-physics' header comment gets one line: `Field.in_zone` lives on as
    `TL.Pitch.in_zone` (tl-pitching).
- **One line is added to tl-play's `Rng`:** `randi() { return Math.floor(uniform() * 4294967296); }`. Its sentence
  goes into the block's "Random" comment.
- **Page glue in the module script, beside `makePitch`:**
  - `pitchesOf(level)`: `PITCH_TYPES` without the curveball when `!level.curves`. It is the one home of that filter,
    and shoot.mjs's R15 calls it through `proof`.
  - `zoneOf(level)`: `{ half_width: PLATE_W / 2, bottom: level.zone[0], top: level.zone[1] }`.
  - `cellOf({x, y})`: `[x, (1 - y) / 2]`.
  - `pitchXY([ax, ay])`: `{ x: ax, y: 1 - 2 * ay }`.
  - `plateTarget(pitch, level)`: `new TL.Vec2(...TL.Pitch.zone_point(...cellOf(pitch), zoneOf(level)))`.
  - `inCallZone(pitch, level)`: `TL.Pitch.in_zone(plateTarget(pitch, level), zoneOf(level))`.
- **Values:**
  - `LEVELS.*.command` is "pro" for MLB and "college" for HS, 13U and Youth. The three college levels carry
    `// UNCALIBRATED (SHEET-8 call 4)`.
  - The means stay in `TL.PitchMiss.MEAN_MISS_IN`.
  - `BALLS_FOR_WALK = TL.Count.BALLS_FOR_WALK` and `STRIKES_FOR_STRIKEOUT = TL.Count.STRIKES_FOR_OUT`, so the 3
    readers (index.html:5484, 5496, 5655) are unchanged.
  - The batter's side is `BATTER.bats === TL.Field.RIGHT`.
  - Bases are `TL.Regulation.EMPTY_BASES`, and the tilt is `TL.PitchMiss.POOLED_TILT_DEG`.

### 2. The seeded stream
```js
function makePitch(level, balls, strikes, number, kinds = [], outs = 0) {
  const rng = TL.PlayCount.Rng(seededRandom(`${seed}|pitch|${number}`));
  const zone = zoneOf(level);
  const plan = TL.PitchingPlans.choose({ balls, strikes }, kinds, 0, zone, rng,
    TL.Pitcher.practice(pitchesOf(level).map(t => t.kind)), TL.Regulation.EMPTY_BASES, outs,
    BATTER.bats === TL.Field.RIGHT);
  const miss = TL.PitchMiss.offset(TL.PitchMiss.mean_m(level.command), TL.PitchMiss.POOLED_TILT_DEG, rng);
  const aimM = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, zone);
  const { x, y } = pitchXY(TL.Pitch.zone_cell(aimM[0] + miss[0], aimM[1] + miss[1], zone));
  const type = PITCH_TYPES.find(t => t.kind === plan.kind);
  const pitch = { type, x, y, speed: level.mph * type.speedRatio, number,
    situation: plan.situation, intent: plan.intent, role: plan.role, aim: plan.aim, miss };
  pitch.inZone = inCallZone(pitch, level);
  return pitch;
}
```
- **Draw order:** `choose`'s three come first (`randf` role, `randf` kind, `randi` cell), then `offset`'s 16
  `randfn`, which take 32 uniforms. P6 checks this with a recording rng.
- **The landing is the aim plus the miss.** This matches pitch.gd at e2fa660c^, lines 190-193.
- **`game.kinds`:**
  - It is `[]` in the `game` literal (index.html:5351) and in `nextAtBat`'s `Object.assign` (index.html:5967).
  - `startPitch` calls `makePitch(L, game.balls, game.strikes, ++game.pitchNumber, game.kinds, game.outs)`, then
    `game.kinds.push(pitch.type.kind)`.
  - `makePitch` mutates nothing it is given.
- **The page's outs** are 0 at every pitch, because the Count resets them each at-bat, and its bases are empty. So
  outs move nothing, as P5 shows at outs 0, 1 and 2.

### 3. The mapping
- **The Count's pitch frame is unchanged:**
  - `x` is in plate half-widths, with + toward first base, away from the right-handed batter.
  - `y` is in zone half-heights, with + low.
  - `throwPitch`, R13 and every forced test pitch (`hitCase`, `ownerSwing`, rig `throwAt`) keep working.
- **Tin League's cell:** `ax = x`, and `ay = (1 - y) / 2`, which runs from 0 at the zone's bottom to 1 at its top.
  `zoneOf` is the drawn zone, so `zone_point` / `zone_cell` (pitch.gd:294-307) map it exactly.
- **`throwPitch`'s target** is `plateTarget(pitch, level)`. This equals today's formula algebraically, and the `check`
  spec's "Plate target" (shoot.mjs:558-559, 1 mm) still pins it.
- **The call zone is Tin League's: the drawn zone grown by `Bat.BALL_R`** (pitch.gd:318-327). This is call C1. Today's
  rule tests the ball's center against the plate.
- **A landing below 3 in crosses at 3 in** (`PitchPath.MIN_TARGET_Y`, index.html:1046 and 1159). This is call C2.
  - The WASTE-low aim (ring -7/3) lies under the ground on every Count zone, at -0.013 to -0.033 m
    (`lead_probe1.txt`).
  - At the mitt the ball is 0.002-0.108 m below the ground (`lead_probe2.txt`). No bounce is modeled.
- **Landings are no longer clamped** to the old `TARGET.maxX` / `maxY`. `lead_probe1.txt` shows them out to |x| 1.51 m
  and y -1.43 to 2.73 m.
- **`hitCase`'s copy of the old in-zone rule** (shoot.mjs:687) calls `proof.inCallZone` instead.

### 4. Checks that can fail
The node rows P0-P8 are below. The browser rows S1-S11 run in a new `strategy` spec. Node mutants N1-N10 are B1's, and
browser mutants M1-M10 are the lead's. Every row runs over its whole input set, and every mutant names its row and
must die by a `[FAIL]` line on it.

## Removals (grep at base; each reader and what it does now)
- **`COUNT_MIX`.** Its only reader is `makePitch`. The `strategy` table reads it from `index-v7.html` through
  `keptV7`.
- **`weightedIndex`.** Its only reader is `makePitch`. `TL.Pitch.weighted_index` replaces it.
- **`TARGET`.** In index.html its only reader is `makePitch`. In shoot.mjs, R13 (:1296, 1304-1305) and the proof string
  (:1443) read it. R13 then reads `maxX` / `maxY` through `keptV7('TARGET')` under call C4, and the proof string drops
  it.
- **`PITCH_TYPES`' `away`, `low` and `missVertical`.** Their only reader is `makePitch`.
- **`Field.in_zone`.** It has no caller, so it is deleted (finding 7).
- **What stays:** `clamp` (index.html:5356) has 7 other callers, and the page's `BALL_R` (index.html:4137) is
  pre-existing (backlog).

## Builders
- Each builder's sheet is its section below.
- Builders never run `shoot.mjs`, never touch a file outside their write list, edit by exact-text Edit only, keep
  `build-8/B<n>-progress.txt`, and write `build-8/B<n>.done` last.
- Never end with a background run still going.

### B1 - the port, the page glue and the node checks
**Write list:**
- `index.html` and `physics-check.mjs`;
- `play-check.mjs`;
- new `tl-blocks.mjs` and new `pitch-check.mjs`;
- `strategy-cases.mjs`, appending `TL_CASES` below its marker line only;
- `build-8/B1-progress.txt`, `build-8/B1-mutants.txt` and `build-8/B1.done`;
- scratch under `.proof-8/b1/`.

**Steps:**
1. **The block.** Insert `<script id="tl-pitching">`, a newline, the body of `.proof-8/lead_tl-pitching.js`
   (sha256 4158aed8...) verbatim, a newline and `</script>`. It goes between the `</script>` that closes the
   `tl-play` block (the one after `Play, PlayEnd, Scorer, PlayCount,`) and `<script type="module">`.
   - Check that the page match `<script id="tl-pitching">\n([\s\S]*?)\n</script>` hashes the same as the prototype.
2. **`Field.in_zone`.** Delete it with its comment line, `// The ball's center on the front plane, any part of it
   over any part of the zone (field.gd:56-64).`, plus its 4 code lines. Add the tl-physics header line from
   section 1.
3. **The `Rng` line.** Add `randi` to tl-play's `Rng` after `randfn`, and this sentence to the Random comment:
   "`randi` is `floor(uniform * 2^32)`, Godot's uint32 (tl-pitching's aim cell)."
4. **The page module:**
   - Make the section 1 edits.
   - Replace `makePitch` with section 2's body.
   - Delete `COUNT_MIX`, `TARGET`, `weightedIndex`, and `away` / `low` / `missVertical`.
   - Change `throwPitch`'s first two lines to `const target = plateTarget(pitch, level);`.
   - Make the `game.kinds` edits.
   - Reword the TUNING comment at index.html:4124-4125: pitch selection and aim are now Tin League's
     (`tl-pitching`); the speeds stay the Count's.
5. **`tl-blocks.mjs`:** the node checks' shared kit, three exports.
   - `loadTL(ids, page = new URL("index.html", import.meta.url))`: a passed string is a path resolved from the current
     directory; `readFileSync` takes either. It runs each
     `<script id="<id>">` block, in order, in ONE `vm` context `{ console }`. It throws if a block is missing, and
     returns `context.TL`.
   - physics-check.mjs's `loadPhysicsSource` + `loadTL` (:31-47) and play-check.mjs's `loadSource` + `loadTL`
     (:24-42) are replaced by calls to it: `loadTL(["tl-physics"])` and `loadTL(["tl-physics", "tl-play"])`.
   - Each caller keeps its own after-check line (`TL` set; `TL.PlayCount` present).
   - Delete each file's now-unused `readFileSync` / `vm` imports and `HERE` (physics-check.mjs:22, play-check.mjs:18)
     only if nothing else in that file uses them (grep each), and reword the "one place the ports' sources are read"
     comments (physics-check.mjs:29-30, play-check.mjs:21-23) to name `tl-blocks.mjs`.
   - `mulberry32(seed)`: MOVED from play-check.mjs:60-70 verbatim with its comment line; play-check imports it.
   - `checker()`: play-check.mjs:48-57's tally and `[PASS]`/`[FAIL]` printer as a factory returning
     `{ check, passed: () => passed, failures }`; play-check and pitch-check use it (play-check's closing lines read
     `passed()` and `failures`). physics-check's own `checkSpec` printer is a different format and stays.
6. **`TL_CASES`,** appended to `strategy-cases.mjs` below the marker, each block citing its lines:
   - `SITUATION_ROWS`: D-T3's 8 rows (exhibition/run.gd:4868-4880), as `[balls, strikes, kinds, "situation name"]`.
   - No band names and no middles here: P4 reads the lead-made `BAND_MIDDLES`, whose keys in order are the band names.
   - `ROUND_TRIP_POINTS`: T23's 5 points (:776).
   - `BAND_EDGES`: `[2/3, 4/3, 2]` with their inner bands, from T11 (:708-731).
   - Tin League's `ZONES_PAST_EDGE` (1e-6, run.gd:96) and `ZONES_TOL` (1e-12, run.gd:98).
7. **`pitch-check.mjs`** runs as `node pitch-check.mjs [page]`.
   - It calls `loadTL(["tl-physics", "tl-play", "tl-pitching"], page)` and imports `strategy-cases.mjs`.
   - It prints one `[PASS] <row> ...` or `[FAIL] <row> ...` line per row, P0-P8 below. The last line is
     `PITCH: PASS n` or `PITCH: FAIL <rows>`, and it exits 1 on any failure.
8. **Mutants N1-N10.** Each runs in `.proof-8/b1/mut/<id>/index.html`, a copy of the finished page with ONE
   exact-text change, as `node pitch-check.mjs .proof-8/b1/mut/<id>/index.html`.
   - Log the command, the named row's `[FAIL]` line, the exit code and the copy's sha256 to `build-8/B1-mutants.txt`.
   - The clean run must exit 0 with every row PASS.
   - `node physics-check.mjs` and `node play-check.mjs` must still exit 0 and print their old totals (725 / 72 / 85).

**B1 STOPS:**
- A row fails on the clean page.
- A mutant survives, or dies on a row other than its own.
- A removed name has a reader not listed above.
- The prototype does not parse.

### B2 - shoot.mjs
**Write list:** `shoot.mjs`, `build-8/B2-progress.txt` and `build-8/B2.done`. B2 starts after `B1.done`.

**Edits:**
1. **Imports.** `import * as CASES from './strategy-cases.mjs';` at the top.
2. **`keptV7(name)`,** a top-level helper next to `writeOut`. It reads `index-v7.html`, takes the text from
   `const <name> = ` to the first `};` or `];` at a line start (`/^const NAME = ([\s\S]*?^[}\]]);/m`), and returns it
   parsed with `Function('return '+text)()`.
3. **`KIT_INSTALL`,** next to `RIG_INSTALL`.
   - It is a string built from `function pageKit(){...}`, which sets `window.kit = {stop, step, sim}`:
     - `stop = () => cancelAnimationFrame(proof.game.frame)`;
     - `step = ms => { stop(); proof.animatePitch(ms); stop() }`;
     - `sim = (inZone, swing = null)`, moved out of `testRules` (shoot.mjs:586-591) unchanged except that it uses
       `proof.game` and `proof.finishPitch`.
   - `go(url)` evaluates `KIT_INSTALL` after the page loads when `url` contains `/proof/`.
   - The four copies of `stop` / `step` (shoot.mjs:534-535, 644-645, 681-682, 715-716) and `testRules`' `sim` are
     deleted, and their uses read `kit.stop` / `kit.step` / `kit.sim`. The inline step in `swingRig` (shoot.mjs:838,
     `proof.animatePitch(...);cancelAnimationFrame(proof.game.frame)`) becomes `kit.step(...)` with the same argument.
     One home, no fifth copy.
4. **`physics`** adds `'pitch-check.mjs'` to its script list (shoot.mjs:172).
5. **`check`** goes to `?level=13u&seed=check` (shoot.mjs:281). `lead_probe3.txt` shows the 4 first pitches land in the
   touch area.
6. **The proof string (:1443)** drops `TARGET` and adds `pitchesOf, zoneOf, inCallZone, plateTarget`.
7. **`hitCase` (:687):** `inZone:proof.inCallZone({x,y},LEVELS[level])`.
8. **R15 (:1280):** `const slowest=proof.pitchesOf(L).reduce(...)`.
9. **R13.**
   - The spec reads `const box=keptV7('TARGET')` and passes `{maxX:box.maxX,maxY:box.maxY}` into `rigView` as an
     argument.
   - `rigView` takes that argument in place of destructuring `TARGET` (:1296); lines 1304-1305 read it.
   - Read the call at :827 (`group(...)`) and extend its expression string.
10. **The new `strategy` spec.** Add it to the default specs list and the `runTests` list (:1448, :1464).
    - **Per level** in `Object.keys(CASES.PITCH_LIST)` order: `go(testPage+'?level='+key+'&seed=strategy')`, then
      evaluate `strategyRun(CASES_JSON, key)`. `CASES_JSON` is a JSON of the needed tables. `AIM_RING`'s fractions
      survive JSON as doubles. `histories` and `kindShares` are node functions, so their per-level results are
      passed, not the functions.
    - **`strategyRun`** loops over every count, then each history in `histories(count)` (index `h`), then
      `i = 1..N_PER_CELL`.
      - It calls `proof.makePitch(L, b, s, n, kinds, 0)` with `n = (countIndex * 2 + h) * N_PER_CELL + i`.
      - It tallies per cell and per situation and intent: kind, role, situation, intent, the aim's rings
        (`TL.AttackZones.to_rings(zone_point(aim))`), the landing band
        (`TL.AttackZones.band_of(proof.plateTarget(p, L), proof.zoneOf(L))`), `inZone`, and the miss length in
        inches measured from the LANDING: `t = proof.plateTarget(p, L)`, `a = TL.Pitch.zone_point(p.aim.x, p.aim.y,
        proof.zoneOf(L))`, `Math.hypot(t.x - a[0], t.y - a[1]) * TL.Units.M_TO_IN`; and the worst
        `|landing - aim - p.miss|` (m).
      - It returns the tallies, the S-row verdicts and the table rows.
    - The node side prints every row with `printRow` and throws at the end if any failed.
    - **The table:** per level and count, `keptV7('COUNT_MIX')`'s `[fastball, changeup, curveball, zone chance]`
      beside the new kind % and the new in-call-zone %, pooled over the count's histories. It is printed and
      written to `.proof-8/strategy-table.txt` with `writeOut`.
    - **The shots,** at 13U, camera B, seed `strategy`. For each of `[0,2,'waste']`, `[1,2,'expand']` and
      `[3,0,'attack']`:
      - set `game.balls` and `game.strikes`, and `game.kinds=[]`;
      - find the first `n >= 1` whose `makePitch(L,b,s,n,[],0)` landing band equals its aim's band, and check that
        its intent is the named one;
      - set `game.pitchNumber=n-1` and click `action`;
      - `kit.step(p.windupAt+1000*RELEASE+p.flightMs)`;
      - `shot('strategy-'+b+'-'+s+'-'+name)`;
      - log `situation`, `intent`, `role`, `kind`, `x`, `y` and the band.

**B2 checks (node only):**
- `node --check shoot.mjs`.
- Grep: no `TARGET` and no `COUNT_MIX` except inside `keptV7('...')`. `grep -c "cancelAnimationFrame(\(proof\.\)\?game.frame)"
  shoot.mjs` prints 1 (5 at base: :534, 644, 681, 715, 838), and that line is inside `pageKit`. `grep -c "sim=" shoot.mjs`
  prints 1 (inside `pageKit`).
- `node -e "import('./strategy-cases.mjs').then(m=>console.log(Object.keys(m).length))"`.

## Node rows (pitch-check.mjs)
| row | checks | whole input set | wrong version |
|---|---|---|---|
| P0 | `loadTL` loads the three blocks; `TL.Pitch`, `TL.PitchingPlans`, `TL.PitchMiss` present; `TL.Field.in_zone` absent | - | a missing block |
| P1 | `situation` against `SITUATION[count][ff]` (ff: the last two in `FASTBALL_KINDS`), plus D-T3's 8 rows; `PitchingPlans.family(k) === PitchingPlans[FAMILY_OF[k]]` for all 8 kinds (`FAMILY_OF` holds the constants' names) | 12 counts x 40 histories (length 0-3 over the Count's 3 kinds) = 480, + 8 | N1, N2 |
| P2 | `INTENT_NAMES[intent(count)]` against `INTENT` | 12 counts | N3, N4 |
| P3 | each aim's rings against `AIM_RING` (1e-9) and x ring >= 0 | 5 zones (`DEFAULT_ZONE` + the 4 Count zones, each Count zone's bottom/top read from the page's LEVELS text with `/^\s*"?(\w+)"?:\s*\{ label: "[^"]+",.*zone: \[([\d.]+), ([\d.]+)\]/gm` and its half width `TL.Field.PLATE_HALF`, never a typed 17 in; the row FAILs unless the regex finds exactly the 4 keys of `PITCH_LIST`) x 3 kinds x 11 cells x 5 intents = 275 | N5 |
| P4 | `band_name(i) === Object.keys(BAND_MIDDLES)[i]` and `band_middle(i)` within `ZONES_TOL` of `BAND_MIDDLES[that name]`; the to/from round trip within `ZONES_TOL`; each band edge in its inner band and `ZONES_PAST_EDGE` past it in the next | `DEFAULT_ZONE` + 4 Count zones x 3 edges x 2 ways | - |
| P5 | `PitchRoles.weights` against `WEIGHT_CASES` (1e-12); bases `[first?1:EMPTY, EMPTY, third?3:EMPTY]` | 38 | N7, N8 |
| P6 | a recording rng whose `randf` / `randi` / `randfn` push their names: `choose` records exactly `randf, randf, randi`, and `offset` exactly 16 `randfn`; through `TL.PlayCount.Rng` over a counting uniform, `offset` takes 32 uniforms | 5 situations x 2 lists | N10 |
| P7 | 200,000 `offset` draws per league (`mulberry32` from `tl-blocks.mjs` through `TL.PlayCount.Rng`): mean 2-D length within 1% of `LEAGUE_MISS_IN[league] / TL.Units.M_TO_IN`; the covariance's long axis within 1 deg of `(-cos 55, sin 55)`; the SD ratio short/long within 2% of 6.8/10.8; the long-axis excess kurtosis in 0.6 +/- 0.2 | pro, college | N6, N6b |
| P8 | `in_zone` on `DEFAULT_ZONE` with the edges written out from `BALL_R_M`: the middle and both corners of each of the 4 edges are a strike exactly on the edge and a ball 1e-9 m past it | 4 edges x 3 points x 2 | N9 |

N-mutants (each is ONE exact-text change to the finished page; old text, then new):
- **N1:** move situation()'s PUT_AWAY `if` block (3 lines, `if (count.strikes >= PitchingPlans.TWO_STRIKES && ...`)
  to just before the FIRST `if (count.balls > count.strikes) {` (situation()'s; prototype line 338, the second at 348 is
  intent()'s). Dies on P1 (0-2 after two four-seams).
- **N2:** delete the line `&& PitchingPlans.family(kinds_this_pa[n - 2]) === PitchingPlans.FASTBALL) {` and close the
  `if` on the line above. Dies on P1.
- **N3:** `return count.balls === 0 ? PitchingPlans.WASTE : PitchingPlans.EXPAND;` becomes
  `return PitchingPlans.EXPAND;`. Dies on P2.
- **N4:** delete intent()'s `if (count.strikes > count.balls) {` block (3 lines). Dies on P2.
- **N5:** delete `rings[0] = PitchingPlans.away_sign(bats_right) * Math.abs(rings[0]);`. Dies on P3.
- **N6:** `return PitchMiss.turned(u, v, tilt_deg);` becomes `return [0.0, 0.0];`. Dies on P7.
- **N6b:** delete `u *= w;` and `v *= w;`. Dies on P7 (kurtosis).
- **N7:** `[PitchingPlans.PUT_AWAY]: [38, 45, 17]` becomes `[45, 38, 17]`. Dies on P5.
- **N8:** `const lean = situation === PitchingPlans.BEHIND && Object.hasOwn(roles, PitchRoles.MAIN);` becomes
  `const lean = false;`. Dies on P5 (the practice BEHIND case).
- **N9:** call_zone's
  `{ half_width: zone.half_width + Bat.BALL_R, bottom: zone.bottom - Bat.BALL_R, top: zone.top + Bat.BALL_R }` becomes
  `{ half_width: zone.half_width, bottom: zone.bottom, top: zone.top }`. Dies on P8.
- **N10:** choose()'s two lines
  `const kind = kinds[PitchingPlans.pick(kinds.map((k) => probs[k] / role_share), rng.randf())];` and
  `const cell = Pitch.aim_cell(Pitch.kind_named(kind), rng);` become three:
  `const early = rng.randi();`, the same `const kind = ...` line, and
  `const cell = Pitch.kind_named(kind).aim[early % Pitch.kind_named(kind).aim.length];`. Dies on P6 (it records
  `randf, randi, randf`).

## Browser rows (`strategy` spec; 4 levels x 21 cells x 10,000 = 210,000 pitches per level)
| row | checks | wrong version |
|---|---|---|
| S1 | every pitch's `situation` == `SITUATION[count][history is FF]` | M9 |
| S2 | every pitch's `intent` == `INTENT[count]` | (P2) |
| S3 | per situation, each kind's share within `POINTS` of `kindShares(level, situation)` x 100; Youth throws no curveball | M3, M7 |
| S4 | every aim: rings == `AIM_RING` (1e-9), x ring >= 0 | M5 |
| S5 | landing bands per intent: the heart share falls and the waste share rises along `BAND_ORDER`, each step >= `BAND_STEP_MIN` (3; smallest measured 5.30); HEART and ATTACK heart shares within `POINTS` | M5b |
| S6 | the mean of `|landing - aim|` within `MISS_TOL` RELATIVE (`|mean / expected - 1| <= MISS_TOL`) of `LEAGUE_MISS_IN[LEVEL_LEAGUE[level]]` (the sheet's literals, not the page's mapping); the worst `|landing - aim - p.miss|` under 1e-9 m | M1, M4 |
| S7 | every pitch's `inZone` == `TL.Pitch.in_zone(plateTarget(p,L), zoneOf(L))` | M6 |
| S8 | `makePitch(L,1,1,n,['four-seam'],0)` made twice is deep-equal (JSON), for n = 1..200 | M8 |
| S9 | `inCallZone` at the grown edges in Count units, from `BALL_R_M`, `TL.Field.PLATE_HALF` and `LEVELS.zone`: x edge `1 + BALL_R_M/PLATE_HALF`, y edges `+/-(1 + 2*BALL_R_M/(top-bottom))`. Each edge's middle and both corners are a strike at 1e-6 inside and a ball at 1e-6 outside | M10 |
| S11 | the at-bat path with `kit.sim`. Three pitches each `sim(false)`; `game.kinds` equals the three pitches' kinds in order, and each pitch's `situation` equals `SITUATION[its count][the kinds before it end in two FASTBALL_KINDS]` (the literal table, not the code under test). Then a fourth `sim(false)` (the walk), then `action.click()` (`nextAtBat`), then `action.click()` and `kit.stop()` (its first pitch): `game.pitch.situation === 'first_pitch'` and `game.kinds` has length 1 | M2 |

M-mutants (the lead's). Mirrors under `.proof-8/mut/<id>/` hold a mutated `index.html` plus `shoot.mjs`,
`strategy-cases.mjs` and `index-v7.html`. The page embeds its assets, so `anim/` is not copied. Each is run as
`node shoot.mjs strategy` in the mirror.
- M1: MLB `command: "college"`. Dies on S6.
- M2: `startPitch`'s `game.kinds.push(...)` is deleted. Dies on S11.
- M3: `pitchesOf` returns `PITCH_TYPES`. Dies on S3.
- M4: `aimM[0] + miss[0], aimM[1] + miss[1]` becomes `aimM[0], aimM[1]`. Dies on S6.
- M5: the away line is deleted. Dies on S4.
- M5b: `band += 1;` is deleted. Dies on S5.
- M6: `pitch.inZone = Math.max(Math.abs(x), Math.abs(y)) <= 1;`. Dies on S7.
- M7: in the mirror's `strategy-cases.mjs`, the MLB-list `put_away` 0-out curveball becomes 0.48. Dies on S3.
- M8: `seededRandom(...)` in `makePitch` becomes `Math.random`. Dies on S8.
- M10: `inCallZone`'s body becomes `return Math.max(Math.abs(pitch.x), Math.abs(pitch.y)) <= 1;` (the old rule, in the
  glue). Dies on S9 (a point 1e-6 inside a grown edge is then a ball).
- M9: `choose({ balls, strikes }, kinds,` becomes `choose({ balls, strikes }, [],`. Dies on S1.

## Lead runs after B2
1. `physics`: 725 / 72 / 85 unchanged, plus pitch-check's count. The sheet expected these to move; they cannot,
   because physics-check and play-check read only the tl blocks.
2. `strategy`.
3. `check`.
4. `swing`. It is on `seed=atbats` and plays up to 8 live pitches per at-bat. If it fails on a pitch it cannot reach,
   that is a P1 look, not a seed hunt.
5. `swing-rig`, `follow`, `owner`, `hit`, `test` and `B-13u`. `owner` and `hit` are added because B2 moves their
   `stop` / `step`.
6. M1-M10.
7. Open each `shots/strategy-*.png`.

## Lead calls (OVERNIGHT-CALLS.md, "## Pitcher strategy (SHEET-8)"; C1-C4 already logged)
- C1: Tin League's call zone.
- C2: the 3 in floor, with no bounce.
- C3: the shots are 0-2 WASTE, 1-2 EXPAND and 3-0 ATTACK.
- C4: R13 keeps the old box.
- C5 (new, to log): tl-physics' `Field.in_zone` is deleted; `TL.Pitch.in_zone` takes over its rule with the zone as an
  argument.
- Lookup (not used): Kawamura et al., ISBS 2015.

## Review 1 map
| # | finding | fix in v2 |
|---|---|---|
| 1 | B1's write list lacks files | B1 write list |
| 2 | cases not in one file | `strategy-cases.mjs` is lead-made with every table. P9 is dropped: P7's 1% mean check pins `unit_mean`. The 768-history set is dropped; the whole input set is the Count's 3 kinds. P8 writes the edges out from `BALL_R_M` |
| 3 | P6 blind to order | a recording rng; N10's exact text |
| 4 | S1/M2, S5/M5 | S1 gets M9 and S11 gets M2; S5's floor (3 points) with M5b; HEART vs ATTACK within `POINTS`; S5 numbers from `lead_gaps.txt` |
| 5 | loadTL copies | `tl-blocks.mjs` `loadTL`, used by all three checks |
| 6 | helpers unreachable, step copies | `KIT_INSTALL` via `go()`; the four copies are deleted |
| 7 | second call-zone rule | `Field.in_zone` deleted (no caller); call C5 |
| 8 | retyped values | the prototype's `CHOICE_WEIGHT` is keyed by name; `TL.Field.RIGHT` |

The minors are fixed: 1 (3 readers), 2 (0.002-0.108 m), 3 (citations), 4 (probe4 is stale, and
`lead_check_cases.mjs` replaces it), 5 (shots reset `game.kinds`), 7 (no `anim/` copy) and 8 (M8). Minor 9 is fixed:
`AIM_RING` is per kind. Minor 6 is call C4. Minor 10 goes to the backlog.

## Review 2 map
| # | finding | fix in v3 |
|---|---|---|
| 1 | M4/S6 and M6/S9 cannot meet | S6 measures `|landing - aim|` (M4 makes it 0) and checks landing - aim == `p.miss`; S9 gets its own M10 (the old rule inside `inCallZone`); M6 stays on S7 |
| 2 | seeded uniform and half width rebuilt | `mulberry32` MOVED into `tl-blocks.mjs` with `checker()`; P3's Count zones take `TL.Field.PLATE_HALF` and the regex is written out |
| 3 | band middles twice | `BAND_MIDDLES` is one literal in the lead-made `strategy-cases.mjs` (sha256 fc1f905e...), `AIM_RING` reads it, `TL_CASES` no longer types it |
Minors: 1 (the frame-stop grep is now `cancelAnimationFrame(...game.frame)` == 1, 5 at base), 2 (shoot.mjs:838 moves to
`kit.step`), 3 (N1's anchor is the first occurrence), 4 (P1 checks `FAMILY_OF` for all 8 kinds), 5 (`loadTL`'s default
is a URL next to the kit), 6 (P7's oracle is `LEAGUE_MISS_IN`), 7 (S11's oracle is the `SITUATION` table), 8 (run.gd:96,
:98 cited). `lead_check_cases.mjs` re-run on the regenerated file: `ALL OK`.

## Review 3 map
| # | finding | fix in v4 |
|---|---|---|
| 1 | `FAMILY_OF` strings vs `family()` numbers | `FAMILY_OF` holds the constants' NAMES ("FASTBALL" ...) and P1 compares `family(k) === PitchingPlans[FAMILY_OF[k]]`; dry-run in `lead_check_cases.mjs` (8 kinds, ALL OK) |
| 2 | band names and `FASTBALL_KINDS` typed twice | `TL_CASES` holds no band names (P4 reads `Object.keys(BAND_MIDDLES)`, dry-run against `band_name`); `FASTBALL_KINDS` is derived from `FAMILY_OF` |
Minors: 1 (M10 joins the run list: "M1-M10"), 2 (T23 cites :776 / :782), 3 (`HERE` and the stale comments), 4 (`MISS_TOL` is
relative), 5 (P3 FAILs unless 4 levels match).
strategy-cases.mjs is now sha256 f82c351a... (regenerated by lead_make_cases.py 4212e386...; dry run lead_check_cases.mjs 4 levels via TL.Field.PLATE_HALF, ALL OK).
