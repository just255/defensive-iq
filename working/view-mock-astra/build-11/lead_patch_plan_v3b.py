"""Plan v3 (review 2 answers), part 2: sections 7b, 7c, 8, 9. Exact-text edits, each asserted to hit once."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "plan-11.md")


def block(start, end, text):
    """The text from the line starting with `start` up to (not including) the line starting with `end`."""
    i = text.index(start)
    assert text.count(start) == 1, start
    j = text.index(end, i)
    return text[i:j]


with open(PATH, "rb") as f:
    text = f.read().decode("utf-8")

old_7b_head = block("`stats-check.mjs`, run through", "Row S0 FAILS", text)
new_7b_head = (
    "`stats-check.mjs`, run through `build-10/run-capped.ps1` like every node check, one at a time. It loads the\n"
    "`tl-physics`, `tl-play`, `tl-pitching` blocks and the stats files into one vm context (`tl-blocks.loadPage`, page\n"
    "order) and reads the page's values with `pageDecl`: ON_TIME_MS, HARD_HIT_MPH, `BALL_R` with `{IN, ZONE_WIDTH_IN}`,\n"
    "PITCH_TYPES, BATTER, CONTACT_POSE_MS, LEVELS with `{IN}`, `fieldOfBearing` with `{TL}`, `playField` with\n"
    "`{FENCE_H, LEVELS}`. Prototype (lead, plan time, capped): `build-11/lead-proto-pagedecl.mjs`\n"
    "(`build-11/lead-proto2.txt`, rc 0) printed ON_TIME_MS 8, HARD_HIT_MPH 95, CONTACT_POSE_MS 50, ballRIn 1.45,\n"
    "PITCH_TYPES `[[\"four-seam\",\"Fastball\"],[\"changeup\",\"Changeup\"],[\"curveball\",\"Curveball\"]]`, BATTER\n"
    "`{\"bats\":\"R\",\"power\":50}`, LEVELS wallFt `{youth 225, 13u 300, hs 380, mlb 400}`, the fence\n"
    "`TL.Units.ft(TL.PlayCount.park_of(playField(LEVELS[k])).radius_at(b))` at b = 0, 20, 45 equal to each level's wallFt,\n"
    "`TL.Field.bearing_of({x: -150, z: -300})` -26.5651 and `ground_distance` 335.4102; it threw for a missing name and\n"
    "for `LATE_TAP_MS` without `{TL}`, read a `function` declaration, and read the planned `fieldOfBearing` arrow\n"
    "(`build-11/lead-proto-field.html`) as `left left center center center right right` at -45, -15.0001, -15, 0, 15,\n"
    "15.0001, 45. (v2's `lead-proto-pageconst.mjs` / `lead-proto.txt` are the narrower first prototype.)\n"
)
text = text.replace(old_7b_head, new_7b_head)

EDITS = [
    ("play) whose `contact` objects come from real `TL.Contact.resolve` calls on TL pitch paths (built the way\n"
     "  `pitch-check.mjs` builds its paths) and whose swing carries",
     "play) whose `contact` objects come from real `TL.Contact.resolve` calls on TL pitch paths made with\n"
     "  `TL.PitchPath.make` as `physics-check.mjs`'s `pitch()` makes them (its `resolveAt` is the resolve call; TL's\n"
     "  API, called, not copied) and whose swing carries"),
    ("fair/foul/not-shown, pull/center/oppo (by `fieldOfBearing`; the hand count is re-run with the page's center-inclusive\n"
     "  edge before B2 starts - section 8), each ball's feet and bearing,",
     "fair/foul/not-shown, pull/center/oppo (by `fieldOfBearing`; the hand count was re-run with the page's\n"
     "  center-inclusive edge at plan time, `stats-expected.json` sha256 3734ee93...), each ball's feet and bearing (by\n"
     "  `TL.Field.ground_distance` / `bearing_of`),"),
]
for old, new in EDITS:
    n = text.count(old)
    if n != 1:
        raise SystemExit(f"edit hits {n} times, want 1: {old[:70]!r}")
    text = text.replace(old, new)

old_t1 = block("- T1 (proof addition) in `tap-timing-proof.mjs`", "  Mutant `build-11/B1-mut-T1.py`", text)
new_t1 = (
    "- T1 (proof addition) in `tap-timing-proof.mjs` `testTapTiming`, run FIRST in the `check` spec on its own load\n"
    "  (`?level=13u&seed=check-94`, then `RIG_INSTALL`; camera B). Pitch 1 is made a 13U fastball down the middle (as\n"
    "  testRules' \"real 13U fastball\" block does) -> check 'T1 crossing in the touch area' `proof.inTouchArea(p.crossing)`\n"
    "  (so a refused tap cannot read as a timing failure); tapped at its crossing at `p.releaseAt + (p.flightMs -\n"
    "  CONTACT_POSE_MS) * p.stretch` (`rig.tap(x, y, stamp)`) -> check 'T1 judged on time' `|timingMs| < 1e-4`, check\n"
    "  'T1 raw tap kept' `tapMs` within 1e-4 of `flightMs - CONTACT_POSE_MS`; stepped to review -> check 'T1 review',\n"
    "  check 'T1 bar' `#timing-error` text `0 ms` (the page rounds the ms) and `parseFloat(#timing-marker style.left)`\n"
    "  within 1e-3 of 50 (the page's own DOM). Pitch 2 (made the same way): a tap at the gate's own expression\n"
    "  `q.releaseAt + (q.flightMs + LATE_TAP_MS - CONTACT_POSE_MS) * q.stretch` -> 'late gate edge refused'\n"
    "  `!game.swing`; then one at `q.releaseAt + (q.flightMs + LATE_TAP_MS - CONTACT_POSE_MS - 1) * q.stretch` -> 'late\n"
    "  gate edge accepted' `timingMs` within 1e-4 of `LATE_TAP_MS - 1`. 7 checks; each throws its own message on\n"
    "  failure, so the first failing line names the row.\n"
)
text = text.replace(old_t1, new_t1)

old_8 = block("## 8. Builders and order", "## 9. Review 1 findings", text)
new_8 = (
    "## 8. Builders and order\n"
    "- B1 tap timing (now; `build-11/sheet-B1.md`): step 0 freezes the base harness and page (section 7a) BEFORE any\n"
    "  edit; then edits `index.html` (`swingAt` + `tapMs` + its comment, `poseBatter`, `handlePointer` late gate, the\n"
    "  4885-4886 and 7063 comments, `fieldOfBearing` split out of `fieldOf`), `shoot.mjs` (section 6 + `rig.tap` stamp +\n"
    "  the `check` spec's 3 lines), `contact-probe.mjs`, new `tap-timing-proof.mjs`; writes `build-11/B1-mut-T1.py` and\n"
    "  runs it (Python only). B1 runs NO node at all.\n"
    "- B2a (now, in parallel with B1: disjoint files; `build-11/sheet-B2a.md`): `tl-blocks.mjs` (`loadPage`, `pageDecl`;\n"
    "  `loadTL` and `pageNumber` as wrappers), `stats-record.js`, `stats-store.js`, `stats-filter.js`, `stats-check.mjs`\n"
    "  S0-S3, `build-11/stats-mutants.py` with M7, M8, M9, M16, M17; then the four node checks + stats-check (capped) -\n"
    "  the four equal to base2. It reads nothing B1 adds. B2a is the only node runner while it runs.\n"
    "- B2b (after `B2a.done` AND `B1.done`: S8 reads the page's `fieldOfBearing`; `build-11/sheet-B2b.md`):\n"
    "  `stats-math.js`, `stats-text.js`, `stats-check.mjs` S4-S10, mutants M1-M6, M10-M15, all 17 run; the four node\n"
    "  checks + stats-check equal/PASS. It checks the hand count's output hash; it does not change the hand count.\n"
    "- After B1, B2a and B2b: the lead runs `node --check` on `shoot.mjs`, `contact-probe.mjs`, `tap-timing-proof.mjs`\n"
    "  (capped, `-NodeArgs \"--check <file>\"`) and the full node suite once more on the combined tree\n"
    "  (`lead-node-suite.sh after12 stats-check`).\n"
    "- B3 sections (after B2b): `stats-kit.js`, `stats-zones.js`, `stats-timing.js`, `stats-spray.js`, `stats-aim.js`,\n"
    "  `stats-log.js` + their render rows in `stats-check.mjs` (the spray rows build the fence from `pageDecl`'s\n"
    "  `playField` and LEVELS, section 7b).\n"
    "- B4 [after mock sign-off]: `stats-summary.js`, `stats-count.js`, `stats-panel.js`, `stats.css`, the index.html hooks\n"
    "  (1a.1-1a.3), `kit.sim`'s page-shaped fakes, the shoot.mjs server change, `stats-proof.mjs` + dispatch line.\n"
    "- C [after \"chrome ok\"]: section 7a's base and after runs, T1 + its mutant, T2, the shot pairs; all capped.\n"
    "\n"
)
text = text.replace(old_8, new_8)

text = text.rstrip("\n") + "\n" + (
    "\n## 10. Review 2 findings and their answers\n"
    "1. T1 needs `window.rig` -> the `check` spec runs `RIG_INSTALL` after T1's `go` (6, 7c, sheet-B1 step 6).\n"
    "Backlog items: S1's path builder is `physics-check.mjs`'s `PitchPath.make` / `Contact.resolve` (7b); landing bearing\n"
    "and feet from `TL.Field.bearing_of` / `ground_distance` (1b, 3, S8); the fence in node: `pageDecl` also reads\n"
    "`function` declarations, the panel is handed `playField` (not a fence closure) and builds the park with\n"
    "`TL.PlayCount.park_of` (1b, 5, 7b; prototype `lead-proto-pagedecl.mjs`); section 8 names B2a/B2b and who runs the\n"
    "hand count; `store.main` lazy (2); T1's late-gate taps use the gate's own expression (7c); T1 asserts the touch area\n"
    "first (7c); 'T1 bar' compares the marker with a tolerance (7c); `page.fieldOf` renamed `page.fieldOfBearing` (1b,\n"
    "3); the flight-only grep hits named (4); testRules' local stamped tap left as old debt, P3 backlog (6); `pageDecl`'s\n"
    "string/comment bracket limit stated and why `pageLevels` stays a text reader (2b, 5); the node check never touches\n"
    "`store.main`, so no warning (2).\n"
)
with open(PATH, "wb") as f:
    f.write(text.encode("utf-8"))
print("patched v3b")
