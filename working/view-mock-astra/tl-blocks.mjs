// The node checks' shared kit (physics-check.mjs, play-check.mjs, pitch-check.mjs): the one place the ports' sources
// are read, the seeded uniform, and the [PASS]/[FAIL] tally.

import { readFileSync } from "node:fs";
import vm from "node:vm";

// Runs the page's classic script blocks `<script id="<id>">`, in `ids` order, in ONE vm context, so the checks test
// the code the page runs, and returns the `globalThis.TL` they built. `page` is a URL or a path (a string is resolved
// from the current directory); the default is the index.html beside this file. Throws if a block is missing.
export function loadTL(ids, page = new URL("index.html", import.meta.url)) {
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
// counts it; `passed()` is the passes so far and `failures` the failed names.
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
	return { check, passed: () => passed, failures };
}
