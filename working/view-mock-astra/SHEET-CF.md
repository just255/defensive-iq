# SHEET CF - draw the center fielder (P1, small)

Owner, 2026-12-14 (bb-1502): *"Can we also get the CF out there? He's missing for some odd reason"*. SHEET-5 section 2
let outfielders and the catcher be logic only; the build drew LF and RF but not CF (`index.html:6693-6695`). The
catcher stays undrawn (stage 3, bb-q1226) - only CF is in scope.

## Change (index.html only)
1. `DRAWN` (`:6695`) gains `"CF"`. The comment above it (`:6693-6694`) says the center fielder is now drawn and the
   catcher stays logic only.
2. `fielders` (`:6477`) is built from `DRAWN.length`, not a typed `6`. `DRAWN` is declared later in the file: move the
   `DRAWN` constant up beside `fielders` (one home), or otherwise make the count come from it. Read every reader of
   `fielders` and `DRAWN` first (`:6704`, `:6712`, the proof hook in `shoot.mjs:1987`, any shoot spec that counts
   fielders) and report each one and what it now does.
3. Nothing else changes: same figure, same uniform batching (`batchUniform`), same spots (`TL.Defense.place`).

## Checks (CPU cap rule: every Chrome run through `build-10/run-capped.ps1`, one at a time, delete the rc file first;
see `build-10/CPU-CAP-RULE.md`)
- `node physics-check.mjs`, `node play-check.mjs`, `node pitch-check.mjs`, `node backstop-check.mjs`: all pass,
  counts unchanged.
- Snapshot `shots/` first. Capped `shoot.mjs` runs: `look`, `follow`, `swing`, `check`. Each has 0 `[FAIL]` and 0
  console errors (an EPERM on the profile delete after every row passed counts as a pass, ruling R-EPERM in
  `build-10/sheet-B4-r2.md`).
- Open the captures and SAY WHAT YOU SEE: the CF stands in straightaway center field in a look-around shot and in a
  camera-A shot, at the same size as LF and RF, and he is not floating or sunk. During a fly ball to center in a
  `follow` capture (if one exists), he moves toward the ball like the others.
- List every shot in `shots/` that changed. A change that is only the CF appearing is expected; keep the new capture
  as the reference. Restore anything else that changed and report it as cap noise, with the old-page control
  (`PAGE=index-v9.html` is the pre-oval page; compare new-page captures with old-page captures directly, never by max
  delta alone - see `build-10/B4-shots-verdict.txt`).
- Records go in `build-CF/` (progress, outputs, a short verify file).

## Hard rules
Never commit or stage. Never run Python from stdin. No uncapped Chrome. Don't touch `E:/dev/baseball-game-tin`.
An ambiguity is a STOP: report it, don't pick.
