DONE

### Files changed

- [index.html](E:/dev/defensive-iq/working/view-mock-astra/index.html) was rebuilt from `build-21/base.html`. Primary outfielders throw to the assigned cutoff at his first reachable receiving step. Carries still take precedence, and the cutoff can relay to a base. Both kinds of throw record their endpoint in `to`.
- [play-check.mjs](E:/dev/defensive-iq/working/view-mock-astra/play-check.mjs) now covers T1–T11. Both F1 fingerprints match the saved hashes with only `to` omitted.
- [NOTES-tests.md](E:/dev/defensive-iq/working/view-mock-astra/NOTES-tests.md) has one updated line documenting when to read the decision and where to find the receiving point.
- [build-21](E:/dev/defensive-iq/working/view-mock-astra/build-21) contains the before and after logs, wrong-version pages and logs, and sweep outputs.

### Rows

| Row | Result |
|---|---|
| T1 | MLB and HS 99.5/24/32 doubled. MLB 99.5/30/32 tripled. Each had one RF → 2B throw with `to_base: -1`. All three were inside-the-park home runs at baseline. |
| T2 | Selected bases 2, 1, 1, 2, 4. The 0.2 s margin qualified and 0.199999 s fell short. |
| T3 | Youth 60/30/−40 singled. LF threw to SS with the batter standing on first. |
| T4 | Youth 30/−2/−44 singled. 3B held, with zero throws and zero cutoffs. |
| T5 | All 28 saved balls and 14 out events matched, as did all 31 Tin League check rows. |
| T6 | MLB 92/12/−20 went LF → SS, 100/12/−5 went CF → SS, and 100/12/5 went CF → 2B. |
| T7 | All 28 level balls and 240 grid balls finished held or dead. The longest took 632 and 1,273 steps respectively, against a 3,600-step limit. |
| T8 | Mean, 3 s, and 15 s reactions gave catches 112.1, 97.7, and 0.0 ft from 2B’s starting spot and 232.7, 220.2, and 145.0 ft from home. Each endpoint matched his position to 0.0000 m. Flight to the preceding sample would have arrived 5.53, 6.07, and 1.87 ms late. |
| T9 | Youth LF → SS doubled with zero outs. MLB RF → 2B → third doubled with one tag out at third. The tag location is 3. The event’s `base` field is 2 because it records the last safe base. |
| T10 | RF held for a single with zero throws and zero errors. The play ended at step 3,199. |
| T11 | Only 2B had role `"cutoff"`. The decision was `throw / -1 / "" / 0`. Holders were RF, none, then 2B. The sampled midpoint matched the throw line to 0.0000 m. The page and stats both said “Double to right field.” |

### Wrong versions

| Wrong version | Failing line |
|---|---|
| Rule removed | T1, all three balls returned `home_run` |
| Strict `>` margin | T2 “exact margin” selected second |
| Default to first | T2 “none in time” selected first |
| Hold with runner standing | T3, LF made zero throws |
| Cutoff for every primary | T4, 3B threw once and SS ended holding |
| Always 2B | T6, both SS cases went to 2B |
| End at release | T7 “LEVELS end before the guard with no throw in the air” |
| Cutoff stays put | T8, mean and 3 s receptions both measured 0.0 ft from his spot |
| Aim at the run target | T8, 3 s and 15 s endpoints missed the receiver by 5.6535 and 34.1664 m |
| Throw to a base first | T9, Youth LF threw to second and got an out |
| Throw when no receiving step exists | T10 raised `Error: no cutoff throw` |

### Sweep and checks

| Measure | Finished | Prototype |
|---|---|---|
| Owner’s swing, 300 balls | 0 inside-the-park HR, 94.3% doubles | Same |
| MLB, 1,124 balls | 0 inside-the-park HR, 1.3% triples, 8.5% doubles, 4.1 s average | Same |
| Geometry grid | 307 cutoff throws, 26.29–149.14 ft, median 56.88 ft | Same |
| 3,000 seeded balls | 490 cutoff throws, zero direct outfield throws, zero unfinished plays | Same |

All five sweep rows, all eight geometry lines, and all 29 prototype result lines matched. The after runs passed physics 725/725, pitch 9, play 120, stats 147, and backstop 28. Pitcher rows `K-LI-TABLE` and `K-LI-READ` hit the documented permission error in both runs.

Chrome, `shoot.mjs`, the server, and browser specs `hit`, `follow`, `test`, and `check` were not run.