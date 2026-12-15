import sys
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
a = "the node check never touches\n`store.main`, so no warning (2)."
if t.count(a) != 1:
    sys.exit("hits %d" % t.count(a))
t = t.replace(a, "the node check never touches\n`store.main`, so no warning (2; v4: one row now does, in its own context, with the warning captured - 11).")
t += """
## 11. Review 3 findings and their answers (v4)
1. T1 wrote its pitch start and review step by hand -> 7c: each pitch starts `proof.nextAtBat(); const p =
   rig.startMiddle(); kit.step(p.windupAt + 1000 * RELEASE + .01);` (the swing spec's own pair, `shoot.mjs:888-890`),
   camera through `proof.selectCamera("B")`, the `action.click` conditional is gone; the review step is the new
   `kit.finish()` (Placement row "step the pitch clock to the review"), which `ownerSwing` now calls instead of its own
   line; `hitCase`'s and contact-probe's end steps stay copies with their reason and a P3 backlog line. The kill-line
   text is corrected: the first check is 'T1 crossing in the touch area', and 'T1 judged on time' is the first that
   can fail under the mutant.
2. S1's swing argument was never defined -> 7b: S1's pitches and swings come from the page's own `throwPitch` and
   `swingAt` (read with `pageDecl`, every scope named), with one stated stand-in (`v`), the level passed explicitly,
   and six inputs fixed by a run prototype (`build-11/lead-proto3.txt`) that also proves each lands in its class on
   B1's `swingAt`. No four-field swing object is built in the check. B2a's first stats-check run waits for
   `B1.done`.
Backlog lines: 1 (store.main fallback untested) -> S2's blocked-storage row, prototype `lead-proto-blocked.mjs` (7b,
2); 2 (`sheet-B2a.md` listed `pageLevels`) -> the sheet reads LEVELS with `pageDecl` only; 3 (sheets said v2) -> all
three say v4; 4 (plan :393 stale) -> 7c rewritten; 5 (pitch 2 touch area) -> 'T1 pitch 2 crossing in the touch area'
(7c); 6 (`index.html:2123` retypes `bearing_of`) -> old debt, proposed in the report FOR THE BACKLOG.
Found while answering: B1's new `swingAt` return line is 127 characters against the 120 limit, so sheet-B1 step 1
gives it as two lines (the prototype applied that exact text: its lines measure 108, 73, 88, 70, 108, 70).
"""
open(p, "w", encoding="utf-8", newline="\n").write(t)
print("ok")
