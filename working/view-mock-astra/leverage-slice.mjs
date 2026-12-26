// Cuts a slice of Tin League's Leverage Index table (data/pitch_leverage.json, written by Tin's
// tools/leverage/build_leverage.py) and prints it as the lines the page's `TL.Leverage` holds (SHEET-12 R3, plan-12
// MUST-PLAN 2). The page pastes this script's output verbatim; pitcher-check.mjs imports it to prove the paste.
// Run: node leverage-slice.mjs [--slices '<json list>'] [--situation '<json>']   (the defaults are PAGE_SLICES and
// COUNT_SITUATION; the source is TIN_SOURCE, read with `git show` / `git rev-parse`, never from the work tree)
//
// A slice is `{ innings, halves, outs, masks, diff_min, diff_max }`: Tin's rows for innings 1..innings x halves x outs
// x bases masks, each row cut to the score differences diff_min..diff_max. The cut table keeps Tin's own format, so
// Tin's `Leverage.li` clamps read it as they read the full table inside its range; a read outside it is a missing row.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// R7's pinned source: the record the page's comment names and pitcher-check's K-LI-TABLE compares against.
export const TIN_SOURCE = { repo: "E:/dev/baseball-game-tin", commit: "148e8f15", path: "data/pitch_leverage.json" };
// The halves (scripts/game/rules.gd:32-33 `const TOP := 0`, `const BOTTOM := 1`).
export const TOP_HALF = 0, BOTTOM_HALF = 1;
// The Count's game situation (SHEET-12 R3, orchestrator ruling 2): the first inning, top half, tied.
export const COUNT_SITUATION = { inning: 1, half: TOP_HALF, diff: 0 };
// The Count's slice: every out and every state of the bases in that half inning (game.outs, game.bases).
const S = COUNT_SITUATION;
export const COUNT_SLICE = { innings: S.inning, halves: [S.half], outs: [0, 1, 2], masks: [0, 1, 2, 3, 4, 5, 6, 7], diff_min: S.diff, diff_max: S.diff };
// The full game's slice: the home half, where he bats, of every inning at every score difference of Tin's table.
export const HOME_SLICE = { ...COUNT_SLICE, innings: 9, halves: [BOTTOM_HALF], diff_min: -10, diff_max: 10 };
// The page's table is both, in one.
export const PAGE_SLICES = [COUNT_SLICE, HOME_SLICE];
// The tl-pitching block's member indent, so the printed lines paste verbatim into `Leverage`.
const MEMBER_INDENT = "\t\t";

// Tin's table at `commit` (git show; throws with git's stderr on a wrong repo, commit or path).
export function tinTable(repo, commit, path) {
	return JSON.parse(execFileSync("git", ["-C", repo, "show", `${commit}:${path}`], { encoding: "utf8" }));
}

// The git blob of Tin's table at `commit` (git rev-parse).
export function tinBlob(repo, commit, path) {
	return execFileSync("git", ["-C", repo, "rev-parse", `${commit}:${path}`], { encoding: "utf8" }).trim();
}

// `slice`'s field `name` as an integer list (a single integer for `innings`), or the slice error.
function integers(slice, name) {
	const value = slice[name];
	const list = Array.isArray(value) ? value : [value];
	if (list.length === 0 || !list.every(Number.isInteger)) {
		throw new Error(`leverage-slice: slice.${name} outside the table: ${JSON.stringify(value)}`);
	}
	return list;
}

// `table` cut to `slice`, in Tin's own format: { counts, diff_min, diff_max, innings, rows }, each row key built in
// Tin's "<inning>,<half>,<outs>,<mask>" form. Throws on a slice field that is not an integer list and on a row or
// difference range the table does not hold.
export function cut(table, slice) {
	const [innings] = integers(slice, "innings");
	const [diffMin] = integers(slice, "diff_min");
	const [diffMax] = integers(slice, "diff_max");
	const halves = integers(slice, "halves");
	const outs = integers(slice, "outs");
	const masks = integers(slice, "masks");
	if (diffMin < table.diff_min || diffMax > table.diff_max || diffMin > diffMax) {
		throw new Error(`leverage-slice: diff range outside the table: ${diffMin}..${diffMax}`);
	}
	const rows = {};
	for (let inning = 1; inning <= innings; inning++) {
		for (const half of halves) {
			for (const out of outs) {
				for (const mask of masks) {
					const key = [inning, half, out, mask].join();
					if (!Object.hasOwn(table.rows, key)) {
						throw new Error(`leverage-slice: row outside the table: ${key}`);
					}
					rows[key] = table.rows[key].slice(diffMin - table.diff_min, diffMax - table.diff_min + 1);
				}
			}
		}
	}
	return { counts: table.counts, diff_min: diffMin, diff_max: diffMax, innings, rows };
}

// `table` cut to every slice of `slices`, in one table over their widest range of differences. Where a slice does not reach, its
// rows hold null, and `Leverage.li` throws on one. A row in no slice is left out: there `li` logs an error and gives 1.0, as in Tin's.
export function cutAll(table, slices) {
	const cuts = slices.map((slice) => cut(table, slice)), rows = {};
	const diffMin = Math.min(...cuts.map((c) => c.diff_min)), diffMax = Math.max(...cuts.map((c) => c.diff_max));
	for (const c of cuts) {
		for (const [key, row] of Object.entries(c.rows)) {
			if (Object.hasOwn(rows, key)) {
				throw new Error(`leverage-slice: row in two slices: ${key}`);
			}
			rows[key] = [...Array(c.diff_min - diffMin).fill(null), ...row, ...Array(diffMax - c.diff_max).fill(null)];
		}
	}
	return { counts: table.counts, diff_min: diffMin, diff_max: diffMax, innings: Math.max(...cuts.map((c) => c.innings)), rows };
}

// The page's lines for `TL.Leverage`: a comment naming the source and this script, then `SITUATION` and the cut
// `TABLE`, each an object member.
export function sliceSource(table, blob, slices, situation, source) {
	return [
		`// Generated by leverage-slice.mjs from ${source.repo} @ ${source.commit}:${source.path}`,
		`// (git blob ${blob}),`,
		`// slices ${JSON.stringify(slices)}: paste its output again, never edit by hand.`,
		`SITUATION: ${JSON.stringify(situation)},`,
		`TABLE: ${JSON.stringify(cutAll(table, slices))},`,
	].map((line) => MEMBER_INDENT + line).join("\n");
}

// The CLI's `--name '<json>'` option, else `fallback` (JSON.parse throws on bad JSON).
function option(name, fallback) {
	const at = process.argv.indexOf(`--${name}`);
	return at < 0 ? fallback : JSON.parse(process.argv[at + 1]);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const src = TIN_SOURCE;
	console.log(sliceSource(tinTable(src.repo, src.commit, src.path), tinBlob(src.repo, src.commit, src.path),
		option("slices", PAGE_SLICES), option("situation", COUNT_SITUATION), src));
}
