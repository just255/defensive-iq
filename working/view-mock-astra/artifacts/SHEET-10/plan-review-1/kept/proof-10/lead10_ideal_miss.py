"""List the ideal-row taps the oracle calls a miss, with where the ball crossed relative to the level's zone.
Run: python -B .proof-10/lead10_ideal_miss.py <probe-run.jsonl>"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lead10_oracle as O  # noqa: E402

for line in open(sys.argv[1], encoding="utf8"):
    r = json.loads(line)
    if r["row"] != "ideal" or not r.get("swung"):
        continue
    lv = r["pitch"]["level"]
    c = r["prep"]["crossing"]
    contact, kind, rd = O.judge(lv, r["point"], c, r["dt_ms"] / 1000.0)
    lo, hi = O.ZONES[lv]
    above = (c[1] - hi) / O.IN
    below = (lo - c[1]) / O.IN
    side = (abs(c[0]) - O.PLATE_HALF) / O.IN
    if not contact or kind != "in_play":
        print(f"{r['key']}\t{kind if contact else 'MISS'}\tabove top {above:+.2f} in\tbelow bottom {below:+.2f} in"
              f"\toff plate {side:+.2f} in\tdy {rd['dy']:+.3f}\ttd {rd['td']:.3f}")
