# SHEET-15 lead progress (handoff)

**Done and verified** (by the lead, files in build-15/; tracker T1 closed with REPORT.md):
- Base run 07:37-07:43Z (lead 1): 9 node checks rc 0; Chrome swing/sweep/check/owner rc 0, follow rc 1 (bb-q1230).
- Plan reviews: 1 FAIL, 2 FAIL, 3 PASS (artifacts/SHEET-15/plan-review-{1,2,3}/review.md); plan v3 = build-15/plan.md.
- Build 08:17Z: four patch scripts applied; each file's sha256 equals build-15/proto/. After run 08:17-08:18Z: all
  9 node checks pass (contact 94 -> 122, others equal), sweep PASS (+-50.00 ms both hands); mutants M1-M6 each rc 1
  with own row. Chrome 08:18-08:24Z: swing/sweep/owner rc 0, check rc 1 = R-EPERM (PASS), follow rc 1 = bb-q1230,
  probe 0 oracle disagreements. Shots: 4 kept (follow-fly, follow-return, swing-late, swing-live-contact), swing-miss
  restored. REPORT.md written.

**Tree state**: J modified: index.html, physics-check.mjs, shoot.mjs, stats-check.mjs, shots/{follow-fly,
follow-return,swing-late,swing-live-contact}.png (plus artifacts/session-6729b300-backlog-unfiled.md, not ours).
build-10/probe-results-oval.txt restored (clean). Nothing committed.

**Next**: none (job done; work review is the orchestrator's call).

**Dead ends**: see REPORT.md; stats-check on a page copy needs stats-*.js beside it; protomut-list/mut-list are CRLF.
