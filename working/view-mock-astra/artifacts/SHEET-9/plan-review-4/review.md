**FAIL, on phase-2 detail only. The phase-1 part (Astra's prompt, the H1-H7 harness checks and their probes) passes on its own.** The one blocking finding is phase-2 detail, so under your rule it can move to the phase-2 MUST-PLAN list.
review-record: 1
review-agent: aa7f9f1c75a6d2bbf
review-description: [SHEET-9|plan-review|r4] review plan-9 v4
review-agent-start: 2026-12-14T11:31:33.374Z
review-saved: 2026-12-14T11:36:43.068001Z
review-state: kept
review-input: plan c31893920e2fc3f2b0a711ba0a4a129a9b7dcd7efcd677385d8a05151eb04bcd kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


I checked v4 against review 3's three findings, the sheet, the live `shoot.mjs` (read only), the frozen page and the harness. I re-ran B6 myself on the frozen page and on the M10 page. I did not run `park-shoot.mjs`, `shoot.mjs` or anything else from phase 2.

## State graded
Hashes were the same at the start (03:31:38 PST) and just before the verdict (03:35:49 PST, 2026-12-14). Every live file equals its kept copy.

| File | md5 |
|---|---|
| plan-9.md | 2bfd79b3d78b9886351ae7ca0d06dd7e |
| SHEET-9.md | d781d792c86a703cdad1d68b12889d51 |
| astra-prompt-9-1.md | 0e2266020047e8f8e78b0a31b77f4e77 |
| park-shoot.mjs | 0c0a2efef1081133890416e0c80e5d68 |
| park-preview-build.mjs | 44b596ac40c78554636decc4169bfe81 |
| park-home.js | 0b497daadb04d49cce6273af3a6386d6 |
| lead9_b6.mjs | 8ebdf21ab59b2d0ada4d4324754c41e7 |
| lead9_probes.mjs | 58a8fb6a29731edfe2e134d5110742a4 |
| park-astra/base-index.html | 87d0d60691691daa3b49ba8e3c27aa96 |

The live `shoot.mjs` is 961ad12b and `index.html` is 66c10be2. Files that changed during the review all belong to the other lead: `.proof-7/*`, `build-7/*`, `plan-7.md`, `OVERNIGHT-CALLS.md`.

## Review-3 findings: are they settled?
| # | Verdict |
|---|---|
| 1 | **Settled.** The helpers v4 moves read these members of the hook: THREE, renderer, scene, camera, orbit, LEVELS, FT, selectLevel, home, overlay, PLATE_DEPTH, TL. The live `proof` (shoot.mjs:1353) already has THREE, TL, renderer, scene, camera, LEVELS and orbit. The ones it lacks are exactly v4's list (`home`, `PLATE_DEPTH`, `FT`, `overlay`, `selectLevel`). `geometry()` stays out of the move, so `sky`, `terraces` and `ground` are rightly not added. |
| 2 | **Settled.** The live `grep -n readPixels shoot.mjs` gives :767 (`batterCheck`) and :949 (`rigHelpers`' `lit`). Both render with `proof.camera` (:758, :876), so `grab()`, which renders `P.camera`, fits both. T18 ("exactly one line, inside `grab()`") can fail. |
| 3 | **Settled.** `lead9_b6.mjs` draws no random numbers: a 13 x 13 lattice (:30-31). My re-run matches `probes/lead9_b6.txt` exactly: 28,392 steps, 8,939 non-null, edges 0-8, `differFromRecord` 0, `[PASS] B6`, exit 0. The M10 page in the scratchpad differs from the frozen copy only at :1842 (`t < best.t` changed to `t > best.t`). Compared against the record it gives `differFromRecord` 66, `[FAIL] B6`, exit 1, the same as `probes/lead9_b6-m10.txt`. The "at least 50 non-null on at least 5 edges" floor is kept (:43). |

## Blocking (1)
**1. MUST-PLAN 2 moves `fit` and `homeEffect` into `shoot.mjs`, but no phase-2 check reads them, and B1 measures the same thing a second way.** P1 (it sets how the P1 check B1/T1-T2 is built). PHASE-2. Rules broken: (b), a choice left to the builder; and the code standard's "dead code" and "logic duplicated instead of shared".
- `plan.md:138`: "`parkLib`'s body (`grab`, `hash`, `forEachPart`, `corners`, `boxesIn`, `clearance`) and `setView`, `homeEffect`,"
- `plan.md:139`: "`fit`, `levelsM` as that spec's in-page code (`geometry()` is a phase-1 fit tool and is not moved)." Round 3's text (v3:128) moved only `parkLib`'s body, so this is new in v4.
- `plan.md:188`: "B1 ... measured with `parkLib.boxesIn` in the plate frame". B1 takes faceZ, width and faceCoverage from its own `boxesIn` call, with the width taken from `PARK_JSON`.
- `fit` (park-shoot.mjs:265-281) already computes faceZ, width and faceCoverage, but in the group frame and with `hw` from `BACKSTOP`. B1 cannot call it as written.
- `grep` for `homeEffect|patchSame|cameraClearance` over the plan finds only phase-1 rows. The H checks (`checks()`) are not moved. `patchSame` needs the baseline page (park-shoot.mjs:389), and phase 2 deletes that page (`plan.md:147-148`).
- What must be true: the plan names each phase-2 reader of every moved function. Any function with no reader is not moved. B1's face, width and coverage come from one shared function, with its frame and `halfWidth` source as arguments, not from a second copy of `fit`'s span-merge.

## Non-blocking: 7
FOR THE BACKLOG
- Defect, Major (P2, PHASE-1): the stand-step grep at plan.md:248 is written with markdown's `\|` escapes. Typed exactly as it appears, `grep -nE '(^\|[^0-9])0?\.(34\|81)([^0-9]\|$)'` prints nothing on a file that holds `a=.81;` and `b=0.34`, while the plain-`|` form finds them (my scratch test file `rv4_step.txt`). "0 lines on the stub" is true of both forms, so it proves nothing. Run the plain form.
- Defect, Minor (P2, PHASE-1): the sheet's call 3 says "Reuse the `PARK_JSON` values; never retype them", and the prompt forbids `12.192` and the rest (astra-prompt-9-1.md:52-53). No check greps `park-home.js` for `12.192`, `1.2192`, `7.3152` or `24.384`, and H1/H2 pass a retyped exact value.
- Defect, Minor (P3, PHASE-1): H2's "lowest point within 5 cm of the ground" is coded as `b.min.y <= limit.onGround` (park-shoot.mjs:276), so a part sunk any depth below the ground still counts as padding.
- Defect, Minor (P3, PHASE-1): `run-stub-3.txt` and `probe-*.txt` (03:17-03:18) are older than the round-4 harness edit (03:29:19). The edit was a rename only (`behindFace` to `footEdge`) and its printed text is the same. A 03:30 partial run on the current harness (`numbers.json`: A-youth and look-youth) gave the same lines.
- Idea, Minor (PHASE-2): `lead9_b6.mjs`'s `largest()` (:18-29) is a copy of `TL_PARK.foul_crossing`'s body with one operator flipped. M10 is now shown on a real mutant page, so `largestTDiffers` is redundant.
- Idea, Minor (PHASE-2): once moved, `setView`'s `if (P.home)` and `if (P.overlay)` guards (park-shoot.mjs:198-199) can never be false in `shoot.mjs`.
- Idea, Minor (P2), carried: H4's `meanChange <= 40` is still unshown on a real see-through net (Astra round 1).

## Coverage
- **Ran:** `lead9_b6.mjs` with no arguments, with `--compare` of the record, and with `--page` set to the M10 page plus `--compare` (outputs above); the stand-step grep in both forms.
- **Checked by command:** the members the moved functions read against `proof` (live :1353); every `readPixels` and `render` site in live `shoot.mjs`; the prompt's cited lines in base-index.html (4206, 4215, 4218, 4290-4326, 4355-4378, 4379-4468, 4499-4542); `PARK_JSON`'s `side_wall_h` and `net_h`; the H3 cameras against `geometry.json`; that `.proof-2`'s Chrome exists; `agent_run.py`'s flags; the wall-hold block (HEAD :254, live :266); line endings (0 CR in index.html and base-index.html, so B6's `\n` regex holds).
- **Read on disk:** `run-stub-3.txt`, every `probe-*.txt`, and `numbers.json`. Each probe prints its `[FAIL]` line as plan.md:110-116 says.
- **Not run:** `park-shoot.mjs` and `shoot.mjs`, by design.

## TEST PLAN (v4, updated to plan 9 v4)
| id | P | check (one home) | level | wrong version it must catch | status |
|---|---|---|---|---|---|
| T1 | P1 | B1 face = `backstopFt·FT` = `FOUL_WALL[0].y` ±1 cm, each level | integration | M1, M4 | phase 2; one measuring function shared with `fit` (finding 1) |
| T2 | P1 | B1 width = PARK_JSON's edge ±1 cm; faceCoverage ≥ .99 | integration | M6 | phase 2 (finding 1) |
| T3 | P1 | B2 wall event in window; one event at D−(r+clear) ±1e-6; stopped z<D | unit | M2, M3 | phase 2 |
| T4 | P1 | B3 over the net → out_of_play, mode net | unit | M5 | phase 2 |
| T5 | P1 | `park_of` throws; every caller passes `backstopFt`; play-check diff empty | unit+regression | M9 | phase 2 |
| T6 | P1 | B4 clamp cases | unit | M7, M8 | phase 2 |
| T7 | P1 | H5 pixels 0 in A/B; patchSame; phase 2 vs `shots-v8/` | integration | probes h5, same | probes fail as stated |
| T8 | P2 | H3 clearance; H4 plate seen | integration | h3, h4 | probes fail as stated |
| T9 | P2 | H6 perf; phase-2 before/after | integration | h6 | probe fails |
| T10 | P2 | stand step one home (grep with a plain `|`) | static | retyped `.81` | the form as printed cannot fail (backlog) |
| T11 | P1 | B5 strip rest count 0 | unit | M5 | phase 2 |
| T12 | P1 | H1/H2 footprint and face | integration | h1, h2 | probes fail |
| T13 | P2 | B6: lattice 28,392 steps, record/compare 0 differ, ≥50 non-null on ≥5 edges | unit | M10 (66 differ, `[FAIL]`, exit 1) | **re-measured, matches** |
| T14 | P2 | play-check reads 25/60/60/60 by label | unit | wrong row | phase 2 |
| T15 | P1 | `shoot.mjs physics follow swing strategy` PASS | e2e | - | phase 2 |
| T16 | P3 | B4 tie → front point | unit | side point | in plan |
| T17 | P2 | H8 and the sheet's shots opened | by eye | - | phase 1 round 1 |
| T18 | P2 | one `readPixels` line in `shoot.mjs`, inside `grab()` | static | `batterCheck` or `lit` keeps its own | in plan (settled) |
| T19 | P2 | `parkPreview` 0 times in `shoot.mjs`; `proof` gains the 5 members | static | a second hook | in plan (settled) |
| T20 | P3 | no `"backstop"` literal in `homeEdits()` | static | retyped kind | passes |
| T21 | P3 | harness limits only in `LIMIT` | static | retyped tolerance | passes |
| T22 | P1 | every function moved into `shoot.mjs` has a named phase-2 reader; B1 and `fit` share one face/width/coverage function | static | `fit`/`homeEffect` moved and unread, or B1 with its own coverage span-merge | new (finding 1) |
| T23 | P2 | `park-home.js` holds none of `12.192`, `1.2192`, `7.3152`, `24.384` | static | retyped PARK_JSON value | new; no check in the plan |

Change log, round 4: T13 rebound to the lattice and re-measured; T18 and T19 settled; T22 and T23 added; T10 notes the escape defect.

FOR TASK.MD: shoot.mjs:1353 (`proof` members), :758 and :876 (`proof.camera` in both readers), :767 and :949 (`readPixels`); park-shoot.mjs:230-282 (`homeEffect`, `fit`) and :389 (patchSame needs the baseline page); the scratchpad's lead9_m10.html (M10 page, diff at :1842).

LESSONS
- A markdown table cell must escape `|` as `\|`, and a grep pattern copied from the raw `.md` then cannot fail. plan.md:248's pattern printed nothing on a file holding `.81`, while the plain form printed 3 lines (`rv4_step.txt` in the scratchpad). A "0 lines on the stub" result cannot tell the two apart. Grade a regex inside a table cell by running it on a file that should hit.
- When a fix round widens a "move X into Y" list, each newly named function needs a named reader in Y. v4 added `fit` and `homeEffect` to the move to settle a hook question, and that created a dead-code or second-copy choice that v3's wording did not have.