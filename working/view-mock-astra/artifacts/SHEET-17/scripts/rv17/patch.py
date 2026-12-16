import pathlib
d = pathlib.Path(__file__).resolve().parent
s = (d / "shoot.mjs").read_text(encoding="utf-8")
old = "await forgiveSpec({go,"
assert s.count(old) == 1
(d / "shoot.mjs").write_text(s.replace(old, "await forgiveSpec({call,go,"), encoding="utf-8", newline="\n")
