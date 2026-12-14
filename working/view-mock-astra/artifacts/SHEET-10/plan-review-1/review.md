FAIL
review-record: 1
review-agent: acd3f631e73f861d5
review-description: [SHEET-10|plan-review|r1] review plan-10 v1 and B1 patch
review-agent-start: 2026-12-14T18:00:23.490Z
review-saved: 2026-12-14T18:10:43.356415Z
review-state: kept
review-input: plan a686ba0ce11161bc542975f21f3be17c0c4b137b49747c9b766d5302d831a8db kept/plan.md
review-input: sheet e60ef835a19e45b04e012b63a745a913353ca74cab05b6dcf76e4b863f10bf51 kept/sheet.md


**State graded** (sha256, 18:09Z, re-hashed at the end and unchanged): plan.md a686ba0c, sheet.md e60ef835, lead10_patch.py cf7636a9, base index.html 0369019b, physics-check.mjs 3fbd132d, contact-probe.mjs 6447492a, shoot.mjs 55963e2e. My scratch copy is `E:/dev/defensive-iq/working/view-mock-astra/.proof-10/rv1_/`. The patch applied there gives index.html 8a042b7d, the same hash as the lead's mirror1.

**What holds.** The patch follows Tin at HEAD 1841a2a0, checked line by line through `git show HEAD:`:
- `size_from` (:110-120), including the second `core_ry` at :120.
- `read` (:140-166), `slide` (:228-231), the gate (oval_gate.gd:27-50), `window_scale`/`window_for` (contact.gd:97-99, 109-110), `clamp_to_reach` (aim_modes.gd:372-375) and the taper floor (batted_ball.gd:562), with the call 8 Q2 rule applied.
- The frame and the late-slide sign are right: `_head_on` puts +u.x toward a right-hander's bat end (index.html:1567-1568).
- No dead TIMING_WINDOW, meet_offset, disc_radius, DISC_SCALE, disc_in or BATTER.contact is left in the patched page.
- On the patched page, play-check, pitch-check and backstop-check pass with 85, 10 and 28. The kept CONTACT total of 58 is correct.

## Blocking findings

**1. Rows O2, O3 (1.5, 0), O7a and O7b fail on the correct patched code.**
- **Rule:** a check proves something only if correct code passes it; plan checklist "its checks CAN fail".
- **Cause:** the plan's fixture aims at `ball - off*R` on a pitch down the middle (plan.md:69). For |off.x| ≥ 1.28, `clamp_to_reach` pins the aim at ±PLATE_HALF. The expected values in lead10_rows.txt came from `read` alone, without the clamp.
- **O7b (1.5, 0.9) misses under Tin's own formula,** clamp or not: td = √((1.5/1.75)² + 0.81) = 1.243. The lead's EV table computed `ev(+1)*cos(asin .9)` without checking td.
- **Consequences:**
  - M8 (Q2's floor only from above, a call 8 rule) has no live row.
  - M6 (no clamp) would *pass* O2. In other words, these rows reward the mutant.
- **Evidence:** `node .proof-10/rv1_/rv1_rows.mjs index.html`:
  - `off(1.74,0) ... aim.x -0.2932 {"contact":true,...,"offx":1.281312,"taper":0.375083}` (the plan expects taper 0.986667)
  - `off(1.76,0) ... {"contact":true,...}` (the plan expects no contact)
  - `off(1.5,0) ... "taper":0.375083` (the plan expects 0.666667)
  - `O7b off(1.5,0.9) ... {"contact":false,...}`
- **What must be true:**
  - Each horizontal row's aim stays inside ±PLATE_HALF (or its expected value includes the clamp).
  - The Q2 row uses a contact with taper > 0 and a pre-floor exit under 55. That region exists: corners of the taper with |off.x| < 1, e.g. off (0.9, 0.85) gives td 0.9935 and taper 0.985. A direct `taper_exit` unit row would also do.

**2. The shoot.mjs `check` spec (`testRules`) still asserts the disc and the old miss reason, and the plan neither runs nor rewrites it.**
- **Rule:** code standard "an old concept left beside its replacement"; plan checklist "every caller ... every grading path".
- **The rows that break:**
  - shoot.mjs:653 `'Off the disc misses'` taps 7 in to the side. The oval now connects there: `7in right dt0 ... "contact":true, "offx":-1.0552, "taper":0.0736` (rv1_probe.mjs).
  - shoot.mjs:669 `'Slow clock'` taps 7 in wide, 11 ms late. It connects with the oval: `"contact":true` for crossings on either side. Its pitch is not pinned, so this holds whenever the crossing height is within ry of the zone. The rows after it (`Slow flight past the plate`, `Hidden in the mitt`) expect no contact.
  - shoot.mjs:641 `'Miss reason'` will fail. The fake contact at :631 has no `timing_miss`, `kit.sim` hands it straight to `finishPitch` (:1102-1106), and the patched line `const reason = c.timing_miss ? timingPhrase(swing.timingMs) : "off target";` (patched index.html:6840) then gives "off target", not "way early".
- **The plan's one-home grep misses these:** `disc_` does not match "Off the disc".
- **This spec is also the existing edge test for the late gate,** through handlePointer: a tap at `LATE_TAP_MS` is ignored and one at `LATE_TAP_MS-1` swings (shoot.mjs:617, 625). By contrast, the plan's late-gate proof only reads `LATE_TAP_MS === 90` back (plan.md:147). That cannot fail if handlePointer stops reading the constant. And `lead10_oracle.py --check` grades only taps that swung, so a +60/+80 tap that stays ignored is never a disagreement.
- **What must be true:** the plan says what each of these rows becomes, and whether `check` runs. The sheet's list ("swing, play, pitch, backstop and home") does not name it, so this is also a question for the orchestrator.

**3. Open choice: what a miss outside the FOUL window should say.**
- **Rule:** "Ambiguity stops you": a choice nobody made.
- **What changed:** today, any |dt| > window miss reads the timing phrase (index.html:6735). E10 replaces that rule outright, so the timing phrase now appears only when the *unslid* read hits. Q4 rules only on misses caused by the slide alone.
- **Effect 1:** a window-only miss whose slid oval sat squarely on the ball now reads "off target". `window x 0.3 dt 0.064 {"contact":false,"hit":true,"tm":false,...,"offx":0,"offy":0}`. These are exactly the O5 rows.
- **Effect 2:** the swing spec's 115 ms-early miss tap (11.7 in toward the middle), which today reads "way early", reads "off target" on some pitches. rv1_miss115.mjs: `crossing x 0.100 ... timing_miss false -> reason off target`, while `crossing x 0.020 ... timing_miss true`.
- **Question for the orchestrator:** does a miss outside the window keep the timing phrase (Q4 adds a case to the old rule) or not (Q4 replaces it)?

## Questions (I did not pick a reading)
- **Q-A:** The sheet says "test a window edge at +/-59 and +/-61 ms, never at 60" (sheet.md:20). Is that today's 60 ms edge taken literally, or "edge ±1 ms" at the new edges: the slide edge at ±52.5 ms for a tap on the ball, and the late gate at +89/+91? The plan's probe has no row near any of these. Only the node rows O4 (52/53) and O5 (62/64) cover edges.
- **Q-B:** The sheet's list of checks omits shoot.mjs `check` (see finding 2).

## Non-blocking: 6 findings

### FOR THE BACKLOG
- Defect, Minor: the M12 "EQUIVALENT by construction" claim (plan.md:101) holds for contact only. The exposed read differs for |dt| > 90 ms, and early taps have no gate. On the mutant, `aim on ball dt -0.12` gives slide -0.674 and offx 4, against -0.5055 and 3 on the patched page. A slide_m row at dt -120 ms would kill it.
- Defect, Minor: plan.md:62 says "perfect 16"; base physics-check prints `contact perfect: 24/24`. The 58 total is right.
- Defect, Minor: the physics-check `batter()` fixture's `contact: 50` (physics-check.mjs:335) is read by nothing once `sheetReach` goes.
- Defect, Minor: E8's `1000 * TL.Contact.WINDOW_FOUL` retypes `Contact.MS_PER_S` (index.html:1465). This predates the change, and the page module has 14 literal 1000s.
- Idea, Minor: no builder is named to print today's probe table beside the new one (sheet.md:91).
- Idea, Minor: the predicted +60/+80 "now swing" counts have no FAIL line (the oracle skips taps that did not swing).

## Coverage
- **Run:** physics-check on base (725, CONTACT 72) and on patched (aborts at the missing zone, as the plan expects); play, pitch and backstop checks on patched (pass); O1-O6 and O11 through resolve; the M12 mutant; the window-miss and 115 ms reason probes.
- **Recomputed from Tin:** O0, O1, O2, O3, O4 (±20, ±52, ±53 ms), O5, O6 and O11.
- **Not run:** Chrome (forbidden); M1-M11 as page mutants (I judged them by reading, plus M12 by run); the oracle over today's jsonl.
- **Mutant kills:** M1, M3, M4, M5, M6, M9, M10 (on O8) and M11 die on FAIL lines. M2 is killed by O2 only once O2 passes on correct code. M7 and M8 wait on finding 1. M13 has no behavioral kill.

## TEST PLAN (v2)
| id | check | P | wrong version caught |
|---|---|---|---|
| T1 | O0 size matches Tin's formula | P1 | M1 |
| T2 | O1 vertical edge ±0.99 / ±1.01 | P1 | M1 |
| T3 | O2 taper edge, with aim inside the plate | P1 | M2 |
| T4 | O4 slide size and sign, 52/53 ms | P1 | M3, M9, M11 |
| T5 | O5 FOUL window 62/64 ms | P1 | M4, M5 |
| T6 | O6 clamp | P1 | M6 |
| T7 | Q2 floor, from above and from below 55 | P1 | M7, M8 |
| T8 | O8 u.x clamp | P2 | M10 |
| T9 | slide_m at dt -120 ms | P3 | M12 |
| T10 | late gate at +89 / +91 ms through handlePointer | P2 | M13; a literal 60 |
| T11 | miss reason for slide misses and window misses | P2 | per the Q3 ruling |
| T12 | `check` spec disc rows rewritten | P2 | — |
| T13 | probe vs oracle, 0 disagreements | P1 | — |
| T14 | sweep beside Tin's rates | P2 | — |

## FOR TASK.MD
- shoot.mjs `testRules` (:576-676) and its `check` spec (:316-321).
- shoot.mjs `kit.sim` (:1102-1106).
- `.proof-10/rv1_/rv1_rows.mjs`, `rv1_probe.mjs`, `rv1_miss115.mjs`.

LESSONS
- A plan's expected values computed from the pure `read` miss any clamp that runs before it. `lead10_rows.txt` O2 lists `(1.76, 0): hit False`, but run through `resolve` on the patched page it prints `"contact":true, "offx":1.281312`. For each row, run the fixture through the whole entry point, not just the formula it targets.
- A grep for retired names (`disc_`, `TIMING_WINDOW`) misses checks that assert the old *behavior* in prose: `'Off the disc misses'` at shoot.mjs:653. Also grep test labels and the fake records tests hand to the changed function. shoot.mjs:631's `contact(...)` lacks the new `timing_miss` field.