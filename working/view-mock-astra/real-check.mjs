// Holds the Count's own batted-ball settings (bb-1607) to MLB 2025 (real-2025.json, made by build-41/make-real.mjs):
// how far balls carry, which way contact goes, and what becomes of real balls hit into the game's park and fielders.
// Run: node real-check.mjs [page]   (exit 0 on PASS, 1 on any failure; last line REAL: PASS n / REAL: FAIL ...)
import { readFileSync } from "node:fs";
import { argPage, checker, loadTL, mulberry32 } from "./tl-blocks.mjs";

const TL = loadTL(["tl-physics", "tl-play"], argPage());
const { BattedBall, Body, Contact, Field, Flight, HitOval, Launch, PitchPath, PlayCount, Regulation, Spin, Swing, Units, Vec2, Vec3 } = TL;
const { carries, sample } = JSON.parse(readFileSync(new URL("real-2025.json", import.meta.url), "utf8"));
const { check, passed, failures } = checker();

const MS = Spin.RPM_TO_RAD;
const FASTBALL_RPM = 2200, CURVE_RPM = -2300;
const BATTER = { bats: "R", power: 99 };
const ZONE = { bottom: 0.46, top: 1.07 };
const CARRY_RMS_FT = 10, CARRY_WORST_FT = 22;
const SHARE_TOL = { out: 4, "1B": 4, "2B": 3, "3B": 1.5, HR: 2 };

// A ball struck at `mph`, `deg` up, `spray` deg, `up_m` off the ground, off a pitch bringing `rpm` of backspin.
function struck(mph, deg, spray, up_m = 0.8, rpm = FASTBALL_RPM) {
	const state = Launch.launch_state(mph, deg, spray,
		{ pitch_ms: 37.5, attack_deg: 10, descent_deg: -6.5, spin_in: rpm * MS }, new Vec2(0, Contact.off_y_for_launch(deg, 10)));
	state.contact_at = new Vec3(0, up_m, Field.FRONT_Z);
	return state;
}
const landing = (s) => Flight.predict(s.contact_at, s.velocity, 12, s.spin).landing;
const carry = (s) => Math.hypot(landing(s).x, landing(s).z) * Units.M_TO_FT;

// ---- distance ----
const misses = carries.map(([mph, deg, ft]) => carry(struck(mph, deg, 0)) - ft);
const rms = Math.sqrt(misses.reduce((t, m) => t + m * m, 0) / misses.length);
check(`carry: ${carries.length} speeds and launches land within ${CARRY_RMS_FT} ft rms of MLB's median`, rms <= CARRY_RMS_FT, `${rms.toFixed(1)} ft`);
const worst = misses.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a));
check(`carry: none misses by ${CARRY_WORST_FT} ft`, Math.abs(worst) < CARRY_WORST_FT, `${worst.toFixed(0)} ft`);
const off = [FASTBALL_RPM, CURVE_RPM].map((rpm) => carry(struck(100, 25, 0, 0.8, rpm)));
check("carry: a fastball and a curve hit alike carry alike", Math.abs(off[0] - off[1]) < 8, off.map((v) => v.toFixed(0)).join(" / "));

// ---- curve: the spin bends the ball toward the nearer line ----
for (const side of [-1, 1]) {
	const s = struck(100, 25, side * 25), at = landing(s);
	const bent = Math.atan2(at.x, -at.z) * 180 / Math.PI * side - 25;
	check(`curve: a ball hit 25 deg to ${side < 0 ? "left" : "right"} bends toward that line`, bent > 0.5 && bent < 12, `${bent.toFixed(1)} deg`);
}

// ---- direction ----
const pitch = PitchPath.make("R", PitchPath.kind_row("four-seam"), 94, 1, new Vec2(0, 0.76), new Vec3(-0.6, 1.8, -16.6));
const at = Contact.at_plate(pitch);
const swing = (ms, under = 0, bats = "R") => Contact.resolve(pitch, { type: Swing.NORMAL, click_t: at.t + ms / 1000 - Swing.swing_time(Swing.NORMAL),
	aim: new Vec2(at.p.x, at.p.y), zone: ZONE, tap_scale: 1, slide_scale: 1, meant_s: ms / 1000, bat_over: under }, { ...BATTER, bats });
// 45 deg over 50 ms is .9 a ms: 18 for 20 ms.
check("direction: a middle pitch met on time goes up the middle, one met 20 ms early 18 deg to the pull side", Math.abs(swing(0).spray_deg) < 1
	&& Math.abs(swing(-20).spray_deg + 18) < 1, `${swing(0).spray_deg.toFixed(1)} / ${swing(-20).spray_deg.toFixed(1)}`);
check("direction: a left-handed batter is the mirror image", Math.abs(swing(-20, 0, "L").spray_deg - 18) < 1, swing(-20, 0, "L").spray_deg.toFixed(1));
check("direction: early pulls it more, late sends it the other way", swing(-20).spray_deg < swing(0).spray_deg && swing(25).spray_deg > 0,
	`${swing(-20).spray_deg.toFixed(0)} / ${swing(0).spray_deg.toFixed(0)} / ${swing(25).spray_deg.toFixed(0)}`);
// The ball leaves square to a bat that hangs 32.2 deg below level: the 1.3 * asin(0.3), 22.7 deg, that it is lifted takes it 22.7 * tan(32.2) to the side.
const TILTED_DEG = 14.3;
const [over, under] = [swing(0, 0.3), swing(0, -0.3)];
check("direction: over the ball rolls it to the pull side, under it lifts it the other way", over.launch_deg < 0 && Math.abs(over.spray_deg + TILTED_DEG) < 1
	&& under.launch_deg > 25 && Math.abs(under.spray_deg - TILTED_DEG) < 1, `${over.launch_deg.toFixed(0)} up ${over.spray_deg.toFixed(0)}, ${under.launch_deg.toFixed(0)} up ${under.spray_deg.toFixed(0)}`);

// A pitch half a plate outside, met on time, goes this much more the other way than a middle one; and the swing types'
// launch with the ball met square. Both are measured on the page's own contact; a point of contact 0.3 of the way down is asin(0.3) around the ball, times 1.3.
const OUTSIDE_DEG = 13.4, UNDER_DEG = 1.3 * Math.asin(0.3) * 180 / Math.PI, LAUNCH = { contact: 9, normal: 12, power: 16 };
const wide = PitchPath.make("R", PitchPath.kind_row("four-seam"), 94, 1, new Vec2(Field.PLATE_HALF, 0.76), new Vec3(-0.6, 1.8, -16.6));
const wideAt = Contact.at_plate(wide);
const outside = Contact._spray(0, wideAt.p.x, "R", 0) - Contact._spray(0, at.p.x, "R", 0);
check("direction: a pitch on the outside edge goes the other way", Math.abs(outside - OUTSIDE_DEG * (wideAt.p.x - at.p.x) / Field.PLATE_HALF) < 0.1, outside.toFixed(1));
check("launch: 0.3 of the ball under its middle lifts it", Math.abs(under.launch_deg - swing(0).launch_deg - UNDER_DEG) < 0.5, (under.launch_deg - swing(0).launch_deg).toFixed(1));
for (const [name, deg] of Object.entries(LAUNCH)) check(`launch: a ${name} swing's own upswing`, Swing.TYPES[name].attack_deg === deg, String(Swing.TYPES[name].attack_deg));
// The fielders' read of the ball, s: set with the results below, whose rows are too coarse to hold them.
const REACT = { REACT_OF_MEAN: 0.80, REACT_IF_MEAN: 0.38 };
for (const [name, s] of Object.entries(REACT)) check(`fielders: ${name}`, Body[name] === s, String(Body[name]));

// ---- the barrel's arc (bb-1611): out at the aim on time, in toward the batter late and early ----
const timed = (ms, scale = 1) => Contact.resolve(pitch, { type: Swing.NORMAL, click_t: at.t + ms / 1000 - Swing.swing_time(Swing.NORMAL),
	aim: new Vec2(at.p.x, at.p.y), zone: ZONE, tap_scale: 1, slide_scale: scale }, BATTER);
const ARC_M = { 0: 0, 10: -0.0107, 20: -0.0428, 30: -0.0963 }, MISS = { lands: 52, misses: 53 };
for (const [ms, m] of Object.entries(ARC_M)) {
	const both = [timed(-ms), timed(+ms)];
	check(`arc: ${ms} ms late or early leaves the barrel ${(-100 * m).toFixed(1)} cm short, the ball toward the tip`,
		both.every((c) => Math.abs(c.oval.slide_m - m) < 1e-4 && (ms === "0" ? c.u.x === 0 : c.u.x > 0)), both.map((c) => (100 * c.oval.slide_m).toFixed(1)).join(" / "));
}
check(`arc: aimed at the ball, contact ${MISS.lands} ms off and a miss ${MISS.misses} ms off`, [-1, 1].every((s) => timed(s * MISS.lands).contact && !timed(s * MISS.misses).contact));
check("arc: at half the timing scale, twice as far off is the same swing", Math.abs(timed(40, 0.5).oval.slide_m - ARC_M[20]) < 1e-4
	&& Math.abs(timed(40, 0.5).spray_deg - timed(20).spray_deg) < 1e-9, timed(40, 0.5).oval.slide_m.toFixed(4));

// ---- the contact rating is the aim assist: the share of a tap's miss that counts, and the sweet core's size ----
for (const [contact, share] of [[0, 1], [50, 1 / 3], [99, 1 / 9]]) check(`contact ${contact}: ${(100 * share).toFixed(0)}% of a tap's miss counts`,
	Math.abs(HitOval.aim_share({ contact }) - share) < 1e-12, HitOval.aim_share({ contact }).toFixed(4));
const tapped = (contact) => Contact.resolve(pitch, { type: Swing.NORMAL, click_t: at.t - Swing.swing_time(Swing.NORMAL), aim: new Vec2(at.p.x, at.p.y - 0.127),
	zone: ZONE, tap_scale: HitOval.aim_share({ contact }), slide_scale: 1 }, { ...BATTER, contact });
check("contact: a tap 5 in under the ball is hit by a 99, by a 50 not as square, and missed by a 0", !tapped(0).contact
	&& tapped(99).contact && tapped(50).contact && tapped(99).off_y < tapped(50).off_y, [0, 50, 99].map((c) => tapped(c).off_y.toFixed(2)).join(" / "));
check("contact: a better rating has a bigger sweet core", tapped(99).oval.shape.core_rx > tapped(50).oval.shape.core_rx && tapped(50).oval.shape.core_rx > tapped(0).oval.shape.core_rx,
	[0, 50, 99].map((c) => tapped(c).oval.shape.core_rx.toFixed(3)).join(" / "));

// ---- results: real balls, our park and fielders, nobody on ----
const ours = {}, real = {};
sample.forEach(([mph, deg, bearing, z_ft, event], i) => {
	// The launch direction whose landing has the real bearing.
	let spray = bearing, s = struck(mph, deg, spray, z_ft / Units.M_TO_FT);
	for (let k = 0; k < 2 && deg >= 10; k++) {
		const l = landing(s);
		spray += bearing - Math.atan2(l.x, -l.z) * 180 / Math.PI;
		s = struck(mph, deg, spray, z_ft / Units.M_TO_FT);
	}
	const r = PlayCount.simulate({ launch: s, t_contact: 0.45, rng: mulberry32(i + 1), bases: Regulation.EMPTY_BASES, outs: 0 });
	const name = r.ruling === "foul" ? "foul" : r.outs ? "out" : { single: "1B", double: "2B", triple: "3B", home_run: "HR" }[r.scoring] ?? r.scoring;
	ours[name] = (ours[name] ?? 0) + 1;
	real[event] = (real[event] ?? 0) + 1;
});
for (const [name, tol] of Object.entries(SHARE_TOL)) {
	const [a, b] = [ours, real].map((t) => 100 * (t[name] ?? 0) / sample.length);
	check(`results: ${name} within ${tol} points of MLB's`, Math.abs(a - b) <= tol, `ours ${a.toFixed(1)}%, MLB ${b.toFixed(1)}%`);
}

if (failures.length) {
	console.log(`REAL: FAIL ${failures.length} of ${passed() + failures.length}: ${failures.join("; ")}`);
	process.exitCode = 1;
} else {
	console.log(`REAL: PASS ${passed()}`);
}
