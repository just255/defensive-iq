# Test notes - the Count (view-mock-astra)

Facts about this page's test harness and data that a sheet or a check needs. Each names where it was read or
measured. Filed from the SHEET-7 (swing) and SHEET-9 (park) agents' lessons, 2026-12-14.

## Facts

- **Pitch targets are in half-zone units:** |x|, |y| <= 1 is in the zone, negative y is high, and the generator
  clamps at `maxX` 1.36 and `maxY` 1.67 (`index.html` `const TARGET`, read at commit 4aef979).
- **`window.proof` is the only test hook into the page.** `shoot.mjs` injects it on the `/proof/` route (the
  `window.proof={THREE,TL,renderer,scene,camera,...}` line). The scene, renderer and camera are reachable only
  through it, so a helper that touches them cannot avoid `proof`; only scene-free helpers (the level switch) can.
  New check helpers add members to it; they never inject a second hook.
- **Check functions run in the page from their source text** (`'(' + fn.toString() + ')(...)'` in `shoot.mjs`), so a
  module-level helper cannot reach them. Code they share is installed in the page once after each load as a
  `window.*` library (`window.rig`, `rigHelpers()` in `shoot.mjs`). `testCameras` runs on the file page and `/demo/`,
  where `proof` is undefined: a sheet that puts a helper on `window.rig` lists each caller's page or route.
- **`park_of` records are also built by hand** in `play-check.mjs` (the `["Youth", { baseFt: ..., wallFt: ...,
  fenceH: ... }]` table) and `shoot.mjs` (`TL.PlayCount.park_of({baseFt:..., ...})`). A new field on the level record
  must reach both; a missing key becomes a NaN wall (reviewer afb49449, `rv9_nan.mjs`: `{"edge":0,"t":null}`).
- **`TL_PARK` is reachable from the page only as `TL.PlayCount.TL_PARK`; `Vec2` as `TL.Vec2`** (park lead a2cb4e16).
- **`swing-rig` timing:** a passing run takes about 50 s (M0 49.9 s). A mutant that breaks the view-A gate takes
  6-8 minutes, because R13 then renders almost every frame (M13: "5046 rendered" against M0's "211 rendered").
  Plan a mutant batch's waits around the failing mutants (builder a486560c, `build-7/`).
- **`swing-rig` throws on a failed row** ("Error: swing-rig failed: R1 ..."), so it never prints `Console errors:`;
  a runner that reads that line gets nothing on a failed run (builder a486560c, `M1/run.log`).
- **Live-timed rows:** R3live, R7 and R16 (largest clip t after the tap: 0.9019, 0.9142, 0.9219, 0.9072 s over four
  runs) change between identical runs. A "results identical" comparison filters all three (builder aa307eb3).
- **The R13 window runs to the latest tap, the plate plus 60 ms** (`LATE_TAP_MS`); most view-A failures sat in those
  after-plate frames (lead ac801fc8).
- **A failing check can be reproduced without editing `shoot.mjs`:** cut the check's page function out of the file's
  text and run it in a probe; it gave the same failing number (4861 in both; builder afb87045).
- **Earlier Astra (Codex) runs started Chrome only as the headless shell** at
  `.proof-2/chrome-headless-shell-win64/chrome-headless-shell.exe` with `--no-sandbox`; plain Chrome failed in
  `run-v1` ("Chrome failed to start"). Astra could not run `park-shoot.mjs` as written in run 9-1 (no local network or
  CDN in its sandbox) and used its own wrapper, so its "all PASS" was a variant run (lead ac423d23, `run-9-1/run.jsonl`).

## Facts from SHEET-8 (pitcher strategy) and SHEET-9 phase 2 (park), 2026-12-14

- **The physics and play counts cannot move with `makePitch`:** `physics-check.mjs` loads only the `tl-physics`
  block (`loadTL(["tl-physics"])`) and `play-check.mjs` only `tl-play`; 725 and 72 come from physics-check, 85 from
  play-check (lead a53d226d).
- **Tin League's WASTE LOW aim (ring 7/3 of the call zone) lands below the ground on every Count zone** (-0.013 to
  -0.033 m, against +0.031 m on Tin League's own zone), because the Count's zones are taller; the floor for it is
  `PitchPath.MIN_TARGET_Y` (3 in), applied where `PitchPath.make` builds `aim` (lead a53d226d,
  `.proof-8/lead_probe1.txt`).
- **`nextAtBat` does not reset `game.pitchNumber`** (its `Object.assign(game, {...})` omits it), so `testRules` throws
  pitches 1-4 across the four levels and its slow pitch is number 17 (lead a8d96b81).
- **The touch area is the drawn zone plus `SWING_MARGIN_ZONE_WIDTH` (0.5) plate widths on every side**
  (`inTouchArea`); Tin League's miss carries many 2-strike pitches outside it (lead a8d96b81).
- **`pageLevels(page)["13u"]` holds `{label, baseFt, wallFt, backstopFt, zone}` and no `fenceH`;** `park_of` tests
  `backstopFt` first, so a check fed that record still works (reviewer a38e9984, `rv7_k5b.mjs`).
- **At 86c57f2, `pitch-check.mjs:70` reads the level rows with the regex `\{ label: "[^"]+",.*zone:`,** so a text
  patch to a level row must keep that shape; SHEET-9 phase 2's `homeEdits` broke it (`PITCH: FAIL P3 P4`; reviewer
  a84954ed, lead a7280d0a).
- **Page functions can also run in node:** a `vm` context built from the page's own blocks and glue ran the strategy
  rows and 10 of 11 browser mutants in about 16 s a run with no browser (builder a9d669a0, `b2_harness.mjs`,
  `b2_mutants.mjs`). A function passed by `toString()` can take its helpers as arguments
  (`'(' + fn.toString() + ')(cases,key,' + tally.toString() + ')'`), which shares one home with node with no install
  step (builder aa3c2a70).
- **The `strategy` spec takes about 15 s for 840,000 pitches** (builder aa3c2a70, `b3_run1_shoot-strategy.txt`), so
  browser mutants on it are cheap.
- **A scratch mirror of the checks needs the sibling modules:** copying only the edited files and `index.html`
  failed with `ERR_MODULE_NOT_FOUND ... input-tally.mjs`; copy `input-tally.mjs`, `strategy-cases.mjs` and
  `physics-check.mjs` too (reviewer a38e9984).
- **`node shoot.mjs home` rewrites the delivered `shots/A-13u|B-13u|A-mlb|B-mlb|A-youth.png`** (through H-v8's
  `presetShot`); one run changed 4 of them. A "read-only" run snapshots `shots/` first and copies it back (reviewer
  a23e0197).
- **Headless Chrome (SwiftShader) pixels are not exact across launches:** some launches draw a few pixels 1 off in one
  channel, the same pixels in every take of that launch, so a retake inside one launch never changes the result
  (lead a2fba565, `artifacts/SHEET-9/p2/L1-mut-M4.txt`, `p2/v8-probe/`). A second kind is about 107k px at max delta 1
  over the whole frame, on a different shot each launch (builder a18f1089, `p2/B4-v8-rows.txt`). Two identical
  `node shoot.mjs home` runs gave 1-3 px and then 0 px (lead aafbcdf3, `p2/L1-home-1.txt`, `L1-home-2.txt`), and A-13u
  was 3 px off as the third spec and 0 px as the first (lead a7280d0a).
- **Committed shots can be stale:** SHEET-8 changed the page without re-shooting A-mlb, B-mlb and A-youth, which then
  differed from the base page by up to 297k px; re-shoot the base before using `shots/` as a reference (lead a7280d0a,
  `lead9p2_pxdiff.py`).
- **Paths:** `OVERNIGHT-CALLS.md` is `working/view-mock-astra/OVERNIGHT-CALLS.md`, not the repo root, and defensive-iq
  has no `.claude/team-brief.md` (reviewer a888e900). SHEET-9's "folder J" is `working/view-mock-astra/` itself, not a
  `J/` subfolder (builders ac3cb571, a7ceef22).
