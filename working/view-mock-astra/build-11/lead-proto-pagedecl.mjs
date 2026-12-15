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

// ---- plan v4 (review 3 finding 2): S1's pitches and swings through the PAGE's own functions ----
// B1's swingAt edit (sheet-B1 step 1, exact text) applied to a scratch copy of the page, each replacement once.
const B1PAGE = new URL("lead-proto-b1page.html", import.meta.url);
{
	let text = readFileSync(PAGE, "utf8");
	const edits = [
		["  const type = swingType(level), tap = elapsedMs / 1000;",
			"  const type = swingType(level), judged = elapsedMs + CONTACT_POSE_MS;"],
		["click_t: tap - TL.Swing.swing_time(type),", "click_t: judged / 1000 - TL.Swing.swing_time(type),"],
		["  return { point, timingMs: elapsedMs - pitch.flightMs, aimIn: point.distanceTo(pitch.crossing) / IN, contact };",
			"  return { point, tapMs: elapsedMs, timingMs: judged - pitch.flightMs,\n" +
			"    aimIn: point.distanceTo(pitch.crossing) / IN, contact };"],
	];
	for (const [a, b] of edits) {
		const n = text.split(a).length - 1;
		if (n !== 1) throw new Error(`B1 edit hits ${n} times: ${a}`);
		text = text.replace(a, b);
	}
	const { writeFileSync } = await import("node:fs");
	writeFileSync(B1PAGE, text);
	const swingLines = text.split("\n").filter((l) => /judged|tapMs/.test(l));
	console.log("b1 lines", JSON.stringify(swingLines.map((l) => l.length)));
}
// The stand-in for the page's `v` (THREE.Vector3 comes from a CDN; node has none): a TL.Vec3 whose `distanceTo` is
// TL's own `distance_to`. Only x, y, z and distanceTo are read by throwPitch, fromTL, toTL and swingAt.
const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const ZONE_WIDTH_IN = pageDecl(PAGE, "ZONE_WIDTH_IN");
const PLATE_W = pageDecl(PAGE, "PLATE_W", { ZONE_WIDTH_IN, IN });
const PLATE_DEPTH = pageDecl(PAGE, "PLATE_DEPTH", { ZONE_WIDTH_IN, IN });
const CATCH_DEPTH = pageDecl(PAGE, "CATCH_DEPTH", { IN });
const CONTACT_POSE_MS = pageDecl(PAGE, "CONTACT_POSE_MS");
const PITCH_TYPES = pageDecl(PAGE, "PITCH_TYPES");
const BATTER = pageDecl(PAGE, "BATTER");
const zoneOf = pageDecl(PAGE, "zoneOf", { PLATE_W });
const cellOf = pageDecl(PAGE, "cellOf");
const plateTarget = pageDecl(PAGE, "plateTarget", { TL, cellOf, zoneOf });
const inCallZone = pageDecl(PAGE, "inCallZone", { TL, plateTarget, zoneOf });
const toTL = pageDecl(PAGE, "toTL", { TL, PLATE_DEPTH });
const fromTL = pageDecl(PAGE, "fromTL", { v, PLATE_DEPTH });
const throwPitch = pageDecl(PAGE, "throwPitch", { TL, plateTarget, toTL, fromTL, CATCH_DEPTH, PLATE_DEPTH });
const swingType = pageDecl(PAGE, "swingType", { TL });
const batterFor = pageDecl(PAGE, "batterFor", { BATTER, IN, TL });
const swingAt = pageDecl(B1PAGE, "swingAt", { TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor });
const level = LEVELS["13u"];
// A page-shaped pitch of PITCH_TYPES[t] at the Count's (x, y), thrown from TL's own release point.
const pitchOf = (t, x, y) => {
	const p = { type: PITCH_TYPES[t], speed: level.mph * PITCH_TYPES[t].speedRatio, x, y };
	p.inZone = inCallZone(p, level);
	return throwPitch(p, fromTL(TL.Field.release_point(TL.Field.RIGHT)), level);
};
const p0 = pitchOf(0, 0, 0);
console.log("pitch", JSON.stringify({ inZone: p0.inZone, flightMs: +p0.flightMs.toFixed(3),
	crossing: [p0.crossing.x, p0.crossing.y, p0.crossing.z].map((n) => +n.toFixed(4)), caughtMs: +p0.caughtMs.toFixed(1) }));
// The swing whose judged contact is `dt` ms late, the tap `dx`, `dy` inches off the crossing.
const swingOf = (p, dt, dx, dy) => swingAt(p, v(p.crossing.x + dx * IN, p.crossing.y + dy * IN, p.crossing.z),
	p.flightMs + dt - CONTACT_POSE_MS, level);
const s0 = swingOf(p0, 0, 0, 0);
console.log("swing0", JSON.stringify({ tapMs: +s0.tapMs.toFixed(3), timingMs: s0.timingMs, aimIn: s0.aimIn,
	kind: s0.contact.kind, contact: s0.contact.contact, dt_ms: s0.contact.dt_ms }));
// One case per class: the first (dt, dy) on a grid that gives it, dx 0.
const cls = (s) => {
	const c = s.contact;
	if (c.kind === "swinging_strike") return c.contact ? "foul tip" : "whiff";
	if (c.kind === "foul") return "foul back";
	const land = TL.Flight.predict(c.state.contact_at, c.state.velocity, undefined, c.state.spin).landing;
	const b = TL.Field.bearing_of(land);
	return Math.abs(b) > TL.Field.FOUL_LINE_DEG ? "in play foul" : "in play fair";
};
const found = {};
for (const dt of [0, -10, 10, -20, 20, -30, 30, -40, 40, -60, 60, -80, 80]) {
	for (let dy = 0; dy <= 6; dy += 0.25) {
		for (const sy of [1, -1]) {
			const s = swingOf(p0, dt, 0, sy * dy), k = cls(s);
			if (!found[k]) {
				const c = s.contact;
				found[k] = { dt, dy: sy * dy, kind: c.kind, contact: c.contact, timing_miss: c.timing_miss,
					exit: +c.exit_mph.toFixed(2), launch: +c.launch_deg.toFixed(2), spray: +c.spray_deg.toFixed(2),
					offY: +c.oval.off.y.toFixed(3) };
			}
		}
	}
}
for (const k of ["whiff", "foul tip", "foul back", "in play foul", "in play fair"]) console.log("case", k, JSON.stringify(found[k] ?? null));
console.log("play rulings", TL.Play.FOUL, TL.Play.FAIR);
// The six S1 inputs the plan fixes (v4 section 7b): [name, pitch, swing or null].
const pt = pitchOf(1, 1.6, -0.4);
for (const [name, p, s] of [["take", pt, null], ["whiff", p0, swingOf(p0, 0, 0, 4)],
	["foul tip", p0, swingOf(p0, 0, 0, 3.75)], ["foul back", p0, swingOf(p0, 0, 0, 3)],
	["in play foul", p0, swingOf(p0, -30, 0, 0)], ["in play fair", p0, swingOf(p0, 12, 1, 0)]]) {
	console.log("S1", name, JSON.stringify({ kind: p.type.kind, inZone: p.inZone, flightMs: +p.flightMs.toFixed(3),
		cls: s ? cls(s) : "take", timingMs: s ? +s.timingMs.toFixed(6) : null, tapMs: s ? +s.tapMs.toFixed(3) : null,
		aimIn: s ? +s.aimIn.toFixed(4) : null }));
}
