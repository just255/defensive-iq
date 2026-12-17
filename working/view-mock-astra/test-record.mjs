// The record of the tests' last passes, build-18/passed.json, and what it says has to run again. test-all.mjs uses it.
// Each browser spec names the pass it was last run in, and a pass holds the version and the hash of every watched file at that
// time (spec-table.mjs says which are watched). A spec is called again when a file that reaches it is not what it was then.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { readText } from "./read-text.mjs";
import { BROWSER_SPECS, isWatched, specsOf } from "./spec-table.mjs";

export const PASSED = "build-18/passed.json";
// What `node version.mjs stamp` writes in the page's sources is not a change to them (version.mjs has the same line as LINE).
const STAMPED = "page/main/version.js", STAMP = /^const VERSION = \d+;$/m;

// The sha256 of the text of `path`, the same for CRLF and LF line ends.
export const hashOf = (path) => hash(readText(path));
const hash = (text) => createHash("sha256").update(text).digest("hex");

// Every watched file of this folder -> its hash, the stamp left out.
export function watchedFiles() {
	const files = {};
	const walk = (folder) => {
		for (const entry of readdirSync(folder || ".", { withFileTypes: true })) {
			const path = `${folder}${entry.name}${entry.isDirectory() ? "/" : ""}`;
			if (!isWatched(path)) continue;
			if (entry.isDirectory()) walk(path);
			else files[path] = path === STAMPED ? hash(readText(path).replace(STAMP, "")) : hashOf(path);
		}
	};
	walk("");
	return files;
}

// The record, or null when there is none.
export const readRecord = () => existsSync(PASSED) ? JSON.parse(readFileSync(PASSED, "utf8")) : null;

// The watched files that differ between `then` and `now`: path -> "changed", "new" or "removed".
export function changesBetween(then, now) {
	const changes = new Map();
	for (const path of Object.keys({ ...then, ...now }).filter(isWatched).sort()) {
		if (then[path] !== now[path]) changes.set(path, !(path in then) ? "new" : !(path in now) ? "removed" : "changed");
	}
	return changes;
}

// The specs that have to run on `files` (watchedFiles()), in BROWSER_SPECS' order: { spec, passed, because }. `because` has the
// changed files that call for it, path -> how each changed; for a spec with no pass yet, that is every file that reaches it.
export function specsCalled(record, files) {
	const changes = new Map(Object.entries(record?.passes ?? {}).map(([id, pass]) => [id, changesBetween(pass.files, files)]));
	const everyFile = changesBetween({}, files);
	return BROWSER_SPECS.map((spec) => {
		const id = record?.specs[spec], passed = id !== undefined;
		const because = new Map([...(passed ? changes.get(id) : everyFile)].filter(([path]) => (specsOf(path) ?? BROWSER_SPECS).includes(spec)));
		return { spec, passed, because };
	}).filter(({ passed, because }) => !passed || because.size);
}

// What calls for the specs of `called`, a line for each changed file and each spec with no pass.
export function reasons(called) {
	const files = new Map(), never = called.filter(({ passed }) => !passed).map(({ spec }) => spec);
	for (const { spec, because } of called.filter(({ passed }) => passed)) for (const [path, how] of because) {
		if (!files.has(path)) files.set(path, { how, specs: [] });
		files.get(path).specs.push(spec);
	}
	const lines = [...files].map(([path, { how, specs }]) => specsOf(path) ? `${path} ${how}: ${specs.join(", ")}`
		: `${path} ${how}, and it has no row in spec-table.mjs: every spec`);
	return never.length ? [...lines, `no pass on record: ${never.join(", ")}`] : lines;
}

// The record after a run with no failure: the specs of `ran` passed now, and the others keep the pass they have in `previous`.
export function recordOf({ version, sha256, finished, checks, ran, files }, previous) {
	const specs = Object.fromEntries(BROWSER_SPECS.map((spec) => [spec, ran.includes(spec) ? finished : previous.specs[spec]]));
	const passes = { ...previous?.passes, [finished]: { version, files } }, used = Object.values(specs);
	return { version, sha256, finished, checks, specs, passes: Object.fromEntries(Object.entries(passes).filter(([id]) => used.includes(id))) };
}

export const writeRecord = (record) => writeFileSync(PASSED, `${JSON.stringify(record, null, 2)}\n`);

// How many tests the record's run ran, and which specs it carried, under the version each last passed at: one line, for the
// end of a run and for the publish ledger.
export function summary({ checks, specs, passes, finished }) {
	const ran = BROWSER_SPECS.filter((spec) => specs[spec] === finished), carried = new Map();
	for (const spec of BROWSER_SPECS.filter((name) => !ran.includes(name))) {
		const { version } = passes[specs[spec]];
		carried.set(version, [...carried.get(version) ?? [], spec]);
	}
	const lists = [...carried].sort(([a], [b]) => b - a).map(([version, names]) => `v${version}: ${names.join(", ")}`);
	return `${checks.filter((name) => name.endsWith("-check.mjs")).length} node checks and ${ran.length} of ${BROWSER_SPECS.length} browser specs ran and passed`
		+ `${ran.length ? ` (${ran.join(", ")})` : ""}; ${BROWSER_SPECS.length - ran.length} carried${lists.length ? `, last passed at ${lists.join("; ")}` : ""}`;
}
