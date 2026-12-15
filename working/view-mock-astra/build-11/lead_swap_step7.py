import sys
p, new = sys.argv[1], open(sys.argv[2], encoding="utf-8").read()
lines = open(p, encoding="utf-8").read().split("\n")
s = [i for i, l in enumerate(lines) if l.startswith("7. `tap-timing-proof.mjs` (new)")]
e = [i for i, l in enumerate(lines) if l.startswith("8. `contact-probe.mjs` `prepareTap`")]
assert len(s) == 1 and len(e) == 1 and s[0] < e[0]
out = lines[:s[0]] + new.rstrip("\n").split("\n") + lines[e[0]:]
open(p, "w", encoding="utf-8", newline="\n").write("\n".join(out))
print("replaced lines", s[0] + 1, "to", e[0])
