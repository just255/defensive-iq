// The timing slider starts at 50% (the owner, 2026-12-16), and the hit spec's grounder goes to the third baseman.
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [[`const START_SCALES = { tap: 1 / 3, slide: 1 };`, `const START_SCALES = { tap: 1 / 3, slide: 1 / 2 };`]],
"stats-check.mjs": [
[`// ---- T7 (bb-q1289): the strict timing the page starts at, an MLB fastball`, `// ---- T7 (bb-q1289): the timing at the slider's 100% and at the 50% the page starts at, an MLB fastball`],
[`row B. Half the slider doubles every time. ----`, `row B. 50% doubles every time. ----`],
[`[1 / 2, [[-30, 103, -27], [-40, 81, -36]]]]`, `[START.slide, [[-30, 103, -27], [-40, 81, -36]]]]`],
["`T7 timing at ${part * 100}% of the start, ", "`T7 timing slider at ${part * 100}%, "],
[`{ tap: START.tap, slide: START.slide * part }`, `{ tap: START.tap, slide: part }`],
],
"forgive-proof.mjs": [[`'33%,100%'`, `'33%,50%'`], [`'42%,100%'`, `'42%,50%'`]],
"shoot.mjs": [
[`    // fastball; the frame is the first one 40% into the play where the ball is on screen.
    const cases=[['hit-flight',FLY_TAP,0.45],['hit-popup',POPUP_TAP,0.2],['hit-grounder',[0,2],0.3]];
    for(const [name,[dx,dy],share] of cases) {`,
`    // fastball, \`ms\` off; the frame is the first one 40% into the play where the ball is on screen. The grounder goes
    // to the third baseman, who throws to first: one back up the middle gets past the pitcher.
    const cases=[['hit-flight',FLY_TAP,0.45,-5],['hit-popup',POPUP_TAP,0.2,-5],['hit-grounder',[0,2],0.3,-24]];
    for(const [name,[dx,dy],share,ms] of cases) {`],
["const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,${dx},${dy},-5)`);", "const row=await evaluate(`(${hitCase.toString()})('13u','B',0,0,0,${dx},${dy},${ms})`);"],
],
};
for (const [file, edits] of Object.entries(EDITS)) {
	const path = `${dir}/${file}`;
	let text = readFileSync(path, "utf8");
	for (const [from, to] of edits) {
		const n = text.split(from).length - 1;
		if (n !== 1) throw new Error(`${path}: ${n} matches for ${from.slice(0, 80)}`);
		text = text.replace(from, () => to);
	}
	writeFileSync(path, text);
	console.log(path, edits.length);
}
