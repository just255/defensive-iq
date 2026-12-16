import { loadTL, mulberry32, pageDecl } from "../tl-blocks.mjs";

const blocks = ["tl-physics", "tl-play"];
const base = new URL("base.html", import.meta.url);
const before = loadTL(blocks, base);
const after = loadTL(blocks, process.argv[2] ?? new URL("../index.html", import.meta.url));
const levels = pageDecl(base, "LEVELS", { IN: 0.0254 });
const playField = pageDecl(base, "playField", {
	LEVELS: levels, FENCE_H: pageDecl(base, "FENCE_H"), playerScale: pageDecl(base, "playerScale"),
});
const contact = 0.45;
const samples = 200;
const positions = before.Defense.POSITIONS;
const ft = before.Units.M_TO_FT;
const edgeFt = 150; // DPB scripts/game/fielding.gd:584.
const home = before.Regulation.HOME_PLATE;
const distributions = [
	[30, 110, -15, 9.9, -45, 45],
	[40, 110, 10.1, 24.9, -45, 45],
	[55, 112, 25.1, 49.9, -45, 45],
	[28, 85, 50.1, 88, -45, 45],
	[35, 106, 8, 78, 45.5, 115],
];
const directed = [
	[60, -3, 0], [35, 86, 0], [70, -8, 40], [88, -8, 11], [85, -3, -26.5],
	[85, -3, -23.5], [94, 35, -29], [90, 30, 0], [99.5, 24, 32],
];
const pick = (r, a, b) => a + r() * (b - a);
const describe = (result, play) => ({
	ruling: result.ruling, fair: result.fair, fielder: result.fielder, t_ball: result.t_ball, t_end: result.t_end,
	events: result.events, outs: play._outs, scoring: result.scoring, out_how: result.out_how, bases: result.bases,
	throws: result.throws, error: result.error,
});

function simulate(TL, ball, field, seed) {
	const [mph, deg, spray] = ball;
	const launch = TL.Launch.launch_state(mph, deg, spray,
		{ pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, TL.Vec2.ZERO);
	launch.contact_at = new TL.Vec3(0, 0.9, TL.Field.FRONT_Z);
	const random = mulberry32(seed);
	const draws = [];
	let play, target;
	const travel = positions.map(() => 0);
	const make = TL.Play.make;
	TL.Play.make = (...args) => {
		play = make(...args);
		if (play._primary !== null) target = play._spot_run_target(play._primary.fielder);
		const step = play.step;
		play.step = function () {
			const previous = this.fielders.map((fielder) => fielder.pos);
			step.call(this);
			for (let i = 0; i < previous.length; i++) {
				travel[i] += previous[i].distance_to(this.fielders[i].pos) * ft;
			}
		};
		return play;
	};
	try {
		const result = TL.PlayCount.simulate({ launch, t_contact: contact, field, rng: () => {
			const n = random();
			draws.push(n);
			return n;
		} });
		return { result, play, target, draws, travel };
	} finally {
		TL.Play.make = make;
	}
}

// Diagnostic only. Try an open plate while preserving the old cutoff calculations.
if (process.argv.includes("--open-home")) {
	const assign = after.Play.prototype._assign_covers;
	after.Play.prototype._assign_covers = function () {
		assign.call(this);
		if (this._primary === null) return;
		const target = this._spot_run_target(this._primary.fielder);
		if (after.Field.ground_distance(target) * ft > edgeFt) return;
		this._cover_base.delete(this._covers.get(home));
		this._covers.delete(home);
		this._cover_t.delete(home);
	};
}

const newTally = () => ({
	runs: positions.map(() => []), displacement: positions.map(() => []), min: { ft: Infinity },
});
const oldTally = newTally();
const newMovement = newTally();
const coverage = {};
const freeCatcherInfield = { compared: 0, different: 0 };
const differences = [];
const assignmentDifferences = [];
let compared = 0;
let drawDifferences = 0;
let wallTies = 0;
function tally({ result, travel }, counts, label) {
	const start = result.sample(contact).fielders;
	const last = result.sample(result.t_end).fielders;
	for (let i = 0; i < last.length; i++) {
		counts.runs[i].push(travel[i]);
		counts.displacement[i].push(last[i].pos.distance_to(start[i].pos) * ft);
		for (let j = 0; j < i; j++) {
			const distance = last[i].pos.distance_to(last[j].pos) * ft;
			if (distance < counts.min.ft) counts.min = { ft: distance, label, pair: [positions[j], positions[i]] };
		}
	}
}
function median(values) {
	values.sort((a, b) => a - b);
	return (values[Math.floor((values.length - 1) / 2)] + values[Math.floor(values.length / 2)]) / 2;
}
function baseAndCutoffAssignments(play) {
	const covers = [...play._covers].filter(([base]) => base !== home)
		.map(([base, i]) => [base, play.fielders[i].position]);
	const cutoff = play._cutoff === null ? null : {
		position: play.fielders[play._cutoff.fielder].position,
		to: play._cutoff.to,
	};
	return { covers, cutoff };
}
for (const level of Object.values(levels)) {
	const field = playField(level);
	const hits = {};
	const types = {};
	let fouls = 0;
	for (let i = 0; i < samples; i++) {
		const r = mulberry32(24000 + i);
		const [mphLo, mphHi, degLo, degHi, sprayLo, sprayHi] = distributions[i % distributions.length];
		const ball = directed[i] ?? [pick(r, mphLo, mphHi), pick(r, degLo, degHi),
			pick(r, sprayLo, sprayHi) * (i % 2 === 0 ? 1 : -1)];
		const seed = 24100 + i;
		const label = { level: level.label, i, seed, ball };
		const a = simulate(before, ball, field, seed);
		const b = simulate(after, ball, field, seed);
		const outcomeA = describe(a.result, a.play);
		const outcomeB = describe(b.result, b.play);
		const differs = JSON.stringify(outcomeA) !== JSON.stringify(outcomeB);
		if (differs) differences.push({ label, outcomeA, outcomeB });
		const assignmentsA = baseAndCutoffAssignments(a.play);
		const assignmentsB = baseAndCutoffAssignments(b.play);
		if (JSON.stringify(assignmentsA) !== JSON.stringify(assignmentsB)) {
			assignmentDifferences.push({ label, assignmentsA, assignmentsB });
		}
		if (a.target && a.target.length() * ft <= edgeFt && a.play.fielders[a.play._primary.fielder].position !== "C") {
			freeCatcherInfield.compared++;
			freeCatcherInfield.different += Number(differs);
		}
		if (JSON.stringify(a.draws) !== JSON.stringify(b.draws)) drawDifferences++;
		tally(a, oldTally, label);
		tally(b, newMovement, label);
		compared++;
		const primary = a.result.fielder || "none";
		hits[primary] = (hits[primary] ?? 0) + 1;
		types[a.result.ball_type] = (types[a.result.ball_type] ?? 0) + 1;
		fouls += Number(a.result.ruling === before.Play.FOUL || !a.result.fair);
		if (process.argv.includes("--open-home") && a.target && before.Defense.is_outfielder(primary)
			&& a.target.length() * ft > edgeFt) {
			const outfielders = before.Defense.OUTFIELD.filter((position) => position !== primary);
			const feet = outfielders.map((position, n) => {
				const k = positions.indexOf(position);
				const target = a.target.add(a.target.normalized().mul(30 / ft + 2 * n));
				return a.play._toward(a.play._spots[k], target, a.play._run_from_spot(k, a.result.t_end));
			});
			if (feet[0].distance_to(feet[1]) < 1e-8) {
				wallTies++;
				console.log("Wall tie with both 2 m-spaced slots clamped", JSON.stringify({ label, primary, outfielders,
					target: a.target, feet, t_end: a.result.t_end }));
			}
		}
	}
	coverage[level.label] = { hits, types, fouls };
}
console.log(`Compared ${compared}, ${differences.length} different outcomes, ${drawDifferences} different draw streams`);
console.log("Infield with catcher free", JSON.stringify(freeCatcherInfield));
console.log(`${assignmentDifferences.length} differences in first, second, third or cutoff assignments and cutoff spots`);
console.log("Coverage", JSON.stringify(coverage));
console.log("Median distance run in feet (summing each step)");
for (let i = 0; i < positions.length; i++) {
	console.log(`${positions[i]} ${median(oldTally.runs[i]).toFixed(3)} -> ${median(newMovement.runs[i]).toFixed(3)}`);
}
console.log("Median start-to-finish displacement in feet");
for (let i = 0; i < positions.length; i++) {
	console.log(`${positions[i]} ${median(oldTally.displacement[i]).toFixed(3)} -> ${median(newMovement.displacement[i]).toFixed(3)}`);
}
console.log("Smallest end gap in feet", JSON.stringify({ before: oldTally.min, after: newMovement.min }));
if (process.argv.includes("--open-home")) console.log(`Wall ties: ${wallTies}`);
for (const diff of differences) console.log(JSON.stringify(diff));
for (const diff of assignmentDifferences) console.log(JSON.stringify(diff));
if (differences.length || drawDifferences || assignmentDifferences.length) process.exitCode = 1;
