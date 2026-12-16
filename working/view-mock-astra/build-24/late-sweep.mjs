import { loadTL, mulberry32, pageDecl } from "../tl-blocks.mjs";

const basePage = new URL("base.html", import.meta.url);
const finalPage = new URL("../index.html", import.meta.url);
const blocks = ["tl-physics", "tl-play"];
const base = loadTL(blocks, basePage);
const final = loadTL(blocks, finalPage);
const levels = pageDecl(basePage, "LEVELS", { IN: 0.0254 });
const playField = pageDecl(basePage, "playField", {
	LEVELS: levels, FENCE_H: pageDecl(basePage, "FENCE_H"), playerScale: pageDecl(basePage, "playerScale"),
});
const minInfield = 200;
const edgeFt = 150; // DPB scripts/game/fielding.gd:584.

function run(TL, level, ball, seed, reactions, runnerError = null) {
	const launch = TL.Launch.launch_state(...ball,
		{ pitch_ms: 38, attack_deg: 9, descent_deg: -6, spin_in: 0 }, TL.Vec2.ZERO);
	launch.contact_at = new TL.Vec3(0, 0.9, TL.Field.FRONT_Z);
	const make = TL.Play.make;
	let primary = "", targetFt = null, homeCover = null, play;
	TL.Play.make = (...args) => {
		play = make(...args);
		if (play._primary !== null) {
			const k = play._primary.fielder;
			primary = play.fielders[k].position;
			targetFt = TL.Field.ground_distance(play._spot_run_target(k)) * TL.Units.M_TO_FT;
			const cover = play._covers.get(TL.Regulation.HOME_PLATE);
			homeCover = cover === undefined ? null : play.fielders[cover].position;
		}
		return play;
	};
	try {
		const result = TL.PlayCount.simulate({
			launch, t_contact: 0.45, field: playField(level), rng: mulberry32(seed),
			reactions, runner_error: runnerError,
		});
		const { ruling, scoring, throws, events, t_ball, t_end } = result;
		return {
			primary, targetFt, homeCover,
			outcome: { ruling, outs: play._outs, scoring, throws },
			events, t_ball, t_end,
		};
	} finally {
		TL.Play.make = make;
	}
}

function regression() {
	const ball = [40, -8, 28];
	const reactions = [6, 0.7, 24, 24, 24, 24, 24, 24, 24];
	const before = run(base, levels.youth, ball, 1, reactions, 0.5);
	const after = run(final, levels.youth, ball, 1, reactions, 0.5);
	const ok = before.primary === "C" && before.homeCover === "P" && before.outcome.scoring === "triple"
		&& JSON.stringify(before) === JSON.stringify(after);
	console.log(JSON.stringify({ ball, reactions, before, after }, null, 2));
	console.log(ok ? "PASS delayed catcher fields and pitcher covers home" : "FAIL delayed catcher regression");
	if (!ok) process.exitCode = 1;
}

function hit(i) {
	const rng = mulberry32(24800 + i);
	const pick = (min, max) => min + rng() * (max - min);
	const family = i % 10;
	if (family < 6) return [pick(12, 108), pick(-24, 8), pick(-46, 46)];
	if (family < 8) return [pick(25, 88), pick(8, 34), pick(-46, 46)];
	if (family === 8) return [pick(22, 75), pick(34, 89), pick(-46, 46)];
	return [pick(22, 95), pick(-10, 88), (i % 20 === 9 ? 1 : -1) * pick(44, 140)];
}

function sweep(delay) {
	const reactions = base.Defense.POSITIONS.map(() => delay);
	const totals = { eligible: 0, differing: 0 };
	for (const level of Object.values(levels)) {
		const counts = { screened: 0, eligible: 0, differing: 0 };
		const positions = {};
		for (let i = 0; counts.eligible < minInfield; i++) {
			if (i === 2000) throw new Error(`Too few eligible plays at ${level.label}`);
			const ball = hit(i);
			const seed = 26000 + i;
			const before = run(base, level, ball, seed, reactions);
			counts.screened++;
			if (before.targetFt === null || before.targetFt > edgeFt || before.primary === "C") continue;
			const after = run(final, level, ball, seed, reactions);
			if (after.primary !== before.primary || after.targetFt !== before.targetFt || after.homeCover !== null) {
				throw new Error(`Wrong infield assignment for ${level.label}, delay ${delay}, seed ${seed}`);
			}
			counts.eligible++;
			positions[before.primary] = (positions[before.primary] ?? 0) + 1;
			const changed = Object.keys(before.outcome).filter((key) =>
				JSON.stringify(before.outcome[key]) !== JSON.stringify(after.outcome[key]));
			if (changed.length) {
				counts.differing++;
				console.log("DIFF", JSON.stringify({ level: level.label, delay, i, seed, ball, changed, before, after }));
			}
		}
		totals.eligible += counts.eligible;
		totals.differing += counts.differing;
		console.log("LEVEL", JSON.stringify({ level: level.label, delay, ...counts, positions }));
	}
	console.log("TOTAL", JSON.stringify({ delay, ...totals }));
	if (delay === 2 && totals.differing) process.exitCode = 1;
}

const mode = process.argv[2];
if (mode === "regression") {
	regression();
} else if (mode === "2" || mode === "4") {
	sweep(Number(mode));
} else {
	throw new Error("Use: node build-24/late-sweep.mjs <regression|2|4>");
}
