// Lead plan-time prototype of leverage-slice.mjs's generic `cut` (plan-12 v2 MUST-PLAN 2) and a `li` port of
// leverage.gd:37-45, checked on the Count's slice and on a second slice against the FULL table.
import { execFileSync } from "node:child_process";
const SRC = { repo: "E:/dev/baseball-game-tin", commit: "148e8f15", path: "data/pitch_leverage.json" };
const table = JSON.parse(execFileSync("git", ["-C", SRC.repo, "show", `${SRC.commit}:${SRC.path}`], { encoding: "utf8" }));
function cut(t, s) {
	const rows = {};
	for (let inning = 1; inning <= s.innings; inning++) for (const h of s.halves) for (const o of s.outs) for (const m of s.masks) {
		const key = `${inning},${h},${o},${m}`;
		if (!t.rows[key] || s.diff_min < t.diff_min || s.diff_max > t.diff_max) throw new Error(`slice outside: ${key}`);
		rows[key] = t.rows[key].slice(s.diff_min - t.diff_min, s.diff_max - t.diff_min + 1);
	}
	return { counts: t.counts, diff_min: s.diff_min, diff_max: s.diff_max, innings: s.innings, rows };
}
function li(t, inning, half, outs, mask, diff, b, s) {
	const key = `${Math.min(Math.max(inning, 1), t.innings)},${half},${outs},${mask}`;
	const d = Math.min(Math.max(diff, t.diff_min), t.diff_max);
	const at = t.counts.indexOf(`${b}-${s}`);
	if (!t.rows[key] || at < 0) return NaN;
	return t.rows[key][d - t.diff_min][at];
}
function compare(s, label) {
	const c = cut(table, s);
	let n = 0, bad = 0;
	for (let inning = 1; inning <= s.innings; inning++) for (const h of s.halves) for (const o of s.outs) for (const m of s.masks)
		for (let d = s.diff_min; d <= s.diff_max; d++) for (const cs of table.counts) {
			const [b, k] = cs.split("-").map(Number);
			n++;
			if (li(c, inning, h, o, m, d, b, k) !== li(table, inning, h, o, m, d, b, k)) bad++;
		}
	console.log(`${label}: rows ${Object.keys(c.rows).length}, reads ${n}, differ ${bad}`);
	return c;
}
const count = compare({ innings: 1, halves: [0], outs: [0], masks: [0], diff_min: 0, diff_max: 0 }, "count slice");
console.log("count row", JSON.stringify(count.rows["1,0,0,0"]));
compare({ innings: 2, halves: [0, 1], outs: [0, 2], masks: [0, 7], diff_min: -1, diff_max: 1 }, "second slice");
console.log("off-slice read (outs 1) on count slice:", li(count, 1, 0, 1, 0, 0, 0, 0));
