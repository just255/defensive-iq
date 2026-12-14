# SHEET-7 final work review (reviewer a1fda266, 2026-12-14)

## Round 1: FAIL, 3 blocking
Graded index.html ee79fe68, shoot.mjs f6979ffd. Physics re-run: CONTACT 72/72, PHYSICS 725/725, PLAY 85, 0 errors.
1. `rig.lit` was a second copy of `batterCheck`'s pixel counter (two readPixels sites).
2. `row`, `near`/1e-9, `W`, and the level switch were retyped across the swing-rig page functions.
3. `swing-rig` wrote into `.proof-7/`, which was never created, so it failed with ENOENT on a fresh checkout.
Minor issues: comments cited uncommitted `.proof-7` scripts, index.html comments typed values, and `skinnedVertex0` was printed but never gated.

Fixed by builder B4 (`build-7/sheet-B4-fix.md`, `build-7/B4-DONE.md`), with the orchestrator's amendments:
- the level helper covers this job's 3 new sites only;
- the "appears once" greps cover only `installPix`..`rigView`;
- one `writeOut` serves all 3 write sites.

## Round 2: PASS
Graded shoot.mjs 058825137e8a, index.html b075c4e9b9fa.
- One `readPixels` (`installPix`/`window.pix.lit`).
- The shared helpers live once in `rigHelpers`.
- `writeOut` creates its folders. The fresh-folder swing-rig run gave 78 PASS and 0 FAIL.
- Batter counts are unchanged (20 rows, 0 differ).
- Physics re-run PASS.

Open non-blocking items (backlog):
- R7 is the only gate on the live tap-to-contact link (loose).
- R13 samples 7 x values.
- The composed shots' foot shadow is taken from the load pose.
- The stance look changed in view B (bat and gloves above the frame; for the owner's eye, in OVERNIGHT-CALLS.md).
- OVERNIGHT-CALLS.md mixes jobs.
