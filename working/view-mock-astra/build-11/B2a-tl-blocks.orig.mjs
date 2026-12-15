// The node checks' shared kit (physics-check.mjs, play-check.mjs, pitch-check.mjs, backstop-check.mjs): the one place
// the ports' sources and the page's LEVELS table are read, the seeded uniform, and the [PASS]/[FAIL] tally.

import { readFileSync } from "node:fs";
import vm from "node:vm";

// The page the node checks read when none is given: the index.html beside this file.
export const DEFAULT_PAGE = new URL("index.html", import.meta.url);

// The page a check was given as its first argument (a path, e.g. a mutant copy), else DEFAULT_PAGE.
export function argPage() {
	return process.argv[2] ?? DEFAULT_PAGE;
}

// Runs the page's classic script blocks `<script id="<id>">`, in `ids` order, in ONE vm context, so the checks test
// the code the page runs, and returns the `globalThis.TL` they built. `page` is a URL or a path (a string is resolved
// from the current directory); the default is DEFAULT_PAGE. Throws if a block is missing.
export function loadTL(ids, page = DEFAULT_PAGE) {
	const text = readFileSync(page, "utf8");
	const context = vm.createContext({ console });
	for (const id of ids) {
		const found = text.match(new RegExp(`<script id="${id}">\\n([\\s\\S]*?)\\n</script>`));
		if (!found) {
			throw new Error(`${page} has no <script id="${id}"> block`);
		}
		vm.runInContext(found[1], context, { filename: `${id}.js` });
	}
	return context.TL;
}

// The page's `const LEVELS = {` table, the one reader of its text for the node checks: per row key ("youth", "13u",
// ...), {label, baseFt, wallFt, backstopFt, zone: [bottom, top]} read from the row's first line. Throws on a row that
// lacks one of them, or on a table with fewer than four rows.
export function pageLevels(page = DEFAULT_PAGE) {
	const text = readFileSync(page, "utf8");
	const table = text.match(/^const LEVELS = \{\n([\s\S]*?)\n\};$/m);
	if (!table) {
		throw new Error(`pageLevels: ${page} has no "const LEVELS = {" table`);
	}
	const fields = {
		label: [/\blabel:\s*"([^"]+)"/, String],
		baseFt: [/\bbaseFt:\s*([\d.]+)/, Number],
		wallFt: [/\bwallFt:\s*([\d.]+)/, Number],
		backstopFt: [/\bbackstopFt:\s*([\d.]+)/, Number],
		zone: [/\bzone:\s*\[([\d.]+),\s*([\d.]+)\]/, null],
	};
	const levels = {};
	// A row's first line has exactly two leading spaces; its continuation (`           bat: {`) has more.
	for (const row of table[1].matchAll(/^ {2}"?(\w+)"?:\s*\{(.*)$/gm)) {
		const level = {};
		for (const [name, [pattern, as]] of Object.entries(fields)) {
			const found = row[2].match(pattern);
			if (!found) {
				throw new Error(`pageLevels: LEVELS row ${row[1]} has no ${name}`);
			}
			level[name] = as ? as(found[1]) : [Number(found[1]), Number(found[2])];
		}
		levels[row[1]] = level;
	}
	if (Object.keys(levels).length < 4) {
		throw new Error(`pageLevels: LEVELS has ${Object.keys(levels).length} rows, want at least 4`);
	}
	return levels;
}

// The page's top-level number `const <name> = <number>;` (exactly one such line), e.g. FENCE_H.
export function pageNumber(page, name) {
	const text = readFileSync(page, "utf8");
	const found = [...text.matchAll(new RegExp(`^const ${name} = ([\\d.]+);`, "gm"))];
	if (found.length !== 1) {
		throw new Error(`pageNumber: ${page} has ${found.length} lines "const ${name} = <number>;", want 1`);
	}
	return Number(found[0][1]);
}

// A seeded uniform in [0, 1): mulberry32 (the page's own kind of generator; Godot's PCG is not reproduced).
export function mulberry32(seed) {
	let a = seed >>> 0;
	return function () {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

// A tally of named checks: `check` prints one `[PASS] name` or `[FAIL] name` line (with ` | detail` when given) and
// counts it; `row(name, body)` runs `body() -> [ok, detail]` as one check, an exception being that row's [FAIL] (never
// a crash); `passed()` is the passes so far and `failures` the failed names.
export function checker() {
	let passed = 0;
	const failures = [];
	function check(name, ok, detail = "") {
		if (ok) {
			passed += 1;
		} else {
			failures.push(name);
		}
		console.log(`${ok ? "[PASS]" : "[FAIL]"} ${name}${detail ? " | " + detail : ""}`);
	}
	function row(name, body) {
		try {
			const [ok, detail] = body();
			check(name, ok, detail);
		} catch (e) {
			check(name, false, e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : String(e));
		}
	}
	return { check, row, passed: () => passed, failures };
}
