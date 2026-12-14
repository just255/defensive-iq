// B2's C2: each node mutant is a copy of index.html with one exact-text edit (old text counted: exactly once), run
// through backstop-check.mjs; one line per mutant appended to build-9/B2-mutants.txt. Run from anywhere:
// node build-9/B2-mutants.mjs
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const J = fileURLToPath(new URL("../", import.meta.url));
const PAGE = J + "index.html";
const LOG = J + "build-9/B2-mutants.txt";
const PAGE_MD5 = "7af1eaa38704b1850503514d268f61a8";

const STRIP_LINE = "return p.sub(front).length_squared() <= p.sub(side).length_squared() ? front : side;";
const M9_BLOCK = "\t\tif (!(D > 0)) {\n\t\t\tthrow new Error(\"park_of: field.backstopFt must be a positive number of"
	+ " feet, got \" + field.backstopFt);\n\t\t}\n";
const MUTANTS = [
	["M2", "return ParkGeom.foul_crossing(wall, a, b);", "return null;", ["K1"]],
	["M3", "NET_H: BACKSTOP.netH,", "NET_H: BACKSTOP.wallH,", ["K1"]],
	["M5", "&& !behind_backstop(p);", ";", ["K2", "K4"]],
	["M7", STRIP_LINE, "return front;", ["K3"]],
	["M8", STRIP_LINE, "return side;", ["K3"]],
	["M9", M9_BLOCK, "", ["K5"]],
	["M10", "if (best === null || t < best.t) {", "if (best === null || t > best.t) {", ["K6"]],
	["M13", "const {rise, run} = STAND_STEP;", "const {run} = STAND_STEP, rise = .34;", ["K7", "K8"]],
	["M14", "backstopFt: 25, ", "", ["K0"]],
];
// M14 also runs pitch-check on its copy: these rows must print [FAIL].
const PITCH_ROWS = { M14: ["P3", "P4"] };

const hash = (alg, path) => createHash(alg).update(readFileSync(path)).digest("hex");
const failLines = (out) => out.split("\n").filter((l) => l.startsWith("[FAIL] "));
const failsRow = (fails, id) => fails.some((l) => l.startsWith(`[FAIL] ${id} `));
const rowOf = (l) => l.slice("[FAIL] ".length).split(" ")[0];

function log(line) {
	console.log(line);
	appendFileSync(LOG, line + "\n");
}

if (existsSync(LOG)) {
	throw new Error(LOG + " exists; never overwrite evidence");
}
if (hash("md5", PAGE) !== PAGE_MD5) {
	throw new Error("index.html md5 is not " + PAGE_MD5);
}
let killed = 0;
for (const [id, oldText, newText, rows] of MUTANTS) {
	const page = readFileSync(PAGE, "utf8");
	const count = page.split(oldText).length - 1;
	if (count !== 1) {
		log(`${id} NOT RUN: old text occurs ${count} times`);
		continue;
	}
	const dir = `${J}.proof-9/mut/${id}/`;
	mkdirSync(dir, { recursive: true });
	const copy = dir + "index.html";
	copyFileSync(PAGE, copy);
	writeFileSync(copy, readFileSync(copy, "utf8").replace(oldText, () => newText));
	const sha = hash("sha256", copy);
	if (hash("md5", copy) === PAGE_MD5) {
		log(`${id} NOT RUN: the copy equals index.html`);
		continue;
	}
	const run = spawnSync(process.execPath, [J + "backstop-check.mjs", copy], { encoding: "utf8" });
	const out = run.stdout + run.stderr;
	writeFileSync(`${J}build-9/B2-mut-${id}.txt`, out);
	const fails = failLines(out);
	const missing = rows.filter((r) => !failsRow(fails, r));
	const others = [...new Set(fails.map(rowOf).filter((r) => !rows.includes(r)))];
	const verdict = missing.length ? `SURVIVED (no [FAIL] ${missing.join(", ")})` : `KILLED on ${rows.join(", ")}`;
	killed += missing.length ? 0 : 1;
	log(`${id} ${verdict} | exit ${run.status} | sha256 ${sha} | other rows failed: ${others.join(", ") || "none"} `
		+ `| first [FAIL]: ${fails[0] || "none"}`);
	const pitch = PITCH_ROWS[id] && spawnSync(process.execPath, [J + "pitch-check.mjs", copy], { encoding: "utf8" });
	const pitchOut = pitch ? pitch.stdout + pitch.stderr : "";
	if (pitch) {
		writeFileSync(`${J}build-9/B2-mut-${id}-pitch.txt`, pitchOut);
	}
	for (const pitchRow of PITCH_ROWS[id] || []) {
		const line = failLines(pitchOut).find((l) => l.startsWith(`[FAIL] ${pitchRow} `));
		log(`${id} pitch-check ${pitchRow} ${line ? "FAIL" : "NOT FAILED"} | exit ${pitch.status} | `
			+ `${line ? line.slice(0, 220) : "none"}`);
	}
	if (hash("md5", PAGE) !== PAGE_MD5) {
		throw new Error("index.html md5 changed after " + id);
	}
}
log(`killed ${killed} of ${MUTANTS.length}; index.html md5 ${hash("md5", PAGE)}`);
process.exitCode = killed === MUTANTS.length ? 0 : 1;
