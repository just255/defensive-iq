"""SHEET-20 rev 4 prototype: an outfielder's throw always goes to the cutoff man. Run from build-21/: python -B cutoff4.py"""
src = open('../artifacts/SHEET-20/rev3/cutoff.py', encoding='utf-8').read().replace("open('cut.html'", "open('cut4.html'")
def swap(a, b):
    global src
    assert src.count(a) == 1, (src.count(a), a); src = src.replace(a, b)
# every throw of his, not only when nobody can be put out; his own run to a base stays
swap("if (pick === null && this._cutoff_k >= 0 && k === this._primary.fielder && this._live_runners().length > 0) {\n				this._plan = this._cutoff_throw();\n				this._carry = null;",
     "const relay = (pick === null || !pick.carry) && this._cutoff_k >= 0 && k === this._primary.fielder && this._live_runners().length > 0;\n			if (relay) {\n				pick = null;\n				this._plan = this._cutoff_throw() ?? { kind: Choice.HOLD };\n				this._carry = null;")
swap('''sub("""			if (pick === null) {''', '''sub("const pick = Choice.pick(cands, deliveries);", "let pick = Choice.pick(cands, deliveries);")
sub("""			if (pick === null) {''')
swap('			throw new Error("no cutoff throw");', '			return null;')
# the line-up compares direct throws only, never his own run
swap("delivery: Throw.delivery(rec, base, this._cover_time(base), this.t) })));",
     "delivery: { t: Math.max(Throw.throw_times(rec, base, this.t).arrive_t, this._cover_time(base)) } })));")
exec(src)
