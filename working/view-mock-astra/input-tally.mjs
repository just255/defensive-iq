// One check row's input tally (SHEET-8 fix round 1): how many inputs the row checked, how many failed, and the first
// few failures. The ONE tally of pitch-check.mjs's rows (node) and shoot.mjs's `strategy` rows, which pass this
// function's source into the page; so it closes over nothing outside itself.

// A new tally: `expect(ok, what)` counts one input (`what` names it when it fails), `ok()` is true when at least one
// input was checked and none failed, and `detail(extra)` is the row's text: the counts, `extra`, the first failures.
export function tally() {
	const FIRST = 3;
	const t = { inputs: 0, failed: 0, first: [] };
	t.expect = (ok, what) => {
		t.inputs += 1;
		if (!ok) {
			t.failed += 1;
			if (t.first.length < FIRST) {
				t.first.push(what);
			}
		}
	};
	t.ok = () => t.inputs > 0 && t.failed === 0;
	t.detail = (extra = "") => `inputs ${t.inputs}, failed ${t.failed}${extra ? ", " + extra : ""}`
		+ (t.first.length ? `; first: ${t.first.join("; ")}` : "");
	return t;
}
