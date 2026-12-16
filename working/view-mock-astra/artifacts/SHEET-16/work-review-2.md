PASS. Findings 1a, 1b and 2 are closed. I ran the old and new `physics-check.mjs` on the same 30 mutants. O19 and O20 catch the two versions that used to survive, and every older row gives the same result as before.
review-record: 1
review-agent: a8419e6bd3b78b1c3
review-description: [SHEET-16|work-review|r2] after the fix round
review-agent-start: 2026-12-16T01:53:41.977Z
review-saved: 2026-12-16T01:55:26.261478Z
review-state: none


**Graded state** (17:53 to 17:55 PST, same hashes at start and end):
- index.html `be9ba77f…3863` and shoot.mjs `c8ee0265…6bf`, both unchanged since the first review, so not re-reviewed
- physics-check.mjs `cb3da731…2131`; the reviewer's copy of the old one is `724f4ad1…eb44`, as you gave it
- SHEET-16.md `426cdb89…ff25`
- HEAD is still 5cfe021. The fix wrote only `physics-check.mjs` and `build-16/fix-1-*`, as its fence allows. The other files changed since then are the sheet, the backlog notes and the saved fix report.

## Blocking
None.

## Your questions
1. **The expected values are independent of the code they check.**
   - **O19:** 3.4 deg is typed and follows from the sheet's rule: 9 - 0.8 x (4 + 3). The zone is typed as 0.38 to 0.84 m, which matches the page's Youth level (index.html:5382).
   - **O20:** the formula is written in the check, with its own typed efficiency, grip, ball radius and swing plane. I worked `Spin.of_contact` (index.html:858-890) through for square contact, and it reduces to the same 5/7 x grip x slip / radius.
   - O20 still takes the pitch's speed, fall and incoming spin, and the bat model's exit speed, from the port. None of those contains the swing plane, so they cannot hide the error.
2. **Each row fails on its mutant, and is the only row that does.** The old check passes both mutants.
   - 1a (fixed zone): O19 reads 5.801 deg against 3.4.
   - 1b (spin at 9 deg): O20 reads -746.08 rpm against -510.17.
   - O20 also fails on three mutants of my own: grip changed to 0.45, incoming spin dropped, and the plane's sign flipped in the spin. The old check missed the last two.
3. **Widening `swingAimed` and `resolveOnBall` weakened nothing.** The zone defaults to the old one, only O19 passes another, and `lowInside` is the same pitch O18 built before. On the unchanged page and on all 30 mutants, the older rows' FAIL lines are identical between the two versions.
4. **`fix-1-test-run1.txt` is a complete passing run of this page.**
   - It goes from the first camera table through both clock checks to "Desktop swing" and "Console errors: 0". The exit code is 0 and the error log is empty.
   - It has the same sections as HEAD's complete run, `head-test2.txt`.
   - The builder's transcript shows `shoot.mjs test` launched through `run-capped.ps1`. That loads `index.html` by default, and the run started at 17:52:22, after the page's last change at 17:41:55.
   - One pass says nothing new about the intermittent clock failure, which stays filed as P2.

The six node logs all postdate the final `physics-check.mjs` and show exit code 0. The builder's count also holds: 23 mutants run, 22 killed, and the one survivor cannot matter while contact is always 0.5.

## FOR THE BACKLOG (3)
The page is right in all three. These are wrong versions that `physics-check.mjs` would still pass; I did not run them through the other node checks.
- Idea, Minor: feeding the spin `out.launch_deg` instead of `attack` (index.html:1567) survives. The two are equal on square contact, which is all O20 tests. A row met off-center would catch it.
- Idea, Minor: clamping the aim to TL's fixed zone instead of the swing's own (`clamp_to_reach` in `Contact.resolve`) survives. This is SHEET-10's rule, older than this job. O19 aims inside both zones.
- Idea, Minor: using TL's zone bottom with the swing's own top in `zone_y` survives, because O19's ball sits exactly at the zone's top. A second Youth ball, low in the zone, would catch it.

## Coverage
| Id | Result |
|---|---|
| T1-T5 (P1, older tilt rows) | pass, re-run, unchanged by the fix |
| T6 P1, plane uses the swing's own zone | pass (O19) |
| T7 P1, spin uses the pitch's plane | pass (O20) |
| T8 P2, `shoot.mjs oval` | not re-run; page and script are byte-identical to the first review |
| T9 P2, `shoot.mjs test` | pass, from the log |

- **Not run:** Chrome and Godot, as instructed. I re-ran only `physics-check.mjs`; the other five node checks I read from their logs.
- **Exit criteria:** E1, E2, E4 and E7 are met. E3 is met for the changed lines. E5 does not apply, since no mechanical pass was named. E6 I did not grade separately; it was outside this scope.
- Path probes: n/a - the fix adds no path input

## TEST PLAN
Same rows and ids as the first verdict. T6 is now O19, T7 is now O20, and T9's log is `build-16/fix-1-test-run1.txt`.

## FOR TASK.MD
There is still no task.md. The only source I used beyond the sheet and the files you named is the builder's transcript, `agent-a446f06822f94bc7c.jsonl`.

My comparison script and its output are `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv16r2/run2.mjs` and `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv16r2/out.txt`.

## LESSONS
- To show that a shared test helper's change weakened no older row, run the old and new checker on the same mutants and compare their FAIL lines without the new rows. 30 mutants took one capped node call (`rv16r2/out.txt`: "older rows same: true" on every line).
- A row placed where two quantities are equal cannot tell them apart. O20 uses square contact, where launch angle equals swing plane, so "spin fed launch_deg" survived. O19's ball sits at the zone's top, so a wrong zone bottom survived.