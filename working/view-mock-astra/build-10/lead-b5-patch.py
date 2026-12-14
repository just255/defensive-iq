"""SHEET-10 final review 1 fix round (B5): the lead's tested exact-text patch.
Usage: python -B lead-b5-patch.py <root>   (root = the folder holding index.html, shoot.mjs, physics-check.mjs,
contact-probe.mjs). Every old text must occur exactly once, else nothing is written and the script exits 1.
Files keep LF endings. Prints each file's sha256 after the patch and every new line's length (limit 120)."""
import hashlib
import os
import sys

ROOT = sys.argv[1]
LIMIT = 120

PHYSICS = [
    # SHEET_PLATE_HALF: the clamp's x bound gets a name in the SHEET_ block.
    ("const SHEET_EV_FLOOR = 55.0;\n",
     "const SHEET_EV_FLOOR = 55.0;\n"
     "// Tin's plate half-width, the x bound clamp_to_reach holds an aim to (batted_ball.gd's PLATE_HALF, 8.5 in).\n"
     "const SHEET_PLATE_HALF = 8.5 / U.M_TO_IN;\n"),
    # One home for O6's pitch under the zone; O14A reads it too.
    ("// A NORMAL swing on time at the SIDE_PITCH_X pitch",
     "// The four-seam pitch 5 in under the zone, over the plate's middle.\n"
     "function underZone() {\n"
     "\treturn pitch(\"four-seam\", FOUR_SEAM_MPH, new Vec2(0.0, SHEET_ZONE.bottom - 5.0 / U.M_TO_IN));\n"
     "}\n\n"
     "// A NORMAL swing on time at the SIDE_PITCH_X pitch"),
    ("\tconst low = pitch(\"four-seam\", FOUR_SEAM_MPH, new Vec2(0.0, SHEET_ZONE.bottom - 5.0 / U.M_TO_IN));\n"
     "\tconst r = resolveOnBall(low, b, 0.0);\n",
     "\tconst low = underZone();\n"
     "\tconst r = resolveOnBall(low, b, 0.0);\n"),
    ("\t// The clamp's x bound is Tin's plate half-width (in), batted_ball.gd's PLATE_HALF.\n"
     "\tconst wantX = (plate(wide).p.x - 8.5 / U.M_TO_IN) / SHEET_RX;\n",
     "\tconst wantX = (plate(wide).p.x - SHEET_PLATE_HALF) / SHEET_RX;\n"),
    # O14: two timing_miss rows.
    ("// plan-10 MUST-PLAN 3: 34 rows on the four-seam to the middle unless a row names its pitch.\n",
     "// O14 (final review 1): timing_miss is the oval's read at zero delta from the CLAMPED aim (SHEET-10 call 8). (A) A\n"
     "// ball out of reach is not a timing miss though the swing is late; (D) a ball the slid oval meets is a timing miss\n"
     "// past the FOUL window.\n"
     "function ovalTimingMiss(b) {\n"
     "\tconst lateA = 0.030;\n"
     "\tconst low = underZone();\n"
     "\tconst under = SHEET_ZONE.bottom - plate(low).p.y;\n"
     "\tconst reachA = precondition(\"O14A\", `ball ${under.toFixed(4)} m under the zone's bottom, more than ry ${SHEET_RY}: `\n"
     "\t\t+ \"the aim held at the bottom misses, an aim on the ball would hit\", under > SHEET_RY);\n"
     "\tconst a = resolveOnBall(low, b, lateA);\n"
     "\tconst lateD = 0.064;\n"
     "\tconst wide = pitchAcross(0.30);\n"
     "\tconst d = resolveOnBall(wide, b, lateD);\n"
     "\tconst windowS = Contact.foul_window(plate(wide).p.x);\n"
     "\tconst setD = precondition(\"O14D\", `the slid oval hits: ${d.oval.hit}; the FOUL window ${msText(windowS)} is under `\n"
     "\t\t+ msText(lateD), d.oval.hit === true && windowS < lateD);\n"
     "\treturn [\n"
     "\t\t[`O14A timing_miss: aimed on a pitch 5 in under the zone ${msText(lateA)} late misses, NOT a timing miss`,\n"
     "\t\t\treachA && !a.contact && a.timing_miss === false, `${a.kind}, timing_miss ${a.timing_miss}`],\n"
     "\t\t[`O14D timing_miss: aimed on a pitch 0.30 m across ${msText(lateD)} late misses, a timing miss`,\n"
     "\t\t\tsetD && !d.contact && d.timing_miss === true, `${d.kind}, timing_miss ${d.timing_miss}`],\n"
     "\t];\n"
     "}\n\n"
     "// plan-10 MUST-PLAN 3's 34 rows (O0-O13) and final review 1's O14: on the four-seam to the middle unless a row\n"
     "// names its pitch.\n"),
    ("\t\t...ovalSweet(mid, b), ...ovalNoZone(mid, b), ...ovalSlideCap(mid, b),\n",
     "\t\t...ovalSweet(mid, b), ...ovalNoZone(mid, b), ...ovalSlideCap(mid, b), ...ovalTimingMiss(b),\n"),
    ("rows O0-O13 of plan-10 MUST-PLAN 3 (SHEET-10)", "rows O0-O14 of plan-10 MUST-PLAN 3 and final review 1 (SHEET-10)"),
]

SHOOT = [
    ("zoneOf,inCallZone,plateTarget,inTouchArea", "zoneOf,inCallZone,plateTarget,pitchXY,inTouchArea"),
    ("const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchAt,CATCH_DEPTH,LATE_TAP_MS}=proof;",
     "const {game,makePitch,LEVELS,delivery,RELEASE,baseball,screen,pitchAt,CATCH_DEPTH,LATE_TAP_MS,plateTarget}=proof;"),
    ("const mid13=(LEVELS['13u'].zone[0]+LEVELS['13u'].zone[1])/2;",
     "const mid13=plateTarget({x:0,y:0},LEVELS['13u']).y;"),
]

PROBE = [
    ("  const { TL, L, zoneOf, inCallZone } = proof;\n"
     "  const mToIn = TL.Units.M_TO_IN, m = 1 / mToIn, zone = zoneOf(L);\n"
     "  const mid = (zone.bottom + zone.top) / 2, half = (zone.top - zone.bottom) / 2;\n"
     "  const target = cell.zone ? [cell.zone[0] * zone.half_width, mid - cell.zone[1] * half]\n",
     "  const { TL, L, zoneOf, inCallZone, plateTarget, pitchXY } = proof;\n"
     "  const mToIn = TL.Units.M_TO_IN, m = 1 / mToIn, zone = zoneOf(L);\n"
     "  const mid = plateTarget({ x: 0, y: 0 }, L).y;\n"
     "  const cellAt = cell.zone && plateTarget({ x: cell.zone[0], y: cell.zone[1] }, L);\n"
     "  const target = cell.zone ? [cellAt.x, cellAt.y]\n"),
    ("  const at = { x: target[0] / zone.half_width, y: (mid - target[1]) / half };\n",
     "  const at = pitchXY(TL.Pitch.zone_cell(target[0], target[1], zone));\n"),
    # The realized crossing in the pitch frame comes from the page's own conversion, not a third copy in the report.
    ("  const { game, RELEASE, LATE_TAP_MS, PITCH_TYPES, screen, pitchAt, baseball, inTouchArea } = proof;\n",
     "  const { game, RELEASE, LATE_TAP_MS, PITCH_TYPES, screen, pitchAt, baseball, inTouchArea, TL, L, zoneOf, pitchXY }\n"
     "    = proof;\n"),
    ("  window.probe.last = null;\n"
     "  return {",
     "  window.probe.last = null;\n"
     "  // The crossing in the pitch frame (half widths, half heights, + low), for the sweep's report.\n"
     "  const cross = pitchXY(TL.Pitch.zone_cell(p.crossing.x, p.crossing.y, zoneOf(L)));\n"
     "  return {"),
    ("    crossing: [p.crossing.x, p.crossing.y, p.crossing.z], ball: [at.x, at.y, at.z] };\n",
     "    crossing: [p.crossing.x, p.crossing.y, p.crossing.z], crossingXY: [cross.x, cross.y], ball: [at.x, at.y, at.z] };\n"),
    ("      return cell.zone ? [x / hw, ((bottom + top) - 2 * y) / (top - bottom)]\n",
     "      return cell.zone ? t.prep.crossingXY\n"),
]

PAGE = [
    ("(deg) (swing.gd:17-22). The\n"
     "\t\t// disc radius and its contact scale are gone: the hit oval (HitOval below, SHEET-10) is the contact test.\n",
     "(deg) (swing.gd:17-22).\n"),
]

PATCHES = {"physics-check.mjs": PHYSICS, "shoot.mjs": SHOOT, "contact-probe.mjs": PROBE, "index.html": PAGE}


def main():
    out, bad = {}, []
    for name, edits in PATCHES.items():
        path = os.path.join(ROOT, name)
        text = open(path, "rb").read().decode("utf8")
        if "\r" in text:
            bad.append(f"{name}: has CR bytes")
        for old, new in edits:
            n = text.count(old)
            if n != 1:
                bad.append(f"{name}: anchor found {n} times: {old[:70]!r}")
                continue
            text = text.replace(old, new)
            for line in new.split("\n"):
                if len(line.expandtabs(4)) > LIMIT:
                    bad.append(f"{name}: new line {len(line)} chars: {line[:60]!r}")
        out[name] = text
    if bad:
        print("\n".join("BAD " + b for b in bad))
        sys.exit(1)
    for name, text in out.items():
        data = text.encode("utf8")
        open(os.path.join(ROOT, name), "wb").write(data)
        print(f"{name} sha256 {hashlib.sha256(data).hexdigest()}")
    print("PATCH APPLIED")


main()
