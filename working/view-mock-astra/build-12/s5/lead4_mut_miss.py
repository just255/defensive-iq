"""Lead 4 mutant MU-s5-miss<k> (SHEET-12 ruling 10): a page copy whose makePitch scales the throw's miss by k, the
aim left alone, so S5's own-band clause (each group lands most in its aimed band) must fail. Measured: k = 10 still
passes S5 (build-12/s5/mu-miss10.txt, smallest aimed-band share 44.5).
Usage: python -B lead4_mut_miss.py <page copy> <k>
"""
import sys

p, k = sys.argv[1], int(sys.argv[2])
old = "  const miss = thrown.shift;\n"
new = "  const miss = [%d * thrown.shift[0], %d * thrown.shift[1]];\n" % (k, k)
s = open(p, encoding="utf8", newline="").read()
print("matches", s.count(old))
assert s.count(old) == 1
open(p, "w", encoding="utf8", newline="").write(s.replace(old, new))
