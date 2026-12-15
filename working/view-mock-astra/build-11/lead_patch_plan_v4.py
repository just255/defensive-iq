import sys
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
edits = [
 ("`check` prints one more result line ('Tap timing', 7 checks)", "`check` prints one more result line ('Tap timing', 8 checks)"),
 ("  4885-4886 and 7063 comments, `fieldOfBearing` split out of `fieldOf`), `shoot.mjs` (section 6 + `rig.tap` stamp +\n  the `check` spec's 3 lines),",
  "  4885-4886 and 7063 comments, `fieldOfBearing` split out of `fieldOf`), `shoot.mjs` (section 6 + `rig.tap` stamp +\n  `kit.finish` + the `check` spec's 3 lines),"),
 ("  the four equal to base2. It reads nothing B1 adds. B2a is the only node runner while it runs.",
  "  the four equal to base2. Its `B2a-tl` suite run reads nothing B1 adds and needs no wait; its first stats-check run\n  waits for `build-11/B1.done` (S1 reads B1's `swingAt`, section 7b). B2a is the only node runner while it runs."),
]
for a, b in edits:
    n = t.count(a)
    if n != 1:
        sys.exit("hits %d: %r" % (n, a[:60]))
    t = t.replace(a, b)
open(p, "w", encoding="utf-8", newline="\n").write(t)
print("ok")
