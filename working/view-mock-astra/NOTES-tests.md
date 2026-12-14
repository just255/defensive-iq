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
