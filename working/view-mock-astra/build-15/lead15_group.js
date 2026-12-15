// ---- Tin game's spray (tin-look, E:/dev/baseball-game-tin HEAD 148e8f15; SHEET-15): tests/physics/cases.gd and
// tests/game/actions/swinging.gd, the sheet's numbers, never the code's ----

// Tin's naming band: a spray past it is called left or right field (batted_ball.gd:46, read by both test files).
const TIN_SIDE_DEG = 15.0;
// swinging.gd:41-42: the spray grid's timings (ms) and plate spots (plate half-widths, + first base).
const TIN_TIMINGS_MS = [-40.0, -20.0, -5.0, 0.0, 5.0, 20.0, 40.0];
const TIN_SPOTS = [["inside", -1.0], ["middle", 0.0], ["outside", 1.0]];
// The Count's rows (SHEET-15 MUST-PLAN 1 and 3): tin-look's numbers and the left-handed mirror, each expected value
// from build-15/lead15_rows.py (an independent Python copy of the rule): [bats, dt s, x m, spray deg].
const SPRAY_ROWS = [
	[RIGHT, -0.030, -0.10, -37.1899], [RIGHT, 0.030, -0.10, 16.8101], [LEFT, -0.030, 0.10, 37.1899],
	[LEFT, 0.030, 0.10, -16.8101], [RIGHT, -0.020, 0.10, -7.8101], [LEFT, -0.020, 0.10, 28.1899],
];
// The timing slope, the location slope and the clamp, deg (batted_ball.gd:38, 225-233, 253; lead15_rows.py).
const SPRAY_PER_10_MS = 9.0;
const SPRAY_AT_PLATE_HALF = 22.0;
const SPRAY_CLAMP = 75.0;
const SPRAY_TOL = 1e-4; // deg; lead15_rows.py prints 4 decimals
// The timing the slope row reads (10 ms, s), and the resolve row's tolerance (deg): a mid-plate four-seam's ball is
// not exactly at x 0 when the bat meets it (1.1e-4 deg of location term: build-15/r2all-M1.txt and r2all-M4.txt print
// the resolve rows' values, 18.000108...).
const SPRAY_STEP_S = 0.010;
const SPRAY_RESOLVE_TOL = 0.01;
// The Count's fair window (bb-1525): mid-plate fair to +-50 ms, foul past it (one step of FAIR_STEP_S beyond).
const FAIR_EDGE_S = 0.050;
const FAIR_STEP_S = 0.0005;

// cases.gd `_timing` :300-342 and `_foul_agreement` :479-522; swinging.gd :215-286 (the rows both files hold are
// ported once: cases.gd's "inside EDGE pitch is called left field" (:330-340) is swinging.gd's "squaring up an inside
// pitch pulls it" (:236-239), and cases.gd's "ball tiered FOUL at 50 ms is on the line" (:499-502) is swinging.gd's
// "timed to the edge of the contact window is exactly foul" (:283-286), kept in swinging.gd's signed form; its name
// says "on the foul line", since the Count calls a ball on the line fair, SHEET-15 R2 and Proof). Not
// ported: cases.gd's one-frame row (:344-358), Tin's frame grid (a Count tap carries its own time stamp).
function groupBatAngle() {
	const out = [];
	const angle = BattedBall.bat_angle;
	let asym = 0.0;
	for (const d of [-0.04, -0.02, 0.02, 0.04]) {
		for (const x of [-0.15, 0.0, 0.15]) {
			asym = Math.max(asym, Math.abs(angle(d, x) + angle(-d, -x)));
		}
	}
	out.push(["spray is odd-symmetric in timing and location", asym < 0.01, `worst asymmetry ${asym}`]);
	const inside = angle(0.0, -0.15);
	const away = angle(0.0, 0.15);
	out.push(["squaring up an inside pitch still pulls it", inside < -1.0, `${inside}`]);
	out.push(["squaring up an outside pitch still goes oppo", away > 1.0, `${away}`]);
	// _foul_agreement: searched, not divided (cases.gd:483-487). Tin's rows say "tier"; in the Count WINDOW_CONTACT is
	// the spray's width only, and the FOUL tier stays SHEET-10's (SHEET-15 R2), so the rows name the width.
	const widthMs = Contact.WINDOW_CONTACT * Contact.MS_PER_S;
	let geomMs = 0.0;
	while (geomMs < 300.0) {
		if (Math.abs(BattedBall.timing_spray(geomMs / Contact.MS_PER_S)) >= Field.FOUL_LINE_DEG) {
			break;
		}
		geomMs += 0.05;
	}
	out.push(["the spray's width (WINDOW_CONTACT) is 50 ms", Math.abs(widthMs - 50.0) < 0.01, `${widthMs} ms`]);
	out.push(["and the spray reaches the foul line at that width", Math.abs(geomMs - widthMs) < 0.2,
		`geometry ${geomMs} ms vs width ${widthMs} ms`]);
	const pullS = -0.020;
	const midPull = Math.abs(angle(pullS, 0.0));
	const inPull = Math.abs(angle(pullS, -SHEET_PLATE_HALF));
	out.push(["an inside pitch sprays further to the pull side than a middle one", inPull > midPull + 5.0,
		`at ${-pullS * Contact.MS_PER_S} ms early: inside ${inPull} vs middle ${midPull}`]);
	// swinging.gd's grid: [spot][timing], x = spot * PLATE_HALF.
	const grid = TIN_SPOTS.map(([, s]) => TIN_TIMINGS_MS.map((ms) => angle(ms / Contact.MS_PER_S, s * SHEET_PLATE_HALF)));
	const at0 = TIN_TIMINGS_MS.indexOf(0.0);
	out.push([`squaring up an inside pitch pulls it past ${TIN_SIDE_DEG} deg toward left field`, grid[0][at0] < -TIN_SIDE_DEG,
		`${grid[0][at0]}`]);
	out.push(["and squaring up an outside pitch goes the other way", grid[2][at0] > TIN_SIDE_DEG, `${grid[2][at0]}`]);
	const flat = TIN_SPOTS.filter((_, i) => Math.abs(grid[i].at(-1) - grid[i][0]) < 20.0).map(([n]) => n);
	const backwards = TIN_SPOTS.filter((_, i) => grid[i].some((v, j) => j > 0 && v < grid[i][j - 1] - 0.001))
		.map(([n]) => n);
	out.push(["timing moves the ball at every location", flat.length === 0, `too flat: ${flat}`]);
	out.push(["and later always means more toward the opposite field", backwards.length === 0,
		`not monotonic: ${backwards}`]);
	const perMs = Math.abs(angle(0.001, 0.0) - angle(0.0, 0.0));
	out.push(["and a millisecond of timing is worth about what the barrel turns", perMs > 0.4 && perMs < 2.0,
		`${perMs} deg/ms`]);
	const atEdge = angle(Contact.WINDOW_CONTACT, 0.0);
	// Tin says "exactly foul" (its FOUL tier starts here); in the Count the tier stays SHEET-10's and a ball on the line
	// is fair (`in_fan` <=), so the row says where the spray is, not what is called.
	out.push(["a ball timed to the edge of the spray's width is on the foul line",
		Math.abs(atEdge - Field.FOUL_LINE_DEG) < 0.5, `${atEdge} deg against ${Field.FOUL_LINE_DEG}`]);
	// The Count's rows: tin-look's numbers, the clamp, the left-handed mirror, the fair window.
	const slope = BattedBall.timing_spray(SPRAY_STEP_S);
	out.push([`timing slope: ${SPRAY_STEP_S * Contact.MS_PER_S} ms late sprays ${SPRAY_PER_10_MS} deg`,
		Math.abs(slope - SPRAY_PER_10_MS) <= SPRAY_TOL, `${slope}`]);
	const perHalf = BattedBall.location_spray(SHEET_PLATE_HALF);
	out.push([`location slope: the plate's edge sprays ${SPRAY_AT_PLATE_HALF} deg`, Math.abs(perHalf - SPRAY_AT_PLATE_HALF) <= SPRAY_TOL,
		`${perHalf}`]);
	const clampS = 0.080;
	const hi = angle(clampS, SHEET_PLATE_HALF);
	const lo = angle(-clampS, -SHEET_PLATE_HALF);
	out.push([`clamp: ${clampS * Contact.MS_PER_S} ms late at the first-base edge stops at ${SPRAY_CLAMP} deg, its mirror at -${SPRAY_CLAMP}`,
		Math.abs(hi - SPRAY_CLAMP) <= SPRAY_TOL && Math.abs(lo + SPRAY_CLAMP) <= SPRAY_TOL, `${hi}, ${lo}`]);
	for (const [bats, dt, x, want] of SPRAY_ROWS) {
		const got = Contact._spray(dt, x, bats);
		out.push([`sign: batter ${bats} ${dt * Contact.MS_PER_S} ms at x ${x} m sprays ${want} deg`,
			Math.abs(got - want) <= SPRAY_TOL, `${got}`]);
	}
	let mirror = 0.0;
	for (const dt of [-0.045, -0.02, 0.02, 0.045]) {
		for (const x of [-SHEET_PLATE_HALF, -0.10, 0.0, 0.10, SHEET_PLATE_HALF]) {
			mirror = Math.max(mirror, Math.abs(Contact._spray(dt, x, LEFT) + Contact._spray(dt, -x, RIGHT)));
		}
	}
	out.push(["a left-handed batter's spray is the right-handed one's mirror image", mirror <= SPRAY_TOL, `${mirror}`]);
	for (const bats of [RIGHT, LEFT]) {
		for (const dir of [-1.0, 1.0]) {
			const onEdge = Contact._spray(dir * FAIR_EDGE_S, 0.0, bats);
			const past = Contact._spray(dir * (FAIR_EDGE_S + FAIR_STEP_S), 0.0, bats);
			out.push([`fair window: mid-plate ${dir < 0 ? "early" : "late"} is fair at ${FAIR_EDGE_S * Contact.MS_PER_S} ms, foul past it (batter ${bats})`,
				Math.abs(onEdge) <= Field.FOUL_LINE_DEG && Math.abs(past) > Field.FOUL_LINE_DEG, `${onEdge}, ${past}`]);
		}
	}
	// Contact.resolve hands _spray its timing in seconds: 20 ms early at mid-plate is the timing term's 18 deg, pulled
	// (a timing passed in ms would saturate at the clamp with the same sign, which groupSpray's sign rows accept).
	// The pull side's sign, typed: a right-handed batter pulls to left field (negative), a left-handed one to right.
	const mid = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const earlyS = -2.0 * SPRAY_STEP_S;
	for (const [bats, pullSign] of [[RIGHT, -1.0], [LEFT, 1.0]]) {
		const got = resolveAt(mid, NORMAL, batter(bats), earlyS, Vec2.ZERO).spray_deg;
		const want = pullSign * 2.0 * SPRAY_PER_10_MS;
		out.push([`resolve: ${-earlyS * Contact.MS_PER_S} ms early at mid-plate sprays ${want} deg (batter ${bats})`,
			Math.abs(got - want) <= SPRAY_RESOLVE_TOL, `${got}`]);
	}
	return out;
}
