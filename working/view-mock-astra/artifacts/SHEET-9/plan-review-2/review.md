FAIL
review-record: 1
review-agent: acfaad0661bf7a11b
review-description: [SHEET-9|plan-review|r2] review plan v2
review-agent-start: 2026-12-14T11:08:54.364Z
review-saved: 2026-12-14T11:16:50.402935Z
review-state: kept
review-input: plan decd3e96849666ea250d57bd987f39afe1f3de8368ecbe3da2ddca182d12c157 kept/plan.md
review-input: sheet 0a7a9b7331fc292c4279143be4f72a6c4b155797e1cc99f583a97d266a3984ef kept/sheet.md


**review-record: 2.** Plan 9 v2 against the SHEET-9 sheet, the frozen page `park-astra/base-index.html` and the harness. Seven of the eight round-1 findings are settled. Finding 5 is settled for what it named, but its class has one more member, which I missed in round 1. v2 also brings in one check that cannot fail, one retyped value in the merge patch, one duplicate in the phase-2 harness move, and harness hits.

**State graded** (hashes unchanged from start to verdict, 2026-12-14T11:15Z; live files equal the kept copies):

| File | md5 |
|---|---|
| plan-9.md | 0de212fa |
| SHEET-9.md | d781d792 |
| astra-prompt-9-1.md | 81a4af03 |
| park-shoot.mjs | d9145030 |
| park-preview-build.mjs | 46ae5a67 |
| park-home.js | 0b497daa |
| lead9_probes.mjs | 58a8fb6a |
| park-astra/base-index.html | 87d0d606 |

The live `shoot.mjs` changed during the review (now c391c26e); it was only read.

## Round-1 findings: are they settled?

| # | Verdict |
|---|---|
| 1 | **Settled.** `park_of` throws without a positive `backstopFt`. The callers are listed in (f), and play-check's table must not move. I grepped `park_of`/`wallFt` across `*.mjs`/`*.js`: physics-check.mjs has no caller. |
| 2 | **Settled in design**: the strip equals the stand width (H1), and the clamp in (d) has both candidates (B4). But B5, its sweep, cannot fail (finding 1 below). |
| 3 | **Settled.** The tolerance references `Bat.BALL_R + Surface.BALL_CLEAR` at 1e-6. The window is open and strictly between the two heights. `over_top` uses `>=` (index 1258), so M3 puts no wall event in the window. |
| 4 | **Settled.** B1 measures the `backstop` child in the plate frame. M1, M4 and M6 trace to B1 failures. |
| 5 | **Partly.** `out_normal` and `foul_crossing` are shared; `behind`, `DUGOUT_*` and `STANDS_AISLE_D` are dropped. `SIDE_WALL_H` remains (finding 3 below). |
| 6 | **Settled.** `crowd`, `lampGlow`/`lampFlare` and `mesh` are in the kit. patchSame passed 27 of 27 (run-stub-2.txt), and probe-same fails it. The crowd-row and flare bodies each occur once in the preview. |
| 7 | **Settled** as a stated limit (Lead call 3). |
| 8 | **Settled** for the five named hits. New hits are in finding 5 below. |

## Blocking

**1. B5 cannot fail as worded.** P1: it is the sweep the plan uses to settle round-1 finding 2.
- plan.md:167 counts "balls that end NOT done with their rest point inside the strip".
- `Ball.fly` steps `while (!cur.done)` (base-index.html:2190), and a timeout also sets `cur.done = true` (:2194-2196). With `until` null, every final state is done, so the count is always 0.
- No mutant is shown failing B5.
- Rules broken: "a check in the lead's plan that cannot fail" (c). Two readings of "done" also leave a choice to the builder (b).
- What must be true: B5's predicate is an observable that holds for a live ball at rest in the strip, for example "last event is not `out_of_play`". One mutant, such as M5, is named as failing it.

**2. The merged page retypes the wall kind `"backstop"`.**
- park-preview-build.mjs:52 builds `BACKSTOP` with `PARK_JSON.foul_wall_kind.indexOf("backstop")`.
- That value already has a home at `TL_PARK.BACKSTOP` (base-index.html:1767), which sits above the anchor. Phase 2 also makes `WALL_KIND.BACKSTOP` its home (plan.md:121).
- plan.md:100-101 applies `homeEdits()` unchanged, so the literal ends up beside its home.
- Rule broken: "a value typed in where it already has a home".
- What must be true: the patch reads the kind from its home.

**3. `SIDE_WALL_H` in the Count's park has no reader.** (I missed this in round 1's sweep.)
- plan.md:131 adds `SIDE_WALL_H: BACKSTOP.wallH`.
- `Ball._top` reads `park.SIDE_WALL_H` only when `kind === park.SIDE` (base-index.html:2336-2337). The Count's only kind is BACKSTOP.
- This is the same reasoning plan.md:133-135 uses to drop `behind`, `DUGOUT_*` and `STANDS_AISLE_D`. Only B2's window and M3 would read it, and both can read `BACKSTOP.wallH`.
- Rule broken: "Nothing left behind: … unused parameters and constants".
- What must be true: the member is dropped, or its play-time reader is named.

**4. The phase-2 move into `shoot.mjs` makes a second render-and-read block.**
- plan.md:114-115 moves `parkLib`'s body into `shoot.mjs` as "that spec's one in-page helper set".
- `parkLib.grab()` (park-shoot.mjs:121-124: `renderer.render`, then `readPixels` of the drawing buffer) is the same sequence as `shoot.mjs`'s `batterCheck()` (live lines 764-767 at md5 c391c26e; the file is being edited, so cite the function).
- Rule broken: "logic duplicated instead of shared, or a second implementation of something the repo already has".
- What must be true: the plan names one shared helper that both use.

**5. Code-standard hits in the harness.**
- park-shoot.mjs:277: `Math.abs(b.min.z) <= .01` retypes `LIMIT.face` (:32, "the backstop's field face"). New in v2.
- park-shoot.mjs:25: `LEVEL_KEYS` retypes the level keys, which are held by `BACKSTOP_FT` (park-preview-build.mjs:20, a module already imported) and by the page's `LEVELS`. This was there in round 1; I missed it.
- park-shoot.mjs:258: `parkLib.grab()`'s render is never used. `setView` re-renders at :395 before the screenshot. This is dead code (round 1's :175; also missed).
- What must be true: each value has one home, and the dead render is removed.

## Non-blocking: 9

FOR THE BACKLOG
- Defect, Minor (P2): MUST-PLAN 3 (b) moves `TL_PARK.out_normal` and `foul_crossing` into `ParkGeom`, but no check reaches TL's 9-edge wall. physics-check.mjs and play-check.mjs have 0 hits for `foul_crossing`/`out_normal`. The first-crossing (least t) rule runs with one edge only, against "For any first/nearest rule, test with TWO candidates".
- Defect, Minor (P2): play-check's `backstopFt` regex reader has no check. Its table diff stays empty for any value, because no ball goes behind home, so a wrong read cannot be seen.
- Defect, Minor (P2): B3 does not say how the "crossing height" is measured. No event is emitted for `OUT_NET`.
- Defect, Minor (P3): `simulate()`'s doc comment (base-index.html:4020, `field = {baseFt, wallFt, fenceH, tlSpots}`) goes stale once `backstopFt` is required.
- Defect, Minor (P3): B4's tie rule ("front point on a tie") has no case.
- Defect, Minor: plan (f) cites the live `index.html:5580`, while every other anchor is in the frozen copy (there: 5454).
- Defect, Minor: B2's `spin0` is not defined anywhere in the plan.
- Idea, Minor: the phase-2 `home` spec should take `shoot.mjs`'s own phone/desktop sizes. `shoot.mjs` already types `[390,844,2]` twice (its `changeSize` calls); that debt is older than this job.
- Idea, Minor (P2): H4's `meanChange <= 40` has still not been shown on a real alpha net (carried from round 1; the plan defers it to round 1).

## Coverage
- **Checked on disk:** every probe output, and run-stub-2.txt (27 views; the baseline ranges match the plan).
- **Checked by command:** the prompt's cited lines, the play-check citations, PARK_JSON's backstop edge (±12.192 at 16.1544, kind index 4), and that geometry.json v1 equals v2 (True).
- **Re-derived:** B4's expected points. B2's window is reachable at Youth: the asymptotic height is 5.40 m, under `NET_H - r`.
- **Not run:** `park-shoot.mjs` and the probes (I read their outputs instead). Nothing in phase 2 runs, by design.
- **Deviation:** the harness hits in finding 5 (`LEVEL_KEYS`, the :258 render) were present in round 1 and missed there.

## TEST PLAN (v2, updated to plan 9 v2)

| id | P | check (one home) | level | wrong version it must catch | status |
|---|---|---|---|---|---|
| T1 | P1 | B1 face: the `backstop` child's least z = `backstopFt·FT` = `park.FOUL_WALL[0].y`, within 1 cm, each level | integration (in page: needs the drawn group) | M1, M4 | phase 2 |
| T2 | P1 | B1 width = PARK_JSON's backstop edge length within 1 cm; faceCoverage ≥ 0.99 | integration | M6 | phase 2 |
| T3 | P1 | B2: a ball in the window gives one wall event at z = D-(BALL_R+BALL_CLEAR) ±1e-6, ends stopped at z < D; the speed and height are printed | unit (physics) | M2, M3 | phase 2 |
| T4 | P1 | B3: over the net gives `out_of_play`, `out_mode` net, z > D, abs(x) < hw | unit | M5 | phase 2 |
| T5 | P1 | `park_of` throws without a positive `backstopFt`; every caller in plan (f) passes it; the play-check table diff is empty | unit + regression | M9, NaN wall (rv9_nan.mjs) | phase 2 |
| T6 | P1 | B4's five `nearest_in_field`/`in_field` cases at 13U | unit | M7, M8 | phase 2 |
| T7 | P1 | H5: A/B pixels 0 at 4 levels and patchSame in every view; phase 2 compares pixels with `shots-v8/` | integration | probes h5, same | probes on disk fail |
| T8 | P2 | H3 Look camera clearance ≥ 2 m; H4 plate seen through the net | integration | probes h3, h4 | probes on disk fail |
| T9 | P2 | H6 perf bound; phase-2 before/after against it | integration | probe h6 | probe on disk fails |
| T10 | P2 | stand step has one home (the grep in the MUST-PLAN 5 row) | static | a retyped `.81` | 0 hits on the stub |
| T11 | P1 | B5 sweep: balls whose last event is not `out_of_play` and that rest in the strip = 0 | unit | M5 (after finding 1 is fixed) | cannot fail as worded |
| T12 | P1 | H1/H2 phase-1 footprint and face | integration | probes h1, h2 | probes on disk fail |
| T13 | P2 | `ParkGeom.foul_crossing` on TL's wall: a step crossing two edges returns the smaller t; TL_PARK's members delegate | unit | arguments swapped, largest t | missing |
| T14 | P2 | play-check reader returns 25/60/60/60 and throws on a missing label | unit | wrong row matched | missing |
| T15 | P1 | `shoot.mjs physics follow swing strategy` PASS, 0 errors, `file://` | end-to-end (the sheet's Proof) | - | phase 2 |
| T16 | P3 | B4 tie: an equidistant point goes to the front point | unit | side point on a tie | missing |
| T17 | P2 | H8 and the sheet's shots: every PNG opened and described | by-eye | - | phase 1 round 1 |

Change log, 2026-12-14 (round 2):
- T6 is bound to B4's cases.
- T8 drops the orbit (now a stated limit, Lead call 3).
- T11-T17 added.

FOR TASK.MD: base-index.html:2182-2204 (`Ball.fly`'s done loop), :1256-1259 (`over_top`), :2308-2372 (`_foul_wall`, `_top`, `_boundary_dead`); `shoot.mjs` `batterCheck()`; physics-check.mjs (no foul-wall coverage).

LESSONS
- When a finding states a reason ("member X is read only for kind Y"), apply it to every member of the record. Round 1 listed `behind` and `DUGOUT_*`, and v2 copied that list exactly, so `SIDE_WALL_H` (plan.md:131; base-index.html:2336-2337) passed through on my partial sweep.
- A file another lead is editing moves mid-review: `grep -n readPixels shoot.mjs` gave 770, and a later grep gave 767 (md5 c391c26e at 03:14 local). Cite a live-edited file by function name plus hash, not by line number alone.