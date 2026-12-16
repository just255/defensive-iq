// The pitcher's set time (the owner's report, 2026-12-16): node apply-pitcher.mjs <folder>
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [
[`		// Reach, the orchestrator's values (body.gd:52-58); a dive's get-up (body.gd:59-61).`,
`		// COUNT EXTENSION: seconds added to the reaction of a fielder who is not set at contact: the pitcher has just
		// finished his delivery and the catcher is in his crouch. Tin game's own rule and values
		// (E:/dev/baseball-game-tin/scripts/game/fielding.gd:203); sim/play/body.gd has none.
		SET_PENALTY: Object.freeze({ P: 0.38, C: 0.32 }),
		// Reach, the orchestrator's values (body.gd:52-58); a dive's get-up (body.gd:59-61).`],
[`const reaction = reactions.length > 0 ? reactions[k] : Body.reaction(Defense.is_outfielder(position), rng);`,
`const reaction = reactions.length > 0 ? reactions[k]
					: Body.reaction(Defense.is_outfielder(position), rng) + (Body.SET_PENALTY[position] ?? 0.0);`],
],
"play-check.mjs": [
[`// ---------------------------------------------------------------------------------------------------------------
function main() {`,
`// The pitcher fields a soft ball back at him and is late for a hot one (the owner's report; Tin's SET_PENALTY).
function pitcherSet() {
	const SEEDS = 60;
	const field = { baseFt: 90.0, wallFt: 400.0, tlSpots: true, fenceH: 3.0, backstopFt: 60.0 };
	const share = (mph, deg) => {
		let mine = 0;
		for (let seed = 1; seed <= SEEDS; seed++) {
			const play = PlayCount.simulate({ launch: kitLaunch(mph, deg, 0.0), t_contact: T_CONTACT, field, rng: mulberry32(seed) });
			mine += play.fielder === "P" ? 1 : 0;
		}
		return mine / SEEDS;
	};
	for (const [mph, deg, ok, text] of [[60.0, -3.0, (s) => s >= 0.9, "he fields it"], [95.0, -3.0, (s) => s <= 0.1, "it is past him"],
		[95.0, 3.0, (s) => s <= 0.1, "it is past him"], [105.0, 3.0, (s) => s <= 0.1, "it is past him"]]) {
		const got = share(mph, deg);
		check(\`P1 a \${mph} mph ball at \${deg} deg back at the pitcher: \${text}\`, ok(got), \`\${(got * 100).toFixed(0)}% of \${SEEDS}\`);
	}
}

// ---------------------------------------------------------------------------------------------------------------
function main() {`],
[`const REACT_SD_TOL_S = 0.02;`, `const REACT_SD_TOL_S = 0.02;
// What the pitcher and the catcher add to their reaction, s (Tin's fielding.gd:203), typed once here.
const SHEET_SET_S = { P: 0.38, C: 0.32 };
const setOf = (k) => SHEET_SET_S[Defense.POSITIONS[k]] ?? 0.0;`],
[`(Defense.is_outfielder(Defense.POSITIONS[k]) ? outfield : others).push(v));`, `(Defense.is_outfielder(Defense.POSITIONS[k]) ? outfield : others).push(v - setOf(k)));`],
[`everyone else's is the infield's mean (`, `everyone else's, less his set time, is the infield's mean (`],
[`out[k] = Body.reaction(Defense.is_outfielder(Defense.POSITIONS[k]), rng);`, `out[k] = Body.reaction(Defense.is_outfielder(Defense.POSITIONS[k]), rng) + setOf(k);`],
[`	for (const part of [dataChecks, `, `	for (const part of [pitcherSet, dataChecks, `],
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
