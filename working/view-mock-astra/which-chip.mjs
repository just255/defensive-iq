// Which chip draws a browser check, and how many threads to ask the shared line for: the one place that says it. build-18/runs.sh
// reads the chip, and whoever starts a run in the shared line reads the threads. Everything draws on the graphics card but STAYS_ON_CPU.
//   node which-chip.mjs chip "shoot.mjs derby"       card or cpu
//   node which-chip.mjs threads "shoot.mjs derby"    the number for shared_run.py --uses
// COUNT_DRAW=card or cpu, when it is set, wins over the list: for a check that failed on the card, or a try of one that stays.
import { pathToFileURL } from "node:url";

// Check -> why it cannot be drawn on the card yet.
export const STAYS_ON_CPU = {
	cost: "its limits, 2.5 ms a frame and 1000 ms a load, were chosen from CPU drawing",
	home: "it compares its pictures with stored ones that the CPU drew (shots-v8/)",
	sweep: "it ends with a page error on both chips (known fault bb-q1528), so no pass on the card can be shown",
};
const CHIPS = ["card", "cpu"];
const CARD_THREADS = 2;   // the most a check used on the card was 2.1
// What a check used on the CPU, its mean rounded up, with every core open to it; the others have not been measured so.
const CPU_THREADS = { derby: 11, "field-spot": 10, swing: 10, test: 10, leaderboard: 8, follow: 12, check: 7, game: 7, cards: 7 };
const CPU_THREADS_NOT_MEASURED = 4;   // the four cores build-10/run-capped.ps1 gives a run

// The checks that `args` names, "shoot.mjs <check> ... --<option>". Null for another program, and for shoot.mjs with no check, which runs nearly all.
function checksOf(args) {
	const [program, ...words] = args.trim().split(/\s+/), checks = words.filter((word) => !word.startsWith("--"));
	return program === "shoot.mjs" && checks.length ? checks : null;
}

export function chipOf(args, asked = process.env.COUNT_DRAW) {
	if (asked) {
		if (!CHIPS.includes(asked)) throw new Error(`COUNT_DRAW is ${CHIPS.join(" or ")}, not ${asked}`);
		return asked;
	}
	const checks = checksOf(args);   // another program (contact-probe.mjs) starts Chrome with the CPU's flags
	return checks && !checks.some((check) => Object.hasOwn(STAYS_ON_CPU, check)) ? "card" : "cpu";
}

export function threadsOf(args, asked) {
	if (chipOf(args, asked) === "card") return CARD_THREADS;
	return Math.max(...(checksOf(args) ?? [""]).map((check) => CPU_THREADS[check] ?? CPU_THREADS_NOT_MEASURED));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	const [what, args] = process.argv.slice(2), answer = { chip: chipOf, threads: threadsOf }[what];
	if (!answer || !args) {
		console.error('usage: node which-chip.mjs chip|threads "<node args>"');
		process.exitCode = 1;
	} else console.log(answer(args));
}
