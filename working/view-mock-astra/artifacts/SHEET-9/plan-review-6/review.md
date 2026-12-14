FAIL
review-record: 1
review-agent: a92f4037b5121f1cf
review-description: [plan-9-p2|plan-review|r6] review phase-2 plan v2
review-agent-start: 2026-12-14T15:32:59.319Z
review-saved: 2026-12-14T15:41:31.336163Z
review-state: kept
review-input: plan 6d86fab00ec4e2a49a10ecf7d4372b8984568749623e5a774bbf803603b19c6c kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


**Verdict.** The four blocking findings from round 5 are settled, and so are 10 of the 11 notes. I re-ran each fix on a scratch copy, and all four hold. One new blocking finding: the lead's finished `tl-blocks.mjs` types the default page a second time. It is a small fix in one file plus one sentence in B2.

**State graded** (start and end of this review; unchanged): plan-9-p2.md 26e46b3e, SHEET-9.md d781d792, sheet-B1/B2/B3 004d63ab / dafe39ca / 1e482270, B1-files tl-blocks 222406a2 / pitch-check 795bfc9c / play-check ed0fe956, index.html 87f67b61, park-home.js f72f699e, shoot.mjs d3d56c9f. HEAD is 86c57f2. `git status` shows only shots/ PNGs, OVERNIGHT-CALLS.md and untracked files.

## Blocking (1)

**1. P2. The lead's `tl-blocks.mjs` types the default page twice, and B2 asks for a third copy.** Rule (code standard): "One source of truth for values... a value that already has a home is referenced, never typed again" (FAIL list: "a value typed in where it already has a home").
- `awk 'NR==10 || NR==26' build-9/B1-files/tl-blocks.mjs` prints:
  - `export function loadTL(ids, page = new URL("index.html", import.meta.url)) {`
  - `export function pageLevels(page = new URL("index.html", import.meta.url)) {`
- `play-check.mjs` relies on both defaults (`loadTL(["tl-physics", "tl-play"])` at :23, `pageLevels()` at :391). If one default changes, play-check reads TL from one page and LEVELS from another, and nothing reports it.
- `sheet-B2.md:16` says "page defaults to the index.html beside it (as `pitch-check.mjs`'s `PAGE`)". That has the builder copy `pitch-check.mjs:14`'s `process.argv[2] ?? new URL("index.html", import.meta.url)` into backstop-check, a fourth copy of the rule.
- The same default was already in v1's `sheet-B1.md:117`. Round 5 did not flag it.
- **What must be true:** "the page the node checks read when none is given" has one home in `tl-blocks.mjs`. `loadTL`, `pageLevels` and backstop-check read it, and pitch-check's `PAGE` can too. The B1 sheet's md5s are then updated for the changed file.

## The 4 round-5 findings and the 11 notes
- **F1 settled.** On review 5's merge with the B1-files:
  - pitch-check prints `PITCH: PASS 10` (rc 0).
  - On M14, P3 and P4 print `[FAIL] ... pageLevels found [pageLevels: LEVELS row youth has no backstopFt]` and the run ends `PITCH: FAIL P3 P4`.
  - play-check prints `backstopFt read from the page: Youth 25, 13U 60, HS 60, MLB 60` and `PLAY: PASS 85`, and the C2 diff is empty.
  - `grep "LEVELS\|label:"` over every `*.mjs` finds no other reader of the LEVELS text.
- **F2 settled as far as reading can take it.** Nothing in the main loop runs before the first spec (`shoot.mjs:1700-1717`). With `home` first, H-v8's `presetShot` is the first navigation in a fresh Chrome, as in `det/r1`. No shoot.mjs reads a pixel reference other than H-v8 (`grep shots-v` finds 0 hits).
- **F3 settled.** `Launch.launch_velocity` is at `index.html:1282-1287`, and `TL` exports `Launch`, `Units` and `Air` (:1524). I re-ran the lead's probe on review 5's merge and got every number in plan :194-198 exactly (K1 22 / 34.5 mph, K2 30 / 38.5 mph, K4 232/237/0/0 and 90/201/0/76). With the mph launch, every node mutant I re-ran still fails its named row:
  - M2: K1 null.
  - M3: K1 null.
  - M5: K2 ends `stopped` at z 17.21 / 26.29; K4 finds 95 / 77 balls at rest in the strip and 0 net outs.
- **F4 settled.** `grep -c tlSpots tl-blocks.mjs` prints 0.
- **Notes settled:**
  - backstop-check joins the physics list (B3 item 6), and the filter at :194 passes `PASS`.
  - The browser mutants run before the final suite.
  - Each of the three comment anchors (i)-(iii) occurs exactly once (`rv6_anchors.py`).
  - The park_of header is rewrapped (115 / 111 / 112 characters).
  - T22's grep counts 0 on the base, so it can fail.
  - `kit.stop` is gone, the views are named `home-look-<lv>`, and the sheets use `TL.Units.M_TO_FT`.
  - `pageNumber(page, "FENCE_H")` reads 3 on the merge.
  - The half-width formula in three places is unchanged and deliberate.
- **New text checked:**
  - Step 1's apply from the B1 sheet in scratch gives 87f67b61, 750,194 -> 773,634 characters.
  - After it, the header anchor and `indexOf(TL_PARK.BACKSTOP)` each occur exactly once.
  - K8's cut gives md5 377745f9 for both the page (lines 5167-5591) and park-home.js (lines 4-428). On M13 they differ.
  - The md5s in step 8 match the live files.

## Your call on change 6 (keep park-home.js, add K8)
Change 6 is the right reading, not "an old path left beside its replacement":
- The sheet keeps `park-home.js` as Astra's lasting place to write. Astra "writes into a separate file `park-home.js`" and "never edits `index.html`", and "look problems go back to Astra" (sheet:13-15, 19).
- The page's copy is the self-contained build output the sheet requires.
- K8 makes the two one source plus one pinned copy, and M13 shows K8 can fail.

Two gaps stay (backlog below):
- After L2 there is no merge script and no preview page left for a later Astra round.
- The page's header comment types park-home.js's md5, and no check reads it.

## Non-blocking: 6
FOR THE BACKLOG
- **Defect, Major (P3). Two of B1's new comment lines are over 120 characters, so B1's own length check will fail.** The in_field comment (`sheet-B1.md:80`) is 3 tabs + 118 = 121 characters. The nearest_in_field comment (`:90`) is 3 tabs + 128 = 131. The indent is taken from the base, `index.html:1918` and `:1923`. So `awk 'length > 120'` prints two lines, and the sheet's "the lead measured 115, 116 and 113 for the longest new lines" is false. B1 would have to rewrap the lines itself or STOP.
- **Defect, Minor (P2). B2's K5 and C3 contradict each other.** The plan's K5 input is literally `park_of({baseFt: 90, wallFt: 300, fenceH: 3})` (`plan.md:199`), and B2 says "Rows exactly as the plan's table". But B2's C3 demands that `grep -c "fenceH: 3" backstop-check.mjs` prints 0. K5's input should be named from a `pageLevels` row without its `backstopFt`.
- **Defect, Minor (P3). B1's `CAP_DEPTH: Park.CAP_DEPTH,` anchor occurs twice** (`index.html:1759` and `:1884`). Only "In the `park` object" scopes it, while the sheet's STOP rule counts over the whole file.
- **Defect, Minor (P3). An OVERNIGHT-CALLS line cites the sheet for something it does not say.** It reads "deleted with the rest of the harness, as the sheet asked" (OVERNIGHT-CALLS.md:157), but SHEET-9 says nothing about deleting anything.
- **Idea, Minor. Change 6 leaves no path for a later look round.** L2 deletes the harness and `apply-draw.mjs`, so Astra's later rounds have no preview page and no paste tool. OVERNIGHT-CALLS:156 says only "re-pasting the file".
- **Idea, Minor. Two small duplications in what B2 and the plan dictate:**
  - K7 and K8 cut `parkHome` the same way, but B2 does not say to share one helper.
  - The page header's `md5 f72f699e` restates park-home.js's hash, and no check reads it.

(play-check's typed `baseFt`/`wallFt`/`fenceH` are older debt, still on review 5's list.)

## Coverage
- **Run on scratch copies:**
  - Step 1's apply, the anchor counts, pitch-check on the merge and on M14, play-check and its diff.
  - The probe for K0/K1/K2/K4 on the merge and on M2, M3 and M5.
  - K8 on the merge and on M13.
- **Not run (as instructed):** `shoot.mjs` and Chrome. H-v8, H-B1, H-perf and H-AB were traced by reading only. K3, K5, K6, M7-M10 and M14's K0 were carried from review 5; none of them depends on the launch change.

## TEST PLAN (v6, same ids)
| id | P | check | wrong version | status |
|---|---|---|---|---|
| T1/T2 | P1 | H-B1 | M1, M4, M6 | traced |
| T3 | P1 | K1 (mph) | M2, M3 | pass; both killed (re-run) |
| T4 | P1 | K2 (mph) | M5 | pass; killed (re-run) |
| T5 | P1 | K5 + play-check diff | M9 | diff empty (re-run); K5 carried |
| T6/T16 | P1 | K3 | M7, M8 | carried from review 5 |
| T7 | P1 | H-v8 (home first) + H-AB | M11 | position fix accepted; not run |
| T9 | P2 | H-perf | M12 | traced |
| T10/T23 | P2 | K7 | M13 | regex hits `rise = .34` |
| T11 | P1 | K4 | M5 | pass; M5 rest 95 / 77 |
| T13 | P2 | K6 | M10 | carried |
| T14 | P2 | K0 + printed values | M14 | values print 25 / 60 / 60 / 60 |
| T15 | P1 | full suite | - | not run |
| T22 | P3 | `grep -c "covered +="` | - | 0 on the base; can fail |
| T24 | P2 | one launch formula, no dead field, **one default page** | a second copy | tlSpots pass; **default page FAIL (finding 1)** |
| T25 | P1 | K8 | M13 | pass; M13 makes it differ |
| T26 | P1 | pitch-check on the merge / on M14 | M14 | PASS 10 / FAIL P3 P4 |

FOR TASK.MD
- `OVERNIGHT-CALLS.md:147-160` (the phase-2 section)
- `shoot.mjs:186-197` (the physics spec's script list and filter)

My scratch files are in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv6_/`: `rv6_anchors.py`, `rv6_k8.mjs`, `ap/rv6_apply.mjs`, `ap/step1.html`, `rv6_pitch.txt`, `rv6_play.txt`.

LESSONS
- A sheet that states "the lead measured N for the longest new lines" can skip the replacements written inline in a bullet; it only covered the code blocks. Stripping the backticks and adding the indent the base gives the target line found two lines over 120 (`sheet-B1.md:80` 121, `:90` 131) in one awk call.
- When a lead hands finished files instead of prescribed text, grep each new function's default arguments against the functions next to it. `pageLevels`' default was a copy of `loadTL`'s 16 lines above (`tl-blocks.mjs:10`, `:26`). It came through v1's sheet (`sheet-B1.md:117`) and round 5 unflagged.