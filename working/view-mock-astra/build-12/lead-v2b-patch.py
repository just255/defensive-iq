"""Lead patch: plan-12 v2 -> v2b, answering plan review 2 (finding 1 and the minor notes). Exact-text replacements;
each old text must occur exactly once. Usage: python -B lead-v2b-patch.py <plan.md> <sheet-B1.md> <test-plan.md>
<sheet-B2.md> <sheet-B0.md>."""
import sys

plan, b1, tp, b2, b0 = sys.argv[1:6]

R6_OLD_START = "## R6 removal grep (T17; run on HEAD by the lead, F7 lists today's hits)"
R6_OLD_END = "## Builders (sequential; one file owner each; no two run at once)"
R6_NEW = """## R6 removal check (T17; lead-written, run on HEAD and on three scratch variants)
`build-12/r6-check.mjs <b1|b2>` (lead-written at plan time; builders run it, never edit it) reads non-zero while any
retired name is still REFERENCED or still DEFINED, and checks at run time that `TL.PitchMiss` holds exactly
`AXIS_RATIO LONG_SD_IN POOLED_TILT_DEG SHORT_SD_IN turned`:
- index.html: `PitchMiss.<retired>` references; a retired member's definition (`^\\s*(MEAN_MISS_IN|EXCESS_KURTOSIS|NU|
  ANGLE_STEPS|_unit_mean):`) or method (`^\\s*(mean_m|offset|unit_mean|angular_mean|angular_average|oval_radius|
  t_mean)\\(`); `command: "`.
- pitch-check.mjs: `PitchMiss.<retired>`; `^const (OFFSET_RANDFN|OFFSET_UNIFORMS|MISS_[A-Z_]+|DEG)\\b`; `missShape`,
  `LEAGUE_MISS_IN`, `LEVEL_LEAGUE`, `MISS_TOL`.
- shoot.mjs and strategy-cases.mjs (stage b2 only): `LEAGUE_MISS_IN`, `LEVEL_LEAGUE`, `MISS_TOL` (and `missTol`).
Last line `R6: PASS` or `R6: FAIL <n> hits`, exit 1 on a failure; every hit printed as file:line.
Proven at plan time (`build-12/lead-r6-head-b1.txt`, `lead-r6-head-b2.txt`, `lead-r6-sim.txt`, built by
`build-12/lead-r6-sim.py` from index.html de56f69e and pitch-check.mjs f8c3adc6):
- HEAD: b1 `R6: FAIL 56 hits`, b2 `R6: FAIL 62 hits` (every hit a retired item; F7).
- scratch `clean` (every retired item removed, the makePitch comment and header sentences reworded): `R6: PASS`, rc 0.
- scratch `keep_t_mean` (only `t_mean(nu) {...}` left in `PitchMiss`): `index.html:4762: t_mean(nu) {` and the
  members line, `R6: FAIL 2 hits`, rc 1.
- scratch `keep_deg` (only `const DEG` left in pitch-check): `pitch-check.mjs:29: const DEG = 180 / Math.PI;`,
  `R6: FAIL 1 hits`, rc 1.
After B1: `r6-check.mjs b1` PASS. After B2: `r6-check.mjs b2` PASS. Whole-repo report (R6 "grep the whole repo"): the
references pattern over `E:/dev/defensive-iq`, hits outside the four files listed by folder (`.proof-*`, `build-*`,
`artifacts/`, `index-v*.html`: records and frozen copies, not edited).

"""

SUBS_PLAN = [
    ("| Port of session.gd's computer throw (`meter_arm_for`, `velocity_choice`, `computer_clicks`, the `:576-585` "
     "computer branch as `throw`) and pitcher.gd `mph_for` as `now_mph` |",
     "| Port of session.gd's computer throw (`meter_arm_for`, `velocity_choice`, `computer_clicks`, the `:576-585` "
     "computer branch as `throw`) |"),
    ("| Retired miss removed (Branch A) |",
     "| Port of pitcher.gd `mph_for` | `tl-pitching`, the existing `Pitcher` object (pitcher.gd's), new member "
     "`mph_for(rated_mph, tiredness)` | as above | the object of the Tin file it ports (ruling 3), under Tin's own name; "
     "it takes his rated speed as an argument where Tin reads `rated_mph(kind)`, because the Count's rated speed is "
     "the level's (R4) | line-for-line port of pitcher.gd:162-163, generic over any rated speed and tiredness |\n"
     "| Retired miss removed (Branch A) |"),
    ("`now_mph(rated, f)` (pitcher.gd:162-163 `mph_for`, his rated speed given), ", ""),
    ("MeterLaw.mph(rated_mph, now_mph(rated_mph, f), c.effort, d) }`.",
     "MeterLaw.mph(rated_mph, Pitcher.mph_for(rated_mph, f), c.effort, d) }`. `Pitcher.mph_for(rated_mph, tiredness)`\n"
     "(pitcher.gd:162-163) joins the existing `Pitcher` object: `maxf(0, rated_mph - Stamina.mph_loss(tiredness))`."),
    ("`now_mph` is pitcher.gd's `mph_for` RENAMED and moved into `ComputerPitch` (beside the existing `TL.Pitcher`, which is\n"
     "pitcher.gd's practice part) - the header's \"every function keeps its source's name\" gets this one exception;\n",
     "`Pitcher.mph_for` takes his rated speed as an argument where Tin reads `rated_mph(kind)` (the Count's rated speed is\n"
     "the level's, R4);\n"),
    ("now = `now_mph(90, 0.6)` = 88.2", "now = `Pitcher.mph_for(90, 0.6)` = 88.2"),
    ("`now_mph(95, 0)` = 95, `now_mph(95, 1)` = 92", "`Pitcher.mph_for(95, 0)` = 95, `Pitcher.mph_for(95, 1)` = 92"),
    # minor: pitchLeverage's reason
    ("| it reads the Count's game state (outs), which lives in the app module; Tin's own form is a session function "
     "reading session state, not a Leverage member. Same \"why no new file\" as the card |",
     "| it is the Count's form of Tin's session-level `leverage_now`: it binds the Count's fixed bases (`PITCH_BASES`) "
     "and the slice's `SITUATION` for `makePitch`, whose callers pass outs and the count; Tin's own form is a session "
     "function, not a Leverage member. Same \"why no new file\" as the card |"),
    # minor: measureRow signature
    ("and `measureRow(level)`, a reader of `artifacts/pitcher-measure/results.txt` (the \"== 1b\"\n"
     "   LI 1 `80/80` row and section 1's LI 1 `80  80` row) - read, never typed.",
     "and `measureRow(level, section)`, a reader of `artifacts/pitcher-measure/results.txt` (`section` \"1b\": the\n"
     "   \"== 1b\" LI 1 `80/80` row; `section` \"1\": section 1's LI 1 `80  80` row; a row not found throws) - read, never\n"
     "   typed. The file header (:1-4) is rewritten to say SHEET-12 hand-edited it (the retired miss constants removed,\n"
     "   the pitcher rows added) and that `.proof-8/lead_make_cases.py` is SHEET-8's record, no longer its source."),
    # minor: mutant texts
    ("| MU-order | `velocity_choice` draws `u_push` before `u_reach` (swap the two lines) | K-DRAWS |",
     "| MU-order | in `velocity_choice`, the two lines `const u_reach = uniform();` and `const u_push = uniform();` swapped | K-DRAWS |"),
    ("| MU-press | in `throw`, the `li` argument to `meter_arm_for` -> `1.0` | K-LI-PRESS |",
     "| MU-press | `throw`'s whole `meter_arm_for(` call line as written, its `li` argument -> `1.0` | K-LI-PRESS |"),
    ("| MU-units | in `throw`, `/ Units.M_TO_IN` removed from the shift | K-LI-PRESS |",
     "| MU-units | `throw`'s whole `shift` line as written, its `/ Units.M_TO_IN` removed (the bare text also matches tl-physics :636, :637, :1155, so the pattern is the full line) | K-LI-PRESS |"),
    # failure behavior: whole card
    ("| `ComputerPitch.meter_arm_for` | a kind with no entry in `card.control` | throws `Error(\"ComputerPitch: the card has no control for <kind>\")`",
     "| `ComputerPitch.meter_arm_for` / `velocity_choice` | a kind with no entry in `card.control`; a card missing `composure`, `tilt_deg` or `reach_back` (not a finite number) | throws `Error(\"ComputerPitch: the card has no control for <kind>\")` / `Error(\"ComputerPitch: the card's <field> is not a number\")`"),
    # B0: record parity + Tin status
    ("2. Node checks on the unchanged page: `node physics-check.mjs`, `node play-check.mjs`, `node pitch-check.mjs`,\n"
     "   `node backstop-check.mjs` into `build-12/base-<name>.txt` (last line of each into progress).",
     "2. Node checks on the unchanged page: `node physics-check.mjs`, `node play-check.mjs`, `node pitch-check.mjs`,\n"
     "   `node backstop-check.mjs` into `build-12/base-<name>.txt` (last line of each into progress); the record's\n"
     "   `node artifacts/pitcher-measure/tin-pitcher-measure.mjs parity` into `build-12/base-measure-parity.txt` (want\n"
     "   `parity: 13 passed, 0 failed, 4 skipped`); `git -C E:/dev/baseball-game-tin status --short` into\n"
     "   `build-12/base-tin-status.txt` (T18's before)."),
    ("   copy `shots/` to `build-12/base-shots/`, then list every file in `base-shots/` that differs from\n"
     "   `shots-before/` into `build-12/base-shots-moved.txt`",
     "   copy `shots/` to `build-12/base-shots/`, then list every file in `base-shots/` whose bytes differ from\n"
     "   `shots-before/` into `build-12/base-shots-moved.txt`, each compared per pixel by the B2 step 6 rule (render noise\n"
     "   is not a move)"),
    ("11. Grep its own diff for duplicates (the ports exist ONCE in the page; `computerLanding`'s logic only in\n"
     "   `ComputerPitch`; `2.0 * Math.PI` not retyped in the new code); the R6 removal grep on index.html and pitch-check.mjs\n"
     "   (0);",
     "11. Grep its own diff for duplicates (the ports exist ONCE in the page; `computerLanding`'s logic only in\n"
     "   `ComputerPitch`; `2.0 * Math.PI` not retyped in the new code); `node build-12/r6-check.mjs b1` into\n"
     "   `build-12/B1-r6.txt` (`R6: PASS`);"),
    ("7. The R6 removal grep over the four files (0) and the whole-repo report into `build-12/B2-r6-grep.txt`;",
     "7. `node build-12/r6-check.mjs b2` into `build-12/B2-r6.txt` (`R6: PASS`) and the whole-repo report into\n"
     "   `build-12/B2-r6-grep.txt`; `git -C E:/dev/baseball-game-tin status --short` equal to `base-tin-status.txt`;"),
]

SUBS_B1 = [("`Leverage`, `ComputerPitch.now_mph`,", "`Leverage`, `Pitcher.mph_for`,")]
SUBS_TP = [
    ("| T15 | moved shots listed with what is seen; any other change compared pixel by pixel against index-before |",
     "| T15 | moved shots listed with what is seen; any other change compared pixel by pixel against B0's `build-12/base-shots/` |"),
    ("| T17 | each port exists once (B1 step 11); the R6 removal grep (plan-12.md) reads 0 in index.html and pitch-check.mjs after B1, 0 in the four live files after B2; whole-repo hits listed by folder |",
     "| T17 | each port exists once (B1 step 11); `build-12/r6-check.mjs` PASS (b1 after B1, b2 after B2): reads non-zero while any of the 12 F7 `PitchMiss` members or the 11 pitch-check constants of B1 step 5 is still DEFINED or referenced (lead-r6-sim.txt); whole-repo hits listed by folder |"),
    ("| R6, Branch A | unit (grep) | yes | B1, B2 | yes | P1 | a second copy, or dead code | not run |",
     "| R6, Branch A | unit (grep) | yes | B1, B2 | yes | P1 | a second copy; a retired definition left (`MEAN_MISS_IN: {`, `t_mean(nu) {`, `const DEG`) | not run |"),
    ("| T18 | Tin untouched: `git -C tin status --short` the same before and after |",
     "| T18 | Tin untouched: `git -C tin status --short` recorded by B0 and after B2, and the same |"),
    ("- v2.2, lead, 2026-12-15, owner rules g-1510/g-1511:",
     "- v3, plan review 2, 2026-12-15 (reviewer a2a00462e18c5a98a, `artifacts/SHEET-12/plan-review-2/review.md`): T17 must\n"
     "  also fail on a retired DEFINITION left behind (finding 1, now `build-12/r6-check.mjs`); T15 compares against B0's\n"
     "  base-shots; T18 records Tin's status in B0.\n"
     "- v2.2, lead, 2026-12-15, owner rules g-1510/g-1511:"),
]
SUBS_B2 = [("- J/strategy-cases.mjs: the deletions and additions of the plan's B2 step 2.",
            "- J/strategy-cases.mjs: the deletions, additions and header (:1-4) rewrite of the plan's B2 step 2.")]
SUBS_B0 = [("- J/build-12/ (`B0-progress.txt`, `base-*`,", "- J/build-12/ (`B0-progress.txt`, `base-*` (incl. `base-measure-parity.txt`, `base-tin-status.txt`),")]


def apply(path, subs, block=None):
    raw = open(path, "rb").read()
    assert b"\r\n" not in raw, path
    text = raw.decode("utf-8")
    for old, new in subs:
        n = text.count(old)
        assert n == 1, f"{path}: {n} matches for {old[:70]!r}"
        text = text.replace(old, new)
    if block:
        a, b, new = block
        i, j = text.index(a), text.index(b)
        text = text[:i] + new + text[j:]
    open(path, "wb").write(text.encode("utf-8"))
    print("patched", path, len(subs))


apply(plan, SUBS_PLAN, (R6_OLD_START, R6_OLD_END, R6_NEW))
apply(b1, SUBS_B1)
apply(tp, SUBS_TP)
apply(b2, SUBS_B2)
apply(b0, SUBS_B0)
