// node coverage.mjs [check.mjs ...]: which of the page's logic functions no unit test (*-check.mjs) ever runs.
// Each check runs once, side by side, under V8's own coverage; a function counts as run if any check entered it. Only the
// blocks of the CURRENT index.html are counted (a check that also loads an old page, as backstop-check.mjs does, reports the
// same block names with other source: V8's whole-script range ends at the source's length, which tells them apart).
// Prints the unrun ones by block, and fails (exit 1) when one is new: not in ALLOWED below, with its reason.
// It also fails on an ALLOWED entry that no longer names a never-run function, so the list stays true.
// With check names given, it runs only those and never fails on the list (a partial run cannot say what is unrun).
// test-all.mjs calls runCovered itself, and takes the checks' own results from the same runs.
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { readText } from "./read-text.mjs";
import { checkFiles, passes, runChecks } from "./run-checks.mjs";
import { pageBlock } from "./tl-blocks.mjs";

export const BLOCKS = ["tl-physics", "tl-play", "tl-pitching", "staff", "shared-save", "derby", "lineup", "game-rules", "game-endings", "game-days", "game-script", "motion", "play-hands", "play-timeline", "play-moment", "play-acts", "play-tell", "play-poses", "play-places", "play-follow", "play-names", "play-labels", "game-save", "swing-plan", "swing-at-bats", "swing-day", "swing-save",
	"result-points", "game-words", "hold", "ring-size", "frame-times", "leaderboard-board", "leaderboard-rounds"];

// Functions no check runs, on purpose: "<block>:<function name>" -> why it is not worth a unit row. Only an error path
// or a debug aid belongs here; anything else gets a row in the check of its area.
export const ALLOWED = {
	"tl-physics:set": "the setter of a derived Field value (Field.ZONE_TOP and the like): an error path, it only throws to say which input to set instead",
};

// Reads the coverage files in `dir`; gives, per block id, how often a check loaded the current block and each function's calls.
function readCounts(dir, lengths) {
	const blocks = new Map(BLOCKS.map((id) => [id, { loads: 0, calls: new Map() }]));
	for (const file of readdirSync(dir)) {
		for (const { url, functions } of JSON.parse(readFileSync(join(dir, file), "utf8")).result) {
			const id = url.replace(/^.*[\\/]/, "").replace(/\.js$/, "");
			const block = blocks.get(id);
			if (!block || functions[0].ranges[0].endOffset !== lengths.get(id)) continue;
			block.loads += 1;
			for (const { functionName, ranges: [whole] } of functions) {
				if (!functionName) continue;
				const key = `${functionName}@${whole.startOffset}`;
				block.calls.set(key, (block.calls.get(key) ?? 0) + whole.count);
			}
		}
	}
	return blocks;
}

// Holds the counts against ALLOWED; gives the lines to print, and whether every function is run or allowed and the list is true.
function judge(blocks) {
	const lines = [], used = new Set();
	let fresh = 0;
	for (const [id, { loads, calls }] of blocks) {
		if (!loads) {
			lines.push(`${id}: no check loaded the current block`);
			fresh += 1;
			continue;
		}
		const unrun = [...calls].filter(([, n]) => !n).map(([key]) => key.split("@")[0]);
		const news = unrun.filter((name) => !(`${id}:${name}` in ALLOWED));
		unrun.forEach((name) => used.add(`${id}:${name}`));
		fresh += news.length;
		lines.push(`${id}: ${calls.size - unrun.length} of ${calls.size} functions run (${loads} loads)${unrun.length ? `; never run: ${unrun.join(", ")}` : ""}`);
		if (news.length) lines.push(`  NEW, not in ALLOWED: ${news.join(", ")}`);
	}
	return { lines, fresh, stale: Object.keys(ALLOWED).filter((key) => !used.has(key)) };
}

// Runs `checks` once each under coverage and judges them. Gives each check's result, the lines that say what is unrun, and `rc`:
// 1 when a check failed or, unless the run is `partial`, when the list of unrun functions is not as ALLOWED has it.
export async function runCovered(checks, partial = false) {
	const page = readText("index.html");
	// Block id -> the length of its source in the current page (the whole-script range of a vm script ends there).
	const lengths = new Map(BLOCKS.map((id) => [id, pageBlock(page, id, "index.html").length]));
	const dir = mkdtempSync(join(tmpdir(), "count-cov-"));
	try {
		const results = await runChecks(checks, { ...process.env, NODE_V8_COVERAGE: dir });
		const failed = results.filter((r) => !passes(r)).map((r) => `${r.name} rc ${r.rc}`);
		const { lines, fresh, stale } = judge(readCounts(dir, lengths));
		if (!partial && stale.length) lines.push(`ALLOWED entries that are run, or name no function: ${stale.join(", ")}`);
		return { results, lines: [...failed, ...lines], rc: failed.length || (!partial && (fresh || stale.length)) ? 1 : 0 };
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const given = process.argv.slice(2);
	const { lines, rc } = await runCovered(given.length ? given : checkFiles(), given.length > 0);
	console.log(lines.join("\n"));
	process.exitCode = rc;
}
