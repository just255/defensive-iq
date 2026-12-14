# B4 done: fixes for the final review's FAIL (sheet-B4-fix.md, with the coordinator's Q1-Q3 rulings)

Graded: shoot.mjs f6979ffd..., index.html ee79fe68... (copies in `B4-orig/`). Now: shoot.mjs 05882513...,
index.html b075c4e9... (`B4-diffstat.txt`). Diffs against the graded copies: `B4-shoot.diff`, `B4-index.diff`.

## Items
1. One pixel counter: `installPix()` defines `window.pix.lit(shown, threshold, withBox)` (the one `readPixels`).
   `batterCheck` calls `pix.lit([hitter.body],8,false)` and keeps its white overrideMaterial and its re-render;
   the batter spec installs it (`PIX_INSTALL`) before batterCheck. `rig.lit` is `pix.lit(shown,LIT_RED,true)`;
   `RIG_INSTALL` installs pix (it returns at once when `window.pix` is there) and then `rigHelpers`.
   `hitter.body` is `group(scene)` (index.html `uniform`, `put` does `parent.add`), a direct child of the scene.
2. In `rigHelpers`: `table()` (the one `row`), `EXACT`/`near`, `W`, `setLevel`, exported on `window.rig`; used by
   rigPure, rigLive, rigLevels and rigView. Level switch at the three new sites only (Q1); the seven older ones stay.
3. `writeOut(path, buf)` creates the parent folder and writes; used at all three output writes (shot, crops,
   delivery-sheet/detail). The top-level `mkdirSync('shots')` it replaces is deleted.
4. The two comments citing `.proof-7/` scripts now say what the code does.
5. index.html: "one DISPLAY_HZ frame"; the 42 deg is stated as the measured R10 result of BAT_TILT_DEG, not a setting.
6. `skinnedVertex0` and the code that built it are deleted from batterCheck.

## Proof
- Greps (`B4-greps.txt`, script `b4_greps.sh`): `readPixels` 1 line in the file; over installPix..rigView,
  `row=(`, `near=`, `1e-9`, `W=o=>`, `dispatchEvent(new Event('change'))` 1 line each. Out of range, as ruled:
  follow spec :272 `near=`, :276 `1e-9`, and the seven older level switches. On the graded copy the same script
  prints counts 2, 4, 3, 3, 2, 10 (it fires).
- `B4-physics.txt`: CONTACT 72/72, PHYSICS PASS 725/725, PLAY PASS 85, Console errors 0, exit 0.
- `B4-follow.txt`: Follow: PASS, Console errors 0, exit 0.
- `B4-fresh.txt`, `B4-swing-rig.txt`: `.proof-7` renamed away, `swing-rig` ran 78 [PASS], 0 [FAIL], Console errors 0,
  exit 0, and created `.proof-7/` with its 7 PNGs; that folder was deleted and `.proof-7-hold` renamed back
  (`ls -d .proof-7` prints it; `.proof-7-hold` is gone).
- Batter (`B4-batter-before.txt` on the graded code, `B4-batter-after.txt`, `B4-batter-compare.txt` from
  `b4_batter_cmp.py`): 20 rows, 0 differ (skinnedVertex0 ignored), nonzero batterPixels 8, 5149, 7761, 8601, 9714
  equal both ways. The comparator prints "differ 1" and exits 1 on a copy with one pixel changed.
