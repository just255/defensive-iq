# SHEET-18 rev 3 (bb-1560, bb-1561): rebuild the page and its tests from the live commit, without the
# shaded line-drive area; the live Sweet core ring stays.
import pathlib
import subprocess

J = pathlib.Path(__file__).resolve().parent.parent
PATCHES = {
    "index.html": [
        ('<option value="hs" selected>High school</option>', '<option value="hs">High school</option>'),
        ("const SCALE_RANGE = { min: 0.1, max: 1, step: 0.05 };\n",
         "const SCALE_RANGE = { min: 0.1, max: 1, step: 0.05 };\n"
         "// The level the page opens at (bb-1555), until the address (?level=) or the select says otherwise: a key of LEVELS.\n"
         'const START_LEVEL = "mlb";\n'),
        ("query.get('level')) ? query.get('level') : 'hs';", "query.get('level')) ? query.get('level') : START_LEVEL;"),
        ("  if(phase==='flight') {\n    if(baseball.visible) {\n",
         "  if(phase==='flight') {\n    if(baseball.visible && ahead(baseball.position)) {\n"),
    ],
    "shoot.mjs": [
        ("    await shot('oval-review');\n",
         "    await shot('oval-review');\n"
         "    // The level the page opens at: MLB, unless the address names one it has (bb-1555).\n"
         "    for(const [address,want] of [['','mlb,MLB'],['?level=nope','mlb,MLB'],['?level=hs','hs,HS']]) {\n"
         "      await go(testPage+address);\n"
         "      const at=await evaluate('[level.value,proof.L.label].join()');\n"
         "      console.log('\"'+address+'\" opens at '+at);\n"
         "      if(at!==want) throw Error('\"'+address+'\" opens at '+at+', not '+want);\n"
         "    }\n"),
    ],
    "physics-check.mjs": [
        ("// A NORMAL swing on time at the four-seam crossing", "// A NORMAL swing `dt` s late at the four-seam crossing"),
        ("function tapped(target, dx, dy, scales, b) {", "function tapped(target, dx, dy, scales, b, dt = 0.0) {"),
        ("swingAimed(p, NORMAL, 0.0, aim, SHEET_ZONE, scales), b) };", "swingAimed(p, NORMAL, dt, aim, SHEET_ZONE, scales), b) };"),
        ("// T5: a swing must carry both scales,",
         "// S4 (SHEET-18, bb-q1274): timing_miss reads the SCALED tap, as the swing does: a third of 9 in is inside the oval.\n"
         "function forgiveTimingMiss(b) {\n"
         "\tconst late = 0.120;\n"
         "\tconst at = (scales) => tapped(middle(), 0.0, 9.0, scales, b, late).r;\n"
         "\tconst full = at(REAL_SCALES);\n"
         "\tconst { contact, timing_miss } = at(FORGIVING);\n"
         "\tconst set = precondition(\"S4\", `at 1 and 1 the same tap is off the oval, timing_miss ${full.timing_miss}`,\n"
         "\t\tfull.timing_miss === false);\n"
         "\treturn [[`S4 timing_miss: the middle pitch tapped 9 in above it and ${msText(late)} late, at 1/3 and 1/2, misses on time`,\n"
         "\t\tset && !contact && timing_miss === true, `contact ${contact}, timing_miss ${timing_miss}`]];\n"
         "}\n\n"
         "// T5: a swing must carry both scales,"),
        ("...forgiveSlide(mid, b), ...forgiveMissing(mid, b),",
         "...forgiveSlide(mid, b), ...forgiveTimingMiss(b), ...forgiveMissing(mid, b),"),
    ],
    "forgive-proof.mjs": [],
    "NOTES-tests.md": [],
}
for name, edits in PATCHES.items():
    text = subprocess.run(["git", "show", f"HEAD:./{name}"], cwd=J, capture_output=True, check=True).stdout.decode("utf-8")
    for old, new in edits:
        assert text.count(old) == 1, (name, text.count(old), old)
        text = text.replace(old, new)
    (J / name).write_bytes(text.encode("utf-8"))
    print(name, len(edits), "edits")
# oval-proof.mjs and overlay-marks.mjs went to artifacts/SHEET-18/removed-green-area on the first run.
