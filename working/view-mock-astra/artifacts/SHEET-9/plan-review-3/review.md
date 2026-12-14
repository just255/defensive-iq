FAIL
review-record: 1
review-agent: a15b2388e01cf0127
review-description: [SHEET-9|plan-review|r3] review plan v3
review-agent-start: 2026-12-14T11:20:51.674Z
review-saved: 2026-12-14T11:28:03.770791Z
review-state: kept
review-input: plan 4e6b38cd85aa84588b843151b54164618936608b90799cc2fb956a891cc47f0d kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


**review-record: 3.** I graded plan-9.md v3 against SHEET-9, the frozen page `park-astra/base-index.html` and the harness. All five round-2 findings are settled as worded. v3's changes bring three new blocking findings, all in the phase-2 design: the hook the moved helpers read, an incomplete sweep for the shared `grab()`, and B6's random generator.

**State graded.** Hashes were the same at the start and just before the verdict (2026-12-14T11:26Z), and the live files equal the kept copies:

| File | md5 |
|---|---|
| plan-9.md | abaaeb3e |
| SHEET-9.md | d781d792 |
| astra-prompt-9-1.md | 81a4af03 |
| park-shoot.mjs | a2de13b6 |
| park-preview-build.mjs | 44b596ac |
| park-home.js | 0b497daa |
| lead9_probes.mjs | 58a8fb6a |
| lead9_b6.mjs | 02368e4f |
| base-index.html | 87d0d606 |

The live `shoot.mjs` is 961ad12b. I only read it. Every file that changed during the review belongs to the other lead (`.proof-7/`, `build-7/`, `shots/`).

## Round-2 findings: are they settled?

| # | Verdict |
|---|---|
| 1 | **Settled.** Events are stored per step (`out.events = []`, base-index.html:2170). Every place a ball is ended emits an event first (:2196, :2227, :2244, :2254, :2370). So "last event" is well defined, and a correct over-the-net ball ends on `out_of_play`. Under M5, `_boundary_dead` resets `s.out` (:2355-2358), so the ball rests in the strip and its last event is `stopped`: B5 fails. |
| 2 | **Settled.** park-preview-build.mjs:52 reads `indexOf(TL_PARK.BACKSTOP)`. `TL_PARK.BACKSTOP` sits at :1767, inside the same IIFE above the anchor. |
| 3 | **Settled.** plan.md:149 drops `SIDE_WALL_H`. I swept every new member of the Count's park against its readers. SIDE, BACKSTOP and DUGOUT are read by `_foul_wall` and `_top`; NET_H by `_top`; `out_normal` by `foul_wall_bounce` (:2016); `FOUL_WALL` by B1. `FOUL_WALL` replaces the existing `[]`. |
| 4 | **Partly.** v3 names one shared `grab()` (plan.md:127-130). But the design is not fixed against the `shoot.mjs` that phase 2 will edit (findings 1 and 2 below). |
| 5 | **Settled.** The diff of the round-2 and round-3 kept copies shows `LEVEL_KEYS` gone (`views(Object.keys(levels))`), the dead `parkLib.grab()` gone, and `fit(limit)` reading `limit.face`/`limit.onGround`. run-stub-3.txt (03:17:58) and the probes (03:18:14-03:18:59) are newer than the harness edits (03:17:28 / 03:17:33). The PASS/FAIL lines match the plan. |

Round-2 notes I checked in v3:
- **B6:** I re-ran the probe and got the same output: `{"nonNull":594,"edges":[0..8],"largestTDiffers":5}`.
- **B3:** the crossing height is defined (plan.md:181).
- **B4 tie:** `(11.192, D+1)` is an exact tie in doubles at the page's `M_TO_FT` 3.280839895 (front 1, side 1, `===` true).
- **`simulate()` doc comment, frozen-copy :5454, B2's `Vec3.ZERO` spin, T14:** all present.

## Blocking

**1. MUST-PLAN 2 does not say which page hook the helpers moved into `shoot.mjs` read.** P1: B1 cannot run without `home`. Rule (b): a choice left to the builder.
- Every in-page function of the harness reads `window.parkPreview` (park-shoot.mjs:117, `const P = window.parkPreview, ...`; also `setView`, `homeEffect`, `fit`, `levelsM`).
- That object is installed only by `hookEdit` (park-preview-build.mjs:124). plan.md:114 says this hook "is never merged", and plan.md:130 deletes its file in phase 2.
- `shoot.mjs`'s own hook is `window.proof`, built by the server replace in its main block (live :1353). `batterCheck()` reads `proof` (live :758).
- Measured by grep on that member list, `proof` has 0 hits for each of `home`, `sky`, `terraces`, `ground`, `PLATE_DEPTH`, `FT`, `overlay` and `selectLevel`.
- So a `grab()` shared with `batterCheck()` must read `proof`, and B1 needs `home`. The plan leaves open whether phase 2 adds a second hook beside `proof` or which members `proof` gains.
- This was already in v2's wording and I missed it in rounds 1-2. v3's sharing with `batterCheck()` makes it unavoidable.
- What must be true: the plan names the one hook the moved helpers read and the members it gains, with no second hook.

**2. "the one such block in `shoot.mjs`" names one site, but the `shoot.mjs` phase 2 builds on has two.** Rule: "logic duplicated instead of shared". Also: sweep the class.
- plan.md:128-130 replaces only `batterCheck()`'s render-and-read lines.
- The live `shoot.mjs` (961ad12b, the SHEET-7 lead's uncommitted work) has a second one: `lit` inside `rigHelpers()` calls `renderer.render(scene,camera)` and then `gl.readPixels(0,0,w,h,...)` (live :947, :949).
- At HEAD (`git show HEAD:.../shoot.mjs | grep -n readPixels`) the only hit is :756. So the second site is new, and phase 2 runs after SHEET-7 is committed.
- What must be true: the rule covers every render-then-`readPixels` block on phase 2's base, found by a grep re-run on that base (as (f) does for `park_of(`), and each such block calls `grab()`.

**3. B6 prescribes `mulberry32(9)` with no home, while the repo already has that generator.** Rule: "a second implementation of something the repo already has". Also (b).
- plan.md:193 is the line that prescribes it.
- Existing copies:
  - play-check.mjs:61 `function mulberry32(seed)`.
  - The page's `function seededRandom(key)` (base-index.html:5233), the same mulberry32 step seeded from a string.
  - The page's `randomStream(seed)` (:4215).
- `shoot.mjs` has none (grep for `mulberry|0x6d2b79f5|random`: no generator).
- Built as written, B6 adds a third copy, or the builder picks among the existing ones.
- What must be true: the plan names the existing generator B6 draws from and how `shoot.mjs` reaches it. The 594 / 9 / 5 numbers are re-measured on that generator, and the "at least 50 on at least 5 edges" floor is kept.

## Non-blocking: 9

FOR THE BACKLOG
- Defect, Minor: park-shoot.mjs:31's comment says `LIMIT.face` is "H1/H2", but H1 reads only `behindFace` (:337-338).
- Defect, Minor: `LIMIT.behindFace` (:33, "nothing on the field side of z = 0") also bounds `maxAbsX` (:337). Its name and comment cover only one of its two uses.
- Defect, Minor (P2): H2's ground condition (`LIMIT.onGround`, the padding's lowest point within 5 cm of the ground, :32, :276) is in neither plan.md:89 nor Astra's H2 (astra-prompt-9-1.md:83-84). Raised padding would show faceCoverage 0 with no stated reason.
- Defect, Minor (P2): B6's before-edit recording has no named file. M10 cannot be re-run after the edit lands unless the builder decides where to keep it.
- Defect, Minor (P2): B5 does not state the launch height or spin. B2 does (1 m, `Vec3.ZERO`, plan.md:175-176).
- Idea, Minor: the strip's sides are open in the physics (only its front edge is a wall), so a ball entering from the side would be live in the stand. I measured it as unreachable: 0 side entries in 9,800 launches at 13U with sidespin up to ±300 rad/s (`rv_side.mjs`, path below). Stage 2's side walls close it.
- Defect, Minor: plan.md:164 and :202 cite `shoot.mjs:254` (HEAD). In the live file it is :266, the follow spec's "wall hold" block. It should be cited by that block.
- Idea, Minor (P2), carried: H4's `meanChange <= 40` is still unshown on a real alpha net (Astra round 1).
- Idea, Minor, carried: the phase-2 `home` spec should take `shoot.mjs`'s own phone and desktop sizes.

## Coverage
- **Ran:** `lead9_b6.mjs` (same output as on disk), and two probes of my own in `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv9r3/`:
  - `rv_side.mjs`: side entry into the strip.
  - `rv_tie.mjs`, plus `node -e` runs at `M_TO_FT` 3.280839895: B4's tie in doubles.
- **Read on disk:** run-stub-3.txt and every probe-*.txt (each probe prints its `[FAIL]` line as the plan says).
- **Checked by command:** the harness diffs, the `Ball` end paths, the `park.*` member readers, the `proof` hook's members, every readPixels site in `shoot.mjs` (live and at HEAD), and the existing generators.
- **Not run:** `park-shoot.mjs` (its stub output is on disk and newer than the edits). Nothing from phase 2 runs, by design.
- **Deviation:** finding 1 was present in v2 and I missed it in rounds 1-2.

## TEST PLAN (v3, updated to plan 9 v3)

| id | P | check (one home) | level | wrong version it must catch | status |
|---|---|---|---|---|---|
| T1 | P1 | B1 face: the `backstop` child's least z = `backstopFt·FT` = `park.FOUL_WALL[0].y`, within 1 cm, each level | integration | M1, M4 | phase 2 (needs `home` through the hook, finding 1) |
| T2 | P1 | B1 width = PARK_JSON's backstop edge length within 1 cm; faceCoverage ≥ 0.99 | integration | M6 | phase 2 |
| T3 | P1 | B2: wall-event height in `(BACKSTOP.wallH + r, BACKSTOP.netH − r)`; one wall event at D−(BALL_R+BALL_CLEAR) ±1e-6; ends stopped at z < D | unit | M2, M3 | phase 2 |
| T4 | P1 | B3: over the net → `out_of_play`, `out_mode` net, z > D, abs(x) < hw | unit | M5 | phase 2 |
| T5 | P1 | `park_of` throws without a positive `backstopFt`; every caller in (f) passes it; play-check diff empty | unit + regression | M9, NaN wall | phase 2 |
| T6 | P1 | B4's `nearest_in_field`/`in_field` cases at 13U | unit | M7, M8 | phase 2 |
| T7 | P1 | H5 pixels 0 in A/B at 4 levels; patchSame everywhere; phase 2 compares with `shots-v8/` | integration | probes h5, same | probes on disk fail |
| T8 | P2 | H3 clearance ≥ 2 m; H4 plate seen through the net | integration | probes h3, h4 | probes on disk fail |
| T9 | P2 | H6 perf bound; phase-2 before/after | integration | probe h6 | probe on disk fails |
| T10 | P2 | stand step one home (MUST-PLAN 5 grep) | static | a retyped `.81` | 0 hits on stub |
| T11 | P1 | B5: last event ≠ `out_of_play` AND at rest in the strip = 0; beside-strip count printed | unit | M5 | predicate traced as able to fail; phase 2 |
| T12 | P1 | H1/H2 footprint and face | integration | probes h1, h2 | probes on disk fail |
| T13 | P2 | B6: TL `foul_crossing` before = after on 2,000 seeded steps, ≥ 50 non-null on ≥ 5 edges | unit | M10 (5/2000 differ, probe) | phase 2; generator must be the repo's (finding 3) |
| T14 | P2 | play-check reads 25/60/60/60 by label, prints them, throws on a missing label | unit | wrong row matched | phase 2 |
| T15 | P1 | `shoot.mjs physics follow swing strategy` PASS, 0 errors, `file://` | end-to-end | - | phase 2 |
| T16 | P3 | B4 tie `(11.192, D+1)` → front point | unit | side point on a tie | in plan; exact tie verified in doubles |
| T17 | P2 | H8 and the sheet's shots opened and described | by-eye | - | phase 1 round 1 |
| T18 | P2 | after phase 2, `shoot.mjs` holds exactly one render-then-`readPixels` block (`grab()`) | static | `batterCheck()` or `rigHelpers()`'s `lit` keeps its own | phase 2 (finding 2) |
| T19 | P2 | phase-2 helpers read one hook: `parkPreview` occurs 0 times in `shoot.mjs`; the hook holds `home` etc. | static | a second hook injected beside `proof` | phase 2 (finding 1) |
| T20 | P3 | the patch reads the wall kind from its home: no `"backstop"` literal in `homeEdits()` | static | retyped kind | passes on v3 (:52) |
| T21 | P3 | harness limits have one home: no `.01`/`.05` literal in `fit()` | static | retyped tolerance | passes on v3 |

Change log, 2026-12-14 (round 3):
- T3 reads `BACKSTOP.wallH`.
- T11 can now fail.
- T13 is bound to B6/M10.
- T16 is in the plan and verified.
- T18-T21 added.

FOR TASK.MD: base-index.html:2170 (per-step events), :2196/:2227/:2244/:2254/:2370 (every place a ball is ended), :4215 `randomStream`, :5233 `seededRandom`; play-check.mjs:61 `mulberry32`; `shoot.mjs`: the main block's `window.proof` hook, `batterCheck()`, `rigHelpers()`'s `lit`; artifacts/SHEET-9/probes/lead9_b6.mjs.

LESSONS
- A plan that moves a harness into another script must be read for the hook object the moved code reads, not only for duplicated bodies. `parkLib` read `window.parkPreview` (park-shoot.mjs:117) through three rounds, while `shoot.mjs` exposes `window.proof` (live :1353) without `home`/`PLATE_DEPTH`/`selectLevel`. I found it only by asking what `batterCheck()` reads (live :758).
- A "the one such block" claim about a file another lead is editing must be re-grepped on the live file as well as on HEAD. `readPixels` had 1 hit at HEAD (:756) and 2 live (:767, :949, the SHEET-7 lead's `lit`). The phase that builds on it will see the live state.
- Before writing a "test on two candidates" or "tie" finding, check whether a tie case written with decimal literals is exact in doubles. `(11.192, D+1)` at `M_TO_FT` 3.280839895 is exact (`node -e`: front 1, side 1, true). That one command settled it.