// SHEET-12 lead probe 2: the 80/80 card by level at the LI slice's value per count (outs 0, bases empty, inning 1 top,
// tie) beside LI 1, same seeds, as the page will throw it; plus the uniforms drawn per pitch after choose.
import * as P from "./lead12_port.mjs";
import { liOf } from "./lead12_probe1.mjs";
const { TL, MeterLaw } = P;
const d = MeterLaw.dials();
const card = P.gridCard(80, 80);
const levels = P.countLevels();
const PLATE_W = levels.hs ? 17 * 0.0254 : 0;
const zoneOf = (level) => ({ half_width: PLATE_W / 2, bottom: level.zone[0], top: level.zone[1] });
const cellOf = ({ x, y }) => [x, (1 - y) / 2];
const pitchXY = ([ax, ay]) => ({ x: ax, y: 1 - 2 * ay });
function run(level, n, liFor) {
	const zone = zoneOf(level);
	const pitcher = TL.Pitcher.practice(["four-seam", "changeup", "curveball"].filter((k) => level.curves || k !== "curveball"));
	const t = { pitches: 0, strikes: 0, walks: 0, pa: n, miss: 0, draws: {}, reach: 0 };
	let number = 0;
	for (let pa = 0; pa < n; pa++) {
		let balls = 0, strikes = 0;
		const kinds = [];
		while (balls < 4 && strikes < 3) {
			number++;
			const base = P.seededRandom(`s|pitch|${number}`);
			let k = 0;
			const rng = TL.PlayCount.Rng(() => (k++, base()));
			const plan = TL.PitchingPlans.choose({ balls, strikes }, kinds, 0, zone, rng, pitcher, TL.Regulation.EMPTY_BASES, 0, true);
			const before = k;
			const miss = P.computerLanding(card, plan.kind, liFor(balls, strikes), strikes, 0, d, rng.randf);
			t.draws[k - before] = (t.draws[k - before] ?? 0) + 1;
			const aimM = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, zone);
			const at = pitchXY(TL.Pitch.zone_cell(aimM[0] + miss[0] / TL.Units.M_TO_IN, aimM[1] + miss[1] / TL.Units.M_TO_IN, zone));
			const strike = TL.Pitch.in_zone(new TL.Vec2(...TL.Pitch.zone_point(...cellOf(at), zone)), zone);
			t.pitches++;
			t.miss += Math.hypot(miss[0], miss[1]);
			kinds.push(plan.kind);
			if (strike) { t.strikes++; strikes++; } else { balls++; }
		}
		if (balls === 4) t.walks++;
	}
	return t;
}
for (const [key, level] of Object.entries(levels)) {
	const a = run(level, 5000, () => 1.0);
	const b = run(level, 5000, (bb, ss) => liOf(0, bb, ss));
	const f = (t) => `zone ${(100 * t.strikes / t.pitches).toFixed(2)} walk ${(100 * t.walks / t.pa).toFixed(2)} mean ${(t.miss / t.pitches).toFixed(3)} n ${t.pitches} strikes ${t.strikes} walks ${t.walks} pa ${t.pa}`;
	console.log(`${key.padEnd(5)} LI1 ${f(a)} | slice LI ${f(b)}`);
	console.log(`   uniforms after choose (LI1): ${JSON.stringify(a.draws)}`);
}
