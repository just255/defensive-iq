import sys
p = sys.argv[1]
old = "rings = PitchingPlans._along(at, AttackZones.band_middle(AttackZones.SHADOW));"
s = open(p, encoding="utf8").read()
print("matches", s.count(old))
assert s.count(old) == 1
open(p, "w", encoding="utf8", newline="").write(s.replace(old, old.replace("SHADOW", "CHASE")))
