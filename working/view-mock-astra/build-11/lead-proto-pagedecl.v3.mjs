// Plan-time prototype (lead, plan v3): the one page reader `pageDecl` (v2's pageConst widened to `function NAME(`
// declarations) as plan v3 section 7b specifies. Reads the base page and the planned fieldOfBearing text; prints each
// value. Not a check; the builder writes the real one in tl-blocks.mjs.
// Limit (stated in the real function's comment too): the bracket count also counts brackets inside strings and
// comments, so a statement with an unbalanced bracket in a string is not readable - it throws, never misreads.
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { loadTL } from "../tl-blocks.mjs";

const PAGE = new URL("../index.html", import.meta.url);

function pageDecl(page, name, scope = {}) {
	const lines = readFileSync(page, "utf8").split("\n");
	const head = new RegExp(`^(?:const (?:.*[ ,])?${name} = |function ${name}\\()`);
	const starts = lines.flatMap((line, i) => (head.test(line) ? [i] : []));
	if (starts.length !== 1) {
		throw new Error(`pageDecl: ${page} has ${starts.length} top-level declarations of ${name}, want 1`);
	}
	const isFunction = lines[starts[0]].startsWith("function ");
	let depth = 0;
	let opened = false;
	for (let i = starts[0]; i < lines.length; i++) {
		for (const c of lines[i]) {
			depth += "([{".includes(c) ? 1 : ")]}".includes(c) ? -1 : 0;
			opened ||= c === "{";
		}
		const ends = isFunction ? opened && depth === 0 : depth === 0 && /;\s*(\/\/.*)?$/.test(lines[i]);
		if (ends) {
			const statement = lines.slice(starts[0], i + 1).join("\n");
			try {
				return vm.runInContext(`${statement}\n${name}`, vm.createContext({ ...scope }));
			} catch (e) {
				throw new Error(`pageDecl: ${name} at ${page} line ${starts[0] + 1}: ${e.message}`);
			}
		}
	}
	throw new Error(`pageDecl: ${name} at ${page} line ${starts[0] + 1}: no end of declaration`);
}

const TL = loadTL(["tl-physics", "tl-play", "tl-pitching"], PAGE);
const IN = pageDecl(PAGE, "IN");
const LEVELS = pageDecl(PAGE, "LEVELS", { IN });
const playField = pageDecl(PAGE, "playField", { FENCE_H: pageDecl(PAGE, "FENCE_H"), LEVELS });
const fence = Object.fromEntries(Object.keys(LEVELS).map((k) => {
	const park = TL.PlayCount.park_of(playField(LEVELS[k]));
	return [k, [0, 20, 45].map((b) => +TL.Units.ft(park.radius_at(b)).toFixed(3))];
}));
const out = {
	ON_TIME_MS: pageDecl(PAGE, "ON_TIME_MS"),
	HARD_HIT_MPH: pageDecl(PAGE, "HARD_HIT_MPH"),
	CONTACT_POSE_MS: pageDecl(PAGE, "CONTACT_POSE_MS"),
	ballRIn: pageDecl(PAGE, "BALL_R", { IN, ZONE_WIDTH_IN: pageDecl(PAGE, "ZONE_WIDTH_IN") }) / IN,
	PITCH_TYPES: pageDecl(PAGE, "PITCH_TYPES").map((t) => [t.kind, t.name]),
	BATTER: pageDecl(PAGE, "BATTER"),
	LEVELS_wallFt: Object.fromEntries(Object.entries(LEVELS).map(([k, l]) => [k, l.wallFt])),
	fenceFt_at_0_20_45: fence,
	bearing_ground: [TL.Field.bearing_of({ x: -150, z: -300 }).toFixed(4), TL.Field.ground_distance({ x: -150, z: -300 }).toFixed(4)],
};
console.log(JSON.stringify(out));
const FIELD = new URL("lead-proto-field.html", import.meta.url);
const f = pageDecl(FIELD, "fieldOfBearing", { TL });
console.log("field", [-45, -15.0001, -15, 0, 15, 15.0001, 45].map((b) => f(b)).join(" "));
for (const bad of ["NO_SUCH_NAME", "LATE_TAP_MS", "fieldOf"]) {
	try {
		const v = pageDecl(bad === "fieldOf" ? FIELD : PAGE, bad);
		console.log("read", bad, typeof v);
	} catch (e) {
		console.log("throws:", e.message.replace(/file:\/\/\S+/, "<page>"));
	}
}
