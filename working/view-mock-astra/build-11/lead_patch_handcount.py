"""Plan v2 (review 1, finding 2): the hand count's spray split follows the page's fieldOfBearing (thirds of the fair
fan, center edges included) instead of the mock's CENTER_DEG 15. Exact-text edits, each asserted to hit once."""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(HERE, "lead-handcount.py")
EDITS = [
    ('PARAMS = {"onTimeMs": 8, "hardHitMph": 95, "strikesForOut": 3, "ballRIn": 1.45, "bats": "R",',
     'PARAMS = {"onTimeMs": 8, "hardHitMph": 95, "strikesForOut": 3, "ballRIn": 1.45, "bats": "R", "foulLineDeg": 45,'),
    ("# (TL.Count.STRIKES_FOR_OUT), BALL_R / IN, BATTER.bats; PITCH_TYPES order and names. Checked by stats-check.mjs.",
     "# (TL.Count.STRIKES_FOR_OUT), BALL_R / IN, BATTER.bats, TL.Field.FOUL_LINE_DEG; PITCH_TYPES order and names.\n"
     "# Checked by stats-check.mjs."),
    ("KEEP, BUCKET_MS, BUCKETS, HABIT_MIN, CONSISTENT, MIN_CELL, CENTER_DEG = 40, 15, 13, 4, 0.7, 3, 15",
     "KEEP, BUCKET_MS, BUCKETS, HABIT_MIN, CONSISTENT, MIN_CELL = 40, 15, 13, 4, 0.7, 3"),
    ("    pull = [r for r in fair if PULL_SIGN * bearing(r) >= CENTER_DEG]\n"
     "    center = [r for r in fair if abs(bearing(r)) < CENTER_DEG]\n"
     "    oppo = [r for r in fair if -PULL_SIGN * bearing(r) >= CENTER_DEG]\n",
     "    # The page's fieldOfBearing: thirds of the fair fan, center edges included; pull = the pull foul line's field.\n"
     "    third = PARAMS[\"foulLineDeg\"] / 3\n"
     "    field = lambda b: \"left\" if b < -third else \"right\" if b > third else \"center\"\n"
     "    pull_name = field(PULL_SIGN * PARAMS[\"foulLineDeg\"])\n"
     "    pull = [r for r in fair if field(bearing(r)) == pull_name]\n"
     "    center = [r for r in fair if field(bearing(r)) == \"center\"]\n"
     "    oppo = [r for r in fair if field(bearing(r)) not in (pull_name, \"center\")]\n"),
]
with open(PATH, "rb") as f:
    text = f.read().decode("utf-8")
assert "\r\n" not in text, "expected LF"
for old, new in EDITS:
    n = text.count(old)
    if n != 1:
        raise SystemExit(f"edit hits {n} times, want 1: {old[:60]!r}")
    text = text.replace(old, new)
with open(PATH, "wb") as f:
    f.write(text.encode("utf-8"))
print("patched", PATH)
