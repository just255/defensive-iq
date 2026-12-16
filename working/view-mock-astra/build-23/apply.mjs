// The strict timing (bb-q1289 B), applied by exact text to <folder>'s page and checks: node apply.mjs <folder>
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [
[`share of the aim's miss that counts and \`slide_scale\` the share of the timing's slide; 1 and 1 are Tin's own.`,
 `share of the aim's miss that counts and \`slide_scale\` the share of the timing's miss, for the slide and for the
		// spray alike (bb-q1289); 1 and 1 are Tin's own.`],
[`out.spray_deg = Contact._spray(dt, at.p.x, bats);`, `out.spray_deg = Contact._spray(dt * swing.slide_scale, at.p.x, bats);`],
[`// How much of a tap's miss and of the timing's slide count in a swing (SHEET-17, bb-1544), until the Camera panel's
// sliders or the address (?tap=, ?slide=) say otherwise; and the range both can be set to.
const START_SCALES = { tap: 1 / 3, slide: 1 / 2 };`,
`// How much of a tap's miss and of the timing's miss count in a swing (SHEET-17, bb-1544), until the Camera panel's
// sliders or the address (?tap=, ?slide=) say otherwise; and the range both can be set to.
const START_SCALES = { tap: 1 / 3, slide: 1 };
// How strict the timing slider's 100% is, in Tin's own timing: at 2, a middle pitch tapped on the ball reaches the foul
// line 25 ms off and is missed by 30 (bb-q1289). 50% on the slider is Tin's own.
const TIMING_STRICTNESS = 2;`],
[`\`scales.slide\` scales the timing's slide (SHEET-17).`, `\`scales.slide\` times TIMING_STRICTNESS scales its timing (SHEET-17).`],
[`tap_scale: scales.tap, slide_scale: scales.slide },
    batterFor(level));`, `tap_scale: scales.tap,
    slide_scale: scales.slide * TIMING_STRICTNESS }, batterFor(level));`],
],
"stats-check.mjs": [
[`const swingAt = pageDecl(PAGE, "swingAt", { TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor });`,
 `const TIMING_STRICTNESS = pageDecl(PAGE, "TIMING_STRICTNESS");
const swingAt = pageDecl(PAGE, "swingAt", { TL, CONTACT_POSE_MS, IN, swingType, zoneOf, batterFor, TIMING_STRICTNESS });`],
[`// The tap's miss and the timing's slide as the player made them, which S1's classes are stated at (SHEET-17).
const REAL_SCALES = { tap: 1, slide: 1 };`,
`// The tap's miss and Tin's own timing, half the slider (bb-q1289), which S1's classes are stated at (SHEET-17).
const REAL_SCALES = { tap: 1, slide: 1 / 2 };`],
[`const FORGIVING = { tap: 1 / 3, slide: 1 / 2 };
for (const [key`, `const FORGIVING = { tap: 1 / 3, slide: 1 / 4 };
for (const [key`],
[`const FAIR = S1_INPUTS.find(`,
`// ---- T7 (bb-q1289): the strict timing the page starts at, an MLB fastball down the middle tapped on the ball; mph and
// deg are artifacts/timing-feel/options.txt's row B. Half the slider doubles every time. ----
const START = pageDecl(PAGE, "START_SCALES");
for (const [part, rows] of [[1, [[0, 107, 0], [-15, 103, -27], [-20, 81, -36], [20, null, 36], [-30, 0, 0], [30, 0, 0]]],
	[1 / 2, [[-30, 103, -27], [-40, 81, -36]]]]) {
	for (const [ms, mph, spray] of rows) {
		row(\`T7 timing at \${part * 100}% of the start, \${ms} ms: \${mph === 0 ? "a miss" : \`\${mph ?? "any"} mph, \${spray} deg\`}\`, () => {
			const level = LEVELS.mlb;
			const pitch = throwPitch({ type: PITCH_TYPES[0], speed: level.mph, x: 0, y: 0 },
				fromTL(TL.Field.release_point(TL.Field.RIGHT)), level);
			const c = swingOf(pitch, [ms, 0, 0], { tap: START.tap, slide: START.slide * part }, level).contact;
			return [c.contact === (mph !== 0) && (mph === null || Math.round(c.exit_mph) === mph)
				&& Math.abs(c.spray_deg - spray) <= 0.6, \`\${c.kind}, \${c.exit_mph.toFixed(2)} mph, \${c.spray_deg.toFixed(2)} deg\`];
		});
	}
}

const FAIR = S1_INPUTS.find(`],
],
"physics-check.mjs": [
[`// The scales the Count starts at: a third of the tap's miss, half the timing's slide.`, `// Forgiving scales: a third of the tap's miss, half the timing's.`],
[`// T4: 30 ms slides the bat half of 0.1685 m either way; the timing itself, so the spray, is the player's own.`,
 `// T4: 30 ms at 1/2 slides the bat half of 0.1685 m either way and sprays as 15 ms does at 1 (bb-q1289); dt_ms stays the
// player's own.`],
[`		const at = (scales) => Contact.resolve(mid, swingAimed(mid, NORMAL, dt, new Vec2(c.x, c.y), SHEET_ZONE, scales), b);
		const [half, full] = [at(FORGIVING), at(REAL_SCALES)];
		return [\`T4 slide: \${msText(dt)} at 1/2 slides \${slide} m, same spray and dt_ms\`,`,
`		const at = (scales, late) => Contact.resolve(mid, swingAimed(mid, NORMAL, late, new Vec2(c.x, c.y), SHEET_ZONE, scales), b);
		const [half, full] = [at(FORGIVING, dt), at(REAL_SCALES, dt / 2.0)];
		return [\`T4 slide: \${msText(dt)} at 1/2 slides \${slide} m and sprays as half that at 1, same dt_ms\`,`],
[`&& half.spray_deg === full.spray_deg &&`, `&& Math.abs(half.spray_deg - full.spray_deg) <= INVERSE_TOL && full.spray_deg * dt > 0.0 &&`],
],
"shoot.mjs": [
[`// The address of a page that judges every swing at the player's real miss and timing (SHEET-17): the specs whose fixed
// taps are chosen for what they do there.
const REAL_SCALES='&tap=1&slide=1';`,
`// The address of a page that judges every swing at the player's real miss and Tin's own timing, half the slider
// (SHEET-17, bb-q1289): the specs whose fixed taps are chosen for what they do there.
const REAL_SCALES='&tap=1&slide=0.5';`],
],
"forgive-proof.mjs": [[`['?cam=B','33%,50%',`, `['?cam=B','33%,100%',`], [`['?tap=0.42&oval=1','42%,50%',`, `['?tap=0.42&oval=1','42%,100%',`]],
};
for (const [file, edits] of Object.entries(EDITS)) {
	const path = `${dir}/${file}`;
	let text = readFileSync(path, "utf8");
	const crlf = text.includes("\r\n");
	text = text.replaceAll("\r\n", "\n");
	for (const [from, to] of edits) {
		const n = text.split(from).length - 1;
		if (n !== 1) throw new Error(`${path}: ${n} matches for ${from.slice(0, 80)}`);
		text = text.replace(from, () => to);
	}
	writeFileSync(path, crlf ? text.replaceAll("\n", "\r\n") : text);
	console.log(`${path}: ${edits.length} edits, ${crlf ? "CRLF" : "LF"}`);
}
