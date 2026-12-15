"""SHEET-11 hand count (lead, plan time). Writes build-11/stats-fixture.json (24 page-shaped records) and
build-11/stats-expected.json (every number each section must show for five filter cases), from plan-11.md sections
2-3's rules written as plain loops. stats-check.mjs compares stats-math/stats-filter/section output against it.
Page values it uses are passed in (read from index.html by the check at run time, never here): this script writes
them as PARAMS into the expected file, and stats-check.mjs FAILS if the page's values differ (then re-run this).
Run: python -B build-11/lead-handcount.py
"""
import json
import math
import os

HERE = os.path.dirname(os.path.abspath(__file__))
# The page values the rules read (index.html at 8877528): ON_TIME_MS, HARD_HIT_MPH, STRIKES_FOR_STRIKEOUT
# (TL.Count.STRIKES_FOR_OUT), BALL_R / IN, BATTER.bats, TL.Field.FOUL_LINE_DEG; PITCH_TYPES order and names.
# Checked by stats-check.mjs.
PARAMS = {"onTimeMs": 8, "hardHitMph": 95, "strikesForOut": 3, "ballRIn": 1.45, "bats": "R", "foulLineDeg": 45,
          "pitchTypes": [["four-seam", "Fastball"], ["changeup", "Changeup"], ["curveball", "Curveball"]]}
# The mock's approved chart rules (orchestrator call 3); stats-math.js is their one home in the page code.
KEEP, BUCKET_MS, BUCKETS, HABIT_MIN, CONSISTENT, MIN_CELL = 40, 15, 13, 4, 0.7, 3
PULL_SIGN = -1  # TL.Field.batter_side("R") = -1 (index.html Field.batter_side): pull is negative bearing for "R"
OUT_SIGN = 1    # +x (first base) is the outside for a right-hander (index.html hit-oval comment, "+x first base")

# (t local, level, kind, balls, strikes, zx, zy, inZone, swing)
# swing: (ms, aimX, aimY, kind, contact, exit, launch, spray, ruling, landing [x ft, z ft] or None)
ROWS = [
    ("2026-12-14T20:00:00", "hs", "four-seam", 0, 0, .2, .1, True, (20, .5, 1.0, "in_play", True, 99.0, 22, -10, None, [-150, -300])),
    ("2026-12-14T20:01:00", "hs", "four-seam", 1, 0, -.5, -.6, True, None),
    ("2026-12-14T20:02:00", "hs", "changeup", 1, 1, 1.4, .3, False, (-30, 1.2, -2.0, "swinging_strike", False, 0, 0, 0, None, None)),
    ("2026-12-14T20:03:00", "hs", "curveball", 1, 2, -1.3, -1.2, False, None),
    ("2026-12-14T23:59:59", "13u", "four-seam", 2, 2, .9, .95, True, (12, -.3, .4, "foul", True, 60.0, 70, 5, None, None)),
    ("2026-12-14T21:00:00", "13u", "changeup", 3, 1, 0, 0, True, (-25, 1.9, -1.6, "in_play", True, 85.0, 8, 2, None, [10, -200])),
    ("2026-12-14T21:01:00", "mlb", "four-seam", 0, 0, 1.05, .5, True, None),
    ("2026-12-14T21:02:00", "mlb", "four-seam", 0, 1, -.7, 1.3, False, (7.5, .6, .8, "swinging_strike", True, 70.0, 40, -3, None, None)),
    ("2026-12-15T00:00:00", "hs", "four-seam", 0, 0, .3, -.8, True, (30, .4, 1.2, "in_play", True, 95.0, 28, 30, None, [200, -280])),
    ("2026-12-15T09:00:00", "hs", "four-seam", 0, 1, -.9, .9, True, (8.0, -.5, 2.0, "swinging_strike", False, 0, 0, 0, None, None)),
    ("2026-12-15T09:01:00", "hs", "four-seam", 0, 2, .5, .5, True, (14, .3, 1.5, "in_play", True, 88.0, 15, 50, "foul", [250, -150])),
    ("2026-12-15T09:02:00", "hs", "changeup", 1, 2, -.2, .2, True, (-40, 2.2, -.5, "in_play", True, 94.9, 5, -20, None, [-40, -100])),
    ("2026-12-15T09:03:00", "hs", "changeup", 2, 0, 1.2, -.4, False, (-18, 2.5, .3, "swinging_strike", False, 0, 0, 0, None, None)),
    ("2026-12-15T09:04:00", "hs", "changeup", 0, 0, .1, 1.1, False, None),
    ("2026-12-15T09:05:00", "hs", "curveball", 0, 0, -.4, .4, True, None),
    ("2026-12-15T09:06:00", "hs", "curveball", 1, 0, .6, -.3, True, (-5, .8, 2.6, "in_play", True, 101.3, 30, 1, None, [5, -380])),
    ("2026-12-15T09:07:00", "mlb", "four-seam", 3, 2, 0, 1.6, False, (22, -.4, -.9, "swinging_strike", False, 0, 0, 0, None, None)),
    ("2026-12-15T09:08:00", "mlb", "changeup", 1, 1, -1.6, 0, False, None),
    ("2026-12-15T09:09:00", "mlb", "changeup", 2, 1, -.1, -.1, True, (-9, .6, .2, "foul", True, 55.0, 75, 0, None, None)),
    ("2026-12-15T09:10:00", "13u", "four-seam", 0, 0, .7, -.9, True, (10, .9, .7, "in_play", True, 90.0, 12, 25, None, [120, -230])),
    ("2026-12-15T09:11:00", "13u", "four-seam", 1, 0, -.6, -.7, True, None),
    ("2026-12-15T09:12:00", "13u", "curveball", 0, 1, .9, 1.5, False, (-12, -1.0, -2.4, "swinging_strike", False, 0, 0, 0, None, None)),
    ("2026-12-15T09:13:00", "13u", "curveball", 1, 1, -.3, .7, True, (-3, 0.0, .9, "in_play", True, 78.0, -5, -35, None, [-60, -70])),
    ("2026-12-15T09:14:00", "youth", "changeup", 0, 2, 1.8, -1.5, False, None),
]
NOW = "2026-12-15T21:00:00"
CASES = {
    "C1": {"kind": "all", "level": "all", "span": "all"},
    "C2": {"kind": "all", "level": "hs", "span": "all"},
    "C3": {"kind": "four-seam", "level": "all", "span": "all"},
    "C4": {"kind": "all", "level": "all", "span": "today"},
    "C5": {"kind": "curveball", "level": "youth", "span": "today"},
}


def js_round(x):  # Math.round: halves toward +infinity
    return math.floor(x + 0.5)


def record(row):
    t, level, kind, balls, strikes, zx, zy, in_zone, s = row
    r = {"t": t, "level": level, "kind": kind, "mph": 90.0, "balls": balls, "strikes": strikes,
         "zx": zx, "zy": zy, "inZone": in_zone, "swing": None, "text": "fixture"}
    if s:
        ms, ax, ay, ck, contact, ex, la, sp, ruling, landing = s
        r["swing"] = {"ms": ms, "aimIn": round(math.hypot(ax, ay), 2), "aimX": ax, "aimY": ay, "kind": ck,
                      "contact": contact, "timingMiss": False, "off": [0, 0], "taper": 0, "sweet": False,
                      "onBarrel": contact, "exit": ex, "launch": la, "spray": sp, "ruling": ruling, "landing": landing}
    return r


def outcome(r):
    s = r["swing"]
    if s is None:
        return "take"
    if not s["contact"]:
        return "whiff"
    if s["kind"] in ("swinging_strike", "foul") or s["ruling"] == "foul":
        return "foul"
    return "hard" if s["exit"] >= PARAMS["hardHitMph"] else "play"


RANK = {"whiff": 0, "foul": 1, "play": 2, "hard": 3}


def cell(r):
    zx, zy = r["zx"], r["zy"]
    if r["inZone"]:
        cx, cy = max(-1, min(1, zx)), max(-1, min(1, zy))
        col, row = min(2, math.floor((cx + 1) * 1.5)), min(2, math.floor((cy + 1) * 1.5))
        return row * 3 + col + 1
    return (11 if zy < 0 else 13) + (1 if zx > 0 else 0)


def ratio(a, b):
    return a / b if b else None


def mean(xs):
    return sum(xs) / len(xs) if xs else None


def swings(rs):
    return [r for r in rs if r["swing"]]


def contact_share(rs):
    sw = swings(rs)
    return ratio(sum(outcome(r) in ("foul", "play", "hard") for r in sw), len(sw))


def whiff_share(rs):
    sw = swings(rs)
    return ratio(sum(outcome(r) == "whiff" for r in sw), len(sw))


def chase(rs):
    out = [r for r in rs if not r["inZone"]]
    return ratio(len(swings(out)), len(out))


def summary(rs):
    sw = swings(rs)
    zone = [r for r in rs if r["inZone"]]
    out = [r for r in rs if not r["inZone"]]
    taken = [r for r in zone if not r["swing"]]
    good = len(swings(zone)) + sum(1 for r in out if not r["swing"])
    return {"pitches": len(rs), "swings": len(sw), "contact": contact_share(rs), "whiff": whiff_share(rs),
            "chase": chase(rs), "timing": mean([r["swing"]["ms"] for r in sw]),
            "aim": mean([r["swing"]["aimIn"] for r in sw]), "zoneSwing": ratio(len(swings(zone)), len(zone)),
            "takenStrikes": len(taken), "takenStrikeShare": ratio(len(taken), len(zone)),
            "goodDecisions": ratio(good, len(rs))}


def by_count(rs):
    two = PARAMS["strikesForOut"] - 1
    groups = {"ahead": lambda r: r["balls"] > r["strikes"], "even": lambda r: r["balls"] == r["strikes"],
              "behind": lambda r: r["strikes"] > r["balls"], "two": lambda r: r["strikes"] == two}
    res = {}
    for name, test in groups.items():
        g = [r for r in rs if test(r)]
        res[name] = {"n": len(g), "contact": contact_share(g), "whiff": whiff_share(g), "chase": chase(g)}
    return res


def zones(rs):
    metrics = {
        "contact": (swings, contact_share),
        "whiff": (swings, whiff_share),
        "exit": (lambda xs: [r for r in xs if outcome(r) in ("play", "hard")],
                 lambda xs: mean([r["swing"]["exit"] for r in xs if outcome(r) in ("play", "hard")])),
        "swingPct": (lambda xs: xs, lambda xs: ratio(len(swings(xs)), len(xs))),
        "swings": (lambda xs: xs, lambda xs: len(swings(xs))),
    }
    res = {}
    for name, (sample, value) in metrics.items():
        cells = {}
        for z in [11, 12, 13, 14] + list(range(1, 10)):
            here = [r for r in rs if cell(r) == z]
            n = len(sample(here))
            cells[str(z)] = {"n": n, "v": value(here) if n >= MIN_CELL else None}
        res[name] = cells
    return res


def plural(kind):
    return dict(PARAMS["pitchTypes"])[kind].lower() + "s"


def habit(recent, kind_filter):
    if len(recent) < HABIT_MIN:
        return None
    ms = [r["swing"]["ms"] for r in recent]
    avg = mean(ms)
    sd = math.sqrt(mean([(m - avg) ** 2 for m in ms]))
    hard = ratio(sum(outcome(r) == "hard" for r in recent), len(recent))
    size = js_round(abs(avg))
    side = "early" if avg < 0 else "late"
    if abs(avg) < PARAMS["onTimeMs"]:
        head = f"You are on time on average ({size} ms {side})"
    else:
        same = ratio(sum(1 for m in ms if (m > 0) - (m < 0) == (avg > 0) - (avg < 0)), len(ms))
        how = "consistently " if same >= CONSISTENT else ""
        head = f"You are {how}{side}: {size} ms on average"
    leans = []
    if kind_filter == "all":
        for kind, _ in PARAMS["pitchTypes"]:
            k = [r["swing"]["ms"] for r in recent if r["kind"] == kind]
            if len(k) >= HABIT_MIN and abs(mean(k)) >= PARAMS["onTimeMs"]:
                m = js_round(mean(k))
                leans.append(f"{'early' if m < 0 else 'late'} on {plural(kind)} ({'+' if m > 0 else ''}{m} ms)")
    return {"head": head, "avg": avg, "sd": sd, "hard": hard, "leans": ", ".join(leans)}


def histogram(recent):
    bars = [{"n": 0, "best": -1} for _ in range(BUCKETS)]
    mid = BUCKETS // 2
    for r in recent:
        b = bars[max(0, min(BUCKETS - 1, mid + js_round(r["swing"]["ms"] / BUCKET_MS)))]
        b["n"] += 1
        b["best"] = max(b["best"], RANK[outcome(r)])
    return bars


def fixed1(v):  # toFixed(1) for the fixture's values (no ties at .x5 in it)
    return f"{v:.1f}"


def aim(sw, kind_filter):
    if not sw:
        return {"x": None, "y": None, "leans": ""}
    leans = []
    if kind_filter == "all":
        for kind, _ in PARAMS["pitchTypes"]:
            k = [r["swing"] for r in sw if r["kind"] == kind]
            if len(k) < HABIT_MIN:
                continue
            y, x = mean([s["aimY"] for s in k]), OUT_SIGN * mean([s["aimX"] for s in k])
            if abs(y) >= PARAMS["ballRIn"]:
                leans.append(f"{'above' if y > 0 else 'below'} on {plural(kind)} ({'+' if y > 0 else '-'}{fixed1(abs(y))} in)")
            if abs(x) >= PARAMS["ballRIn"]:
                leans.append(f"{'outside' if x > 0 else 'inside'} on {plural(kind)} ({'+' if x > 0 else '-'}{fixed1(abs(x))} in)")
    return {"x": mean([r["swing"]["aimX"] for r in sw]), "y": mean([r["swing"]["aimY"] for r in sw]),
            "leans": ", ".join(leans)}


def spray(sw):
    balls = [r for r in sw if r["swing"]["landing"]]
    fair = [r for r in balls if outcome(r) in ("play", "hard")]
    bearing = lambda r: math.degrees(math.atan2(r["swing"]["landing"][0], -r["swing"]["landing"][1]))
    # The page's fieldOfBearing: thirds of the fair fan, center edges included; pull = the pull foul line's field.
    third = PARAMS["foulLineDeg"] / 3
    field = lambda b: "left" if b < -third else "right" if b > third else "center"
    pull_name = field(PULL_SIGN * PARAMS["foulLineDeg"])
    pull = [r for r in fair if field(bearing(r)) == pull_name]
    center = [r for r in fair if field(bearing(r)) == "center"]
    oppo = [r for r in fair if field(bearing(r)) not in (pull_name, "center")]
    not_shown = sum(1 for r in sw if outcome(r) == "foul" and not r["swing"]["landing"])
    return {"fair": len(fair), "fouls": len(balls) - len(fair), "notShown": not_shown,
            "pull": ratio(len(pull), len(fair)), "center": ratio(len(center), len(fair)),
            "oppo": ratio(len(oppo), len(fair)),
            "balls": [{"n": r["n"], "ft": math.hypot(*r["swing"]["landing"]), "deg": bearing(r)} for r in balls]}


def select(records, case):
    today = NOW[:10]
    return [r for r in records
            if (case["kind"] == "all" or r["kind"] == case["kind"])
            and (case["level"] == "all" or r["level"] == case["level"])
            and (case["span"] == "all" or r["t"][:10] == today)]


def main():
    records = [record(row) for row in ROWS]
    numbered = [dict(r, n=i + 1) for i, r in enumerate(records)]
    expected = {"params": PARAMS, "now": NOW, "cases": {}}
    for name, case in CASES.items():
        rs = select(numbered, case)
        sw = swings(rs)
        recent = sw[-KEEP:]
        expected["cases"][name] = {
            "filter": case, "ns": [r["n"] for r in rs], "outcomes": [outcome(r) for r in rs],
            "cells": [cell(r) for r in rs], "summary": summary(rs), "byCount": by_count(rs), "zones": zones(rs),
            "histogram": histogram(recent), "habit": habit(recent, case["kind"]), "aim": aim(sw, case["kind"]),
            "spray": spray(sw), "log": [r["n"] for r in reversed(rs)],
        }
    with open(os.path.join(HERE, "stats-fixture.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"now": NOW, "records": records}, f, indent=1)
    with open(os.path.join(HERE, "stats-expected.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(expected, f, indent=1)
    for name, c in expected["cases"].items():
        print(name, "pitches", c["summary"]["pitches"], "swings", c["summary"]["swings"], "habit",
              c["habit"] and c["habit"]["head"], "| leans:", c["habit"] and c["habit"]["leans"], "| aim:", c["aim"]["leans"],
              "| spray", c["spray"]["fair"], c["spray"]["fouls"], c["spray"]["notShown"])


main()
