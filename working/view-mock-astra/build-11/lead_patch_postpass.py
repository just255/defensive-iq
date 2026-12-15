# Post-PASS clarifications from plan review 4's non-blocking findings 3, 5, 6 (logged in the plan's section 11).
# Usage: python -B lead_patch_postpass.py <build-11 folder>
import os
import sys

d = sys.argv[1]


def patch(name, edits):
    p = os.path.join(d, name)
    t = open(p, encoding="utf-8").read()
    for a, b in edits:
        n = t.count(a)
        if n != 1:
            sys.exit("%s: hits %d: %r" % (name, n, a[:70]))
        t = t.replace(a, b)
    open(p, "w", encoding="utf-8", newline="\n").write(t)


patch("sheet-B2a.md", [
    ("     listed. Each input row first checks its class ('S1 input <name> is <class>'), then the record's fields.",
     "     listed. Each input row first checks its class ('S1 input <name> is <class>'), then the record's fields.\n"
     "     The class is read off the page's swing, never off a stats file: take = no swing; whiff = `contact.kind`\n"
     "     \"swinging_strike\" and `contact.contact` false; foul tip = \"swinging_strike\" and true; foul straight back =\n"
     "     \"foul\"; in play ruled foul / fair = \"in_play\" with `Math.abs(TL.Field.bearing_of(landing))` above / at or\n"
     "     below `TL.Field.FOUL_LINE_DEG`, `landing` the same `TL.Flight.predict(...).landing` the record row compares\n"
     "     (the prototype's `cls`, `build-11/lead-proto-pagedecl.mjs`)."),
    ("   - S2 includes plan 7b's blocked-storage row (T-13),",
     "   - S0 also pins the readers' throw contracts (plan 2b; review 4 backlog 3): `pageDecl(PAGE, \"NO_SUCH_NAME\")`\n"
     "     throws a message naming `NO_SUCH_NAME`; `pageDecl(PAGE, \"LATE_TAP_MS\")` with no scope throws a message holding\n"
     "     `LATE_TAP_MS` and `TL is not defined` (no line number in the expected text: B1 edits the lines above it);\n"
     "     `loadPage([\"no-such-block\"], PAGE)` throws naming `no-such-block`; `loadPage([\"tl-physics\"], PAGE,\n"
     "     [\"no-such-file.js\"])` throws naming `no-such-file.js`. Each row fails if the call returns.\n"
     "   - S2 includes plan 7b's blocked-storage row (T-13),"),
])
patch("plan-11.md", [
    ("(the prototype applied that exact text: the edited swingAt lines measure 70, 108, 70 and 60 characters).",
     "(the prototype applied that exact text; measured on its scratch page `build-11/lead-proto-b1page.html` lines\n"
     "6614, 6615, 6617, 6618 with `awk '{print length}'`: 70, 108, 70 and 60 characters - not shown by\n"
     "`lead-proto3.txt`, whose `b1 lines` filter also caught unrelated lines; review 4 finding 6).\n"
     "Post-PASS clarifications (review 4 non-blocking findings 3 and 5, sheet-B2a step 6 only): S0 pins the\n"
     "`pageDecl`/`loadPage` throw contracts; S1's class assertion is read off the page's swing (kind, contact, landing\n"
     "bearing against `FOUL_LINE_DEG`)."),
])
print("ok")
