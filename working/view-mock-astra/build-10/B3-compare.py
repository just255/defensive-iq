"""SHEET-10 B3 step 7: build-10/probe-compare.txt from today's probe table, the new (oval) table, the plan's predicted
table (.proof-10/lead10_oracle_predicted.txt, the oracle on today's taps) and the oracle's table on the new run
(build-10/B3-oracle.txt). Each row whose measured counts differ from the predicted is explained from the two runs'
raw taps (jsonl), or the script prints UNEXPLAINED and exits 1.

Run from J: python -B build-10/B3-compare.py [predicted table] [output]   (the defaults are the job's files)
"""
import json
import math
import re
import sys

TODAY, NEW = "build-10/probe-results.txt", "build-10/probe-results-oval.txt"
ORACLE_NEW = "build-10/B3-oracle.txt"
# Each page's late-gate constant (s): today's page (B1's copy of index.html before the patch), then the new page.
GATE_SOURCES = (("index-v9.html", "TIMING_WINDOW"), ("index.html", "WINDOW_FOUL"))
PREDICTED = sys.argv[1] if len(sys.argv) > 1 else ".proof-10/lead10_oracle_predicted.txt"
OUT = sys.argv[2] if len(sys.argv) > 2 else "build-10/probe-compare.txt"
# The probe's columns shown side by side, and the counts compared with the plan's prediction.
SHOWN = ["swung", "contact", "in_play", "foul", "tip", "whiff:time", "whiff:dist"]
GRADED = ["swung", "contact", "in_play", "foul", "tip"]
NEAR_EDGE = 0.01  # "within 1% of the taper edge", the oracle's own "near edge" column


def table(path):
    """{row: {column: text}} from the first tab table whose header starts with 'row'."""
    lines = open(path, encoding="utf8").read().splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith("row\t"))
    cols = lines[start].split("\t")
    rows = {}
    for line in lines[start + 1:]:
        if not line.strip() or "\t" not in line:
            break
        cells = line.split("\t")
        rows[cells[0]] = dict(zip(cols, cells))
    return rows


def raw_taps(results_path):
    """The jsonl a probe results file names on its 'Raw taps:' line."""
    text = open(results_path, encoding="utf8").read()
    return re.search(r"^Raw taps: (\S+)$", text, re.M).group(1)


def oracle_oval(oracle_path):
    """(rx m, taper reach in rx) from the oracle header: 'rx 0.168500 m = 6.6339 in', 'taper edge 11.6093 in'."""
    head = open(oracle_path, encoding="utf8").readline()
    m = re.search(r"rx ([\d.]+) m = ([\d.]+) in, .*taper edge ([\d.]+) in", head)
    return float(m.group(1)), float(m.group(3)) / float(m.group(2))


def gate_ms(page_path, window):
    """A page's late gate, ms: its Contact window constant `window` in s (old page LATE_TAP_MS = 1000 *
    TIMING_WINDOW, new page MS_PER_S * WINDOW_FOUL)."""
    text = open(page_path, encoding="utf8").read()
    return 1000 * float(re.search(r"^\s*" + window + r": ([\d.]+),", text, re.M).group(1))


def load(jsonl, rows):
    """{(row, key): tap record} for the named rows."""
    out = {}
    for line in open(jsonl, encoding="utf8"):
        r = json.loads(line)
        if r.get("row") in rows:
            out[(r["row"], r["key"])] = r
    return out


def tap_dt(rec):
    """The tap's time from the ideal (ms), also for a tap that did not swing: the row's offset plus the realized stamp
    error (contact-probe.mjs `prepareTap`: T = releaseAt + (flightMs + offMs) * stretch; the stretch is 1 here, which
    `main` checks against every swung tap's own `dt_ms`)."""
    return float(re.search(r"([+-]\d+) ms$", rec["row"]).group(1)) + rec["event"]["stamp"] - rec["prep"]["T"]


def swung_pairs(row, today, new):
    """[(key, new tap, today's tap)] of `row` for every tap the new page swung at."""
    return [(k, new[(r, k)], today[(r, k)]) for (r, k) in new if r == row and new[(r, k)].get("swung")]


def taper_recheck(row, today, new, rx, taper_x):
    """Re-reads each of today's swung taps against the new page's oval: the new read's offset, moved by the slide of
    today's dt instead of the new dt (index.html `read(oval, aimed.add(new Vec2(slide_m, 0.0)), ball)`, so rel.x
    falls by slide_m). The slide's m per ms is measured from the new taps, never typed."""
    taps = swung_pairs(row, today, new)
    rates = [n["slide_m"] / n["dt_ms"] for _, n, _ in taps if abs(n["dt_ms"]) > 0.01]
    rate = sum(rates) / len(rates)
    if max(rates) - min(rates) > 1e-9:
        sys.exit(f"{row}: slide rate not constant ({min(rates)}..{max(rates)} m/ms)")
    res = {"swung": len(taps), "rate": rate, "same_point": 0, "near": 0, "self": 0, "today": 0, "flips": []}
    for key, n, t in taps:
        res["same_point"] += (n["event"]["x"], n["event"]["y"]) == (t["event"]["x"], t["event"]["y"])
        relx = n["off"][0] * rx
        td_new = math.hypot(relx / (rx * taper_x), n["off"][1])
        td_today = math.hypot((relx + rate * (n["dt_ms"] - t["dt_ms"])) / (rx * taper_x), n["off"][1])
        res["near"] += abs(td_new - 1) <= NEAR_EDGE
        res["self"] += (td_new <= 1) == n["contact"]
        hit_today = bool(t.get("swung")) and td_today <= 1
        res["today"] += hit_today
        if hit_today != n["contact"]:
            res["flips"].append((key, n.get("kind"), td_new, td_today, n["dt_ms"], t["dt_ms"]))
    return res


def gate_recheck(row, today, new, gates):
    """Today's swings among the taps the new page swung at, split by today's late gate (both pages: a tap at
    `time>=pitch.releaseAt+(pitch.flightMs+LATE_TAP_MS)*pitch.stretch` returns, so a tap swings only at dt < gate)."""
    gate, new_gate = gates
    taps = [(n, t) for _, n, t in swung_pairs(row, today, new)]
    past = [t for _, t in taps if tap_dt(t) >= gate]
    return {"swung": len(taps), "inside": len(taps) - len(past), "past": len(past),
            "new_past": sum(tap_dt(n) >= new_gate for n, _ in taps),
            "today_swung": sum(bool(t.get("swung")) for _, t in taps),
            "today_swung_past": sum(bool(t.get("swung")) for t in past),
            "today_swung_elsewhere": sum(bool(t.get("swung")) for (r, k), t in today.items()
                                         if r == row and not new[(r, k)].get("swung")),
            "past_dt": [tap_dt(t) for t in past]}


def span(values, fmt):
    """'lo..hi' of `values` in format `fmt`, or 'none'."""
    return f"{min(values):{fmt}}..{max(values):{fmt}}" if values else "none"


def explain(row, p, m, today, new, rx, taper_x, gates):
    """(explained, lines) for a row whose measured counts differ from the predicted."""
    if p["swung"] == m["swung"]:
        r = taper_recheck(row, today, new, rx, taper_x)
        ok = (r["today"] == int(p["contact"]) and r["self"] == r["swung"]
              and int(m["contact"]) - int(p["contact"]) == int(m["in_play"]) - int(p["in_play"]))
        lines = [f"{row}: same {r['swung']} swung taps; {r['same_point']} of them at the same screen point in both runs;"
                 f" {r['near']} within 1% of the taper edge (new read; oracle near-edge column: predicted"
                 f" {p['near edge']}, new {m['near edge']}).",
                 f"  Re-read with today's dt (slide {r['rate'] * 1000:.4f} mm per ms, from the new taps): the new read"
                 f" reproduces the page on {r['self']} of {r['swung']} taps, and today's dt gives {r['today']} contacts"
                 f" = predicted {p['contact']} (measured {m['contact']}).",
                 f"  {len(r['flips'])} taps flip; their td is {span([f[k] for f in r['flips'] for k in (2, 3)], '.5f')}"
                 f" in both runs (on the taper edge) and their dt differs between the runs by"
                 f" {span([abs(f[4] - f[5]) for f in r['flips']], '.4f')} ms (the stamp error):"]
        for key, kind, td_new, td_today, dt_new, dt_today in r["flips"]:
            lines.append(f"    {key}: new {kind} (td {td_new:.5f}, dt {dt_new:+.4f} ms), today"
                         f" {'contact' if td_today <= 1 else 'miss'} (td {td_today:.5f}, dt {dt_today:+.4f} ms)")
        return ok, lines
    r = gate_recheck(row, today, new, gates)
    ok = (r["today_swung"] == int(p["swung"]) == r["inside"] and r["today_swung_past"] == 0 and r["new_past"] == 0
          and r["today_swung_elsewhere"] == 0 and p["contact"] == m["contact"])
    (old_page, old_name), (new_page, new_name) = GATE_SOURCES
    return ok, [f"{row}: the new page swung at {r['swung']} taps (late gate {gates[1]:.0f} ms, {new_page} {new_name};"
                f" {r['new_past']} of them past it); today's page (late gate {gates[0]:.0f} ms, {old_page} {old_name})"
                f" had {r['inside']} of them at dt < {gates[0]:.0f} ms and"
                f" {r['past']} past it (today's dt {span(r['past_dt'], '+.2f')} ms); today swung at {r['today_swung']} of them ({r['today_swung_past']} past"
                f" the gate) and at {r['today_swung_elsewhere']} others = predicted swung {p['swung']}. The"
                " predicted table keeps today's swung set for follow rows (its 'predicted from ideal point' column is"
                f" {p['(predicted from ideal point)']} here); contact {p['contact']} predicted = {m['contact']} measured."]


def main():
    today, new, pred, orc = table(TODAY), table(NEW), table(PREDICTED), table(ORACLE_NEW)
    print(f"rows: today {len(today)}, new {len(new)}, predicted {len(pred)}, oracle-on-new {len(orc)}")
    if not (today and new and pred and orc):
        sys.exit("a table is empty")
    rx, taper_x = oracle_oval(ORACLE_NEW)
    gates = tuple(gate_ms(page, window) for page, window in GATE_SOURCES)
    jsonl_today, jsonl_new = raw_taps(TODAY), raw_taps(NEW)
    out = ["SHEET-10 B3 probe compare. Today = " + TODAY + " (disc page), new = " + NEW + " (oval page).",
           "Raw taps: today " + jsonl_today + ", new " + jsonl_new + ".",
           "Columns per side: " + " ".join(SHOWN) + ". A row new in this job shows '-' for today.", ""]
    out.append("row\ttoday: " + " ".join(SHOWN) + "\tnew: " + " ".join(SHOWN))
    for name, row in new.items():
        old = today.get(name)
        out.append(name + "\t" + (" ".join(old[c] for c in SHOWN) if old else "-") + "\t" + " ".join(row[c] for c in SHOWN))
    missing = [n for n in today if n not in new]
    out.append("Rows of today missing from the new run: " + (", ".join(missing) if missing else "none"))
    out.append("")
    out.append("Plan 'Predicted probe' (" + PREDICTED + ", the oracle on today's taps) beside the measured; 'oracle-new' =")
    out.append("the same oracle on the new run's own taps (" + ORACLE_NEW + "). Edge rows have no predicted table row (plan:")
    out.append("predicted by rule, graded tap by tap by the oracle --check).")
    out.append("row\tpredicted: " + " ".join(GRADED) + "\tmeasured: " + " ".join(GRADED) + "\toracle-new: " + " ".join(GRADED) + "\tverdict")
    differ, oracle_off, unexplained = [], [], []
    for name, row in new.items():
        p, o = pred.get(name), orc.get(name)
        measured = [row[c] for c in GRADED]
        oracle_new = [o[c] for c in GRADED] if o else ["-"] * len(GRADED)
        if oracle_new != measured:
            oracle_off.append(name)
        if not p:
            verdict = "no predicted row (edge row)"
            predicted = ["-"] * len(GRADED)
        else:
            predicted = [p[c] for c in GRADED]
            if predicted == measured:
                verdict = "same"
            else:
                differ.append(name)
                verdict = ("DIFFERS: " + ("same swung count" if predicted[0] == measured[0] else "swung " + predicted[0]
                           + " predicted vs " + measured[0] + " measured") + "; a differing tap set, see below")
        out.append(name + "\t" + " ".join(predicted) + "\t" + " ".join(measured) + "\t" + " ".join(oracle_new) + "\t" + verdict)
    out.append("")
    out.append(f"Rows whose measured counts differ from the plan's predicted: {len(differ)} of"
               f" {sum(1 for n in new if n in pred)} predicted rows" + (": " + ", ".join(differ) if differ else ""))
    out.append(f"Rows whose oracle-on-new counts differ from the measured: {len(oracle_off)}"
               + (": " + ", ".join(oracle_off) if oracle_off else "") + " (" + ORACLE_NEW + " per-tap line: "
               + open(ORACLE_NEW, encoding="utf8").read().strip().splitlines()[-1] + ")")
    out.append("")
    out.append("Why each differing row differs. The oracle grades tap by tap (0 disagree on the new taps), so a count")
    out.append("that differs from the prediction is a differing tap set (the prediction ran on today's taps), not a")
    out.append(f"disagreement. Oval from {ORACLE_NEW}'s header: rx {rx:.6f} m, taper reach {taper_x:.4f} rx; td = the")
    out.append("ball's distance in taper radii (hypot(off.x / taper reach, off.y)), a hit when td <= 1.")
    if differ:
        rows = set(differ)
        t_recs, n_recs = load(jsonl_today, rows), load(jsonl_new, rows)
        print(f"jsonl records: today {len(t_recs)}, new {len(n_recs)} for {len(rows)} differing rows")
        if len(t_recs) != len(n_recs) or not n_recs:
            sys.exit("the two runs' records for the differing rows do not pair up")
        timed = [rec for recs in (t_recs, n_recs) for (r, _), rec in recs.items()
                 if rec.get("swung") and r.endswith(" ms")]
        worst = max((abs(tap_dt(rec) - rec["dt_ms"]) for rec in timed), default=None)
        print(f"tap_dt vs the page's dt_ms: {len(timed)} swung taps of timed differing rows, worst {worst} ms")
        if worst is not None and worst > 1e-3:
            sys.exit("tap_dt does not reproduce the page's dt_ms")
        for name in differ:
            ok, lines = explain(name, pred[name], {**new[name], **orc[name]}, t_recs, n_recs, rx, taper_x, gates)
            out.extend(lines)
            out.append(f"  -> {'EXPLAINED' if ok else 'UNEXPLAINED'}")
            if not ok:
                unexplained.append(name)
    out.append("")
    out.append(f"Differing rows explained: {len(differ) - len(unexplained)} of {len(differ)}; unexplained:"
               f" {', '.join(unexplained) if unexplained else 'none'}")
    open(OUT, "w", encoding="utf8", newline="\n").write("\n".join(out) + "\n")
    print(f"wrote {OUT}: {len(new)} rows, {len(differ)} differ from predicted, {len(unexplained)} unexplained,"
          f" {len(oracle_off)} oracle-new vs measured")
    if unexplained or oracle_off:
        sys.exit(1)


if __name__ == "__main__":
    main()
