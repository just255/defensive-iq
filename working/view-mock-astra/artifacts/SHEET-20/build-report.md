DONE

### What changed

- `index.html` now gives an outfielder a throw-in option when there is no play for an out. The selector shares the existing margin test, and both kinds of throw use the same plan and decision record. [index.html](/E:/dev/defensive-iq/working/view-mock-astra/index.html:2941)
- `play-check.mjs` adds T1–T7 and saves the 28-ball baseline. The play check went from 94 to 110 passing assertions. [play-check.mjs](/E:/dev/defensive-iq/working/view-mock-astra/play-check.mjs:413)
- `NOTES-tests.md` adds one line on capturing the decision and checking for a throw still in flight. `build-20/` holds the baseline, logs, and scratch pages. [NOTES-tests.md](/E:/dev/defensive-iq/working/view-mock-astra/NOTES-tests.md:103)

### Row results

| Row | Measured result |
|---|---|
| T1 | MLB and HS 99.5 / 24 / 32 were doubles. RF held and threw, and 3B finished with the ball. MLB 99.5 / 30 / 32 was a triple, with RF throwing to C. |
| T2 | First late → base 3. Both in time → base 2. Exactly 0.2 s → base 2. At 0.199999 s → base 3. None in time → base 4. Standing → base 2 at −0.1 s. Empty → HOLD. |
| T3 | Youth 60 / 30 / −40 was a single. The batter stood on first when LF chose to throw to 2B. |
| T4 | Youth 30 / −2 / −44 was a single. 3B held with zero throws. |
| T5 | All 28 rulings, primary fielders, out words, and ball times matched the baseline, including all 14 out events. |
| T6 | At 5.525 s, RF recorded a throw to base 3 for the batter with a +0.868743 s margin. |
| T7 | All 28 level balls and all 240 grid balls ended with no throw in flight. The longest took 632 and 1,273 steps respectively, below the 3,600-step guard. |

### Wrong versions

- Removed throw-in → T1 failed on all three balls, each an inside-the-park home run. [Log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/wrong-no-throw-in.txt:128)
- Strict `>` → T2 rejected exactly 0.2 s and chose base 3. [Log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/wrong-strict-margin.txt:123)
- First base when all were late → T2 chose base 2 instead of base 4. [Log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/wrong-first-if-late.txt:125)
- Skipped the standing runner → T3 failed with zero throws. [Log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/wrong-skip-standing.txt:132)
- Removed the outfielder gate → T4 hit the 30.0 s guard after 26 throws. T7 also failed. [Log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/wrong-no-outfielder-gate.txt:133)

### Sweep

Outcome percentages are ordered **inside-the-park HR / 3B / 2B / 1B / out**.

| Sample | Balls | SHEET-19 | Finished | Mean play, s |
|---|---:|---|---|---:|
| Owner-like MLB swing | 300 | 22.0 / 5.3 / 67.0 / 3.0 / 2.7 | 0 / 0 / 94.3 / 3.0 / 2.7 | 8.8 → 9.3 |
| Youth | 1,158 | 0 / 0 / 0 / 15.3 / 84.7 | 0 / 0 / 0 / 15.3 / 84.7 | 2.4 → 2.5 |
| 13U | 1,140 | 0 / 0 / 0.2 / 22.0 / 77.8 | 0 / 0 / 0.2 / 22.0 / 77.8 | 3.1 → 3.3 |
| HS | 1,120 | 0.1 / 0.1 / 2.7 / 28.4 / 68.8 | 0 / 0 / 2.9 / 28.3 / 68.8 | 3.5 → 4.1 |
| MLB | 1,124 | 2.2 / 0.1 / 7.4 / 25.8 / 64.5 | 0 / 1.8 / 8.0 / 25.7 / 64.5 | 4.1 → 4.5 |

The finished sweep matched the prototype summary. The audit found zero inside-the-park home runs and zero hits that also recorded an out. [Sweep](/E:/dev/defensive-iq/working/view-mock-astra/build-20/sweep.txt) · [Audit](/E:/dev/defensive-iq/working/view-mock-astra/build-20/sweep-audit.txt)

### Runs and omissions

All six Node checks ran before and after. Five passed both times. `pitcher-check` reported the same permission failures, `K-LI-TABLE` and `K-LI-READ`, when reading the leverage data. Browser specs `hit`, `follow`, `test`, and `check` were reserved for the orchestrator. [Pitcher log](/E:/dev/defensive-iq/working/view-mock-astra/build-20/after-pitcher-check.txt:20)