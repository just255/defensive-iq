// The node checks' shared kit (physics-check.mjs, play-check.mjs, pitch-check.mjs, backstop-check.mjs,
// stats-check.mjs): the one place the ports' sources, the page's sibling scripts, its LEVELS table and its other
// top-level declarations are read, the seeded uniform, and the [PASS]/[FAIL] tally.

import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import { readText } from "./read-text.mjs";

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
	return loadPage(ids, page).TL;
}

// The source of the page's classic script block `<script id="<id>">`, from the page's `text`. Throws, naming `page`, if it
// has none.
export function pageBlock(text, id, page) {
	const found = text.match(new RegExp(`<script id="${id}">\\n([\\s\\S]*?)\\n</script>`));
	if (!found) {
		throw new Error(`${page} has no <script id="${id}"> block`);
	}
	return found[1];
}

// Runs the page's classic script blocks `<script id="<id>">`, in `ids` order, then each sibling script of `files` (a
// path relative to the page's folder, e.g. "stats-record.js"), in `files` order, all in ONE vm context, and returns
// that context (its globals: `TL`, `CountStats`, ...). `page` is a URL or a path (a string is resolved from the
// current directory). Throws naming the block id or the file it could not find, read or run.
export function loadPage(ids, page = DEFAULT_PAGE, files = []) {
	const text = readText(page);
	const context = vm.createContext({ console });
	const run = (source, filename, what) => {
		try {
			vm.runInContext(source, context, { filename });
		} catch (e) {
			throw new Error(`loadPage: ${what} threw: ${e.message}`, { cause: e });
		}
	};
	for (const id of ids) {
		run(pageBlock(text, id, page), `${id}.js`, `block ${id} of ${page}`);
	}
	const folder = page instanceof URL ? page : pathToFileURL(resolve(page));
	for (const file of files) {
		let source;
		try {
			source = readText(new URL(file, folder));
		} catch (e) {
			throw new Error(`loadPage: ${file} beside ${page} could not be read: ${e.message}`, { cause: e });
		}
		run(source, file, `${file} beside ${page}`);
	}
	return context;
}

// The page's `const LEVELS = {` table, the one reader of its text for the node checks: per row key ("youth", "13u",
// ...), {label, baseFt, wallFt, backstopFt, zone: [bottom, top]} read from the row's first line. Throws on a row that
// lacks one of them, or on a table with fewer than four rows.
export function pageLevels(page = DEFAULT_PAGE) {
	const text = readText(page);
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

// The page's top-level number `name` (read by pageDecl, so `const <name> = <expression>;`, exactly one such line),
// e.g. FENCE_H. Throws when pageDecl does, or when the value is not a finite number.
export function pageNumber(page, name) {
	const value = pageDecl(page, name);
	if (!Number.isFinite(value)) {
		throw new Error(`pageNumber: ${name} at ${page} is ${String(value)}, not a finite number`);
	}
	return value;
}

// The value of the page's ONE top-level declaration of `name`: a line starting `const ... <name> = ` (a single line,
// a later declarator, or a multi-line array, object or arrow function, ended by the line where the brackets balance
// and a `;` closes it) or `function <name>(` (ended where its body's braces balance). The statement is evaluated in a
// fresh vm context holding only `scope`, so the caller passes what it reads (e.g. `{TL}`, `{IN, ZONE_WIDTH_IN}`).
// Throws naming the page and the name when no line or more than one line declares it, when the declaration has no
// end, or when evaluating it throws (with the line number and the error). Limit: the bracket count also counts
// brackets inside strings and comments, so a declaration with an unbalanced bracket in a string cannot be read - it
// throws, it never misreads.
export function pageDecl(page, name, scope = {}) {
	const lines = readText(page).split("\n");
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

// Runs `text`, code of the page, with the names in `given`; every other name is `anything`, which can be called, made, read and set.
export const anything = new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => 0 : anything, set: () => true, apply: () => anything, construct: () => anything });
// Lets this check load the modules in park/ of `folder`: they ask for `three`, which here is the one the player is built with.
const THREE = "player/node_modules/three/build/three.module.js";
export function withThree(folder) {
	if (!existsSync(join(folder, THREE))) throw new Error(`${THREE} is not there: npm ci in player/`);
	const url = pathToFileURL(join(folder, THREE)).href;
	registerHooks({ resolve: (name, context, next) => (name === "three" ? { url, shortCircuit: true } : next(name, context)) });
}
export const runWith = (text, given) => new Function("scope", `with (scope) {\n${text}\n}`)(new Proxy(given, { has: (_, key) => key !== Symbol.unscopables, get: (_, key) => key === Symbol.unscopables ? undefined : key in given ? given[key] : anything }));

// Sets the Count's own batted-ball settings (bb-1607) back to Tin League's, for the checks that compare the port with
// Tin League's recorded values. The Count's own values are held by real-check.mjs. Changes and returns `TL`.
export function tinLeagueSettings(TL) {
	TL.Flight.DRAG_PER_S = 0.0;
	TL.Spin.PITCH_SHARE = 1.0;
	TL.Contact.LAUNCH_PER_PHI = 1.1;
	TL.Contact.TILT_SPRAY = false;
	TL.HitOval.ARC = false;
	TL.BattedBall.SPRAY_PER_PLATE_HALF = 22.0;
	TL.Swing.TYPES.normal.attack_deg = 9.0;
	TL.Swing.TYPES.power.attack_deg = 13.0;
	if (TL.Runners) {
		TL.Runners.READS_AIR = false;
	}
	if (TL.Body) {
		TL.Body.REACT_OF_MEAN = 0.6464;
		TL.Body.REACT_IF_MEAN = 0.35; // the Count's own when its plays were recorded
	}
	return TL;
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

// A phone that several tabs share, holding one saved text: `texts` are the ones saved in turn, `full` makes saving fail and `shut` reading.
export const sharedPhone = (text = null) => ({
	text, full: false, shut: false, texts: [],
	getItem() {
		if (this.shut) throw new Error("shut");
		return this.text;
	},
	setItem(_, value) {
		if (this.full) throw new Error("full");
		this.text = value;
		this.texts.push(value);
	},
});
