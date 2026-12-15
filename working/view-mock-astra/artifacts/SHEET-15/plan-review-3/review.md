PASS
review-record: 1
review-agent: afd56eb245ab7128b
review-description: [SHEET-15|plan-review|r3] review plan v3
review-agent-start: 2026-12-15T08:13:50.179Z
review-saved: 2026-12-15T08:17:46.734889Z
review-state: kept
review-input: plan ccf30abd9bd4998f392400ce17d911e9188c0283226a6ec70d31bcca266af693 kept/plan.md
review-input: sheet e1686b2611dcd11c2cc9e79e705b6a1ff9314605d6c9cee0c3193b084781a618 kept/sheet.md


I checked everything in the four scope points. v3 changes only the `bat_angle` group's row names, messages and comments, plus three plan paragraphs. Every ported row name now says what holds in the Count, the rehearsal is tied to `build-15/proto/` by hashes taken before the run, and every mutant fails on its own row.

**State graded** (08:07Z to 08:16Z, re-hashed before the verdict, nothing changed):
- Kept plan `ccf30abd`, kept sheet `e1686b26`.
- `build-15/lead15_group.js` `7e586438`.
- `proto/`: physics-check `aa415fb3`, index `b8b378cb`, stats-check `ff98d78c`, shoot `5a1c1c26`.
- J's four tracked files are at base (`f5ef53f4`, `1d423be8`, `12e61932`, `e216320c`) and `git diff --stat HEAD` on them is empty.
- What v3 changed: I diffed my round-2 scratch apply (`.../scratchpad/rv2_apply/physics-check.mjs`, sha `7f65930d` = v2's proto) against v3's proto. The changes are 7 hunks, all in the group. `diff build-15/plan-v2.md` against the kept plan shows exactly what the plan's v3 paragraph lists.

## Blocking findings
None.

## The scope points

**1. Blocking 1 is fixed.**
- `lead15_group.js:85` now reads "a ball timed to the edge of the spray's width is on the foul line", with a comment at :83-84 giving the reason (`in_fan`'s `<=`).
- I re-read all 12 ported Tin row names (:44, 47, 48, 59, 60, 65, 70, 72, 76, 77, 80, 85) against R2 (sheet.md:38) and the Proof (sheet.md:64). None calls a ball foul at 50 ms, and none names a tier.
- The :70 row "pulls it past 15 deg toward left field" uses right-handed `bat_angle`. Negative is left field, which matches the sign comment at :121 and `SPRAY_ROWS`.
- Tin's source at HEAD 148e8f15 confirms both cites: swinging.gd:280-286 (Tin's tier meaning) and cases.gd:501.
- The group sits verbatim at `proto/physics-check.mjs:500-630` (extracted range diffed against `lead15_group.js`: no difference).
- `diff -u` from J's physics-check to the proto matches the stored `proto/physics-check.diff` byte for byte (headers excluded).

**2. The notes taken:**
- **Row messages:** the ms values are computed (`SPRAY_STEP_S`, `pullS`, `clampS`, `earlyS` times `MS_PER_S`). The r3 outputs print "10 ms", "80 ms" and "20 ms", so no float noise shows.
- **Pull sign:** it is typed as `[[RIGHT, -1.0], [LEFT, 1.0]]` (:124). `grep "RIGHT, -1\|LEFT, 1"` finds no other copy.
- **Tolerance comment:** the cited `r2all-M1.txt:65-66` and `r2all-M4.txt:66-67` exist and show the 1.087e-4 term (note 2 below).
- **`shoot.mjs:671`:** at base it is `return proof.swingAt(...)`, as plan §3 now says.
- **L's resolve value:** +18.00011, which matches M1's L of 10.000108 plus the 8 deg the mutant removes.
- **`in_fan` cites:** `index.html:2006` (base) and `proto/index.html:2048` both print the `in_fan` `<=` line.

**3. The rehearsal holds up.**
- `r3-rehearsal-hashes.txt` was written at 00:12:54.589, and `r3-physics.txt` at 00:12:54.997 (local time, -0800). So the hashes came first.
- The two rehearsal copies hash equal to `proto/physics-check.mjs` and `proto/stats-check.mjs`, and `protostats/index.html` equals `proto/index.html`. The copies themselves are deleted again, but the hashes tie them.
- **Clean runs:** physics rc 0 with `PHYSICS: PASS 725/725` and `contact bat_angle: 28/28 passed`. Stats rc 0 with `STATS: PASS 143`, 143 `[PASS]`, 0 FAIL.
- **Mutant runs:** M1-M6 each rc 1. All `.err` files are empty (0 bytes total). Every watch file ends `0 recaps`.
- **Mutant pages:** each `protomut/*/index.html` differs from `proto/index.html` by exactly the one line its list row names.
- **Own-row FAIL lines** (each list string matched with `grep -cF`):

| mutant | own-row FAIL lines | total FAIL lines | contact (122 minus FAILs) |
|---|---|---|---|
| M1 | 1 | 16 | 106 |
| M2 | 1 | 7 | 115 |
| M3 | 1 | 1 | 121 |
| M4 | 1 | 17 | 105 |
| M5 | 1 | 7 | 115 |
| M6 | 2 | 2 | 120 |

These counts equal plan §4's table.

**4. Code standard, changed text only:**
- No logic is duplicated and nothing is left dead.
- The new locals `pullS` (Tin's `at := -0.020`, cases.gd:516) and `clampS` are each a single use of a test literal, not a value that has a home elsewhere.
- groupSpray's `-0.020` at `proto/physics-check.mjs:485` predates this job and v3 did not touch it.

## Non-blocking findings: 3

### FOR THE BACKLOG
- Defect, Minor, P3: one row name still types its expected value. `lead15_group.js:59` "the spray's width (WINDOW_CONTACT) is 50 ms" has `50` in the name and again as the check's literal `50.0`. That contradicts plan v3's "row messages compute their ms from the values". It is unchanged since v2.
- Idea, Minor, P3: the tolerance comment (`lead15_group.js:20-22`) cites values printed only by mutant runs (M1: -9.99989 / 10.000108; M4: 18.000108 / -17.99989), and it does not say they are mutant runs. No kept file prints the clean values -17.99989 / +18.00011.
- Defect, Minor, P3: the group comment (`lead15_group.js:31`) quotes cases.gd:501 as "ball tiered FOUL at 50 ms is on the line". Tin's text is "a ball tiered FOUL at 50 ms is exactly on the line, not inside it". It is a shortened quote inside quotation marks, unchanged since v2.

## Coverage
- **Rows:** 16. Re-graded this round: T5, T7, T8, T14, T15, T16 and the T1-T4 mutant kills. All passed.
- **Unchanged since round 2, carried forward:** T6 for the checks other than physics and stats, T9, T11, T12, T13 (index, stats and shoot have the same hashes as round 2).
- **Not run:** T10 (grading the moved shots belongs to the build).
- **Deviation:** for T16 I ran no Python patch apply (my prompt allowed only reading, sha256sum, diff, grep and git show). The group-verbatim check, the stored-diff match, and `lead15_patch_physics.py:9,36` reading `lead15_group.js` stand in for it.
- No node or Chrome runs.

## TEST PLAN (v4)
| id | P | check | wrong version it catches | status after v3 |
|---|---|---|---|---|
| T1 | P1 | 4 worked rows R/L × early/late equal `lead15_rows.py` to 1e-4 | mirror missing (M5) | pass (r3-M5 own row, 115/122) |
| T2 | P1 | timing slope 9 deg at 10 ms | wrong spray width (M1) | pass (r3-M1) |
| T3 | P1 | location 22 deg at the plate edge | old 20 (M2) | pass (r3-M2) |
| T4 | P1 | clamp ±75 | no clamp (M3) | pass (r3-M3) |
| T5 | P1 | sign rows; tier rows renamed to width (R2) | late pulls (M4); "tier" label | pass (r3-M4) |
| T6 | P1 | every node check passes after, counts beside base | a missed pin | pass (r3 physics 725 + 122, stats 143; others r2all, page unchanged) |
| T7 | P1 | sweep: mid-plate fair to exactly ±50 ms, both hands | width or slope off | pass (fair-window rows in r3-physics; r2all-sweep, page unchanged) |
| T8 | P2 | `resolve` spray -18/+18 deg at 20 ms early, pull sign typed | `out.dt_ms` passed (M6) | pass (r3-M6, 2 own rows) |
| T9 | P2 | swing TAPS 2/2, late tap foul with spray logged | late tap fair | pass (shoot unchanged) |
| T10 | P3 | moved shots kept with what is seen, noise restored | noisy shot kept | not run (build) |
| T11 | P2 | grep: 0 old constants, 2 `NORMAL_SPEED` readers | old path left | pass (index unchanged) |
| T12 | P2 | `foul_window` value unchanged | `window_for` changes the FOUL tier | pass (index unchanged) |
| T13 | P1 | stats-check S1 ruled-foul input foul on the patched page, ≥5 deg past the line | x 0 input (fair at -27) | pass (r3-stats 143) |
| T14 | P2 | every ported Tin row name true under R2 and the Proof (fair at 50 ms) | "exactly foul" at 50 ms | pass (:85 renamed; 12 names re-read) |
| T15 | P2 | reader search: every `*.mjs` caller of the page's swing and every spray class listed | a check fixture pinned by timing | pass (`shoot.mjs:671` now listed) |
| T16 | P1 | patch scripts applied to base reproduce `proto/` byte for byte; rehearsal copies hashed before the run | a hand edit between rehearsal and build | pass (stored diff = live diff; group verbatim; hashes 0.4 s before the run) |

## FOR TASK.MD
- `build-15/r3-rehearsal-hashes.txt`, `build-15/r3.summary.txt`, `build-15/r3-M1.txt` to `r3-M6.txt`
- `git -C E:/dev/baseball-game-tin show HEAD:tests/physics/cases.gd` :499-502, :516-521

Files: `E:/dev/defensive-iq/working/view-mock-astra/build-15/lead15_group.js`, `E:/dev/defensive-iq/working/view-mock-astra/build-15/proto/physics-check.mjs`, `E:/dev/defensive-iq/working/view-mock-astra/artifacts/SHEET-15/plan-review-3/kept/plan.md`

LESSONS
- The lead's stored `proto/*.diff` files do not share one format. Round 2 recorded `shoot.diff` as a normal diff, but `physics-check.diff` is unified with timestamped headers. A plain `diff ... | cmp` against it printed "differ: char 1, line 1". `diff -u ... | tail -n +3` compared with `tail -n +3` of the stored file printed BODY-SAME. Check a stored diff's format (`head -3`) before comparing.
- Round 2's scratch apply copies (`scratchpad/rv2_apply/`, `physics-check.mjs` sha `7f65930d` = v2's proto) were the only exact v2 baseline for the group, because the lead keeps no v2 copy of `lead15_group.js`. One `diff` against them showed all of v3's code changes in one call.