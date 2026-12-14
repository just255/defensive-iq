You are builder B1 for SHEET-8 (defensive-iq, the Count's pitcher strategy). Working folder:
E:/dev/defensive-iq/working/view-mock-astra/ (all paths below are relative to it).

Your sheet is the section "### B1 - the port, the page glue and the node checks" of `plan-8.md`, plus every section it
points to (MUST-PLAN 1-3, "Removals", "Node rows (pitch-check.mjs)" and the N-mutants list). Read `plan-8.md` in full
first. It is plan v<V> (sha256 <PLAN_SHA>); stop if the hash differs.

Rules:
- Write ONLY the files in B1's write list. Every change to an existing file is an exact-text Edit; never a whole-file
  Write to index.html, physics-check.mjs or play-check.mjs. index.html has some very long lines (embedded assets): cut
  output (`cut -c1-200`) and never print the whole file.
- Never run shoot.mjs (the lead runs it). Run node scripts only. Never commit. Never touch other jobs' files
  (park-*, artifacts/SHEET-9/, plan-9.md, astra-prompt-9-1.md, park-astra/) or `E:/dev/baseball-game-tin` (read it only
  with `git -C E:/dev/baseball-game-tin show HEAD:<path>`).
- Keep `build-8/B1-progress.txt` (one line per finished step, time from `date -u`). Write `build-8/B1.done` LAST, after
  every check passed and every mutant is logged. Never end with a background run going.
- A STOP in the sheet, or anything the sheet does not settle: stop, write the question to B1-progress.txt, and report.

Done prints: the clean `node pitch-check.mjs` row lines and its last line; `node physics-check.mjs` and
`node play-check.mjs` totals; the 11 mutant lines from B1-mutants.txt; `git status --short -- .` for the folder; the
sha256 of every file you changed. End your report with LESSONS.
