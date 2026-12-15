// SHEET-15 sweep (a record of build-15, not a check of the page's suite): the page's spray, `TL.Contact._spray`, at
// mid-plate and at each plate edge, both hands, dt -60..+60 ms in 5 ms steps, each marked fair (|spray| <= the foul
// line, Field.FOUL_LINE_DEG) or FOUL; then the measured fair range at mid-plate (0.01 ms search) and the sheet's
// condition: mid-plate fair from -50 to +50 ms and foul beyond.
// Run from J: node build-15/sweep15.mjs [page]   (page defaults to index.html; exit 1 if the condition fails)
import { loadTL } from "../tl-blocks.mjs";

const TL = loadTL(["tl-physics"], process.argv[2] ?? "index.html");
const { Contact, Field } = TL;
const MS = Contact.MS_PER_S;
const LINE = Field.FOUL_LINE_DEG;
const fair = (deg) => Math.abs(deg) <= LINE;
const spray = (ms, x, bats) => Contact._spray(ms / MS, x, bats);

const steps = [];
for (let ms = -60; ms <= 60; ms += 5) {
	steps.push(ms);
}
// Plate spots, m (+x first base): the third-base edge, the middle, the first-base edge.
const SPOTS = [["edge -x (3B side)", -Field.PLATE_HALF], ["mid-plate", 0.0], ["edge +x (1B side)", Field.PLATE_HALF]];
console.log(`spray deg at launch, negative = left field; F = foul (|spray| > ${LINE}); dt negative = early`);
console.log(["bats", "spot".padEnd(18), ...steps.map((ms) => `${ms > 0 ? "+" : ""}${ms}`.padStart(7))].join(" "));
for (const bats of [Field.RIGHT, Field.LEFT]) {
	for (const [name, x] of SPOTS) {
		const cells = steps.map((ms) => {
			const deg = spray(ms, x, bats);
			return `${deg.toFixed(1)}${fair(deg) ? " " : "F"}`.padStart(7);
		});
		console.log([bats.padEnd(4), name.padEnd(18), ...cells].join(" "));
	}
}

// The fair range at mid-plate: the widest |dt| (0.01 ms steps) still fair, each side, each hand.
let ok = true;
for (const bats of [Field.RIGHT, Field.LEFT]) {
	for (const dir of [-1, 1]) {
		let last = 0;
		for (let k = 0; k <= 10000; k++) {
			if (!fair(spray(dir * k / 100, 0.0, bats))) {
				break;
			}
			last = k / 100;
		}
		console.log(`mid-plate ${bats} ${dir < 0 ? "early" : "late"}: fair to ${dir < 0 ? "-" : "+"}${last.toFixed(2)} ms`);
	}
	for (const ms of steps) {
		const want = Math.abs(ms) <= 50;
		if (fair(spray(ms, 0.0, bats)) !== want) {
			ok = false;
			console.log(`[FAIL] mid-plate ${bats} ${ms} ms: ${fair(spray(ms, 0.0, bats)) ? "fair" : "foul"}`);
		}
	}
}
console.log(`SWEEP: ${ok ? "PASS" : "FAIL"} mid-plate fair from -50 to +50 ms and foul beyond, both hands`);
process.exitCode = ok ? 0 : 1;
