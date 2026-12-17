// Each of v41's settings put back, one at a time, must fail real-check.mjs: node build-41/mutants.mjs (from J)
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { spawnSync } from "node:child_process";
const page = readFileSync("index.html", "utf8");
const M = [["SPRAY_PER_PLATE_HALF", 22], ["LAUNCH_PER_PHI", 1.1], ["REACT_OF_MEAN", 0.6464], ["REACT_IF_MEAN", 0.35], ["DRAG_PER_S", 0], ["PITCH_SHARE", 1], ["PULL_ON_TIME", 0]]
	.map(([k, v]) => [k, new RegExp(`(\\b${k}: )[-0-9.]+`), `$1${v}`]);
for (const [name, from, to] of [["normal", 12, 9], ["power", 16, 13]]) M.push([name + " attack", new RegExp(`(\\b${name}: \\{[^}]*attack_deg: )${from}(\\.0)?\\b`), `$1${to}`]);
for (const [name, re, to] of [["none", /^/, ""], ...M]) {
	const hits = page.match(new RegExp(re.source, "g"))?.length ?? 0;
	writeFileSync("build-41/mutant.html", page.replace(re, to));
	const out = spawnSync("node", ["real-check.mjs", "build-41/mutant.html"], { encoding: "utf8" }).stdout;
	console.log(name, `(${hits} place)`, out.trim().split("\n").pop().slice(0, 170));
}
unlinkSync("build-41/mutant.html");
