FAIL
review-record: 1
review-agent: aefff8550e2ad96aa
review-description: [SHEET-8|plan-review|r3] re-review pitcher strategy plan v3
review-agent-start: 2026-12-14T13:35:40.479Z
review-saved: 2026-12-14T13:41:14.840477Z
review-state: kept
review-input: plan 99e2f517da044f9678a417760592acb5df4b3dd35d129fc0735a578cbf6ef40e kept/plan.md
review-input: sheet 2627d45fec9ad7f34f91dac036e1e0560ecd6b57c107b434ed442365ee5f1029 kept/sheet.md


I graded these files: the kept plan v3 (99e2f517), the kept sheet (2627d45f, the same as rounds 1 and 2), `strategy-cases.mjs` (fc1f905e), `lead_make_cases.py` (81f9b699), `lead_tl-pitching.js` (4158aed8) and `lead_check_cases.mjs` (575c769f). `index.html` (b075c4e9), `shoot.mjs` (05882513), `physics-check.mjs` (57bfe877) and `play-check.mjs` (0e424a3f) are at their round-2 hashes. I hashed everything at 05:35 and again at 05:40 PST, and nothing changed. HEAD is ee2c170, and `git status` shows only `OVERNIGHT-CALLS.md` modified among tracked files. I read Tin League only through `git show HEAD:`. I did not run `shoot.mjs`. I re-ran `lead_check_cases.mjs`, and it printed `ALL OK`.

## Round-2 blocking findings
1. **RESOLVED.**
   - **S6 / M4 and M1.** S6 now tallies from the landing (`plan.md:269-271`, `:340`). I ran the plan's full path (`zone_cell` -> `pitchXY` -> `cellOf` -> `zone_point`) on the prototype, 24,000 pitches per level over all 12 counts, with `scratchpad/rv8/r3/rv8c_s6.mjs`:
     - **Clean:** the mean is 12.2960 in for the three college levels and 10.8965 in for MLB (relative error -0.0003). The worst `|landing - aim - miss|` is 5.55e-16 m, so the 1e-9 identity has a wide margin.
     - **M4:** the mean is 0.0000 and the identity's worst is 1.59-1.80 m, so S6 fails.
     - **M1:** MLB is +12.8%, past the 5% tolerance, so S6 fails.
   - **S9 / M10.** A point 1e-6 inside the grown x edge sits at 1 + 0.037/0.2159 - 1e-6 = 1.1714. M10's old rule (`max(|x|,|y|) <= 1`) calls that a ball, so S9 fails on M10. M10's old text is `inCallZone`'s body (`plan.md:84`). `Bat.BALL_R` is 0.037 (index.html:599), which matches `BALL_R_M`.
2. **RESOLVED.**
   - `mulberry32` is at play-check.mjs:60-70 as cited.
   - `checker()`'s `{check, passed: () => passed, failures}` matches play-check.mjs:48-57: `failures` is an array, and the closing lines are at :539-542.
   - P3 now takes `TL.Field.PLATE_HALF` (index.html:635). Its regex finds exactly 4 levels in the page: youth 0.38/0.84, 13u 0.40/0.91, hs 0.45/1.04 and mlb 0.46/1.07.
3. **RESOLVED for the middles.** `BAND_MIDDLES` is one literal (strategy-cases.mjs:36), `AIM_RING` reads `MID.*` (:41-47), and TL_CASES no longer types the middles (`plan.md:207`). However, the fix keys the middles by band name, which brings back the same class of fault as new finding 2.

## New blocking findings
**1. P1. P1's new family check fails on correct code, and the plan does not say how to compare.**
- **The mismatch:**
  - `plan.md:298` says "`family(k)` against `FAMILY_OF` for all 8 kinds".
  - The prototype's `family()` returns the numbers `FASTBALL: 0`, `BREAKING: 1` and `OFFSPEED: 2` (lead_tl-pitching.js:299-301 and :443-447).
  - `FAMILY_OF` holds the strings `"fastball"` / `"breaking"` / `"offspeed"` (strategy-cases.mjs:9-10).
  - The prototype has no table of family names. P2, by contrast, names its mapping (`INTENT_NAMES[...]`).
- **Evidence:** `rv8c_fam.mjs` printed `four-seam family() 0 FAMILY_OF "fastball"` … `kinds 8 equal 0`.
- **Not covered by the dry run:** the lead's dry run never checks `FAMILY_OF`. `grep -n "family\|FAMILY" lead_check_cases.mjs` finds nothing, so its `ALL OK` does not cover this table.
- **Broken rules:** "every worker sheet leaves no choice open"; "a check proves something only if … correct code passes it"; and B1's own STOP "A row fails on the clean page" (`plan.md:223`).
- **What must be true:** the plan names how a family number is compared with the oracle's family name, and that comparison is dry-run on the prototype.

**2. P3 (code standard). v3's keyed tables leave values typed twice in the file meant to be their one home.**
- **The band names.** `BAND_MIDDLES = { heart: …, shadow: …, chase: …, waste: … }` (strategy-cases.mjs:36) already holds the four names in order. B1 step 6 then types `BAND_NAMES: ["heart", "shadow", "chase", "waste"]` again below the marker (`plan.md:207`). Evidence: `Object.keys(BAND_MIDDLES)` gives `heart,shadow,chase,waste`.
- **`FASTBALL_KINDS`.** `FASTBALL_KINDS = ["four-seam"]` (strategy-cases.mjs:11) is described by its own comment (:8) as "the Count's kinds whose family is FASTBALL". That is a derivation from `FAMILY_OF`, which v3 added beside it, and the Count's kinds in `PITCH_LIST`.
- **Broken rules:** "a value that already has a home is referenced, never typed again"; and "A literal whose own comment states a derivation from a named value … encodes that value: derive it, or rule why not." Round 2 failed finding 3 on the same rule.
- **What must be true:** each of these has one literal in `strategy-cases.mjs`, and the other reads it.

**Checked and no problem found:**
- The frame-stop grep prints 5 at base (:534, 644, 681, 715, 838), as the plan says.
- `grep -c "sim="` prints 1 at base (:586).
- `swingRig`'s page is `/proof/?level=hs&seed=rig`, so `kit` is installed when :838 calls `kit.step`.
- `loadTL`'s URL default and its path string both work with `readFileSync`.
- N1's anchor is the first match at :338.

## Non-blocking: 6 findings

## FOR THE BACKLOG
1. **Defect, Major.** The plan says "browser mutants M1-M9" (`plan.md:143-144`), and the lead's run list says "6. M1-M9." (`:371`). M10, S9's only mutant, is in neither, so S9's kill could go unrun.
2. **Defect, Minor.** Two T23 citations are off by two lines: `BAND_NAMES` "(:784)" is really run.gd:782, and `ROUND_TRIP_POINTS` "(:774)" is really :776.
3. **Defect, Minor.** `HERE` (physics-check.mjs:22, play-check.mjs:18) is used only by the loaders that move, so it would be left dead. Step 5 names only the `readFileSync` / `vm` imports. The "one place … is read" comments (physics-check:29-30, play-check:21-23) also go stale.
4. **Defect, Minor.** S6 says "within `MISS_TOL` of", but `MISS_TOL = 0.05` is commented as "within 5%" (strategy-cases.mjs:53-55). The plan does not say whether it is absolute or relative. Either reading passes clean code and kills M1 and M4 (measured above).
5. **Defect, Minor.** P3 does not stop when its LEVELS regex matches anything other than 4 levels. With 0 matches it would silently test only `DEFAULT_ZONE`.
6. Carried from round 1: #10 (the page's `BALL_R`) and #6 (R13 reads the kept file; call C4).

## Coverage
- **Run:**
  - each round-2 finding against the v3 text and code;
  - the S6 run for clean, M4 and M1 on all 4 levels;
  - the S9 / M10 edge arithmetic;
  - the `FAMILY_OF` comparison on the prototype;
  - the P3 regex on index.html;
  - the frame-stop and `sim=` greps at base;
  - the `HERE` / import readers;
  - the `swingRig` URL;
  - the T23 and run.gd:96/98 citations, each line printed on its own;
  - `lead_check_cases.mjs`;
  - a hash and `git status` before and after.
- **Not run:** `shoot.mjs` and the browser rows. S9 / M10 is traced by arithmetic, not run in a browser.

## TEST PLAN (v2, same ids)
| id | P | check | wrong version |
|---|---|---|---|
| T1 | P1 | situation, 480 inputs + D-T3 (P1/S1); family of all 8 kinds | N1, N2, M9; **the family comparison needs a stated mapping** |
| T2 | P1 | intent per count (P2/S2) | N3, N4 |
| T3 | P1 | aim rings, x >= 0 (P3/S4) | N5, M5 |
| T4 | P1 | kind shares, Youth (P5/S3) | N7, N8, M3, M7 |
| T5 | P1 | draw order (P6) | N10 |
| T6 | P1 | miss mean/axis/ratio/kurtosis (P7); landing-based mean and the identity (S6) | N6, N6b, M1, M4 (resolved) |
| T7 | P1 | call zone at the edges (P8, S7, S9) | N9, M6 (S7), M10 (S9); **M10 is missing from the run list** |
| T8 | P2 | band order per intent (S5) | M5b |
| T9 | P2 | reproducible (S8) | M8 |
| T10 | P2 | physics 725/72/85, check, swing, follow, owner, hit, swing-rig | - |
| T11 | P3 | the table and 3 shots | - |
| T12 | P1 | `game.kinds` through the at-bat and `nextAtBat` (S11) | M2 |
| T13 | P2 | `loadTL` loads the 3 blocks; `Field.in_zone` absent (P0); kit exports | a missing block |

## FOR TASK.MD
- `lead_tl-pitching.js:299-301`, `:443-447` (the family numbers)
- run.gd:776 and :782 (T23)
- `physics-check.mjs:22` and `play-check.mjs:18` (`HERE`)
- Scratch files:
  - `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r3/rv8c_s6.mjs`
  - `C:/Users/just_/AppData/Local/Temp/claude/s/312609936781/scratchpad/rv8/r3/rv8c_fam.mjs`

LESSONS
- An oracle table added to fix a minor can be typed against a different representation than the code it checks. `FAMILY_OF` holds `"fastball"` strings while `family()` returns 0/1/2, and the lead's "dry run prints ALL OK" did not cover the new table (`grep family lead_check_cases.mjs` found nothing). For each table a fix round adds, check that the dry run reads it, and run one comparison against the code under test before accepting the "ALL OK".
- Keying one literal by name to remove a duplicate can create a new one: `BAND_MIDDLES` keyed by band name made TL_CASES' `BAND_NAMES` a second copy of the four names. After a "one literal" fix, grep the new literal's keys as well as its values.
- When a fix round adds a mutant, grep the plan's mutant ranges ("M1-M9" at `plan.md:143` and `:371`) as well as the mutant list. A new id outside the range can drop out of the run list.