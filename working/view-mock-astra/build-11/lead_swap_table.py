import sys
plan, table = sys.argv[1], sys.argv[2]
text = open(plan, encoding="utf-8").read()
new = open(table, encoding="utf-8").read()
start = text.index("| responsibility | lands in (file, function)")
end = text.index("\n## 6.")
old = text[start:end]
assert old.count("\n|") >= 18, old.count("\n|")
text = text[:start] + new.rstrip("\n") + "\n" + text[end:]
text = text.replace("## 5. Placement (gate g-1508)", "## 5. Placement (gates g-1508, g-1510)")
open(plan, "w", encoding="utf-8", newline="").write(text)
print("swapped", len(old.splitlines()), "->", len(new.splitlines()), "lines")
