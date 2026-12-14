PASS
review-record: 1
review-agent: a2b72562876af23df
review-description: [SHEET-10|plan-review|r2] narrow re-review of plan-10 v2 fixes
review-agent-start: 2026-12-14T18:16:44.298Z
review-saved: 2026-12-14T18:23:02.972767Z
review-state: kept
review-input: plan 92b05ad9f42dc63d2fc34607a56e0343916d2453a02f8bff1a988a425404eb23 kept/plan.md
review-input: sheet e60ef835a19e45b04e012b63a745a913353ca74cab05b6dcf76e4b863f10bf51 kept/sheet.md


Round 2 of the SHEET-10 plan review. I checked plan v2 against the four round-1 items. Findings 1 and 2 are settled. The evidence the lead cited settles finding 3. Q-A is answered, with one residual question. The v2 edits added no blocking defect.

**State graded** (sha256, hashed at the start and again at 18:22Z, unchanged):
- plan.md 92b05ad9
- sheet.md e60ef835, the same as `SHEET-10.md`
- lead10_patch.py 6de5113b
- base index.html 0369019b, shoot.mjs 55963e2e, physics-check.mjs 3fbd132d
- mirror2/index.html 20815e2c

I applied the patch to a fresh copy of the base page (`.proof-10/rv2_/pat/index.html`, "applied 10 edits"). It gives 20815e2c, the same as the lead's mirror2.

## Blocking findings
None.

## The four focus items

**1. Finding 1 is settled.**
- **Rows match Tin's formulas, with no clamp.** I recomputed each row by hand:
  - O2 (±1.74, 0): taper 0.986667. O2 (±1.76, 0): no contact (td 1.0057).
  - O3 (1.01, 0): taper 0.013333. O3 (1.5, 0): taper 0.666667.
  - O7a: 102.5096 + (55 − 102.5096) × 0.666667 = 70.8365.
  - O7b (0.9, 0.85): td 0.9935, taper 0.984772, pre 54.4231, under 55 so it stays 54.4231. The literal lerp would give 54.9912.
  - O13: clamp(±4, −3, 3) × 0.1685 = ±0.5055.
- **The page agrees.** In `lead10_rows2.txt` every aim stays inside the plate (−0.0966 to +0.0970) and the zone, and the page prints the same values.
- **Each mutant dies on its row.** `EXIT_TOL = 0.001` (physics-check.mjs:322).
  - M2: O2 (1.74) no longer connects.
  - M6: killed by O6, which v2 did not change. The new rows sit inside the plate, so M6 no longer touches them.
  - M7: O7a is off by 31.7 mph.
  - M8: O7b is off by 0.568 mph.
  - M10: O8 gets u.x 1.5 instead of 1.
  - M12: O13 gets slide_m 0.674 instead of 0.5055.
- **MUST-PLAN 3's "every kept row's aim stays inside the plate and the zone" is true.** `node .proof-10/rv2_/rv2_kept.mjs .proof-10/mirror2/index.html` puts all 19 kept-group aims inside. The extremes are the barrel rows at ±0.0843 m, spray at ±0.1123 m (20 ms slide) and ±0.1524 m (6 in pitches), and foul_bands at y 0.6763 to 0.8630 m (zone 0.4877 to 1.0516 m). The total is right: 24 + 8 + 8 + 6 + 8 + 2 + 2 = 58, and 58 + 34 = 92.

**2. Finding 2 is settled.** I replayed the 13U rows through the patched `Contact.resolve` (`node .proof-10/rv2_/rv2_check.mjs .proof-10/mirror2/index.html`):
- **C1:** `node -e` gives `1000*0.090===90` true, so the row passes on the patched page. M13a (gate typed as 60) fails it.
- **M13b:** `(pitch.flightMs+LATE_TAP_MS)` appears exactly once in the patched page (`grep -c` gives 1, at mirror2/index.html:7051). Under M13b the tap at 89 ms is ignored, and the existing "late tap" row throws.
- **C2:**
  - (5,0) and (−5,0) miss: `offy` −1.2995 and +1.2995.
  - (0,7) connects on the taper: `"contact":true,"offx":-1.0552,"taper":0.0736,"exit":74.925`, against 80.948 at the middle.
- **C3:**
  - (0,0,61) misses with `"tm":true` (offx −2.0333).
  - (0,0,52) connects (offx −1.7333).
  - (0,0,53) misses with `"tm":true`.
- **C4:** the first fake (no timing_miss) reads "Swinging strike — off target". The −90 ms fake with `timing_miss` true keeps "way early". M14 (E10 undone, `> LATE_TAP_MS`) gives "off target" for |−90|, because 90 is not greater than 90. It dies.
- **C5:** the claim "always a miss" holds:
  - **Argument:** the clamp can only widen a vertical gap of 6 in or more. The tap cannot pass the zone's far edge, because 6 in is less than the 10 in half-height.
  - **Grid:** `node .proof-10/rv2_/rv2_slow.mjs` ran 3 pitch kinds over x −0.6 to 0.6 m and y 0 to 1.4 m, 11 ms late: `taps 4275 contacts 0 min |off.y| 1.5594`.
  - **Caveat:** C5 has a naming problem (backlog item 1).

**3. Finding 3: the cited evidence settles it.** plan-10.v0.md:43 reads `(b) timing phrase when the unslid oval would have hit (the slide alone caused the miss), else "off target".` The rejected option (a) was the window rule itself ("timing phrase only past the scaled FOUL window"). Choosing (b) over (a) is a choice between exactly these two rules, so I no longer see two readings. The veto note names only the 115 ms case. A miss where the slid oval sat on the ball but the swing fell past the window (the O5 shape) also reads "off target" (backlog item 4).

**4. Q-A.** The plan runs both readings as B2 probe rows. The slide edge (±52/53 ms) has 0.5 ms of margin against CDP's ±0.14 ms. +89/+91 are FAIL lines.
- **Question (I did not pick):** if the sheet means "every new edge ±1 ms", the scaled FOUL window edge (63 to 90 ms, which varies with the crossing's x) has no browser row. Only node O5 covers it, at x ±0.30 m. A fixed tap time cannot bracket an edge that moves per pitch. Is the browser bracket required?
- **Other gap:** B2's sweep line does not say `sweep-results.txt` prints Tin's measured rates beside the cells, which sheet.md:94 asks for.

## Non-blocking: 7 findings

### FOR THE BACKLOG
1. **Defect, Minor (P2):** C5 names the zone's middle `mid`, but testRules already declares `mid=at(0)` in the same function scope (shoot.mjs:650), and C2 reads it as `mid.exit_mph`.
   - Declaring a new `const mid` is a SyntaxError for the whole of shoot.mjs.
   - Reusing the old `mid` turns `wide.y<mid` into a comparison with an object, which is always false, so the tap always moves down.
   - The zone's middle needs its own name.
2. **Idea, Minor (P2):** C4 kills M14 only because the fake's −90 sits exactly on the new 90 ms gate. A `>=` variant would survive, and so would any fixed cut between 12 and 90 ms. A fake with `timing_miss` true at a small |dt| (−40 should read "early") would separate the two rules away from the edge.
3. **Idea, Minor (P3):** C5 keeps the crossing's x, where today's tap moved 7 in toward the middle. If the seeded slow pitch crosses more than 17 in from center (the touch area is PLATE_W/2 + 0.5·PLATE_W, mirror2/index.html:7043-7045), the tap is ignored and the row throws a TypeError. It would fail loudly; I could not check it without Chrome.
4. **Idea, Minor:** the Q4 veto note should also name the O5-shaped miss (slid oval on the ball, past the scaled window), which reads "off target".
5. **Idea, Minor (P2):** the Q-A question above. The scaled FOUL window edge has no browser row.
6. **Defect, Minor:** `lead10_rows2.mjs:65` labels the third O7b line, (0.95, 0.8), "want exit 61.7519". Since pre is above 55, the right value is the lerp, 55.5231, which is what the page prints. It is not a plan row, but the `.txt` is cited as proof.
7. **Defect, Minor:** B2's sweep line does not say Tin's rates are printed beside the cells (sheet.md:94).

## Coverage
- **Recomputed or run:**
  - O2, O3, O7a, O7b, O8 and O13 against Tin's formulas.
  - M2, M6, M7, M8, M10 and M12, judged against their rows.
  - The kept-group aims (19 cases).
  - C1 to C5 through a node replica of `swingAt` and `resolve` (13U bat at 54 mph, default release point).
  - The C5 grid (4,275 taps).
  - The patch re-applied and its hash matched.
- **Not run:** Chrome (forbidden); M13a, M13b and M14 as page mutants (judged from the code); the seeded slow pitch's real crossing.
- **Not re-graded:** O0, O1, O4, O5, O6, O9 to O12 and MUST-PLAN 1 and 2, which v2 did not change.

## TEST PLAN (v2, same ids as round 1)
| id | check | P | wrong version | round 2 |
|---|---|---|---|---|
| T1 | O0 size | P1 | M1 | unchanged |
| T2 | O1 vertical edge | P1 | M1 | unchanged |
| T3 | O2 taper edge, aim inside | P1 | M2 | pass |
| T4 | O4 slide 52/53 | P1 | M3, M9, M11 | unchanged |
| T5 | O5 FOUL window | P1 | M4, M5 | unchanged |
| T6 | O6 clamp | P1 | M6 | unchanged |
| T7 | Q2 floor from above and below (O7a, O7b) | P1 | M7, M8 | pass |
| T8 | O8 u.x clamp | P2 | M10 | pass |
| T9 | O13 slide cap at ±120 ms | P3 | M12 | pass |
| T10 | late gate through handlePointer (C1 + late-tap rows, +89/+91) | P2 | M13a, M13b | pass by reading |
| T11 | miss reason (C3 timing_miss, C4) | P2 | M14 | pass; backlog item 2 |
| T12 | `check` disc rows rewritten (C2, C5) | P2 | — | pass; backlog items 1 and 3 |
| T13 | probe vs oracle, 0 disagreements | P1 | — | build time |
| T14 | sweep beside Tin's rates | P2 | — | backlog item 7 |

## FOR TASK.MD
- `.proof-10/rv2_/rv2_kept.mjs`, `rv2_check.mjs`, `rv2_slow.mjs` (scratch probes, all under `E:/dev/defensive-iq/working/view-mock-astra/.proof-10/rv2_/`).
- shoot.mjs:650 (`mid=at(0)`), index.html:7043-7045 (`inTouchArea`), physics-check.mjs:322 (`EXIT_TOL`).

LESSONS
- When a plan prescribes code snippets for an existing function, grep that function's scope for each new identifier the plan introduces. Plan C5's `wide.y<mid`, with `mid` meaning the zone's middle, lands in testRules, where shoot.mjs:650 already declares `mid=at(0)` (a contact record), and C2 reads `mid.exit_mph` in the same function.
- A proof script's "want" label should apply the rule, not echo an input. `lead10_rows2.mjs:65` prints `want exit ${pre}` for every O7b candidate, so the (0.95, 0.8) line shows "want 61.7519" beside the correct page value 55.5231. A proof file can look like a disagreement, or hide one, depending on which way the label is wrong.