FAIL
review-record: 1
review-agent: aecd24ad2be5cf392
review-description: [SHEET-15|plan-review|r2] review plan v2
review-agent-start: 2026-12-15T08:06:55.488Z
review-saved: 2026-12-15T08:12:13.649752Z
review-state: kept
review-input: plan b13166cac0bf86fbc96e064fda3b48c8a9ec13e4b37154e0a6282ba1488048f3 kept/plan.md
review-input: sheet e1686b2611dcd11c2cc9e79e705b6a1ff9314605d6c9cee0c3193b084781a618 kept/sheet.md


**State graded** (08:07Z, hashed again at 08:11Z with no change):
- Kept plan `b13166ca…`, sheet `e1686b26…a618`.
- J's tracked files equal the base: index.html `f5ef53f4`, physics-check.mjs `1d423be8`, shoot.mjs `12e61932`, stats-check.mjs `e216320c`. git HEAD is 34302b6, and these four files have no changes.
- The `build-15/proto/` copies match plan §7.2: index `b8b378cb`, physics-check `7f65930d`, shoot `5a1c1c26`, stats-check `ff98d78c`. All have 0 CR.
- Each diff from a live J file to its proto copy is identical to the stored `proto/*.diff`. shoot.diff is in normal diff format; I compared it with `cmp` and it matched.
- I ran the four patch scripts with J's files as input and scratch files as output (`C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv2_apply/`). All four outputs are byte-identical to `proto/`.

## Blocking findings

**1. Round 1's Finding 2 is only half fixed. A third ported row still says a ball at 50 ms is foul (P2, rule (e) and B173, the same class as round 1's Finding 2).**
- **The row.** `build-15/lead15_group.js:79`, which becomes `proto/physics-check.mjs:578`:
  `out.push(["a ball timed to the edge of the contact window is exactly foul", Math.abs(atEdge - Field.FOUL_LINE_DEG) < 0.5, ...`
- **What Tin means by it.** In Tin the label is about the tier. `swinging.gd:280-284` at HEAD 148e8f15 says the curve reaches the line at `WINDOW_CONTACT`, "which is the moment the count already calls a foul". The plan's own group comment (`lead15_group.js:30-31`) treats this row as the same row as cases.gd's "a ball tiered FOUL at 50 ms is on the line".
- **What the Count has.** The tier stays at 90 ms (R2: "`WINDOW_CONTACT` 0.050 enters the Count only as the spray's width; the Count's tiers stay as SHEET-10 set them"). A ball on the line is fair:
  - `index.html:2048` `in_fan … <= Field.FOUL_LINE_DEG`
  - `stats-check.mjs:203` calls a ball foul only when it is `>`.
- **What the sheet's Proof says.** "Mid-plate must be fair from -50 to +50 ms and foul beyond".
- **The contradiction is inside the group.** `proto/physics-check.mjs:607`, four rows later, says the same input is fair: `fair window: mid-plate … is fair at 50 ms, foul past it`. Plan §4 says the fix renamed every row that said "tier". It missed this one because its wording ("exactly foul") does not contain the word.
- **What must be true.** Every ported Tin row name in `groupBatAngle` states what holds in the Count: at 50 ms the spray reaches the foul line, and the ball there is still fair. No row name may say the ball is foul at 50 ms.
- **Evidence.**
  - `awk 'NR==578||NR==607' build-15/proto/physics-check.mjs` printed both rows.
  - `awk 'NR>=279&&NR<=287'` on `git show HEAD:tests/game/actions/swinging.gd` printed Tin's intent.
  - `awk 'NR==2048' build-15/proto/index.html` printed the Count's `<=`.

## Answers to your five points

**1. Finding 1 is fixed.**
- **The new fixture.** `lead15_patch_stats.py` applies once per edit and reproduces `proto/stats-check.mjs`.
- **The fail on v1's page.** `r2proto-stats.txt:21` shows `[FAIL] … -30 0 0 is in play ruled foul | class in play fair`.
- **The probe lines.**
  - On the patched page (`r2proto-stats3.txt:25`): spray -48.9997, landing bearing -50.236.
  - On the base page (`r2proto-stats4.txt:25`): -67.9997 / -69.107.
  - So the input is foul under both rules, 5.2 deg past the line on the patched page.
  - The fair input changes from 19.2 to 10.8 and stays fair.
- **The pass.** `r2all-stats.txt` ends `STATS: PASS 143`, with 143 `[PASS]` lines and 0 FAIL. The renamed row is at :21.
- **Other references to the old row.** `-30, 0, 0` and the old row name appear nowhere in J outside the records.
- **My own reader search.** I grepped `swingOf(|swingAt(|resolve(|_spray|spray_deg|bearing_of|FOUL_LINE_DEG` over every `*.mjs`. The only other caller of the page's swing is `shoot.mjs:671` (the `check` spec's `at()`), which plan §3 leaves out. Its checks test kind, launch order, the oval and the 61/52 ms rows; none tests spray. §5 already grades `check` as having no spray row, so the conclusion holds, but the stated grep result is wrong (note 1).
- **The other checks.**
  - `play-check`, `backstop-check`, `pitch-check`, `pitcher-check`, `strategy-cases`, `tap-timing-proof` and `leverage-slice` have no `Contact.` or `BattedBall` reference.
  - `contact-probe` reads only `foul_window`, whose value does not change.
  - `follow` (via `hitCase`) and `owner` do not test spray.
  - `shoot.mjs:655` "Two-strike foul" uses a stubbed contact.

**2. Finding 2's two named rows are fixed** (`lead15_group.js:47-56`). Blocking 1 is the third row of the same class.

**3. T8 and M6 are in place.** Both `resolve` rows exist. Each M1-M6 mutant exits rc 1 with an empty `.err`, and the watch files show 0 recaps.
- Each mutant's own row appears in its FAIL lines.
- The pass counts match the plan table: 106, 115, 121, 105, 115 and 120 of 122.
- M6 fails only the two `resolve` rows. That confirms `groupSpray` cannot catch the units bug.
- `r2all.summary.txt` covers physics, stats, pitch, pitcher, backstop and sweep on the patched page. The stats run used `protostats/index.html`, whose sha256 equals `proto/index.html`.

**4. Placement, failure behavior and the base run pass.**
- The Placement table has 5 columns, and the new stats-check row says what it is fixed to (the R batter).
- The failure behavior is stated.
- The base run includes stats-check: `base-hashes.txt` lists it, and `base-stats-check.txt:21` passes.
- The hashes and diffs are as stated above.

**5. Code standard.**
- No duplicated logic: `window_for` is now the one home, and `NORMAL_SPEED` has 2 readers.
- Nothing dead is left: the old constants and the old `_spray` body are gone.
- Nothing fails silently: the `max(0.001)` floor has its reason in a code comment.
- I found only the notes below.

## Non-blocking findings: 6

### FOR THE BACKLOG
- Defect, Minor, P3: plan §3 says the grep `swingOf(|swingAt(|resolve(` finds "only stats-check.mjs". It also finds `shoot.mjs:671` (the `check` spec, which has no spray row, so the conclusion stands).
- Defect, Minor, P3: plan §4 says the `resolve` rows "got -17.99989 / +17.99989". The L value is +18.00011. The location term keeps its sign under the mirror: M1 prints L `10.000108685581628`, and M4 prints R `18.000108685581633`.
- Defect, Minor, P3: the comment above `SPRAY_RESOLVE_TOL` cites "r2phys-clean" for 1.1e-4 deg. `r2phys-clean.txt` holds only pass counts; the value shows only in the mutant outputs.
- Defect, Minor, P3: some row messages type a value whose home is a constant. `timing slope: 10 ms late` and `resolve: 20 ms early` restate `SPRAY_STEP_S`. The `clamp: 80 ms` and `at 20 ms early` messages repeat inline literals. The sign and fair-window rows in the same group compute their ms from the value instead.
- Idea, Minor, P3: the `resolve` row's expected sign reads `Field.batter_side` from the code under test, which goes against the Placement row's "expected values never read from the code under test". The literal sign rows still catch a flipped hand.
- Idea, Minor, P3: stats-check's `x: -1` assumes `BATTER` is R. shoot.mjs works the edge out from `proof.BATTER`. If the batter changed, the stats-check row would fail loudly, not silently.

## Coverage
- **Rows (16).** I ran 15 by reading code, outputs and the scratch patch apply.
  - 14 passed.
  - T14 failed: that is Blocking 1.
  - T10 was not run: grading the shots belongs to the build.
- **Deviations.** I ran no node or Chrome (my prompt's limit). The rehearsal check copies `lead15-physics-proto.mjs` and `lead15-stats-proto.mjs` are deleted, so I tied them to the proto files by their output (the row names and counts), not by hash.

## TEST PLAN (v3)
| id | P | check | wrong version it catches | status after v2 |
|---|---|---|---|---|
| T1 | P1 | 4 worked rows R/L × early/late equal `lead15_rows.py` to 1e-4 | mirror missing (M5) | pass (M5 kills it) |
| T2 | P1 | timing slope 9 deg at 10 ms | wrong spray width (M1) | pass |
| T3 | P1 | location 22 deg at the plate edge | old 20 (M2) | pass |
| T4 | P1 | clamp ±75 | no clamp (M3) | pass |
| T5 | P1 | sign rows; tier rows renamed to width (R2) | late pulls (M4); "tier" label | pass |
| T6 | P1 | every node check passes after, counts beside base | a missed pin | pass (stats 143, r2all) |
| T7 | P1 | sweep: mid-plate fair to exactly ±50 ms, both hands | width or slope off | pass (r2all-sweep) |
| T8 | P2 | `resolve` spray -18/+18 deg at 20 ms early | `out.dt_ms` passed (M6) | pass (new rows, M6 rc 1) |
| T9 | P2 | swing TAPS 2/2, late tap foul with spray logged | late tap fair | pass (rehearsed v1; shoot unchanged) |
| T10 | P3 | moved shots kept with what is seen, noise restored | noisy shot kept | not run (build) |
| T11 | P2 | grep: 0 old constants, 2 `NORMAL_SPEED` readers | old path left | pass |
| T12 | P2 | `foul_window` value unchanged | `window_for` changes the FOUL tier | pass |
| T13 | P1 | stats-check S1 ruled-foul input foul on the patched page, at least 5 deg past the line | x 0 input (fair at -27) | pass (r2proto-stats3, r2all-stats) - NEW |
| T14 | P2 | every ported Tin row name true under R2 and the Proof (fair at 50 ms) | "exactly foul" at 50 ms | FAIL (Blocking 1) - NEW |
| T15 | P2 | reader search: every `*.mjs` caller of the page's swing and every spray class listed | a check fixture pinned by timing | pass with note 1 - NEW |
| T16 | P1 | patch scripts applied to base reproduce `proto/` byte for byte | a hand edit between rehearsal and build | pass (scratch apply) - NEW |

## FOR TASK.MD
- `git -C E:/dev/baseball-game-tin show HEAD:tests/game/actions/swinging.gd` :279-287 (what Tin means by "exactly foul")
- `index.html:2048` (`in_fan`, a ball on the line is fair)
- `build-15/r2proto-stats3.txt:25`, `r2proto-stats4.txt:25`, `r2all-stats.txt:21`
- `build-15/r2all-M1.txt`, `r2all-M4.txt` (the `resolve` rows' real values)

LESSONS
- Fixing a mislabeled ported row by its keyword ("tier") misses a sibling row that carries the same false claim in other words. `lead15_group.js:79` "…is exactly foul" is the same tier claim as cases.gd's "tiered FOUL at 50 ms", and the plan's own comment at :30-31 equates the two. When a finding is about a row's meaning, check every ported row whose source comment says it means the same thing, not only those containing the flagged word.
- A rehearsal that runs a temporary copy of a check (`lead15-stats-proto.mjs`) and then deletes it cannot be tied to the proto file by hash afterward. Only its output (the row names and counts) links them. Plan reviews should ask that such copies be kept, or hashed into the summary.