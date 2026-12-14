import sys
p = sys.argv[1]
L = open(p, encoding="utf8").read().split("\n")
L[31] = ("- At batter power 50: candidates 1, 2 and 4 give 0% at every level. Candidate 3 (Tin-game POWER) clears at 13U (19% of fly balls), HS (25.6%) and MLB (42.9%), not Youth. "
         "Candidate 5 clears at MLB only (11.1%). Candidate 6a clears at MLB only (5.0%). Candidate 6b clears at 13U (5.9%), HS (1.1%, 11 balls) and MLB (32.8%).")
L[32] = ("- Youth clears only at power 99: candidate 3 (7.8%) and candidate 6b (10.4%). Candidate 5 at power 99 reaches Youth's wall at 226 ft but 0.23 m high (no HR).")
L[33] = ("- HS is the hardest wall for the penalty candidates: at power 50 only 6b (1.1%); at power 99 candidate 5 gives 7.9%, 6a 1.1%, 6b 28.8%, candidate 4 0%, candidate 2 0% (383 ft, 1.17 m at the wall), candidate 3 40.0%.")
L[43] = ("Comparison (INFERRED): MLB shares at power 50 are 0% (1, 2, 4), 5.0% (6a), 11.1% (5), 32.8% (6b), 42.9% (3). Against the 9.5%-13.7% MLB band only candidate 5 (11.1%) is inside it; 6a is below it; 6b and 3 are 3-4x above it. At power 99: 8.2% (4), 22.7% (2), 36.7% (6a), 37.4% (5), 48.4% (3), 49.7% (6b). "
         "The proxy samples contacts uniformly, so it overstates hard contact against real hitters; read it to the order of magnitude only. Youth, 13U and HS have no published HR/FB to compare with.")
open(p, "w", encoding="utf8").write("\n".join(L))
