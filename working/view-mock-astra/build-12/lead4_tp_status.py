"""Lead 4: write each test-plan row's status (the last cell) from the build records. Usage: python -B lead4_tp_status.py <test-plan.md>"""
import sys

STATUS = {
    "T0": "run: all pass on de56f69e (B0.done); 2 stale swing shots -> bb-q1238 (ruling 7)",
    "B1": "pass (B1.done; lead 3 re-run: PITCHER: PASS 22, PITCH: PASS 9, R6 b1 PASS; mutants 11/11, B1-mutants.txt)",
    "T9": "pass (B2r2-strategy.txt S12 x4)", "T10": "pass (B2r2-strategy.txt S13 x4)",
    "T11": "pass (B2r2-strategy.txt S14 x4)", "T12": "pass (B2r2-strategy.txt S6 x4)",
    "T14": "pass (B2r2-*.txt: 0 FAIL, console 0; probe 100 taps 0 disagree; swing after ruling 11)",
    "T15": "pass (B2-adopted.txt: 6 adopted, bb-q1238 closed; swing-rig shots bb-q1239, restored)",
    "T17": "pass (B1-r6.txt, B2-r6.txt R6: PASS; B2-r6-grep.txt)", "T18": "pass (B2r2-progress.txt step 6)",
    "T21": "pass (B2.done: 6107394c, 9584fb7e, probe-run list = step 1)",
}
B1_ROWS = {"T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T13", "T16", "T19", "T20"}
path = sys.argv[1]
lines = open(path, encoding="utf8", newline="").read().split("\n")
done = 0
for i, line in enumerate(lines):
    cells = line.split(" | ")
    rid = line[2:].split(" |")[0] if line.startswith("| T") else None
    if not rid:
        continue
    status = STATUS.get(rid) or (STATUS["B1"] if rid in B1_ROWS else None)
    if status is None:
        continue
    assert line.endswith(" |"), rid
    head = line[: line.rstrip(" |").rfind(" | ")]
    lines[i] = head + " | " + status + " |"
    done += 1
open(path, "w", encoding="utf8", newline="").write("\n".join(lines))
print("rows set", done)
