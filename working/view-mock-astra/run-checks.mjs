// The node checks (*-check.mjs): which there are, and how one is run, or many side by side. test-all.mjs and coverage.mjs use it.
// No check may write a file or read another's output: they run at the same time, in this folder.
import { execFile } from "node:child_process";
import { readdirSync } from "node:fs";
import { availableParallelism } from "node:os";

const NEEDS_A_CARD = ["gpu-lost-check.mjs"]; // needs a real graphics card and an output folder
const TAIL_LINES = 12;

export const checkFiles = () => readdirSync(".").filter((f) => f.endsWith("-check.mjs") && !NEEDS_A_CARD.includes(f)).sort();

// Runs one check; gives { name, rc, tail }, with the last lines of its output kept for a failure. `rc` is 0 only when it passed:
// a check that was killed or could not start has the signal or the error's name there.
export function runCheck(name, env = process.env) {
	return new Promise((done) => {
		execFile(process.execPath, [name], { env, maxBuffer: 1 << 28 }, (error, stdout, stderr) => {
			const rc = error ? error.code ?? `signal ${error.signal}` : 0;
			done({ name, rc, tail: `${stdout}${stderr}`.trim().split("\n").slice(-TAIL_LINES).join("\n") });
		});
	});
}

// Runs each check once, as many at a time as half the computer's threads, and gives their results in the order of `names`.
export async function runChecks(names, env) {
	const results = [], waiting = [...names.entries()];
	const worker = async () => {
		while (waiting.length) {
			const [i, name] = waiting.shift();
			results[i] = await runCheck(name, env);
		}
	};
	const atOnce = Math.min(names.length, Math.max(1, Math.floor(availableParallelism() / 2)));
	await Promise.all(Array.from({ length: atOnce }, worker));
	return results;
}

export const passes = (result) => String(result.rc) === "0";
