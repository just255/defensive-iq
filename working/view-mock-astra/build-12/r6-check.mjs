// SHEET-12 T17: the R6 removal check (Branch A). Reads non-zero while any retired name is still REFERENCED or still
// DEFINED in the live files, and checks at run time that TL.PitchMiss holds only the members the meter law reads.
// Usage: node build-12/r6-check.mjs <b1|b2> [J folder]   (b1: index.html and pitch-check.mjs; b2: all four files)
// Last line: `R6: PASS` or `R6: FAIL <n> hits`; exit 1 on a failure. Lead-written at plan time (plan-12 v2, review 2).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadTL } from "../tl-blocks.mjs";

const RETIRED_MEMBERS = ["MEAN_MISS_IN", "EXCESS_KURTOSIS", "NU", "ANGLE_STEPS", "_unit_mean"];
const RETIRED_METHODS = ["mean_m", "offset", "unit_mean", "angular_mean", "angular_average", "oval_radius", "t_mean"];
const KEPT_PITCH_MISS = ["AXIS_RATIO", "LONG_SD_IN", "POOLED_TILT_DEG", "SHORT_SD_IN", "turned"];
const any = (names) => names.join("|");
const RULES = {
	"index.html": [
		new RegExp(`PitchMiss\\.(${any([...RETIRED_MEMBERS, ...RETIRED_METHODS])})\\b`),
		new RegExp(`^\\s*(${any(RETIRED_MEMBERS)}):`),
		new RegExp(`^\\s*(${any(RETIRED_METHODS)})\\(`),
		/\bcommand:\s*"/,
	],
	"pitch-check.mjs": [
		new RegExp(`PitchMiss\\.(${any([...RETIRED_MEMBERS, ...RETIRED_METHODS])})\\b`),
		/^const (OFFSET_RANDFN|OFFSET_UNIFORMS|MISS_[A-Z_]+|DEG)\b/,
		/\b(missShape|LEAGUE_MISS_IN|LEVEL_LEAGUE|MISS_TOL)\b/,
	],
	"shoot.mjs": [/\b(LEAGUE_MISS_IN|LEVEL_LEAGUE|MISS_TOL|missTol)\b/],
	"strategy-cases.mjs": [/\b(LEAGUE_MISS_IN|LEVEL_LEAGUE|MISS_TOL)\b/],
};
const STAGE_FILES = { b1: ["index.html", "pitch-check.mjs"], b2: Object.keys(RULES) };

const stage = process.argv[2];
const dir = process.argv[3] ?? new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
if (!STAGE_FILES[stage]) {
	throw new Error(`r6-check: stage must be one of ${Object.keys(STAGE_FILES)}, got ${stage}`);
}
let hits = 0;
for (const file of STAGE_FILES[stage]) {
	const lines = readFileSync(join(dir, file), "utf8").split("\n");
	lines.forEach((line, i) => {
		if (RULES[file].some((re) => re.test(line))) {
			hits += 1;
			console.log(`${file}:${i + 1}: ${line.trim().slice(0, 100)}`);
		}
	});
}
const TL = loadTL(["tl-physics", "tl-play", "tl-pitching"], join(dir, "index.html"));
const keys = Object.keys(TL.PitchMiss).sort();
const keysOk = keys.join() === KEPT_PITCH_MISS.join();
if (!keysOk) {
	hits += 1;
	console.log(`TL.PitchMiss members ${keys.join(" ")}; want ${KEPT_PITCH_MISS.join(" ")}`);
}
console.log(hits === 0 ? "R6: PASS" : `R6: FAIL ${hits} hits`);
process.exitCode = hits === 0 ? 0 : 1;
