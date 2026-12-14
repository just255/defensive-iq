You are builder B2 for SHEET-8 (defensive-iq, the Count's pitcher strategy). Working folder:
E:/dev/defensive-iq/working/view-mock-astra/ (all paths below are relative to it).

Your sheet is the section "### B2 - shoot.mjs" of `plan-8.md`, plus the browser rows (S1-S11), the M-mutants list
(so the rows you write can fail on them) and MUST-PLAN 1-3 for the page names you call. Read `plan-8.md` in full
first. It is plan v<V> (sha256 <PLAN_SHA>); stop if the hash differs. B1 has finished: `build-8/B1.done` exists, and
index.html now holds the `tl-pitching` block and the page glue (`pitchesOf`, `zoneOf`, `cellOf`, `pitchXY`,
`plateTarget`, `inCallZone`, the new `makePitch`). Read those in index.html before writing calls to them.

Rules:
- Write ONLY shoot.mjs, build-8/B2-progress.txt and build-8/B2.done. Every change is an exact-text Edit; never a
  whole-file Write. index.html has very long lines: cut output (`cut -c1-200`).
- NEVER run shoot.mjs (it launches Chrome; only the lead runs it). Node-only checks: `node --check shoot.mjs`, the
  sheet's greps, and the strategy-cases import. Never commit. Never touch other jobs' files (park-*, artifacts/SHEET-9/,
  plan-9.md, astra-prompt-9-1.md, park-astra/).
- Functions passed to the page with `fn.toString()` run IN THE PAGE: they can read `proof`, `kit`, `rig`, page globals
  and their arguments, never node-side names (CASES, keptV7). Pass node values in as JSON arguments.
- Keep build-8/B2-progress.txt (one line per finished edit, time from `date -u`). Write build-8/B2.done LAST. Never end
  with a background run going.
- A STOP, or anything the sheet does not settle: stop, write the question to B2-progress.txt, and report.

Done prints: `node --check shoot.mjs` output; each sheet grep with its count; `git diff --stat -- shoot.mjs`; the
sha256 of shoot.mjs; for each S-row, the function and line where it is computed and printed. End with LESSONS.
