"""Replaces plan-11.md from '## 6.' to the end with lead-plan-tail.md. Run: python -B lead_swap_tail.py"""
import os

here = os.path.dirname(os.path.abspath(__file__))
plan = os.path.join(here, "plan-11.md")
text = open(plan, encoding="utf-8").read()
start = text.index("\n## 6. ")
tail = open(os.path.join(here, "lead-plan-tail.md"), encoding="utf-8").read()
open(plan, "w", encoding="utf-8", newline="").write(text[:start + 1] + tail)
print("plan lines", (text[:start + 1] + tail).count("\n"))
