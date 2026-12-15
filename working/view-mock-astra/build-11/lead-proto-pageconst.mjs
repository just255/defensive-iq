// Plan-time prototype (lead, plan v2): one page reader `pageConst` and one loader `loadPage`, as plan v2 section 7a
// specifies. Reads the base page; prints each value. Not a check; the builder writes the real ones in tl-blocks.mjs.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadTL } from "../tl-blocks.mjs";

const PAGE = new URL("../index.html", import.meta.url);

function pageConst(page, name, scope = {}) {
	const lines = readFileSync(page, "utf8").split("\n");
	const head = new RegExp(`^const (?:.*[ ,])?${name} = `);
	const starts = lines.flatMap((line, i) => (head.test(line) ? [i] : []));
	if (starts.length !== 1) {
		throw new Error(`pageConst: ${page} has ${starts.length} top-level const lines declaring ${name}, want 1`);
	}
	let depth = 0;
	for (let i = starts[0]; i < lines.length; i++) {
		for (const c of lines[i]) {
			depth += "([{".includes(c) ? 1 : ")]}".includes(c) ? -1 : 0;
		}
		if (depth === 0 && /;\s*(\/\/.*)?$/.test(lines[i])) {
			const statement = lines.slice(starts[0], i + 1).join("\n");
			try {
				return vm.runInContext(`${statement}\n${name}`, vm.createContext({ ...scope }));
			} catch (e) {
				throw new Error(`pageConst: ${name} at ${page} line ${starts[0] + 1}: ${e.message}`);
			}
		}
	}
	throw new Error(`pageConst: ${name} at ${page} line ${starts[0] + 1}: no end of statement`);
}

const TL = loadTL(["tl-physics", "tl-play", "tl-pitching"], PAGE);
const IN = pageConst(PAGE, "IN");
const out = {
	ON_TIME_MS: pageConst(PAGE, "ON_TIME_MS"),
	HARD_HIT_MPH: pageConst(PAGE, "HARD_HIT_MPH"),
	CONTACT_POSE_MS: pageConst(PAGE, "CONTACT_POSE_MS"),
	FENCE_H: pageConst(PAGE, "FENCE_H"),
	ballRIn: pageConst(PAGE, "BALL_R", { IN, ZONE_WIDTH_IN: pageConst(PAGE, "ZONE_WIDTH_IN") }) / IN,
	PITCH_TYPES: pageConst(PAGE, "PITCH_TYPES").map((t) => [t.kind, t.name]),
	BATTER: pageConst(PAGE, "BATTER"),
	STRIKES_FOR_OUT: TL.Count.STRIKES_FOR_OUT,
	LATE_TAP_MS: pageConst(PAGE, "LATE_TAP_MS", { TL }),
};
console.log(JSON.stringify(out));
for (const bad of ["NO_SUCH_NAME", "LATE_TAP_MS"]) {
	try {
		pageConst(PAGE, bad);
		console.log("no throw", bad);
	} catch (e) {
		console.log("throws:", e.message);
	}
}
const FIELD = new URL("lead-proto-field.html", import.meta.url);
const f = pageConst(FIELD, "fieldOfBearing", { TL });
console.log("field", [-45, -15.0001, -15, 0, 15, 15.0001, 45].map((b) => f(b)).join(" "));
