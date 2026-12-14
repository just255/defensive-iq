"""Print every Tin (baseball-game-tin HEAD) line plan-10 cites, read with git show."""
import subprocess

REPO = "E:/dev/baseball-game-tin"
CITES = [
    ("at_bat.gd", 2137, 2137), ("hit_oval.gd", 33, 33), ("hit_oval.gd", 47, 47), ("hit_oval.gd", 55, 55),
    ("hit_oval.gd", 57, 58), ("hit_oval.gd", 110, 119), ("hitter.gd", 94, 95), ("hitter.gd", 101, 102),
    ("swing_types.gd", 18, 18), ("swing_types.gd", 64, 64), ("oval_gate.gd", 29, 39), ("contact.gd", 75, 75),
    ("contact.gd", 88, 88), ("batted_ball.gd", 103, 103), ("contact.gd", 97, 99), ("contact.gd", 109, 110),
    ("hit_oval.gd", 194, 195), ("hit_oval.gd", 206, 206), ("hit_oval.gd", 229, 229), ("hit_oval.gd", 244, 245),
    ("batted_ball.gd", 284, 284), ("batted_ball.gd", 705, 707), ("batted_ball.gd", 364, 367),
    ("batted_ball.gd", 562, 562), ("aim_modes.gd", 332, 340),
]
cache = {}
for f, a, b in CITES:
    if f not in cache:
        out = subprocess.run(["git", "-C", REPO, "show", "HEAD:scripts/game/" + f],
                             capture_output=True, text=True, encoding="utf-8")
        cache[f] = out.stdout.splitlines() if out.returncode == 0 else None
    lines = cache[f]
    print("== %s:%d-%d" % (f, a, b))
    if lines is None:
        print("   NOT FOUND")
        continue
    for n in range(a, b + 1):
        print("   %d: %s" % (n, lines[n - 1].rstrip()[:150] if n <= len(lines) else "<past end>"))
