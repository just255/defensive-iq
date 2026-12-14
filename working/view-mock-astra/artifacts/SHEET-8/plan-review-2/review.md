FAIL
review-record: 1
review-agent: af7d3254489e2fad0
review-description: [SHEET-8|plan-review|r2] re-review pitcher strategy plan v2
review-agent-start: 2026-12-14T13:23:53.502Z
review-saved: 2026-12-14T13:33:43.749992Z
review-state: kept
review-input: plan 64662a2b1de739066ef6728b5225bd1828b8bf5a2acae790d506d2e122d0905e kept/plan.md
review-input: sheet 2627d45fec9ad7f34f91dac036e1e0560ecd6b57c107b434ed442365ee5f1029 kept/sheet.md


I graded the kept plan v2 (64662a2b), the kept sheet (2627d45f, byte-identical to round 1's), `strategy-cases.mjs` (b911fce2), `lead_tl-pitching.js` v2 (4158aed8), `lead_check_cases.mjs`/`.txt` (575c769f / f733be0a), `lead_gaps.py`/`.txt` (4618cfa8 / f34fa091) and `lead_make_cases.py` (cd5cdc1f). `index.html`, `shoot.mjs`, `physics-check.mjs` and `play-check.mjs` are at their round-1 hashes. I hashed everything at 05:24 and again at 05:31 PST, and nothing changed. HEAD is ee2c170, and the only tracked change is `OVERNIGHT-CALLS.md`. I read Tin League only through `git show HEAD:` (1841a2a0). I did not run `shoot.mjs`.

## Round-1 blocking findings
1. **RESOLVED.** B1's write list (`plan.md:164-170`) now names `physics-check.mjs`, `play-check.mjs`, `tl-blocks.mjs`, `pitch-check.mjs`, `strategy-cases.mjs` (append only), `B1-mutants.txt` and `.proof-8/b1/`. That covers every file steps 1-8 touch.
2. **RESOLVED.** `strategy-cases.mjs` holds `SITUATION`, `INTENT`, `histories()` (21 cells), `AIM_RING`, `WEIGHT_CASES` (38 rows), `kindShares`, `DEFAULT_ZONE` and `BALL_R_M`. P8's edges are now built from `BALL_R_M`, not from `call_zone`. `TL_CASES` cites D-T3 at run.gd:4868-4880 (checked); `ZONES_PAST_EDGE` and `ZONES_TOL` are at run.gd:96 and :98. `lead_check_cases.txt` prints `ALL OK`.
3. **RESOLVED.** P6 now uses a recording rng (`plan.md:290`). N10's exact text records `randf, randi, randf`, so P6 fails on it.
4. **RESOLVED as named:** S1 is paired with M9, S11 with M2, S4 with M5 (the x ring >= 0 check catches a negative x ring), and S5 with M5b (EXPAND and WASTE become equal, a step of 0, below the 3-point floor). HEART vs ATTACK now has `POINTS` as its tolerance. The same class of fault comes back in two other pairs: new finding 1.
5. **RESOLVED.** `tl-blocks.mjs` `loadTL(ids, page)` replaces both loaders and is used by all three checks. The class comes back with the seeded uniform: new finding 2.
6. **RESOLVED.** `KIT_INSTALL` is evaluated by `go()` on `/proof/` URLs. Every page function that uses it runs after a `go(testPage…)` (shoot.mjs:135-403, 815). The four `stop`/`step` copies (534-535, 644-645, 681-682, 715-716) and `sim` (586-591) all move into it.
7. **RESOLVED.** `Field.in_zone` has no caller anywhere in the folder. The only other copies are inside other jobs' own pages, `park-*` and `park-astra/*` (line 645 in each). `Field.ZONE_BOTTOM`/`ZONE_TOP` keep a reader at physics-check.mjs:356, so nothing is left dead.
8. **RESOLVED.** `CHOICE_WEIGHT` is now keyed `[PitchFeel.GOOD]` etc. (prototype:54), and `makePitch` uses `TL.Field.RIGHT` (`plan.md:99`).

## New blocking findings
**1. P1. Two mutant/row pairs cannot meet, so neither named row fails on its mutant.**
- **M4 → S6.** M4 (`plan.md:338`) removes the miss from the landing only (`plan.md:102`). S6 averages `Math.hypot(...p.miss)` (`plan.md:259`), and `p.miss` is the stored draw (`:100`, `:105`), which M4 does not touch.
  - I checked this by running `scratchpad/rv8/r2/rv8b_m4.mjs`: plan section 2's `makePitch`, at MLB, 20,000 pitches, on the prototype.
    - `clean S6 tally mean (p.miss) in 10.8881 | landing-aim mean in 10.8881`
    - `M4    S6 tally mean (p.miss) in 10.8881 | landing-aim mean in 0.0000`
  - M4 would die on S5 instead, which is not its named row.
- **M6 → S9.** M6 (`:341`) replaces only `pitch.inZone = inCallZone(pitch, level);` (`:106`). S9 (`:329`) calls `inCallZone` directly on edge points, so M6 cannot change S9's result.
- Broken rules: "every mutant names its row and must die by a `[FAIL]` line on it" (`plan.md:142-143`) and the sheet's "each failing for the right reason".
- Call 4's rule (the landing is the aim plus the miss) and S9's mapping from Count units to metres are left with no named wrong version that their rows catch.
- What must be true: S6 measures what M4 breaks (the landing minus the aim), or M4 is named on a row that reaches it. S9 names a wrong version that goes through `inCallZone` or `zoneOf`.

**2. P2 (code standard). `pitch-check.mjs` is left to rebuild two things that already have a home.**
- **The seeded uniform.** P7 asks for a "seeded mulberry-style uniform" (`plan.md:291`). `mulberry32` already exists at `play-check.mjs:61`. `tl-blocks.mjs` exports only `loadTL` (`:190`), and the plan never says where the uniform comes from. The obvious build is a second copy.
- **The Count zones' half width.** P3 says "B1 reuses that regex" from `lead_check_cases.mjs` (`plan.md:287`). That script's loop types `half_width: 17 * 0.0254 / 2` (`lead_check_cases.mjs:34`). The value already has a home: `ZONE_WIDTH_IN = 17` (index.html:4127), and `TL.Field.PLATE_HALF` (index.html:635), which is loaded in the same context.
- Broken rules: "Shared logic lives in one place", "a value typed in where it already has a home", and "every worker sheet leaves no choice open".

**3. P3 (code standard). The band middles get two homes in the one-home file.**
- `AIM_RING` writes the band middles out (`strategy-cases.mjs:32`, which says "band middles HEART 1/3, SHADOW 1, CHASE 5/3, WASTE 7/3"; values at :36-41).
- B1 step 6 then has `BAND_MIDDLES: [1/3, 1, 5/3, 7/3]` typed again below the marker (`plan.md:200`).
- Broken rule: "a value that already has a home is referenced, never typed again".
- What must be true: one literal for the four middles in `strategy-cases.mjs`, and the other table reads it.

## Non-blocking: 9 findings

## FOR THE BACKLOG
1. **Defect, Major (P2).** B2's check "one definition each of `stop=` / `step=`" (`plan.md:277`) also matches `shoot.mjs:1086` (`step=now-last`). Correct code fails it.
2. **Defect, Minor.** `shoot.mjs:838` still steps inline (`animatePitch(...);cancelAnimationFrame(...)`), so "one home, no fifth copy" (`plan.md:236`) is not quite true.
3. **Defect, Minor.** N1's anchor `if (count.balls > count.strikes) {` appears twice in the prototype (:338 and :348). The plan narrows it only by "situation()'s".
4. **Defect, Minor (P3).** No row checks `FAMILY_OF` for `splitter` or `sweeper`. P1 covers 3 kinds plus D-T3's sinker, cutter and slider.
5. **Defect, Minor.** `loadTL`'s page rule ("next to itself, or `page` resolved from the current directory", with a default of `"index.html"`) is ambiguous when `page` is passed as the default value.
6. **Idea, Minor.** P7's mean oracle is `mean_m`, which is the code under test. Only S6 holds the sheet's literal.
7. **Idea, Minor.** S11's situation oracle is `TL.PitchingPlans.situation`, the code under test. S1 carries the literal table.
8. **Defect, Minor.** "Found in run.gd by grep" could cite run.gd:96 and :98 directly.
9. Carried from round 1: #10 (the page's `BALL_R`), and #6 (R13 reads the kept file; call C4).

## Coverage
- **Run:** each of the 8 round-1 findings, against v2 text and code; the uniqueness count of all 15 mutant old texts on the prototype and the page (all 1, except N1's anchor at 2); the M4 run above; the `keptV7` regex on `index-v7.html` (it parses `TARGET` and `COUNT_MIX`); readers of `Field.in_zone`, `ZONE_*`, `TARGET`, `COUNT_MIX` and the `PITCH_TYPES` fields; R14's regexes against the new block (0 hits); the writers of `game` balls/strikes (only `nextAtBat`); the `outs` resets; and every plan citation, each line printed on its own.
- **Not run:** `shoot.mjs` and the browser rows. I traced the M→S pairs by code path, except M4, which I ran. I did not re-run claim_check.

## TEST PLAN (v2, same ids)
| id | P | check | wrong version |
|---|---|---|---|
| T1 | P1 | situation, 480 inputs + D-T3 (P1/S1) | N1, N2, M9 |
| T2 | P1 | intent per count (P2/S2) | N3, N4 |
| T3 | P1 | aim rings, x >= 0 (P3/S4) | N5, M5 |
| T4 | P1 | kind shares, Youth (P5/S3) | N7, N8, M3, M7 |
| T5 | P1 | draw order (P6) | N10 |
| T6 | P1 | miss mean/axis/ratio/kurtosis (P7); landing = aim + miss (S6) | N6, N6b, M1; **M4 needs a landing-based tally** |
| T7 | P1 | call zone at the edges (P8, S7, S9) | N9, M6 (S7); **S9 needs its own** |
| T8 | P2 | band order per intent (S5) | M5b |
| T9 | P2 | reproducible (S8) | M8 |
| T10 | P2 | physics 725/72/85, check, swing, follow, owner, hit, swing-rig | - |
| T11 | P3 | the table and 3 shots | - |
| T12 | P1 | `game.kinds` through the at-bat and `nextAtBat` (S11) | M2 |
| T13 | P2 | `loadTL` loads the 3 blocks; `Field.in_zone` absent (P0) | a missing block |

## FOR TASK.MD
- `play-check.mjs:61` (`mulberry32`)
- `index.html:4127` (`ZONE_WIDTH_IN`) and `:635` (`PLATE_HALF`)
- `shoot.mjs:838` and `:1086`
- run.gd:96 and :98
- Scratch: `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r2/` (`rv8b_m4.mjs`, `rv8b_cnt.py`)

I write no file, so the tracker task still needs closing with the verdict file you save.

LESSONS
- A row that tallies a value the code stores beside its output cannot see a mutant that changes only the output. S6 averaged `p.miss` while M4 removed the miss from the landing, and the two tallies printed 10.8881 vs 10.8881 (`rv8b_m4.mjs`). Trace each row's tally back to the expression the mutant edits, not only the function it calls.
- A mutant on a stored field cannot reach a row that calls the function directly. M6 edits `pitch.inZone = …`, while S9 calls `inCallZone(...)`. This is the same pairing fault as round 1's S1/M2, in a new place.
- When a fix round extracts one shared helper (`tl-blocks.mjs`), grep the new check's other needs against existing helpers. P7's seeded uniform already lives at `play-check.mjs:61` and was not moved.
- A plan's "one definition of `step=`" grep hit a local variable (`shoot.mjs:1086`, `step=now-last`). Run every count grep the plan prescribes on the current tree.