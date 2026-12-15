// SHEET-12 lead plan-time probe 1: Tin cases beyond the measurement's 13 (U20, U22/RC-B3b, L7 mph, L9 reach_mph) on the
// measurement's port, the LI slice from Tin's table, and the 80/80 by-level numbers at LI 1 and at the slice's LI.
import { execFileSync } from "node:child_process";
import * as P from "./lead12_port.mjs";
const { MeterLaw, ReachBack, Stamina, TL } = P;
const D = () => MeterLaw.dials();
const out = [];
const say = (s) => { out.push(s); console.log(s); };

// ---- U20 (control_2b_cases.gd:1029-1040): big_spot(strikes, bases) - the port takes the runners as a count.
{
	const rows = [[2, [null, null, null], true], [1, [1, 1, null], true], [1, [null, 1, 1], true],
		[1, [1, null, null], false], [0, [null, null, null], false], [2, [1, 1, 1], true]];
	const got = rows.map((r) => ReachBack.big_spot(r[0], r[1].filter((b) => b !== null).length));
	say(`U20 ${got.every((g, i) => g === rows[i][2]) ? "PASS" : "FAIL"} ${got}`);
}
// ---- U22 (control_2b_cases.gd:1043-1088).
{
	const red_edge = (f, knee = 0.8, end = 0.3) => (f <= knee ? 1.25 - (1.25 - 1.0) * f / knee : 1.0 - (1.0 - end) * Math.min(1.0, (f - knee) / (1.0 - knee)));
	const back = red_edge(0.9) - 0.02;
	const rows = [[0.6, 0.0, false, 0.0, 0.0, 0.95, "fresh"], [0.6, 0.0, true, 0.59, 0.0, 1.10, "reach"],
		[0.6, 0.0, true, 0.61, 0.0, 0.95, "fresh"], [0.6, 0.9, false, 0.0, 0.59, 0.95, "push"],
		[0.6, 0.9, false, 0.0, 0.61, back, "back off"], [0.6, 0.9, true, 0.7, 0.84, 0.95, "push"],
		[0.6, 0.9, true, 0.7, 0.86, back, "back off"], [0.8, 0.9, true, 0.9, 0.94, 0.95, "push"],
		[0.8, 0.9, true, 0.9, 0.96, back, "back off"], [0.6, 0.9, true, 0.1, 0.0, 1.10, "reach"]];
	const d = D();
	let ok = true;
	for (const r of rows) {
		const g = ReachBack.choose(r[0], r[1], r[2], r[3], r[4], d);
		ok = ok && Math.abs(g.target - r[5]) <= 1e-12 && g.case === r[6];
	}
	ok = ok && ReachBack.tired(0.80, d) === false && ReachBack.tired(0.81, d) === true;
	const cs = [0.0, 0.4, 0.805, 0.9].map((f) => ReachBack.ceiling("fresh", f, d));
	const cw = [0.0, 0.4, 0.805, 0.9].map((f) => Math.min(1.0, red_edge(f)));
	cs.push(ReachBack.ceiling("back off", 0.9, d), ReachBack.ceiling("push", 0.9, d), ReachBack.ceiling("reach", 0.9, d));
	cw.push(red_edge(0.9), 1.25, 1.25);
	ok = ok && cs.every((c, i) => Math.abs(c - cw[i]) <= 1e-12);
	say(`U22 ${ok ? "PASS" : "FAIL"} ceilings ${cs}`);
}
// ---- L7 mph part and L9 reach_mph move, with mph ported here from meter_law.gd:199-200, 320-321 (MPH_EASE :75).
{
	const over = (e) => Math.max(0.0, (e - MeterLaw.EFFORT_MAX) / MeterLaw.OVER_SPAN);
	const mph = (rated, now, e, d) => now + rated * 0.12 * (Math.min(e, MeterLaw.EFFORT_MAX) - MeterLaw.EFFORT_MAX) + d.reach_mph * over(e);
	const d = { ...D(), reach_mph: 2.0 };
	const now = Math.max(0, 90 - 3.0 * 0.6);
	say(`L7mph at MAX ${mph(90, now, 1.0, d)} vs now ${now}; e 0.5 ${mph(95, 92, 0.5, d)} (86.3), e 1.25 ${mph(95, 92, 1.25, d)} (94)`);
	const d2 = { ...d, reach_mph: 2.5 };
	say(`L9 reach_mph moves mph(95,92,1.25): ${mph(95, 92, 1.25, d)} -> ${mph(95, 92, 1.25, d2)}`);
	// The Count's speeds at 80/80 fresh: effort ~ AIM 0.95 +- vel_sd(80)
	say(`vel_sd(80) ${P.ComputerMeter.vel_sd(80)}; mph at 0.95 of 94.2: ${mph(94.2, 94.2, 0.95, d)}; at reach 1.10: ${mph(94.2, 94.2, 1.10, d)}`);
}
// ---- The LI slice: Tin's table @ 148e8f15, rows inning 1 top, outs 0..2, bases 0, diff 0.
const blob = execFileSync("git", ["-C", "E:/dev/baseball-game-tin", "rev-parse", "148e8f15:data/pitch_leverage.json"], { encoding: "utf8" }).trim();
const table = JSON.parse(P.tinFile("data/pitch_leverage.json"));
say(`table blob ${blob}; counts ${table.counts}; diff ${table.diff_min}..${table.diff_max}; innings ${table.innings}; rows ${Object.keys(table.rows).length}`);
for (const outs of [0, 1, 2]) {
	const row = table.rows[`1,0,${outs},0`][0 - table.diff_min];
	say(`LI 1,0,${outs},0 diff 0: ${row.join(" ")}`);
}
const liOf = (outs, b, s) => table.rows[`1,0,${outs},0`][0 - table.diff_min][table.counts.indexOf(`${b}-${s}`)];

// ---- 80/80 by level at LI 1 and at the slice's LI (outs 0), 5000 at-bats, same seeds; the at-bat loop is the
// measurement's `atBats` with the landing reading the count.
const levels = P.countLevels();
const card = P.gridCard(80, 80);
const d = D();
const t0 = Date.now();
for (const [key, level] of Object.entries(levels)) {
	const a = P.atBats(level, 5000, P.tinLanding(card, 1.0, d));
	// atBats hands landing (rng, plan, strikes); the balls are not passed, so recover them from a wrapper.
	say(`${key} LI1 zone ${(100 * a.strikes / a.pitches).toFixed(1)} walk ${(100 * a.walks / a.pa).toFixed(1)} mean ${(a.missSum / a.pitches).toFixed(2)} <=3 ${(100 * a.within3 / a.pitches).toFixed(1)} <=6 ${(100 * a.within6 / a.pitches).toFixed(1)} pitches ${a.pitches}`);
}
say(`LI-1 runs took ${Date.now() - t0} ms`);
export { liOf, out };
