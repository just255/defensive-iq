// node frame-times-check.mjs [page]: the speed test's sums (U8): the screen's beat, missed beats, the first moments of a part that do not count, and
// the text he copies. Each row also runs wrong versions of the block, and fails when one is not caught. Exit 0 on PASS, 1 on any [FAIL].
import vm from "node:vm";
import { readText } from "./read-text.mjs";
import { argPage, checker, pageBlock } from "./tl-blocks.mjs";

const PAGE = argPage(), block = pageBlock(readText(PAGE), "frame-times", PAGE), { check, failures } = checker();

function made([old, next] = []) {
	if (old && block.split(old).length !== 2) throw new Error(`The block must have ${old} once`);
	const page = vm.createContext({});
	// coverage.mjs knows a block by this name.
	vm.runInContext(old ? block.replace(old, () => next) : block, page, { filename: "frame-times.js" });
	return page.FrameTimes;
}
// Frames with these gaps, after the times in `start`.
const after = (gaps, start = [0, 100, 200, 300, 400]) => gaps.reduce((times, ms) => [...times, times.at(-1) + ms], start);
function holds(name, wrongs, versions) {
	const said = (edit) => { try { return wrongs(made(edit)); } catch (error) { return error.message; } };
	const real = said(), missed = Object.keys(versions).filter((version) => !said(versions[version])), count = Object.keys(versions).length;
	check(name, !real && !missed.length, [real, missed.length && `NOT CAUGHT: ${missed.join("; ")}`, `wrong versions caught: ${count - missed.length} of ${count} (${Object.keys(versions).join("; ")})`].filter(Boolean).join(" | "));
}
const differences = (wanted, seen) => Object.keys(wanted).filter((key) => !(Math.abs(wanted[key] - seen[key]) < 1e-6)).map((key) => `${key}: ${seen[key]}, not ${wanted[key]}`).join("; ");
// Of the start in steps of 100 ms one gap counts, the one that began at 300: `gaps` come after it.

holds("U8 a gap of n beats is n - 1 missed, by the screen's own beat", (times) => {
	const beat = 16.7, one = times.measure(after([16.7, 16.7, 50]), beat), steady = times.measure(after(Array(10).fill(33.3)), beat), whole = times.measure(after(Array(10).fill(16.7)), beat);
	const ownMissed = 5;   // that gap is six beats
	return differences({ missed: 2, pictures: 3, steady: 1, share: 50, whole: 0 }, { missed: one.missed - ownMissed, pictures: one.pictures - 1, steady: (steady.missed - ownMissed) / (steady.pictures - 1),
		share: 100 * (steady.missed - ownMissed) / (steady.missed - ownMissed + steady.pictures - 1), whole: whole.missed - ownMissed });
}, {
	"the beat taken from the gaps": ["Math.round(ms / beat)", "Math.round(ms / Math.min(...gaps))"],
	"every beat of a gap": ["Math.round(ms / beat) - 1)", "Math.round(ms / beat))"],
	"rounded down": ["Math.round(ms / beat)", "Math.floor(ms / beat)"],
});
holds("U8 mean, longest and missed in 100, of the gaps that began 300 ms after the part did", (times) => {
	const part = times.measure(after([20, 20, 40], [0, 250, 299, 300]), 20);
	return differences({ pictures: 3, mean: 80 / 3, longest: 40, missed: 1, missedShare: 25 }, part) || (times.measure([0, 100, 250, 500], 20) === null ? "" : "a part with no gap that counts must be null");
}, {
	"all gaps count": [".filter(({ from }) => from - times[0] >= SETTLE_MS)", ""],
	"a gap counts by its end": ["from - times[0] >=", "from + 1 - times[0] >="],
	"in 100 pictures": ["(gaps.length + missed)", "gaps.length"],
});
holds("U8 the beat is the middle gap: one late frame does not move it", (times) => {
	let isTold = false;
	try { times.beatOf([5]); } catch { isTold = true; }
	return differences({ beat: 8 }, { beat: times.beatOf([0, 8, 16, 66, 74, 82]) }) || (isTold ? "" : "no gap at all must be an error");
}, {
	"the mean": ["return rank(gaps, MIDDLE)", "return gaps.reduce((sum, ms) => sum + ms, 0) / gaps.length"],
	"no error": ["if (!gaps.length) {\n\t\t\tthrow", "if (false) {\n\t\t\tthrow"],
});
holds("the spread of a part: its middle gap, the slowest one in a hundred, and the longest, of the gaps that count", (times) => {
	// 200 gaps count, and the two slowest of them are the slowest one in a hundred; two long ones come before the count begins
	const part = times.spread(after([...Array(198).fill(10), 100, 300], [0, 150, 299, 300]));
	return differences({ middle: 10, slowest: 100, longest: 300 }, part) || (times.spread([0, 100]) === null ? "" : "a part with no gap that counts must be null");
}, {
	"the longest for the slowest": ["slowest: rank(gaps, 1 - 1 / PER)", "slowest: gaps.at(-1)"],
	"one in twenty": ["slowest: rank(gaps, 1 - 1 / PER)", "slowest: rank(gaps, 0.95)"],
	"all gaps count": ["sorted(counted(times))", "sorted(gapsOf(times))"],
	"the middle by the mean": ["middle: rank(gaps, MIDDLE)", "middle: gaps.reduce((sum, ms) => sum + ms, 0) / gaps.length"],
});
holds("the text has every part with its numbers, the reason where one was not run, and fits a phone", (times) => {
	const parts = [{ name: "batting", times: after([20, 20, 40], [0, 300]), steps: [{}, { park: 9 }, { park: 9 }, { play: 5, park: 25 }, { play: 99 }], triangles: 123456, calls: 78 }, { name: "crowd cheers", none: "no crowd" }, { name: "too short", times: [0, 100], steps: [{}, {}], triangles: 5, calls: 6 }];
	const lines = times.text({ heads: ["Screen 412 x 807"], beat: 20, rounds: [{ name: "First time", parks: [{ name: "Small park", parts }] }] }).split("\n");
	const MOST_LETTERS = 50, wanted = ["Screen 412 x 807", "Screen beat 20.0 ms, 50 a second", "First time     mean longest missed triangles calls", "Small park", " batting       26.7    40.0   25.0    123456    78", " crowd cheers  no crowd", " too short        -       -      -         5     6",
		"Longest gap    began own ms outside  most in", " batting         340   30.0    10.0  park 25.0"];
	return [...wanted.filter((line) => !lines.includes(line)).map((line) => `no line "${line}"`), ...lines.filter(({ length }) => length > MOST_LETTERS).map((line) => `too wide: "${line}"`)].join("; ");
}, {
	"the longest left out": ["tenths(part.longest), ", ""],
	"the reason left out": ["if (none)", "if (false)"],
	"the work of the frame after the gap": ["Object.entries(steps[i])", "Object.entries(steps[i + 1])"],
});
process.exit(failures.length ? 1 : 0);
