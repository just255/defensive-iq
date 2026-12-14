"""Compare batterCheck rows of two `node shoot.mjs batter` logs, ignoring the deleted skinnedVertex0 field."""
import json
import sys


def rows(path):
    out = []
    for line in open(path, encoding="utf-8"):
        if line.startswith("Batter "):
            _, size, body = line.rstrip("\n").split(" ", 2)
            data = json.loads(body)
            data.pop("skinnedVertex0", None)
            out.append((size, data))
    return out


before, after = rows(sys.argv[1]), rows(sys.argv[2])
print("rows before", len(before), "after", len(after))
differ = 0
for (sb, b), (sa, a) in zip(before, after):
    same = sb == sa and b == a
    differ += not same
    print("same" if same else "DIFFER", sa, a["level"], "batterPixels", b["batterPixels"], "->", a["batterPixels"])
print("rows compared", min(len(before), len(after)), "differ", differ)
sys.exit(1 if differ or len(before) != len(after) or not before else 0)
