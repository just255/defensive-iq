"""Plan v3 (review 2 answers): exact-text edits to build-11/plan-11.md, each asserted to hit once."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "plan-11.md")
EDITS = [
    # section 5 rows
    ("thresholds from `page` (`onTimeMs`, `hardHitMph`, `ballRIn`, `fieldOf`) and TL",
     "thresholds from `page` (`onTimeMs`, `hardHitMph`, `ballRIn`, `fieldOfBearing`) and TL (`bearing_of`, "
     "`ground_distance`,"),
    ("and TL (`bearing_of`, `ground_distance`, (`STRIKES_FOR_OUT`, `batter_side`, `FOUL_LINE_DEG`)",
     "and TL (`bearing_of`, `ground_distance`, `STRIKES_FOR_OUT`, `batter_side`, `FOUL_LINE_DEG`)"),
    ("fence from `page.fenceFt(key)`, base path from `page.levels`",
     "fence from `TL.PlayCount.park_of(page.playField(page.levels[key]))`, base path from `page.levels`"),
    ("| read any top-level `const` of the page | `tl-blocks.mjs` `pageDecl(page, name, scope)` (new); `pageNumber` becomes "
     "`pageDecl` + a finite-number check | 3 jobs | the page-reader job; one reader for every `const` shape (single line, "
     "later declarator, multi-line array/object/arrow function) | any name declared once at line start as "
     "`const ... NAME = <expr>;`; the caller passes what the expression reads (`{TL}`, `{IN, ZONE_WIDTH_IN}`); fixes "
     "nothing |",
     "| read any top-level declaration of the page | `tl-blocks.mjs` `pageDecl(page, name, scope)` (new); `pageNumber` "
     "becomes `pageDecl` + a finite-number check | 3 jobs | the page-reader job; one reader for every `const` shape "
     "(single line, later declarator, multi-line array/object/arrow function) and `function NAME(` declarations | any "
     "name declared once at line start as `const ... NAME = <expr>;` or `function NAME(`; the caller passes what the "
     "declaration reads (`{TL}`, `{IN, ZONE_WIDTH_IN}`, `{FENCE_H, LEVELS}`); fixes nothing. `pageLevels` stays a "
     "separate text reader: it reads the LEVELS table row by row so it can name a malformed row, which pitch-check's "
     "rows rely on; it evaluates nothing |"),
    ("reads levels, pitch types and thresholds from the page (`pageDecl`, `pageLevels`)",
     "reads levels, pitch types, thresholds, `fieldOfBearing` and `playField` from the page (`pageDecl`)"),
    ("+ 2 lines in `shoot.mjs`'s `check` spec | harness + ~20 specs | the check's logic gets its own file; shoot.mjs "
     "gains only the load-and-run lines |",
     "+ 3 lines in `shoot.mjs`'s `check` spec (load, `RIG_INSTALL`, run) | harness + ~20 specs | the check's logic "
     "gets its own file; shoot.mjs gains only the load-and-run lines |"),
]
with open(PATH, "rb") as f:
    text = f.read().decode("utf-8")
for old, new in EDITS:
    n = text.count(old)
    if n != 1:
        raise SystemExit(f"edit hits {n} times, want 1: {old[:70]!r}")
    text = text.replace(old, new)
with open(PATH, "wb") as f:
    f.write(text.encode("utf-8"))
print("patched", len(EDITS))
