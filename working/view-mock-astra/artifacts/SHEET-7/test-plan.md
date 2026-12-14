# SHEET-7 test plan

v4, plan review 4 (PASS), 2026-12-14. Source: `artifacts/SHEET-7/plan-review-4/review.md`; plan: `plan-7.md` v5.
v5 (lead, 2026-12-14, after the PASS): T15 wrapper folded into `b2_pitcher.mjs`; T21 is R12u a-c (the zero-length aimBone case dropped: a no-op in three r170).


| id | checks what | basis | level | automate? | written by | must pass? | status |
|---|---|---|---|---|---|---|---|
| T1 | load before release | req 1; R1, R2 (M1, M2) | unit + integration | yes | B2 | yes (P1) | in plan |
| T2 | tap to contact pose | req 2; R3, R8 (M3, M8a, M8b) | unit | yes | B2 | yes (P1) | in plan |
| T3 | follow-through rate | req 2; R4 (M4) | unit | yes | B2 | yes (P1) | in plan |
| T4 | swinging strike | req 2; R16, R16pre, R16live (M16) | integration | yes | B2 | yes (P1) | in plan |
| T5 | hold, then return | req 3; R5, R6 (M5, M6a, M6b) | integration | yes | B2 | yes (P1) | in plan |
| T6 | Slow x4 | req 4; R7 (M7) | integration | yes | B2 | yes (P1) | in plan |
| T7 | physics, follow, 0 console errors | req 4, 7; R17, R18 | integration | yes | B1, B2 | yes (P1) | in plan |
| T8 | middle cell | req 6; R9 (M9a, M9b) | integration | yes | B2 | yes (P1) | in plan |
| T9 | 3x3 grid | RULING; R9g | integration | yes | B2 | report | in plan |
| T10 | bat angle | RULING; R10 (M10) | integration | yes | B2 | yes (P1) | in plan |
| T11 | both hands on the bat; frame N reported | req 5, RULING 2; R11, R12 (M11, M12a); sheet-B1.md:169-170 | integration | yes | B1 (probe), B2 | yes (P1) | in plan |
| T12 | view A | req 7 amended; R13 (M13) | end-to-end | yes | B2 | yes (P1) | in plan |
| T13 | `file://` | req 8; R20 (M20) | end-to-end | yes | B2 | yes (P1) | in plan |
| T14 | one source for clip times | req 8; R14 (M14, `SWING_HZ` spelling) | unit | yes | B2 | yes (P2) | in plan (note 3 resolved) |
| T15 | pitcher unchanged | refactor; R19 (M19) | integration | yes | B2 | yes (P2) | in plan; wrapper path open (backlog 1) |
| T16 | shots opened and described | Proof; sheet-B2 step 6 and Runs | by eye | no (judgment) | B2 / Lead QA | yes | in plan |
| T17 | release rule | RULING 2; R12r (M12b) | integration | yes | B2 | yes (P1) | in plan |
| T18 | hip pole | RULING 2; R12p (M12c) | integration | yes | B2 | yes (P1) | in plan |
| T19 | B1's deleted-name greps and R14 on B1's tree | plan B1 checks; `lead9_greps.py` | unit | yes | B1 | yes (P2) | in plan (patterns updated) |
| T20 | a repeated pose does not drift | RULING 2 premise; R12i | integration | yes | B2 | yes (P2) | in plan |
| T21 | the port's fallbacks and early returns | RULING 2 "port"; R12u (a-d) | unit | yes | B2 | P3 | in plan; (d) cannot fail with a parented bone (backlog 2) |
| T22 | turf shadow follows the feet | plan "Other changes: Turf shadow" | unit | yes | B2 (not in any sheet) | P3 | not in plan; shots only |
| T23 | the mutant harness runs clean unmutated | plan B3 (M0); sheet-B3.md:23-25 | integration | yes | B3 | yes (gates every mutant row) | in plan |

Change log v4:
- T21 now in plan (R12u).
- T23 added (M0).
- T14/T19 bases name the `SWING_HZ` spelling.
- T11 adds frame N.
- T15 status narrowed to the wrapper path.

