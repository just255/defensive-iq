# Job ledger - the Count (defensive-iq)

One row per agent, then a TOTAL row. Tokens are `cost_of` from the auto-ledger (input + output + cache write).
Earlier rows, SHEET-17's first ones included, are in `E:/dev/baseball-game-collision/.claude/jobs/ledger.md`.

| Date | Job | Agent | Model | Tokens | Requests | Minutes | Result |
|---|---|---|---|---|---|---|---|
| 2026-12-15 | the Count SHEET-17 | builder a3474e00 (build 1's successor and fix round 1, both runs) | claude-opus-5-5 | 466,981 | 39 | 120.1 | DONE |
| 2026-12-15 | the Count SHEET-17 | reviewer a03847e4 (work review 2) | claude-opus-5-5 | 149,457 | 17 | 11.7 | PASS |
| 2026-12-15 | the Count SHEET-17 | TOTAL (Claude agents) | - | 1,354,150 | - | - | PASS, pushed as ed74e13. Bounced 2: the sheet review and work review 1; causes sheet 2, worker 1. Plus Astra's bat art: 920,127 in / 14,760 out (Codex) |
| 2026-12-16 | the Count SHEET-18 | reviewer af8fa1da (sheet review 1) | claude-opus-5-5 | 151,198 | 8 | 4.0 | FAIL, 6 blocking; all applied in rev 2 (cause: sheet) |
| 2026-12-16 | the Count SHEET-18 | builder adde7bd5 (build) | claude-opus-5-5 | 276,592 | 23 | 22.6 | DONE; all rows pass, 8 wrong versions fail their rows; work review 1 running |
