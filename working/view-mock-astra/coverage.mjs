// node coverage.mjs [check.mjs ...]: which of the page's logic functions no unit test (*-check.mjs) ever runs.
// Each check runs under V8's own coverage; a function counts as run if any check entered it. Only the blocks of the
// CURRENT index.html are counted (a check that also loads an old page, as backstop-check.mjs does, reports the same
// block names with other source: V8's whole-script range ends at the source's length, which tells them apart).
// Prints the unrun ones by block, and fails (exit 1) when one is new: not in ALLOWED below, with its reason.
// It also fails on an ALLOWED entry that no longer names a never-run function, so the list stays true.
// With check names given, it runs only those and never fails on the list (a partial run cannot say what is unrun).
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "derby", "lineup", "leaderboard-board", "leaderboard-rounds"];

// Functions no check runs, on purpose: "<block>:<function name>" -> why it is not worth a unit row. Only an error path
// or a debug aid belongs here; anything else gets a row in the check of its area.
export const ALLOWED = {
	"tl-physics:set": "the setter of a derived Field value (Field.ZONE_TOP and the like): an error path, it only throws to say which input to set instead",
};

const given = process.argv.slice(2);
export const CHECKS = given.length ? given : readdirSync(".").filter((f) => f.endsWith("-check.mjs") && f !== "gpu-lost-check.mjs");
const page = readFileSync("index.html", "utf8");
// Block id -> the length of its source in the current page (the whole-script range of a vm script ends there).
const lengths = new Map(BLOCKS.map((id) => {
	const found = page.match(new RegExp(`<script id="${id}">\\n([\\s\\S]*?)\\n</script>`));
	if (!found) throw new Error(`index.html has no <script id="${id}"> block`);
	return [id, found[1].length];
}));
const dir = mkdtempSync(join(tmpdir(), "count-cov-"));
const seen = new Map(BLOCKS.map((id) => [id, new Map()]));
const copies = new Map(BLOCKS.map((id) => [id, 0]));
let failed = 0;
try {
	for (const check of CHECKS) {
		const out = spawnSync(process.execPath, [check], { env: { ...process.env, NODE_V8_COVERAGE: dir }, encoding: "utf8" });
		if (out.status) {
			failed += 1;
			console.log(`${check} rc ${out.status}`);
		}
	}
	for (const file of readdirSync(dir)) {
		for (const { url, functions } of JSON.parse(readFileSync(join(dir, file), "utf8")).result) {
			const id = url.replace(/^.*[\\/]/, "").replace(/\.js$/, "");
			const of = seen.get(id);
			if (!of || functions[0].ranges[0].endOffset !== lengths.get(id)) continue;
			copies.set(id, copies.get(id) + 1);
			for (const { functionName, ranges: [whole] } of functions) {
				if (!functionName) continue;
				const key = `${functionName}@${whole.startOffset}`;
				of.set(key, (of.get(key) ?? 0) + whole.count);
			}
		}
	}
} finally {
	rmSync(dir, { recursive: true, force: true });
}
let fresh = 0;
const used = new Set();
for (const [id, of] of seen) {
	if (!copies.get(id)) {
		console.log(`${id}: no check loaded the current block`);
		fresh += 1;
		continue;
	}
	const unrun = [...of].filter(([, n]) => !n).map(([key]) => key.split("@")[0]);
	const news = unrun.filter((name) => !(`${id}:${name}` in ALLOWED));
	unrun.forEach((name) => used.add(`${id}:${name}`));
	fresh += news.length;
	console.log(`${id}: ${of.size - unrun.length} of ${of.size} functions run (${copies.get(id)} loads)${unrun.length ? `; never run: ${unrun.join(", ")}` : ""}`);
	if (news.length) console.log(`  NEW, not in ALLOWED: ${news.join(", ")}`);
}
const stale = given.length ? [] : Object.keys(ALLOWED).filter((key) => !used.has(key));
if (stale.length) console.log(`ALLOWED entries that are run, or name no function: ${stale.join(", ")}`);
process.exitCode = failed || (!given.length && (fresh || stale.length)) ? 1 : 0;
