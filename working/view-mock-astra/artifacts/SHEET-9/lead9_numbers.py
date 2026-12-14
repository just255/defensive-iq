# SHEET-9 lead: the design-fit numbers in the park-home GROUP frame (origin = backstop field face at the center line,
# z = metres behind it), from park-astra/geometry.json (measured live by park-shoot.mjs), and the baseline draw calls
# and triangles per view from park-astra/numbers.json. Run: python -B lead9_numbers.py
import json, math, os
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "park-astra")
g = json.load(open(os.path.join(root, "geometry.json")))
n = json.load(open(os.path.join(root, "numbers.json")))
print("level  backstopZ  flank: |x| <= c + z (c)  look camera (x,y,z) group frame   lowest orbit (default dist)  turf ends at z")
cs = []
for lv in ["youth", "13u", "hs", "mlb"]:
    r = g[lv]
    bz = r["backstopZ"]
    c = r["foulStandsNearEndAlongLine"] * math.sqrt(2) + bz   # x - z_plate = along*sqrt2, z_plate = z + bz
    cs.append(c)
    cam = r["lookDefaultCamera"]
    low = r["lookLowestAtDefaultDistance"]
    print(f"{lv:6} {bz:8.3f}   c = {c:6.2f}   ({cam[0]:.2f}, {cam[1]:.2f}, {cam[2]-bz:.2f})"
          f"   ({low[0]:.2f}, {low[1]:.2f}, {low[2]-bz:.2f})   {r['turfBehindHomeEndsAtZ']-bz:.2f}")
print("binding flank constant c (min over levels):", round(min(cs), 2),
      "; gap at the front corners (c - halfWidth 12.192) per level:", [round(c - 12.192, 2) for c in cs])
print("\nbaseline per view (calls, triangles):")
for k, row in n.items():
    if "base" in row:
        print(f"  {k:15} {row['base']['calls']:4} {row['base']['triangles']:7}")
