# SHEET-7 B4: fixes for the final review's FAIL

Read first: `artifacts/SHEET-7/work-review-1/review.md` if it exists, otherwise the findings below, which are the
review's own. The review graded index.html ee79fe68... and shoot.mjs f6979ffd...; HEAD is e8bbdda.
Folder: `E:/dev/defensive-iq/working/view-mock-astra/`. Write only in `shoot.mjs`, `index.html` (comments only, item 5)
and `build-7/`. Never touch park files (`park-*`, `artifacts/SHEET-9/`), `anim/`, or `OVERNIGHT-CALLS.md`. Never commit.
`index.html` has huge base64 lines: read it with `awk '{print NR": "substr($0,1,190)}'`, never whole.

## Fixes (blocking)
1. **One pixel counter.** `rig.lit` (shoot.mjs ~966-989) and `batterCheck`'s counter (~757-773) both hide the scene,
   set a black background, render, `readPixels` and count lit pixels. Make ONE page-side helper, installed with the
   other shared helpers on `window.rig` (`rigHelpers`; page functions are serialized with `toString()`, so a
   module-level helper cannot reach them). It takes the objects that stay visible, the threshold, and whether to
   return a bounding box. Both callers use it, with their current thresholds (8 and 60). Afterwards
   `grep -n "readPixels" shoot.mjs` prints exactly one line.
2. **Shared small helpers in `window.rig`:** `row(id,pass,text)` (now 4 copies: ~1048, 1105, 1184, 1298), one `EXACT`
   tolerance (1e-9) with one `near` (~1049, ~1106), and `W` (world position, ~906 and ~1183). And one helper for the
   level switch (`level.value=...; level.dispatchEvent(new Event('change'))`), used at every site in shoot.mjs, the
   seven older ones included (ten in all). Afterwards each of `row=(`, `near=`, `1e-9`, `W=o=>` and
   `dispatchEvent(new Event('change'))` appears once in shoot.mjs.
3. **Missing output folders.** `swing-rig` writes into `.proof-7/` (~889-896) through `writeFileSync` (~57, ~875), but
   only `shots/` is ever created (~13), and `.proof-*` is never committed. Make the write helper create its parent
   folder (`mkdirSync(dirname(path), {recursive: true})`), so every spec works on a fresh checkout.

## Fixes (minor, same pass)
4. Comments in shoot.mjs citing uncommitted files (`.proof-7/lead9_greps.py` ~810, `.proof-7/lead7_probe2.mjs` ~963):
   say what the code does instead, with no path.
5. index.html comments that type values: "one 60 Hz frame" (~5100) names `DISPLAY_HZ` instead; "42 deg" (~5104)
   says it is the measured result (see plan-7.md R10), not a setting.
6. `batterCheck`'s `skinnedVertex0` output (~783-788) is printed but never gated: delete it.

Do not change any check's logic, threshold, or the page's behavior.

## Proof (write the outputs into `build-7/B4-*.txt` and summarize them in `build-7/B4-DONE.md`)
- The greps from items 1 and 2, printed.
- `node shoot.mjs physics`: CONTACT 72/72, PHYSICS PASS 725/725, PLAY PASS 85, Console errors 0.
- `node shoot.mjs follow`: PASS.
- Fresh-folder run: rename `.proof-7` to `.proof-7-hold`, run `node shoot.mjs swing-rig`, and confirm that it ends
  78 [PASS], 0 [FAIL], with Console errors 0, and that it created `.proof-7/`. Then delete the new `.proof-7` and
  rename `.proof-7-hold` back. Check that the rename-back happened (`ls -d .proof-7`).
- `git diff --stat` for shoot.mjs and index.html, and the new sha256 of both.
- Report: changed lines per item, the proofs, and LESSONS.
