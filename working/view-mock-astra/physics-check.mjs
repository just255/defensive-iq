// Checks the JavaScript port in tl-physics.js against Tin League's committed physics baselines and its contact
// invariants. Run: node physics-check.mjs   (exit 0 on PASS, 1 on any failure; last line PHYSICS: PASS/FAIL)
//
// BASELINES. Each of the 8 CSVs in TL's tests/physics/baseline/ is regenerated row for row the way TL's generator
// makes it (tests/physics/sweeps.gd `specs`, `rows`, `columns`, `evaluate`): the same base, the same `lin` axes in the
// same order, the same function and fixed arguments, the same unit conversions. The generated inputs are checked
// against the CSV's input cells, then every output column is compared.
//
// TOLERANCE: a value passes if |js - csv| <= max(REL_TOL * |csv|, ABS_TOL). The CSV is rounded to 4 decimals
// (csv.gd:17, `snappedf`), and Godot's Vector3 is float32 where this port uses doubles.
// ONE COLUMN ALSO GETS ONE INTEGRATOR STEP: flight.csv `hang_s`, which is a count of Flight.STEP increments
// (flight.gd:105-111, `t += STEP` per step, no interpolation), so float32 rounding that moves the landing across one
// step boundary moves it by exactly STEP. It passes if | |js - csv| - STEP | is within the same tolerance. No other
// column is a step count: pitch_movement `travel_s` is interpolated to the plate (sweeps.gd:536-540), and apex and
// distance are positions.
//
// CONTACT: groups ported from TL's tests/batting/contact_cases.gd, with its own sheet numbers and tolerances; then
// Tin game's hit oval (SHEET-10) and tin-look's spray (SHEET-15), all at the player's real miss and timing; then the
// Count's scales and its review bat (SHEET-17).

import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import vm from "node:vm";
import { makeGeometricBatting } from "./geom/batting.mjs";
import { readText } from "./read-text.mjs";
import { BAT, COLLISION, MIDDLE_LEAN, sheetLean, curvePoints, outlineGap } from "./forgive-proof.mjs";
import { argPage, loadPage, loadTL, pageDecl, tinLeagueSettings } from "./tl-blocks.mjs";

const BASELINE_DIR = "E:/dev/tin-league/tests/physics/baseline/";
const REL_TOL = 1e-3;
const ABS_TOL = 2e-3;
// The CSV's inputs are lin() values written to 4 decimals (csv.gd:17); a generated input matches within half a unit.
const INPUT_TOL = 5e-5;

// The port's source is the page's own classic script block `<script id="tl-physics">` in index.html, read by
// tl-blocks.mjs (the one place the ports' sources are read), so the checks test the code the page runs. A page given
// as the first argument (a mutant copy) is read instead: node physics-check.mjs <page>.
const PAGE = argPage();
const TL = loadTL(["tl-physics"], PAGE);
if (!TL) {
	throw new Error("tl-physics.js did not set globalThis.TL");
}
// The recorded values are Tin League's, so the port runs with its settings; the Count's own are real-check.mjs's.
tinLeagueSettings(TL);
const { Vec2, Vec3, Units: U, Field, Arsenal, PitchPath, Spin, Bat, Swing, HitOval, Contact, BattedBall, Launch, Flight } = TL;

// ---- tests/physics/sweeps.gd ----

// `n` values from `a` to `b` inclusive (sweeps.gd:42-49).
function lin(a, b, n) {
	if (n <= 1) {
		return [a];
	}
	const out = [];
	for (let i = 0; i < n; i++) {
		out.push(a + (b - a) * i / (n - 1));
	}
	return out;
}

// Fly a pitch from release to z = 0, interpolated onto the plane (sweeps.gd:515-545). A test helper of TL's, so it
// lives here and not in the port.
function fly_to_plate(pos, vel, spin) {
	let p = pos;
	let v = vel;
	let t = 0.0;
	let guard = 0;
	while (guard < 4000) {
		guard += 1;
		const r = Flight.step(p, v, Flight.STEP, spin);
		const np = r[0];
		if (np.z >= 0.0) {
			let f = 0.0;
			if (Math.abs(np.z - p.z) > 0.000001) {
				f = (0.0 - p.z) / (np.z - p.z);
			}
			const fc = Math.min(Math.max(f, 0.0), 1.0);
			p = p.lerp(np, fc);
			t += Flight.STEP * fc;
			break;
		}
		p = np;
		v = r[1];
		t += Flight.STEP;
	}
	return [p, t];
}

// The 8 specs this port is checked on, as sweeps.gd states them (base, axes in order, outputs), with its `evaluate`
// branch for each. Line numbers are sweeps.gd's.
const SPECS = [
	{
		name: "launch_velocity", // :87-106, evaluate :558-562
		base: { mph: 95.0, launch_deg: 27.0, spray_deg: 15.0 },
		axes: { mph: lin(40.0, 120.0, 17), launch_deg: lin(-20.0, 60.0, 17), spray_deg: lin(-75.0, 75.0, 31) },
		outputs: ["vx_mph", "vy_mph", "vz_mph", "speed_mph"],
		evaluate(v) {
			const vel = Launch.launch_velocity(v.mph, v.launch_deg, v.spray_deg);
			return { vx_mph: U.mph(vel.x), vy_mph: U.mph(vel.y), vz_mph: U.mph(vel.z), speed_mph: U.mph(vel.length()) };
		},
	},
	{
		name: "wall_at", // :109-115, evaluate :564-565
		base: { angle_deg: 0.0 },
		axes: { angle_deg: lin(-75.0, 75.0, 61) },
		outputs: ["wall_ft"],
		evaluate(v) {
			return { wall_ft: U.ft(Launch.wall_at(v.angle_deg)) };
		},
	},
	{
		name: "flight", // :128-166, evaluate :567-576
		base: { mph: 100.0, launch_deg: 27.0, spray_deg: 0.0, backspin_rpm: 2000.0, height_ft: 3.28 },
		axes: {
			mph: lin(40.0, 125.0, 35), launch_deg: lin(-10.0, 70.0, 33), spray_deg: lin(-45.0, 45.0, 19),
			backspin_rpm: lin(-2000.0, 6000.0, 41), height_ft: lin(0.5, 6.0, 12),
		},
		outputs: ["distance_ft", "hang_s", "apex_ft"],
		stepColumns: ["hang_s"],
		evaluate(v) {
			const vel = Launch.launch_velocity(v.mph, v.launch_deg, v.spray_deg);
			const spin = Spin.vector_for_backspin(vel, v.backspin_rpm);
			const start = new Vec3(0.0, v.height_ft / U.M_TO_FT, 0.0);
			const p = Flight.predict(start, vel, 15.0, spin);
			return { distance_ft: U.ft(p.distance), hang_s: p.hang, apex_ft: U.ft(p.apex) };
		},
	},
	{
		name: "spin_of_contact", // :176-190, evaluate :578-585
		base: { undercut_in: 0.0, pitch_mph: 95.0, exit_mph: 100.0, attack_deg: 10.0, descent_deg: -6.0, spin_in_rpm: 0.0 },
		axes: {
			undercut_in: lin(-2.8, 2.8, 29), pitch_mph: lin(60.0, 105.0, 19), exit_mph: lin(40.0, 120.0, 33),
			attack_deg: lin(-15.0, 35.0, 21), descent_deg: lin(-20.0, 5.0, 26), spin_in_rpm: lin(-3000.0, 3000.0, 25),
		},
		outputs: ["backspin_rpm"],
		evaluate(v) {
			const rad = Spin.of_contact(v.undercut_in / U.M_TO_IN, v.pitch_mph * U.MPH_TO_MS, v.exit_mph * U.MPH_TO_MS,
				v.attack_deg, v.descent_deg, v.spin_in_rpm * Spin.RPM_TO_RAD);
			return { backspin_rpm: Spin.backspin_rpm(rad) };
		},
	},
	{
		name: "spin_of_pitch", // :193-216, evaluate :587-592
		base: { rpm: 2300.0, tilt: 25.0, efficiency: 0.97 },
		axes: { rpm: lin(1200.0, 3200.0, 21), tilt: lin(0.0, 345.0, 24), efficiency: lin(0.0, 1.0, 21) },
		outputs: ["spin_rpm"],
		evaluate(v) {
			const rad = Spin.of_pitch({ rpm: v.rpm, tilt: v.tilt, efficiency: v.efficiency });
			// `outgoing` false: the pitch on its way IN (sweeps.gd:590-592).
			return { spin_rpm: Spin.backspin_rpm(rad, false) };
		},
	},
	{
		name: "pitch_movement", // :232-261, evaluate :594-613
		base: { mph: 93.0, rpm: 2300.0, tilt_deg: 0.0, efficiency: 1.0 },
		axes: {
			mph: lin(70.0, 102.0, 17), rpm: lin(1200.0, 3200.0, 21), tilt_deg: lin(0.0, 345.0, 24),
			efficiency: lin(0.0, 1.0, 21),
		},
		outputs: ["ride_in", "run_in", "break_in", "travel_s"],
		evaluate(v) {
			// Flown twice, with the spin and without: break IS the difference (sweeps.gd:595-597). The 1.8 m start
			// height is the generator's own (sweeps.gd:599).
			const start = new Vec3(0.0, 1.8, -Arsenal.MOUND_FT / U.M_TO_FT);
			const vel = new Vec3(0.0, 0.0, v.mph * U.MPH_TO_MS);
			const spin = Spin.pitch_axis(vel, v.rpm, v.tilt_deg, v.efficiency);
			const withSpin = fly_to_plate(start, vel, spin);
			const without = fly_to_plate(start, vel, Vec3.ZERO);
			const pw = withSpin[0];
			const pn = without[0];
			const ride = (pw.y - pn.y) * U.M_TO_IN;
			// Run negated: -x is a right-hander's arm side (sweeps.gd:607-610).
			const run = -(pw.x - pn.x) * U.M_TO_IN;
			return { ride_in: ride, run_in: run, break_in: Math.sqrt(ride * ride + run * run), travel_s: withSpin[1] };
		},
	},
	{
		name: "pitch_travel", // :457-463, evaluate :659-661
		base: { mph: 95.0 },
		axes: { mph: lin(60.0, 105.0, 46) },
		outputs: ["travel_s", "reaction_ms"],
		evaluate(v) {
			const t = Arsenal.travel_seconds(v.mph);
			return { travel_s: t, reaction_ms: t * 1000.0 };
		},
	},
	{
		name: "bat", // :475-511, evaluate :663-677
		base: { length_in: 34.0, mass_oz: 32.0, z_in: 26.6, strength: 1.0, pitch_mph: 95.0 },
		axes: {
			length_in: lin(30.0, 36.0, 25), mass_oz: lin(26.0, 38.0, 25), z_in: lin(12.0, 36.0, 25),
			strength: lin(0.6, 1.4, 17), pitch_mph: lin(60.0, 105.0, 19),
		},
		outputs: ["eff_mass_oz", "efficiency", "omega_rad_s", "exit_mph", "sweet_spot_frac", "sweet_spot_in"],
		evaluate(v) {
			const b = Bat.make(v.length_in / U.M_TO_IN, v.mass_oz / U.KG_TO_OZ);
			const z = v.z_in / U.M_TO_IN;
			const w = b.omega(v.strength);
			const vp = v.pitch_mph * U.MPH_TO_MS;
			return {
				eff_mass_oz: b.effective_mass(z) * U.KG_TO_OZ,
				efficiency: b.efficiency(z),
				omega_rad_s: w,
				exit_mph: U.mph(b.exit_speed(z, w, vp)),
				sweet_spot_frac: b.sweet_spot(v.strength, vp),
				sweet_spot_in: b.sweet_spot(v.strength, vp) * b.length * U.M_TO_IN,
			};
		},
	},
];

// One row per (axis, value), the other inputs pinned at base (sweeps.gd:56-70).
function specRows(spec) {
	const out = [];
	for (const axis of Object.keys(spec.axes)) {
		for (const value of spec.axes[axis]) {
			const v = { ...spec.base, [axis]: value };
			out.push({ axis, inputs: v, outputs: spec.evaluate(v) });
		}
	}
	return out;
}

function readCsv(name) {
	const lines = readFileSync(BASELINE_DIR + name + ".csv", "utf8").split(/\r?\n/).filter((l) => l !== "");
	const header = lines[0].split(",");
	const rows = lines.slice(1).map((l) => l.split(","));
	return { header, rows };
}

function tolerance(csv) {
	return Math.max(REL_TOL * Math.abs(csv), ABS_TOL);
}

// Compare one spec with its CSV. Returns {rows, checked, failures, stepPasses, worstAbs, worstRel} and the lines.
function checkSpec(spec) {
	const { header, rows } = readCsv(spec.name);
	const wantHeader = ["axis", ...Object.keys(spec.base), ...spec.outputs];
	const failures = [];
	if (header.join(",") !== wantHeader.join(",")) {
		failures.push(`header ${header.join(",")} is not the spec's ${wantHeader.join(",")}`);
		return { rows: rows.length, passed: 0, checked: 0, failures, stepPasses: 0, worstAbs: null, worstRel: null };
	}
	const generated = specRows(spec);
	if (generated.length !== rows.length) {
		failures.push(`the spec makes ${generated.length} rows, the CSV has ${rows.length}`);
	}
	let checked = 0;
	let stepPasses = 0;
	let passed = 0;
	let worstAbs = { err: -1 };
	let worstRel = { err: -1 };
	const n = Math.min(generated.length, rows.length);
	for (let r = 0; r < n; r++) {
		const g = generated[r];
		const cells = rows[r];
		const rowFails = [];
		const inputsText = Object.keys(spec.base).map((k) => `${k}=${g.inputs[k]}`).join(" ");
		if (cells.length !== header.length) {
			rowFails.push(`${cells.length} cells, header has ${header.length}`);
		}
		if (cells[0] !== g.axis) {
			rowFails.push(`axis ${cells[0]} vs generated ${g.axis}`);
		}
		Object.keys(spec.base).forEach((k, i) => {
			const csvIn = Number(cells[1 + i]);
			if (!(Math.abs(csvIn - g.inputs[k]) <= INPUT_TOL)) {
				rowFails.push(`input ${k}: csv ${cells[1 + i]} vs generated ${g.inputs[k]}`);
			}
		});
		const firstOut = 1 + Object.keys(spec.base).length;
		spec.outputs.forEach((col, i) => {
			const csv = Number(cells[firstOut + i]);
			const js = g.outputs[col];
			checked += 1;
			const err = Math.abs(js - csv);
			const tol = tolerance(csv);
			if (err > worstAbs.err) {
				worstAbs = { err, row: r + 1, col, js, csv };
			}
			// A relative error against a CSV zero says nothing; those rows count only in the absolute worst.
			const rel = err / Math.abs(csv);
			if (csv !== 0 && rel > worstRel.err) {
				worstRel = { err: rel, row: r + 1, col, js, csv };
			}
			if (err <= tol) {
				return;
			}
			if ((spec.stepColumns || []).includes(col) && Math.abs(err - Flight.STEP) <= tol) {
				stepPasses += 1;
				return;
			}
			rowFails.push(`${col}: js ${js} vs csv ${csv} (|diff| ${err.toExponential(3)} > tol ${tol.toExponential(3)})`);
		});
		if (rowFails.length === 0) {
			passed += 1;
		} else {
			failures.push(`row ${r + 1} [${g.axis}; ${inputsText}]: ${rowFails.join("; ")}`);
		}
	}
	return { rows: rows.length, passed, checked, failures, stepPasses, worstAbs, worstRel };
}

function fmtWorst(w) {
	if (!w || w.err < 0) {
		return "n/a";
	}
	return `${w.err.toExponential(3)} (row ${w.row} ${w.col}: js ${w.js.toFixed(6)}, csv ${w.csv})`;
}

// ---- tests/batting/contact_cases.gd: the sheet's numbers, never the code's (contact_cases.gd:7-11) ----

const SHEET_SWING_S = { normal: 0.200, power: 0.230 };
// The Count's new perfect-timing speeds for the rating-50 test batter (bb-1703, bb-1704).
const SHEET_BAT_MPH = { normal: 73.0909090909091, power: 76.0909090909091 };
const SHEET_ATTACK_DEG = { normal: 9.0, power: 13.0 };
const SHEET_BARREL_M = COLLISION.reach;
const SHEET_FOUL_TIP = 0.95;
const SHEET_FOUL_BACK = 0.75;
// Tin game's hit oval for the Count's one average hitter (SHEET-10 call 1; hit_oval.gd:33,47,55,195,206,229;
// hitter.gd:94-95,101-102; contact.gd:75; batted_ball.gd:103): rx is his reach at vision 0.5 plus half the barrel,
// ry is rx by the aspect, the neck reaches TAPER_X radii, and the core is his sweet zone. The timing slide moves the
// oval TIMING_RADIUS per TIMING_FULL, at most SLIDE_CAP radii; TIMING_RADIUS is a fixed reference distance that
// equals SHEET_RX by number only (hit_oval.gd:194). A ball off the neck loses exit speed toward EV_FLOOR, from above
// only (SHEET-10 call 8).
const SHEET_RX = 0.070 + (0.115 - 0.070) * 0.5 + 0.076;
const SHEET_RY = 0.58 * SHEET_RX;
const SHEET_TAPER_X = 1.75;
const SHEET_CORE_RX = 0.082215;
const SHEET_TIMING_FULL = 0.030;
const SHEET_TIMING_RADIUS = COLLISION.slide30;
const SHEET_SLIDE_CAP = 3.0;
const SHEET_EV_FLOOR = 55.0;
// The upswing steepens 7 deg toward the bottom and flattens 2 deg toward the top (bb-1706).
// It steepens 3 deg toward the inside edge, scaled by 0.40 at contact 0 to 1.20 at contact 1 (SHEET-16).
const SHEET_ATTACK_PER_ZONE_LOW = 7.0;
const SHEET_ATTACK_PER_ZONE_HIGH = 2.0;
const SHEET_TILT_PER_PLATE_HALF = 3.0;
const SHEET_ADAPT = 0.8;
// The spin a bat puts on a ball met square: the bat's speed comes back out of the exit speed at efficiency q, and the
// collision delivers SHEET_GRIP of the impulse that would leave the ball rolling (spin.gd:43-70), on a ball this big.
const SHEET_Q = 0.2;
const SHEET_GRIP = 0.40;
const SHEET_BALL_R = COLLISION.ballR;
// Tin's plate half-width, the x bound clamp_to_reach holds an aim to (batted_ball.gd's PLATE_HALF, 8.5 in).
const SHEET_PLATE_HALF = 8.5 / U.M_TO_IN;
// The zone every test swing but O19's carries: clamp_to_reach pins the aim to the plate and to this height.
const SHEET_ZONE = { bottom: Field.ZONE_BOTTOM, top: Field.ZONE_TOP };
// The Youth level's zone (m), which is not TL's: the one O19's swing carries.
const YOUTH_ZONE = { bottom: 0.38, top: 0.84 };
const FOUL_MARGIN = 0.005;
const FOUR_SEAM_MPH = 94.0;
const CHANGEUP_MPH = 85.0;
// Statcast bat tracking: max exit ~ 1.23 bat + 0.23 pitch; a perfect swing within 1.5 mph (contact_cases.gd:46-50).
const MAX_EV_BAT = 1.23;
const MAX_EV_PITCH = 0.23;
const MAX_EV_TOL = 1.5;
const EXIT_TOL = 0.001; // mph
const LAUNCH_TOL = 0.0001; // deg
// A pitch to a corner crosses a hair off it, and the aim is clamped to the corner.
const CORNER_TOL = 0.001; // deg
const SPIN_TOL = 0.01; // rpm
const INVERSE_TOL = 1e-9;
// The oval rows' tolerances (plan-10 MUST-PLAN 3): its radii and slides, and a value the plan gives to 6 decimals.
const OVAL_TOL = 1e-7;
const SIX_PLACES_TOL = 1e-6;
// The oval rows across the plate use pitches this far to either side (m), so an aim off by up to 1.76 radii stays
// AIM_INSIDE_M inside the plate's edge and clamp_to_reach cannot move it (plan-10 MUST-PLAN 3, review 1 finding 1).
const SIDE_PITCH_X = 0.20;
const AIM_INSIDE_M = 0.001;
const GROUND_BALL_DEG = 10.0;

const NORMAL = "normal";
const POWER = "power";
const RIGHT = "R";
const LEFT = "L";

// A test batter, every rating 50 (contact_cases.gd:82-84).
function batter(bats) {
	return { name: "Test Batter", bats, power: 50, eye: 50 };
}

// tests/pitching/pitch_cases.gd:57-58: the middle of the zone, on the front plane.
function middle() {
	return new Vec2(0.0, (Field.ZONE_BOTTOM + Field.ZONE_TOP) / 2.0);
}

function pitch(kind, mph, target) {
	return PitchPath.make(RIGHT, PitchPath.kind_row(kind), mph, 1.0, target);
}

// Pin the crossing for square-contact rows at the edges, where solver roundoff can clamp the tap.
function pitchAtExactCrossing(x, y) {
	const p = pitch("four-seam", FOUR_SEAM_MPH, new Vec2(x, y));
	const t = p.time_at_z(Field.FRONT_Z);
	const positionAt = p.position_at.bind(p);
	p.position_at = (s) => s === t ? new Vec3(x, y, Field.FRONT_Z) : positionAt(s);
	return p;
}

function clamp(v, lo, hi) {
	return Math.min(Math.max(v, lo), hi);
}

// The swing plane, deg, of a swing of `type` at a ball crossing at `c` (m), in the sheet's zone.
function sheetAttack(type, c) {
	const zoneY = (c.y - (SHEET_ZONE.bottom + SHEET_ZONE.top) / 2.0) / ((SHEET_ZONE.top - SHEET_ZONE.bottom) / 2.0);
	const perZone = zoneY < 0.0 ? SHEET_ATTACK_PER_ZONE_LOW : SHEET_ATTACK_PER_ZONE_HIGH;
	return SHEET_ATTACK_DEG[type]
		- SHEET_ADAPT * (zoneY * perZone + c.x / SHEET_PLATE_HALF * SHEET_TILT_PER_PLATE_HALF);
}

function sheetLeanAt(c) {
	const zoneY = (2.0 * c.y - SHEET_ZONE.bottom - SHEET_ZONE.top) / (SHEET_ZONE.top - SHEET_ZONE.bottom);
	return sheetLean(zoneY, c.x / SHEET_PLATE_HALF);
}

// Along and across the bat, in meters, as a plate vector at the signed lean.
function sheetAlongBat(lean, along, across) {
	const a = lean * Math.PI / 180.0;
	return new Vec2(along * Math.cos(a) - across * Math.sin(a), along * Math.sin(a) + across * Math.cos(a));
}

// The plate vector `d` read in the bat's frame, in the oval's radii: sheetAlongBat undone.
function sheetOff(lean, d) {
	const local = sheetAlongBat(-lean, d.x, d.y);
	return new Vec2(local.x / SHEET_RX, local.y / SHEET_RY);
}

// The oval centre's shift along the bat (m) for a swing `dt` s late (hit_oval.gd:209-231).
function sheetSlide(dt) {
	return clamp(dt / SHEET_TIMING_FULL, -SHEET_SLIDE_CAP, SHEET_SLIDE_CAP) * SHEET_TIMING_RADIUS;
}

// The taper of a ball `ox`, `oy` radii off the oval's centre: 0 on the barrel, rising to 1 at the neck's end
// (hit_oval.gd:150-157).
function sheetTaper(ox, oy) {
	if (Math.hypot(ox, oy) <= 1.0) {
		return 0.0;
	}
	const neck = 1.0 / SHEET_TAPER_X;
	return clamp((Math.hypot(ox / SHEET_TAPER_X, oy) - neck) / (1.0 - neck), 0.0, 1.0);
}

function plate(p) {
	const t = p.time_at_z(Field.FRONT_Z);
	return { t, p: p.position_at(t), v: p.velocity_at(t) };
}

// A swing judged at the player's real miss and timing.
const REAL_SCALES = { tap_scale: 1.0, slide_scale: 1.0 };

// The swing of `type` that meets `p` `dt` s late, its aim `aim` (a plane point, m), in `zone`, judged at `scales`.
function swingAimed(p, type, dt, aim, zone = SHEET_ZONE, scales = REAL_SCALES) {
	return { type, click_t: plate(p).t + dt - SHEET_SWING_S[type], aim, zone, ...scales };
}

// The swing that meets `p` with timing `dt` and offset `u` (in the oval's radii): the aim that puts the ball at `u`
// in the slid oval (SHEET-10 MUST-PLAN 3).
function swingAt(p, type, dt, u) {
	const c = plate(p).p;
	const toBall = sheetAlongBat(sheetLeanAt(c), u.x * SHEET_RX + sheetSlide(dt), u.y * SHEET_RY);
	return swingAimed(p, type, dt, new Vec2(c.x - toBall.x, c.y - toBall.y));
}

function resolveAt(p, type, b, dt, u) {
	return Contact.resolve(p, swingAt(p, type, dt, u), b);
}

function modelExitMph(type, p, along_m) {
	const bat = new Bat();
	const z_ss = bat.sweet_spot() * bat.length;
	const w = U.ms(SHEET_BAT_MPH[type]) / z_ss;
	return U.mph(bat.exit_speed(z_ss + along_m, w, p.plate_speed()));
}

// The backspin (rpm, positive lifts) of `p` met square by a bat on a plane of `attack` deg and sent off at `exitMph`. The
// line of centers is level, so only vertical slip spins the ball: the pitch's fall, less its own spin's surface speed,
// less the bat's rise. A uniform ball stops slipping at 5/7 of slip / radius (spin.gd:43-70, 99-115).
function sheetSquareSpinRpm(p, attack, exitMph) {
	const spinIn = p.spin_in();
	const batMs = (U.ms(exitMph) - SHEET_Q * p.plate_speed()) / (1.0 + SHEET_Q);
	const slip = plate(p).v.y - spinIn * SHEET_BALL_R - batMs * Math.sin(attack * Math.PI / 180.0);
	return -(spinIn + SHEET_GRIP * (5.0 / 7.0) * slip / SHEET_BALL_R) * 60.0 / (2.0 * Math.PI);
}

// contact_cases.gd:135-171
function groupPerfect() {
	const out = [];
	const b = batter(RIGHT);
	for (const [kind, mph] of [["four-seam", FOUR_SEAM_MPH], ["changeup", CHANGEUP_MPH]]) {
		const p = pitch(kind, mph, middle());
		const pitchMph = U.mph(p.plate_speed());
		for (const type of [NORMAL, POWER]) {
			const where = `${type} swing, ${kind} ${mph} mph`;
			const r = resolveAt(p, type, b, 0.0, Vec2.ZERO);
			const headOn = modelExitMph(type, p, 0.0);
			out.push([`perfect exit = bat model head-on (${where})`,
				r.kind === "in_play" && Math.abs(r.exit_mph - headOn) <= EXIT_TOL, `${r.kind} ${r.exit_mph} vs ${headOn}`]);
			const relation = MAX_EV_BAT * SHEET_BAT_MPH[type] + MAX_EV_PITCH * pitchMph;
			out.push([`perfect within 1.5 mph of 1.23 bat + 0.23 pitch (${where})`,
				Math.abs(r.exit_mph - relation) <= MAX_EV_TOL, `${r.exit_mph} vs ${relation}`]);
			const mishit = resolveAt(p, type, b, 0.0, new Vec2(0.0, 0.6));
			out.push([`... mishit off_y 0.6 NOT within 1.5 mph (${where})`,
				mishit.contact && Math.abs(mishit.exit_mph - relation) > MAX_EV_TOL, `${mishit.exit_mph} vs ${relation}`]);
			const attack = SHEET_ATTACK_DEG[type];
			out.push([`perfect launches at the attack angle (${where})`,
				Math.abs(r.launch_deg - attack) <= LAUNCH_TOL, `${r.launch_deg} vs ${attack}`]);
			const under = resolveAt(p, type, b, 0.0, new Vec2(0.0, 0.3));
			out.push([`... off_y 0.3 does NOT launch at the attack angle (${where})`,
				under.contact && Math.abs(under.launch_deg - attack) > LAUNCH_TOL, `${under.launch_deg}`]);
			const start = r.state.contact_at || new Vec3(Infinity, Infinity, Infinity);
			const crossing = p.crossing();
			out.push([`perfect flight starts at the crossing, not the fallback (${where})`,
				start.distance_to(crossing) <= 1e-5 && start.distance_to(new Vec3(0.0, 1.0, 0.0)) > 0.1,
				`${start.distance_to(crossing)}`]);
		}
	}
	return out;
}

// contact_cases.gd:174-199
function groupBarrel() {
	const out = [];
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle());
	for (const bats of [RIGHT, LEFT]) {
		const b = batter(bats);
		const center = resolveAt(p, NORMAL, b, 0.0, Vec2.ZERO).exit_mph;
		const toEnd = modelExitMph(NORMAL, p, SHEET_BARREL_M * 0.5);
		const toHandle = modelExitMph(NORMAL, p, -SHEET_BARREL_M * 0.5);
		for (const ux of [0.5, -0.5]) {
			const off = resolveAt(p, NORMAL, b, 0.0, new Vec2(ux, 0.0)).exit_mph;
			out.push([`barrel: u.x ${ux} hits softer (batter ${bats})`, off < center, `${off} vs ${center}`]);
			const farther = ux * Field.batter_side(bats) < 0.0;
			const want = farther ? toEnd : toHandle;
			const other = farther ? toHandle : toEnd;
			out.push([`barrel: u.x ${ux} meets the ${farther ? "END" : "handle"} (batter ${bats})`,
				Math.abs(off - want) <= EXIT_TOL && Math.abs(off - other) > EXIT_TOL, `${off}; want ${want}, other ${other}`]);
		}
	}
	return out;
}

// contact_cases.gd:202-224
function groupSpray() {
	const out = [];
	const mid = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const sixIn = 6.0 / U.M_TO_IN;
	for (const bats of [RIGHT, LEFT]) {
		const b = batter(bats);
		const pull = Field.batter_side(bats);
		const early = resolveAt(mid, NORMAL, b, -0.020, Vec2.ZERO).spray_deg;
		const late = resolveAt(mid, NORMAL, b, 0.020, Vec2.ZERO).spray_deg;
		out.push([`spray: 20 ms early pulls (batter ${bats})`, early * pull > 0.0, `${early}`]);
		out.push([`spray: 20 ms late does NOT pull (batter ${bats})`, late * pull < 0.0, `${late}`]);
		const inside = pitch("four-seam", FOUR_SEAM_MPH, new Vec2(pull * sixIn, middle().y));
		const outside = pitch("four-seam", FOUR_SEAM_MPH, new Vec2(-pull * sixIn, middle().y));
		const sIn = resolveAt(inside, NORMAL, b, 0.0, Vec2.ZERO).spray_deg;
		const sOut = resolveAt(outside, NORMAL, b, 0.0, Vec2.ZERO).spray_deg;
		out.push([`spray: 6 in inside pulls more than 6 in outside (batter ${bats})`, sIn * pull > sOut * pull,
			`${sIn} vs ${sOut}`]);
		out.push([`spray: 6 in outside does NOT pull (batter ${bats})`, sOut * pull < 0.0, `${sOut}`]);
	}
	return out;
}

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

// contact_cases.gd:227-253. TL's sign: off_y > 0 is the bat UNDER the ball (contact low on the ball) -> higher launch
// and more backspin; off_y < 0 is the bat OVER it -> a topspun ground ball.
function groupOffsetY() {
	const out = [];
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	const square = resolveAt(p, NORMAL, b, 0.0, Vec2.ZERO);
	const under = resolveAt(p, NORMAL, b, 0.0, new Vec2(0.0, 0.4));
	const over = resolveAt(p, NORMAL, b, 0.0, new Vec2(0.0, -0.5));
	const rpm = (r) => r.state.spin_rpm;
	out.push(["off_y +0.4 launches higher than off_y 0", under.launch_deg > square.launch_deg,
		`${under.launch_deg} vs ${square.launch_deg}`]);
	out.push(["off_y +0.4 carries more backspin than off_y 0", rpm(under) > rpm(square), `${rpm(under)} vs ${rpm(square)}`]);
	out.push(["off_y +0.4 is NOT a ground ball and has backspin", under.launch_deg >= GROUND_BALL_DEG && rpm(under) > 0.0,
		`${under.launch_deg}, ${rpm(under)}`]);
	out.push(["off_y -0.5 is a ground ball with topspin",
		over.kind === "in_play" && over.launch_deg < GROUND_BALL_DEG && rpm(over) < 0.0,
		`${over.kind} ${over.launch_deg}, ${rpm(over)}`]);
	const glancing = modelExitMph(NORMAL, p, 0.0) * Math.cos(Math.asin(0.4));
	out.push(["off_y +0.4 exits at cos(asin(0.4)) of head-on", Math.abs(under.exit_mph - glancing) <= EXIT_TOL,
		`${under.exit_mph} vs ${glancing}`]);
	out.push(["square contact does NOT lose cos(asin(0.4))", Math.abs(square.exit_mph - glancing) > EXIT_TOL,
		`${square.exit_mph} vs ${glancing}`]);
	return out;
}

// contact_cases.gd:281-313
function groupPower() {
	const out = [];
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	const normal = resolveAt(p, NORMAL, b, 0.0, Vec2.ZERO);
	const power = resolveAt(p, POWER, b, 0.0, Vec2.ZERO);
	out.push(["power: perfect contact is faster", power.exit_mph > normal.exit_mph, `${power.exit_mph} vs ${normal.exit_mph}`]);
	const mishit = resolveAt(p, POWER, b, 0.0, new Vec2(0.0, 0.9));
	const mishitWant = modelExitMph(POWER, p, 0.0) * Math.cos(Math.asin(0.9));
	const squareWant = modelExitMph(NORMAL, p, 0.0);
	out.push(["power: a mishit (u.y 0.9) is NOT faster than a squared-up normal",
		Math.abs(mishit.exit_mph - mishitWant) <= EXIT_TOL && Math.abs(normal.exit_mph - squareWant) <= EXIT_TOL
		&& mishit.exit_mph < normal.exit_mph, `${mishit.exit_mph} vs ${normal.exit_mph}`]);
	return out;
}

// contact_cases.gd:361-377
function groupFoulBands() {
	const out = [];
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	for (const sign of [1.0, -1.0]) {
		for (const [bound, kind, what] of [
			[SHEET_FOUL_TIP + FOUL_MARGIN, "swinging_strike", "a foul tip: a strike, with contact"],
			[SHEET_FOUL_TIP - FOUL_MARGIN, "foul", "a foul back, NOT a foul tip"],
			[SHEET_FOUL_BACK + FOUL_MARGIN, "foul", "a foul back, NOT in play"],
			[SHEET_FOUL_BACK - FOUL_MARGIN, "in_play", "in play, NOT a foul back"]]) {
			const offY = sign * bound;
			const r = resolveAt(p, NORMAL, b, 0.0, new Vec2(0.0, offY));
			out.push([`foul bands: off_y ${offY.toFixed(3)} is ${what}`, r.kind === kind && r.contact,
				`${r.kind}, contact ${r.contact}, off_y ${r.off_y}`]);
		}
	}
	return out;
}

// contact_cases.gd:380-393
function groupInverse() {
	const out = [];
	const attack = SHEET_ATTACK_DEG[NORMAL];
	let worst = 0.0;
	for (const offY of [-0.7, -0.3, 0.0, 0.3, 0.7]) {
		const launch = attack + Contact.LAUNCH_PER_PHI * Math.asin(offY) * 180.0 / Math.PI;
		worst = Math.max(worst, Math.abs(Contact.off_y_for_launch(launch, attack) - offY));
	}
	out.push(["A2: off_y_for_launch inverts the launch formula within 1e-9", worst <= INVERSE_TOL, `${worst}`]);
	const level = Contact.off_y_for_launch(attack + Contact.LAUNCH_PER_PHI * Math.asin(0.3) * 180.0 / Math.PI, 0.0);
	out.push(["A2: ... and NOT against a different attack angle", Math.abs(level - 0.3) > INVERSE_TOL, `${level}`]);
	return out;
}

// ---- Tin game's hit oval, the Count's contact test: rows O0-O14 of plan-10 MUST-PLAN 3 and final review 1 (SHEET-10),
// and O15-O20, its lean (SHEET-19); expected values from the sheets ----

// Prints a row's precondition under its row id, and returns whether it holds; the row FAILs without it.
function precondition(id, text, holds) {
	console.log(`    ${id} precondition: ${text}: ${holds}`);
	return holds;
}

// The four-seam pitch at the middle's height, `x` m across the plate.
function pitchAcross(x) {
	return pitch("four-seam", FOUR_SEAM_MPH, new Vec2(x, middle().y));
}

// The four-seam pitch 5 in under the zone, over the plate's middle.
function underZone() {
	return pitch("four-seam", FOUR_SEAM_MPH, new Vec2(0.0, SHEET_ZONE.bottom - 5.0 / U.M_TO_IN));
}

// The four-seam pitch to the zone's low inside corner, swung at on a 14.6 deg plane (O15).
function lowInside() {
	return pitch("four-seam", FOUR_SEAM_MPH, new Vec2(-SHEET_PLATE_HALF, SHEET_ZONE.bottom));
}

// A NORMAL swing on time at the SIDE_PITCH_X pitch on `off.x`'s side, aimed so the oval reads `off`. `inside` is the
// row's precondition (printed under `id`): the aim is AIM_INSIDE_M inside the plate and inside the zone, so
// clamp_to_reach leaves it alone.
function sideSwing(id, b, off) {
	const p = pitchAcross(Math.sign(off.x) * SIDE_PITCH_X);
	const s = swingAt(p, NORMAL, 0.0, off);
	const inside = precondition(id, `off (${off.x}, ${off.y}): aim (${s.aim.x.toFixed(4)}, ${s.aim.y.toFixed(4)}) at `
		+ `least ${AIM_INSIDE_M} m inside the plate's edge and inside the zone`,
		Math.abs(s.aim.x) <= Field.PLATE_HALF - AIM_INSIDE_M && s.aim.y >= SHEET_ZONE.bottom && s.aim.y <= SHEET_ZONE.top);
	return { p, r: Contact.resolve(p, s, b), inside };
}

// A NORMAL swing `dt` s late in `zone` aimed ON the ball's crossing, not compensated for the slide.
function resolveOnBall(p, b, dt, zone = SHEET_ZONE) {
	const c = plate(p).p;
	return Contact.resolve(p, swingAimed(p, NORMAL, dt, new Vec2(c.x, c.y), zone), b);
}

// The exit speed before the neck's loss for a ball met `off` radii off the oval: the bat model at the barrel point
// (u.x clamped to the barrel) times the glancing cos(asin off.y).
function preTaperMph(p, off) {
	return modelExitMph(NORMAL, p, SHEET_BARREL_M * Math.min(off.x, 1.0)) * Math.cos(Math.asin(off.y));
}

function msText(dt) {
	return `${(dt * Contact.MS_PER_S).toFixed(0)} ms`;
}

// O0: the average hitter's oval.
function ovalSize() {
	const o = HitOval.of_hitter(HitOval.AVERAGE);
	// The core keeps the oval's aspect.
	const coreRy = SHEET_CORE_RX * (SHEET_RY / SHEET_RX);
	return [["O0 size: the average hitter's rx, ry, core_rx, core_ry are the sheet's",
		Math.abs(o.rx - SHEET_RX) <= OVAL_TOL && Math.abs(o.ry - SHEET_RY) <= OVAL_TOL
		&& Math.abs(o.core_rx - SHEET_CORE_RX) <= OVAL_TOL && Math.abs(o.core_ry - coreRy) <= OVAL_TOL,
		`rx ${o.rx} vs ${SHEET_RX}, ry ${o.ry} vs ${SHEET_RY}, core_rx ${o.core_rx} vs ${SHEET_CORE_RX}, `
		+ `core_ry ${o.core_ry} vs ${coreRy}`]];
}

// O1: the oval's height is ASPECT of its width.
function ovalAspect(mid, b) {
	const out = [];
	for (const y of [0.99, -0.99]) {
		const r = resolveAt(mid, NORMAL, b, 0.0, new Vec2(0.0, y));
		out.push([`O1 ASPECT: off (0, ${y}) contacts on the barrel`, r.contact && r.oval.onBarrel,
			`${r.kind}, onBarrel ${r.oval.onBarrel}, off.y ${r.oval.off.y}`]);
	}
	for (const y of [1.01, -1.01]) {
		const r = resolveAt(mid, NORMAL, b, 0.0, new Vec2(0.0, y));
		out.push([`O1 ASPECT: off (0, ${y}) does NOT contact`, !r.contact, `${r.kind}, off.y ${r.oval.off.y}`]);
	}
	return out;
}

// O2: the neck reaches TAPER_X radii along x.
function ovalTaperX(b) {
	const out = [];
	const neckTaper = 0.986667;
	for (const x of [1.74, -1.74]) {
		const { r, inside } = sideSwing("O2", b, new Vec2(x, 0.0));
		out.push([`O2 TAPER_X: off (${x}, 0) contacts off the barrel, taper ${neckTaper}`,
			inside && r.contact && !r.oval.onBarrel && Math.abs(r.oval.taper - neckTaper) <= SIX_PLACES_TOL,
			`inside ${inside}, ${r.kind}, onBarrel ${r.oval.onBarrel}, taper ${r.oval.taper}`]);
	}
	for (const x of [1.76, -1.76]) {
		const { r, inside } = sideSwing("O2", b, new Vec2(x, 0.0));
		out.push([`O2 TAPER_X: off (${x}, 0) does NOT contact`, inside && !r.contact,
			`inside ${inside}, ${r.kind}, off.x ${r.oval.off.x}`]);
	}
	return out;
}

// O3: the barrel's edge, where the taper starts.
function ovalBarrelEdge(b) {
	const out = [];
	for (const [x, onBarrel, taper] of [[0.99, true, 0.0], [1.01, false, 0.013333], [1.5, false, 0.666667]]) {
		const { r, inside } = sideSwing("O3", b, new Vec2(x, 0.0));
		out.push([`O3 barrel edge: off (${x}, 0) is ${onBarrel ? "" : "NOT "}on the barrel, taper ${taper}`,
			inside && r.oval.onBarrel === onBarrel && Math.abs(r.oval.taper - taper) <= SIX_PLACES_TOL,
			`inside ${inside}, onBarrel ${r.oval.onBarrel}, taper ${r.oval.taper}`]);
	}
	return out;
}

// O4: the timing slide, on a swing aimed on the ball: late slides the oval toward the bat's end, and too far misses
// on timing.
function ovalSlide(mid, b) {
	const out = [];
	for (const [dt, slide, offX] of [[0.020, 0.1123333, -0.666667], [-0.020, -0.1123333, 0.666667]]) {
		const r = resolveOnBall(mid, b, dt);
		out.push([`O4 slide: aimed on the ball ${msText(dt)} slides ${slide} m, off.x ${offX}`,
			Math.abs(r.oval.slide_m - slide) <= OVAL_TOL && Math.abs(r.oval.off.x - offX) <= SIX_PLACES_TOL,
			`slide_m ${r.oval.slide_m}, off.x ${r.oval.off.x}`]);
	}
	for (const dt of [0.052, -0.052]) {
		const r = resolveOnBall(mid, b, dt);
		out.push([`O4 slide: aimed on the ball ${msText(dt)} contacts`, r.contact,
			`${r.kind}, off.x ${r.oval.off.x}, taper ${r.oval.taper}`]);
	}
	for (const dt of [0.053, -0.053]) {
		const r = resolveOnBall(mid, b, dt);
		out.push([`O4 slide: aimed on the ball ${msText(dt)} does NOT contact, a timing miss`,
			!r.contact && r.timing_miss === true, `${r.kind}, timing_miss ${r.timing_miss}, off.x ${r.oval.off.x}`]);
	}
	return out;
}

// O5: the FOUL window narrows toward the plate's edge: past it a swing misses though the oval hits.
function ovalWindow(b) {
	const out = [];
	for (const side of [1.0, -1.0]) {
		const x = side * 0.30;
		const p = pitchAcross(x);
		const cx = plate(p).p.x;
		const atEdge = precondition("O5", `pitch to x ${x}: crossing x ${cx.toFixed(4)} m at or past the plate's edge`,
			Math.abs(cx) >= Field.PLATE_HALF);
		const inWindow = resolveAt(p, NORMAL, b, side * 0.062, Vec2.ZERO);
		out.push([`O5 FOUL window: ${msText(side * 0.062)} at x ${x} contacts`, atEdge && inWindow.contact,
			`${inWindow.kind}, oval hit ${inWindow.oval.hit}`]);
		const past = resolveAt(p, NORMAL, b, side * 0.064, Vec2.ZERO);
		out.push([`O5 FOUL window: ${msText(side * 0.064)} at x ${x} does NOT contact though the oval hits`,
			atEdge && !past.contact && past.oval.hit, `${past.kind}, oval hit ${past.oval.hit}`]);
	}
	return out;
}

// O6: The vertical clamp can cause a miss below the zone. The horizontal clamp uses up along-barrel reach.
function ovalClamp(b) {
	const low = underZone();
	const r = resolveOnBall(low, b, 0.0);
	const lowC = plate(low).p;
	const wantY = sheetOff(sheetLeanAt(lowC), new Vec2(0.0, lowC.y - SHEET_ZONE.bottom)).y;
	const out = [["O6 clamp: aimed on a pitch 5 in under the zone, the aim is held at the zone's bottom and misses",
		!r.contact && Math.abs(r.oval.off.y - wantY) <= OVAL_TOL, `${r.kind}, off.y ${r.oval.off.y} vs ${wantY}`]];
	for (const [x, hit, onBarrel, label] of [[0.40, true, true, "hits the barrel"],
		[0.48, true, false, "hits the taper"], [0.57, false, false, "misses"]]) {
		const wide = pitchAcross(x), crossing = plate(wide).p;
		const w = resolveOnBall(wide, b, 0.0);
		const wantX = sheetOff(sheetLeanAt(crossing), new Vec2(crossing.x - SHEET_PLATE_HALF, 0.0)).x;
		const wantTaper = sheetTaper(wantX, 0.0);
		out.push([`O6 clamp: an on-ball aim on a pitch ${x.toFixed(2)} m across ${label} with zero undercut`,
			w.contact === hit && w.oval.hit === hit && w.oval.onBarrel === onBarrel
			&& Math.abs(w.oval.off.x - wantX) <= OVAL_TOL && Math.abs(w.oval.off.y) <= OVAL_TOL
			&& Math.abs(w.oval.taper - wantTaper) <= OVAL_TOL,
			`${w.kind}, onBarrel ${w.oval.onBarrel}, off (${w.oval.off.x}, ${w.oval.off.y}) vs (${wantX}, 0), `
			+ `taper ${w.oval.taper} vs ${wantTaper}`]);
	}
	return out;
}

// O7: a ball off the neck loses exit speed toward the floor by its taper, only from above the floor.
function ovalTaperExit(b) {
	const fast = new Vec2(1.5, 0.0);
	const f = sideSwing("O7a", b, fast);
	const fastPre = preTaperMph(f.p, fast);
	const above = precondition("O7a", `pre ${fastPre.toFixed(4)} mph above the ${SHEET_EV_FLOOR} mph floor`,
		fastPre > SHEET_EV_FLOOR);
	const fastWant = fastPre + (SHEET_EV_FLOOR - fastPre) * sheetTaper(fast.x, fast.y);
	const slow = new Vec2(0.82, 0.87);
	const s = sideSwing("O7b", b, slow);
	const slowPre = preTaperMph(s.p, slow);
	const below = precondition("O7b", `pre ${slowPre.toFixed(4)} mph below the ${SHEET_EV_FLOOR} mph floor`,
		slowPre < SHEET_EV_FLOOR);
	return [
		[`O7a taper exit: off (${fast.x}, ${fast.y}) above the floor exits lerped toward it by the taper`,
			f.inside && above && f.r.contact && Math.abs(f.r.exit_mph - fastWant) <= EXIT_TOL,
			`${f.r.kind}, exit ${f.r.exit_mph} vs ${fastWant}`],
		[`O7b taper exit: off (${slow.x}, ${slow.y}) below the floor keeps its speed`,
			s.inside && below && s.r.contact && Math.abs(s.r.exit_mph - slowPre) <= EXIT_TOL,
			`${s.r.kind}, exit ${s.r.exit_mph} vs ${slowPre}, taper ${s.r.oval.taper}`],
	];
}

// O8: the collision's u.x is the oval's off.x clamped to the barrel.
function ovalUxClamp(b) {
	const off = new Vec2(1.5, 0.0);
	const { r, inside } = sideSwing("O8", b, off);
	return [[`O8 u.x clamp: off (${off.x}, 0) is struck at u.x 1, read at off.x ${off.x}`,
		inside && r.u.x === 1.0 && Math.abs(r.oval.off.x - off.x) <= OVAL_TOL,
		`inside ${inside}, u.x ${r.u.x}, off.x ${r.oval.off.x}`]];
}

// O9, O10: a miss off the oval still carries the read, and is not a timing miss.
function ovalMissRead(mid, b) {
	const r = resolveAt(mid, NORMAL, b, 0.0, new Vec2(0.0, 1.01));
	const o = r.oval;
	const read = [o.off, o.taper, o.sweet, o.onBarrel, o.slide_m, r.dt_ms];
	return [
		["O9 the read on a miss: off, taper, sweet, onBarrel, slide_m and dt_ms are defined",
			!r.contact && read.every((v) => v !== undefined), `${r.kind}, ${read.map(String).join(", ")}`],
		["O10 timing_miss: a miss off the oval at dt 0 is NOT a timing miss", !r.contact && r.timing_miss === false,
			`${r.kind}, timing_miss ${r.timing_miss}`],
	];
}

// O11: the sweet core, SHEET_CORE_RX of the oval's SHEET_RX.
function ovalSweet(mid, b) {
	const out = [];
	for (const [x, sweet] of [[0.4, true], [0.6, false]]) {
		const r = resolveAt(mid, NORMAL, b, 0.0, new Vec2(x, 0.0));
		out.push([`O11 sweet: off (${x}, 0) is ${sweet ? "" : "NOT "}sweet`, r.oval.sweet === sweet, `sweet ${r.oval.sweet}`]);
	}
	return out;
}

// The message `call` throws.
function thrownBy(call) {
	try {
		call();
	} catch (e) {
		return e.message;
	}
	return "no throw";
}

// O12: a swing must carry its zone.
function ovalNoZone(mid, b) {
	const want = "Contact.resolve: the swing carries no zone";
	const swing = swingAt(mid, NORMAL, 0.0, Vec2.ZERO);
	delete swing.zone;
	const got = thrownBy(() => Contact.resolve(mid, swing, b));
	return [["O12 a swing with no zone throws", got === want, got]];
}

// O13: the slide stops at SLIDE_CAP radii.
function ovalSlideCap(mid, b) {
	const out = [];
	for (const [dt, slide] of [[-0.120, -0.5055], [0.120, 0.5055]]) {
		const r = resolveOnBall(mid, b, dt);
		out.push([`O13 slide cap: aimed on the ball ${msText(dt)} slides ${slide} m`,
			Math.abs(r.oval.slide_m - slide) <= OVAL_TOL, `slide_m ${r.oval.slide_m}`]);
	}
	return out;
}

// O14 (final review 1): timing_miss is the oval's read at zero delta from the CLAMPED aim (SHEET-10 call 8). (A) A
// ball out of reach is not a timing miss though the swing is late; (D) a ball the slid oval meets is a timing miss
// past the FOUL window.
function ovalTimingMiss(b) {
	const lateA = 0.030;
	const low = underZone();
	const under = SHEET_ZONE.bottom - plate(low).p.y;
	const reachA = precondition("O14A", `ball ${under.toFixed(4)} m under the zone's bottom, more than ry ${SHEET_RY}: `
		+ "the aim held at the bottom misses, an aim on the ball would hit", under > SHEET_RY);
	const a = resolveOnBall(low, b, lateA);
	const lateD = 0.064;
	const wide = pitch("four-seam", FOUR_SEAM_MPH, new Vec2(0.30, SHEET_ZONE.bottom - 0.06));
	const d = resolveOnBall(wide, b, lateD);
	const windowS = Contact.foul_window(plate(wide).p.x);
	const pastWindow = precondition("O14D", `the FOUL window ${msText(windowS)} is under ${msText(lateD)}`, windowS < lateD);
	return [
		[`O14A timing_miss: aimed on a pitch 5 in under the zone ${msText(lateA)} late misses, NOT a timing miss`,
			reachA && !a.contact && a.timing_miss === false, `${a.kind}, timing_miss ${a.timing_miss}`],
		[`O14D timing_miss: aimed on a pitch 0.30 m across and 0.06 m low ${msText(lateD)} late misses, a timing miss`,
			pastWindow && !d.oval.hit && !d.contact && d.timing_miss === true,
			`${d.kind}, slid oval hit ${d.oval.hit}, timing_miss ${d.timing_miss}`],
	];
}

const leanOf = (r) => r.oval.shape.tilt * 180.0 / Math.PI;

// O15: the launch and bat lean on square contact at the middle and corners.
function tiltByLocation(b) {
	const { bottom, top } = SHEET_ZONE;
	const out = [];
	for (const [name, x, y, want, lean] of [["middle", 0.0, middle().y, 9.0, MIDDLE_LEAN],
		["low inside", -SHEET_PLATE_HALF, bottom, 17.0, -36.44], ["low outside", SHEET_PLATE_HALF, bottom, 12.2, -34.04],
		["high inside", -SHEET_PLATE_HALF, top, 9.8, -25.64], ["high outside", SHEET_PLATE_HALF, top, 5.0, -23.24]]) {
		const p = pitchAtExactCrossing(x, y);
		const r = resolveAt(p, NORMAL, b, 0.0, Vec2.ZERO);
		out.push([`O15 ${name}: square launch ${want} deg, lean ${lean} deg`,
			r.kind === "in_play" && r.u.length() <= OVAL_TOL && Math.abs(r.attack_deg - want) <= LAUNCH_TOL
			&& Math.abs(r.launch_deg - want) <= LAUNCH_TOL && Math.abs(leanOf(r) - lean) <= LAUNCH_TOL
			&& Math.abs(r.lean_deg - lean) <= LAUNCH_TOL,
			`${r.kind}, attack ${r.attack_deg}, launch ${r.launch_deg}, lean ${leanOf(r)}, exit ${r.exit_mph} mph, `
			+ `spray ${r.spray_deg} deg, window ${Contact.foul_window(x)} s`]);
	}
	return out;
}

// O16: the contact rating shapes both angles at the low inside corner.
function tiltByContact() {
	return [[0.0, 13.0, -34.32], [1.0, 21.0, -38.56]].map(([contact, attack, lean]) => {
		const gotAttack = BattedBall.attack_for(SHEET_ATTACK_DEG[NORMAL], -1.0, -SHEET_PLATE_HALF, contact);
		const gotLean = BattedBall.vba_for(MIDDLE_LEAN, -1.0, -SHEET_PLATE_HALF, contact);
		return [`O16 contact ${contact}: low inside upswing ${attack} deg, lean ${lean} deg`,
			Math.abs(gotAttack - attack) <= LAUNCH_TOL && Math.abs(gotLean - lean) <= LAUNCH_TOL,
			`upswing ${gotAttack}, lean ${gotLean}`];
	});
}

// bb-1706: center width isolates height. Measure both slopes within and beyond the zone.
function swingHeight() {
	const out = [];
	const offsets = [
		[-1.5, 10.5, -5.7], [-1.0, 7.0, -3.8], [-0.5, 3.5, -1.9], [0.0, 0.0, 0.0],
		[0.5, -1.0, 4.85], [1.0, -2.0, 9.7], [1.5, -3.0, 14.55],
	];
	for (const adapt of [1.0, 0.4]) {
		for (const [zoneY, attackOffset, leanOffset] of offsets) {
			const wantAttack = SHEET_ATTACK_DEG[NORMAL] + adapt * attackOffset;
			const wantLean = MIDDLE_LEAN + adapt * leanOffset;
			const attack = BattedBall.attack_for(Swing.attack_deg(NORMAL), zoneY, 0.0, 0.5, adapt);
			const lean = BattedBall.vba_for(Launch.VBA_LEAGUE, zoneY, 0.0, 0.5, adapt);
			const location = `zone_y ${zoneY}, adapt ${adapt}`;
			out.push([`attack_for at ${location}`, Math.abs(attack - wantAttack) <= LAUNCH_TOL,
				`${attack} vs ${wantAttack} deg`]);
			out.push([`vba_for at ${location}`, Math.abs(lean - wantLean) <= LAUNCH_TOL,
				`${lean} vs ${wantLean} deg`]);
		}
	}
	return out;
}

// O17: the barrel's end is the low end. Of two balls equally far out from the aim the lower meets the tilted bat and
// the higher does not; a level oval would meet both, one turned the other way only the higher.
function tiltDirection(mid, b) {
	const c = plate(mid).p;
	return [[-0.07, true], [0.07, false]].map(([dy, hit]) => {
		const r = Contact.resolve(mid, swingAimed(mid, NORMAL, 0.0, new Vec2(c.x - 0.18, c.y - dy)), b);
		return [`O17 tilt: a ball 0.18 m out and ${Math.abs(dy)} m ${dy < 0 ? "below" : "above"} the aim is ${hit ? "met" : "missed"}`,
			r.oval.hit === hit && r.contact === hit, `${r.kind}, off (${r.oval.off.x}, ${r.oval.off.y})`];
	});
}

// O18: a late swing slides out and down along the bat.
function tiltSlide(b) {
	const p = lowInside();
	const { aimed, centre } = resolveOnBall(p, b, 0.020).oval;
	const d = centre.sub(aimed);
	return [["O18 20 ms late on a low inside ball slides the oval 0.090370 m out and 0.066724 m down",
		Math.abs(d.x - 0.090370) <= SIX_PLACES_TOL && Math.abs(d.y + 0.066724) <= SIX_PLACES_TOL, `${d.x}, ${d.y}`]];
}

// O19: the lean uses the swing's zone.
function tiltOwnZone(b) {
	const want = -23.24;
	const p = pitch("four-seam", FOUR_SEAM_MPH, new Vec2(SHEET_PLATE_HALF, YOUTH_ZONE.top));
	const r = resolveOnBall(p, b, 0.0, YOUTH_ZONE);
	return [[`O19 in Youth's zone a ball high outside leans ${want} deg`,
		Math.abs(leanOf(r) - want) <= CORNER_TOL, `lean ${leanOf(r)}`]];
}

// O20: rotate the untilted spin about launch velocity independently of the page's bat rotation.
function tiltSpin() {
	const p = pitchAtExactCrossing(-SHEET_PLATE_HALF, SHEET_ZONE.bottom);
	const attack = sheetAttack(NORMAL, plate(p).p);
	return [[RIGHT, 9.11], [LEFT, -9.11]].map(([bats, turn]) => {
		const b = batter(bats);
		const exit = modelExitMph(NORMAL, p, 0.0);
		const wantRpm = sheetSquareSpinRpm(p, attack, exit);
		const r = resolveAt(p, NORMAL, b, 0.0, Vec2.ZERO);
		const { velocity, spin, spin_rpm: rpm } = r.state;
		const { spin: flat } = Launch.launch_state(exit, attack, r.spray_deg, {
			pitch_ms: p.plate_speed(), attack_deg: attack, descent_deg: p.descent_deg(), spin_in: p.spin_in(), bat_tilt: 0.0,
		}, Vec2.ZERO);
		const axis = velocity.normalized();
		const parallel = axis.mul(flat.dot(axis));
		const radial = flat.sub(parallel);
		const tangent = axis.cross(radial);
		const angle = turn * Math.PI / 180.0;
		const want = parallel.add(radial.mul(Math.cos(angle))).add(tangent.mul(Math.sin(angle)));
		const error = spin.sub(want).length();
		const measured = Math.atan2(spin.dot(tangent), spin.dot(radial)) * 180.0 / Math.PI;
		return [`O20 ${bats}: spin axis turns ${turn} deg and the upswing sets the RPM`,
			r.kind === "in_play" && error < 0.001 && Math.abs(rpm - wantRpm) <= SPIN_TOL,
			`turn ${measured.toFixed(6)} deg, vector error ${error}, ${rpm} rpm vs ${wantRpm}`];
	});
}

// plan-10 MUST-PLAN 3's 34 rows (O0-O13), final review 1's O14 and SHEET-16's O15-O20: on the four-seam to the middle
// unless a row names its pitch.
function groupOval() {
	const mid = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	return [
		...ovalSize(), ...ovalAspect(mid, b), ...ovalTaperX(b), ...ovalBarrelEdge(b), ...ovalSlide(mid, b),
		...ovalWindow(b), ...ovalClamp(b), ...ovalTaperExit(b), ...ovalUxClamp(b), ...ovalMissRead(mid, b),
		...ovalSweet(mid, b), ...ovalNoZone(mid, b), ...ovalSlideCap(mid, b), ...ovalTimingMiss(b),
		...tiltByLocation(b), ...tiltByContact(), ...tiltDirection(mid, b), ...tiltSlide(b),
		...tiltOwnZone(b), ...tiltSpin(),
	];
}

// ---- The forgiving tap and timing, and the review's bat (SHEET-17): rows T2-T5, T7, T8 and T11, with T1 every row
// above at REAL_SCALES. Expected values are the sheet's numbers, typed here. ----

// Forgiving scales: a third of the tap's miss, half the timing's.
const FORGIVING = { tap_scale: 1.0 / 3.0, slide_scale: 0.5 };
// The art's curves come within this of the bat's full radius along the barrel (m, about a hundredth of an inch).
const OUTLINE_TOL = 0.01 / U.M_TO_IN;
// An outline's ends against where they belong (m): the sweet spot's typed share of the bat, to a thousandth of an inch.
const PLACE_TOL = 0.001 / U.M_TO_IN;

const IN = pageDecl(PAGE, "IN");


const batAt = pageDecl(PAGE, "batAt", { TL, IN });

// A NORMAL swing `dt` s late at the four-seam crossing at `target`, tapped `dx`, `dy` in off the ball, at `scales`.
function tapped(target, dx, dy, scales, b, dt = 0.0) {
	const p = pitch("four-seam", FOUR_SEAM_MPH, target);
	const c = plate(p).p;
	const aim = new Vec2(c.x + dx / U.M_TO_IN, c.y + dy / U.M_TO_IN);
	return { c, r: Contact.resolve(p, swingAimed(p, NORMAL, dt, aim, SHEET_ZONE, scales), b) };
}

// T3 first (the sheet's order), then T2: the aim is the ball plus a third of the miss, and the clamp comes after.
function forgiveAim(b) {
	const out = [];
	const below = new Vec2(0.0, SHEET_ZONE.bottom - 5.0 / U.M_TO_IN);
	for (const [text, dy, scales] of [["3 in above it, at 1/3", 3.0, FORGIVING], ["exactly, at 1/3", 0.0, FORGIVING],
		["exactly, at 1", 0.0, REAL_SCALES]]) {
		const { r } = tapped(below, 0.0, dy, scales, b);
		out.push([`T3 reach: a ball 5 in below the zone tapped ${text} misses`, !r.contact && !r.oval.hit,
			`${r.kind}, off.y ${r.oval.off.y}`]);
	}
	for (const [x, y, dx, dy] of [[0.10, 0.15, 1.5, -2.4], [-0.08, -0.12, -2.1, 0.9]]) {
		const { c, r } = tapped(new Vec2(x, middle().y + y), dx, dy, FORGIVING, b);
		const got = r.oval.aimed.sub(new Vec2(c.x, c.y)).mul(U.M_TO_IN);
		out.push([`T2 aim: a ball ${x}, ${y} m off the middle tapped ${dx}, ${dy} in off is aimed at a third of that`,
			Math.abs(got.x - dx / 3.0) <= SIX_PLACES_TOL && Math.abs(got.y - dy / 3.0) <= SIX_PLACES_TOL,
			`${got.x}, ${got.y} in`]);
	}
	return out;
}

// T4: 30 ms at 1/2 slides the bat half of 0.1685 m either way and sprays as 15 ms does at 1 (bb-q1289); dt_ms stays the
// player's own.
function forgiveSlide(mid, b) {
	return [[0.030, 0.08425], [-0.030, -0.08425]].map(([dt, slide]) => {
		const c = plate(mid).p;
		const at = (scales, late) => Contact.resolve(mid, swingAimed(mid, NORMAL, late, new Vec2(c.x, c.y), SHEET_ZONE, scales), b);
		const [half, full] = [at(FORGIVING, dt), at(REAL_SCALES, dt / 2.0)];
		return [`T4 slide: ${msText(dt)} at 1/2 slides ${slide} m and sprays as half that at 1, same dt_ms`,
			Math.abs(half.oval.slide_m - slide) <= OVAL_TOL && half.contact && full.contact
			&& Math.abs(half.spray_deg - full.spray_deg) <= INVERSE_TOL && full.spray_deg * dt > 0.0 && Math.abs(half.dt_ms - dt * 1000.0) <= INVERSE_TOL,
			`slide_m ${half.oval.slide_m}, spray ${half.spray_deg} vs ${full.spray_deg}, dt_ms ${half.dt_ms}`];
	});
}

// S4 (SHEET-18, bb-q1274): timing_miss reads the SCALED tap, as the swing does: a third of 9 in is inside the oval.
function forgiveTimingMiss(b) {
	const late = 0.120;
	const at = (scales) => tapped(middle(), 0.0, 9.0, scales, b, late).r;
	const full = at(REAL_SCALES);
	const { contact, timing_miss } = at(FORGIVING);
	const set = precondition("S4", `at 1 and 1 the same tap is off the oval, timing_miss ${full.timing_miss}`,
		full.timing_miss === false);
	return [[`S4 timing_miss: the middle pitch tapped 9 in above it and ${msText(late)} late, at 1/3 and 1/2, misses on time`,
		set && !contact && timing_miss === true, `contact ${contact}, timing_miss ${timing_miss}`]];
}

// T5: a swing must carry both scales, as it must its zone (O12).
function forgiveMissing(mid, b) {
	return ["tap_scale", "slide_scale"].map((key) => {
		const swing = swingAt(mid, NORMAL, 0.0, Vec2.ZERO);
		delete swing[key];
		const got = thrownBy(() => Contact.resolve(mid, swing, b));
		return [`T5 a swing with no ${key} throws, naming it`, got === `Contact.resolve: the swing carries no ${key}`, got];
	});
}

// The outline the page's drawBat fills first, as plate points (m), for `contact` at the ball `c` with `bat`.
function drawnOutline(c, contact, bat) {
	class Path2D {
		constructor() {
			this.points = [];
		}
		moveTo(x, y) {
			this.points.push([x, y]);
		}
		lineTo(x, y) {
			this.points.push([x, y]);
		}
		bezierCurveTo(...xs) {
			this.points.push(...curvePoints(this.points.at(-1), xs));
		}
		closePath() {}
	}
	const fills = [];
	const ctx = { save() {}, restore() {}, clip() {}, fill: (path) => fills.push(path.points),
		createLinearGradient: () => ({ addColorStop() {} }) };
	const { place, size } = batAt(c, contact, bat);
	const legacyBatShape = pageDecl(PAGE, "legacyBatShape", { Path2D });
	pageDecl(PAGE, "drawBat", { Path2D, legacyBatShape })(ctx, (along, across) => {
		const p = place(along, across);
		return [p.x, p.y];
	}, size);
	return fills[0];
}

// The knob (the outline's first point) and the tip (the point farthest from it).
function batEnds(outline) {
	const [knob] = outline;
	const from = (p) => Math.hypot(p[0] - knob[0], p[1] - knob[1]);
	return [knob, outline.reduce((far, p) => (from(p) > from(far) ? p : far))];
}

// T7, T8 on the MLB bat: length and sweet spot measured in inches.
function reviewBat() {
	const batter = pageDecl(PAGE, "BATTER");
	const bat = new Bat();
	const { lengthIn, tipIn } = BAT;
	const out = [];
	for (const [kind, x, y, pitchX = Math.sign(x) * SIDE_PITCH_X] of [
		["in_play", 0.3, 0.5], ["in_play", 1.5, 0.3], ["in_play", -1.5, -0.3], ["foul", 0.2, -0.85],
		["foul", -0.9, 0.84], ["swinging_strike", -0.1, 0.97, -0.17], ["swinging_strike", 0.4, -0.96],
	]) {
		const p = pitchAcross(pitchX);
		const c = plate(p).p;
		const r = Contact.resolve(p, swingAt(p, NORMAL, 0.0, new Vec2(x, y)), batter);
		const outline = drawnOutline(c, r, bat);
		const gap = outlineGap(outline, [c.x, c.y]) - SHEET_BALL_R;
		// The ball from the sweet spot: no farther along than the barrel's reach, and `y` of the two radii above the line.
		const along = clamp(x, -1.0, 1.0) * SHEET_BARREL_M;
		const across = y * (COLLISION.batR + SHEET_BALL_R);
		const off = [along + (lengthIn - tipIn) / U.M_TO_IN, along - tipIn / U.M_TO_IN].map((fromEnd, i) => {
			const d = sheetAlongBat(sheetLeanAt(c), fromEnd, across);
			const end = batEnds(outline)[i];
			return Math.hypot(c.x - d.x - end[0], c.y - d.y - end[1]);
		});
		out.push([`T7 mlb: the bat meets the ball at off (${x}, ${y}), a ${kind}, where the collision had it`,
			r.contact && r.kind === kind && gap <= OUTLINE_TOL && Math.max(...off) <= PLACE_TOL,
			`${r.kind}, gap ${gap} m, knob ${off[0]} m and tip ${off[1]} m off`]);
	}
	const p = pitchAcross(SIDE_PITCH_X);
	const c = plate(p).p;
	const outline = drawnOutline(c, Contact.resolve(p, swingAt(p, NORMAL, 0.0, Vec2.ZERO), batter), bat);
	const [knob, tip] = batEnds(outline);
	const inches = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * U.M_TO_IN;
	const [length, toTip] = [inches(knob, tip), inches(tip, [c.x, c.y])];
	console.log(`    T8 mlb: drawn ${length.toFixed(3)} in long, the sweet spot ${toTip.toFixed(3)} in from the tip`);
	out.push([`T8 mlb: the bat measures ${lengthIn} in, its sweet spot ${tipIn} in from the tip`,
		Math.abs(length - lengthIn) <= 0.001 && Math.abs(toTip - tipIn) <= 0.001, `${length} in, ${toTip} in`]);
	return out;
}

// T13 (bb-q1670): Standard's review bat seen from above is square to the way the ball leaves, and is otherwise the flat bat of T7; at 0 it is that bat.
// A foul or foul tip called at contact keeps the flat bat, drawn over the ball. New draws its own.
function reviewBatTurned() {
	class Point {
		constructor(x, y, z) {
			Object.assign(this, { x, y, z });
		}
		clone() {
			return new Point(this.x, this.y, this.z);
		}
		addScaledVector(b, s) {
			return Object.assign(this, { x: this.x + b.x * s, y: this.y + b.y * s, z: this.z + b.z * s });
		}
	}
	const warned = [], { PI, sin, cos } = Math;
	const page = { batAt, TL, PI, sin, cos, v: (x, y, z) => new Point(x, y, z), ahead: () => true, screenPair: (p) => p,
		console: { warn: (text) => warned.push(text) } };
	const legacyBatPose = pageDecl(PAGE, "legacyBatPose", page);
	const p = pitchAcross(SIDE_PITCH_X), { x, y } = plate(p).p, at = new Point(x, y, 0.2);
	const struck = Contact.resolve(p, swingAt(p, NORMAL, 0.0, new Vec2(0.3, 0.5)), pageDecl(PAGE, "BATTER"));
	const flat = batAt(at, struck, new Bat()), { lengthIn, sweetToTipIn, barrelRadiusIn } = flat.size;
	// Its two ends and a point on its edge, in inches along and across it.
	const spots = [[sweetToTipIn - lengthIn, 0], [sweetToTipIn, 0], [0, barrelRadiusIn]];
	const wrong = [];
	for (const deg of [-52, -30, -10, -1, 0, 1, 10, 30, 52]) {
		const { place, size, middle } = legacyBatPose(at, { ...struck, spray_deg: deg }), way = deg * PI / 180;
		const [knob, tip, edge] = spots.map((spot) => place(...spot)), [out, back] = [sin(way), -cos(way)];
		// Deg off square, the tip on the first-base side; then how far each point is, along the bat, up and down, from where the flat bat has it.
		const square = Math.atan2(tip.z - knob.z, tip.x - knob.x) * 180 / PI - deg;
		const moved = Math.max(...[knob, tip, edge].map((spot, i) => {
			const was = flat.place(...spots[i]), side = Math.sign(was.x - x);
			return Math.hypot(Math.hypot(spot.x - x, spot.z - at.z) * side - (was.x - x), spot.y - was.y);
		}));
		const asToday = deg !== 0 || [knob, tip, edge].every((spot, i) => spot.x === flat.place(...spots[i]).x && spot.z === at.z);
		// The ball is on the side of the bat it leaves from.
		const behind = middle && (at.x - middle.x) * out + (at.z - middle.z) * back > 0.0;
		if (!(Math.abs(square) <= 1e-9 && moved <= 1e-12 && asToday && behind && isDeepStrictEqual(size, flat.size))) {
			wrong.push(`${deg} deg: ${square.toFixed(3)} deg off square, ${moved.toExponential(1)} m off the flat bat's shape, the ball ${behind ? "" : "not "}in front of it`);
		}
	}
	// The judge's own contacts with the ball leaving far to a side: [what, the kind it must be, where the ball meets the oval, ms late]. The timing
	// is meant (`meant_s`), so it turns the ball and does not slide the bat off it; late on an outside pitch, early on an inside one.
	const sides = [], ball = new Point(0.0, y, 0.2);
	const ballInFront = pageDecl(PAGE, "ballInFront", { camera: { position: { distanceTo: (point) => (point === ball ? 1.0 : 2.0) } } });
	for (const [what, kind, off, ms] of [["foul", "foul", [0.2, 0.85], 40], ["foul", "foul", [-0.9, 0.84], -40], ["foul tip", "swinging_strike", [0.4, 0.96], 20],
		["foul tip", "swinging_strike", [-0.1, 0.97], -20], ["flight that lands foul", "in_play", [0.3, 0.3], 60], ["flight that lands foul", "in_play", [-0.3, 0.3], -60]]) {
		const late = ms / 1000.0, thrown = pitchAcross(Math.sign(ms) * 0.17), { aim } = swingAt(thrown, NORMAL, 0.0, new Vec2(...off)), flies = kind === "in_play";
		const hit = Contact.resolve(thrown, { ...swingAimed(thrown, NORMAL, late, aim), meant_s: late }, pageDecl(PAGE, "BATTER"));
		const { place, middle } = legacyBatPose(ball, hit), as = batAt(ball, hit, new Bat());
		const [knob, tip] = spots.map((spot) => place(...spot)), turned = Math.atan2(tip.z - knob.z, tip.x - knob.x) * 180 / PI;
		const shape = flies || spots.every((spot) => Math.hypot(place(...spot).x - as.place(...spot).x, place(...spot).y - as.place(...spot).y) <= 1e-12);
		const over = ballInFront(ball, middle), wide = Math.abs(hit.spray_deg) > (flies ? Field.FOUL_LINE_DEG : 10.0);
		const ok = hit.contact && hit.kind === kind && !!hit.state.contact_at === flies && wide && shape && over === flies
			&& Math.abs(turned - (flies ? hit.spray_deg : 0.0)) <= 1e-9;
		sides.push([ok, `${what} (${hit.kind}, spray ${hit.spray_deg.toFixed(1)}): turned ${turned.toFixed(1)} deg, ${over ? "ball over bat" : "bat over ball"}`]);
	}
	const none = legacyBatPose(at, { ...struck, spray_deg: undefined });
	const drawn = [-30, 30].map((spray_deg) => pageDecl(PAGE, "reviewContactPose", { reviewPose: undefined, ovalSwitch: { checked: false }, preset: "A", TL, fromTL: () => at,
		contactPoint: () => at, geometricBatPose: (geometry, along) => ({ geometry, along }), legacyBatPose: () => "Standard's", reviewBallMark: (point, r) => ({ point, r }), reviewMark: () => null,
		ballInFront: () => false })({}, { contact: true, geometry: "its own", along_m: 0.7, state: {}, spray_deg }, ""));
	return [["T13 a foul and a foul tip keep the flat bat, over the ball; a flight that lands foul turns it", sides.every(([ok]) => ok), sides.map(([ok, text]) => `${ok ? "" : "WRONG "}${text}`).join("; ")],
		["T13 Standard's review bat is square to spray_deg at 9 angles both ways, else as flat, and today's at 0", wrong.length === 0, `${wrong.length} wrong${wrong.length ? `; ${wrong.join("; ")}` : ""}`],
		["T13 a contact with no spray_deg draws no bat and says so", none === null && warned.length === 1, `${none === null ? "no bat" : "a bat"}, [${warned}]`],
		["T13 New's review bat is its own geometry whatever the spray_deg", drawn.every(({ bat, ball }) => ball.point === at && ball.r === TL.Bat.BALL_R
			&& isDeepStrictEqual({ ...bat }, { geometry: "its own", along: 0.7 })), JSON.stringify(drawn.map(({ bat, ball }) => [bat, ball.r]))]];
}

// T11: a scale from the address.
function forgiveAddress() {
	return [["", 1.0 / 3.0, 0], ["tap=2", 1.0 / 3.0, 1], ["tap=abc", 1.0 / 3.0, 1], ["tap=", 1.0 / 3.0, 1],
		["tap=0.05", 1.0 / 3.0, 1], ["tap=0.42", 0.42, 0], ["tap=0.1", 0.1, 0], ["tap=1", 1.0, 0]].map(([search, want, warns]) => {
		const said = [];
		const scaleFrom = pageDecl(PAGE, "scaleFrom",
			{ SCALE_RANGE: pageDecl(PAGE, "SCALE_RANGE"), console: { warn: (text) => said.push(text) } });
		const got = scaleFrom(new URLSearchParams(search), "tap", 1.0 / 3.0);
		return [`T11 address "?${search}" reads ${want} with ${warns} warning(s)`,
			got === want && said.length === warns && said.every((text) => text.includes("tap")), `${got}, [${said}]`];
	});
}

function groupForgive() {
	const mid = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	return [...forgiveAim(b), ...forgiveSlide(mid, b), ...forgiveTimingMiss(b), ...forgiveMissing(mid, b),
		...reviewBat(), ...reviewBatTurned(), ...forgiveAddress()];
}

// Work the Count (bb-1578): chosen timing (`meant_s`) turns the ball without sliding the bat. The collision still
// uses its actual timing to set bat speed (bb-1703). The chosen spot on the ball (`bat_over`) lifts or drops it.
function groupChosen() {
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle()), b = { bats: "R", power: 50 }, c = plate(p).p;
	const at = (dt, chosen) => Contact.resolve(p, { ...swingAimed(p, NORMAL, dt, new Vec2(c.x, c.y)), ...chosen }, b);
	const near = (x, y) => Math.abs(x - y) <= INVERSE_TOL;
	const plain = at(-0.02, {}), zero = at(-0.02, { meant_s: 0.0, bat_over: 0.0 }), square = at(0.0, {});
	const out = [["C1 a swing that chose nothing is the same as choosing 0 and 0", JSON.stringify(plain) === JSON.stringify(zero),
		`spray ${plain.spray_deg}, ${zero.spray_deg}`]];
	for (const meant of [-0.025, 0.025]) {
		const r = at(meant, { meant_s: meant }), real = at(meant, {});
		out.push([`C2 ${msText(meant)} on purpose keeps the sweet spot and carries the same bat-speed loss and spray as an unplanned swing`,
			near(r.oval.slide_m, 0.0) && r.oval.sweet && near(r.bat_mph, real.bat_mph) && r.exit_mph < square.exit_mph
			&& near(r.exit_mph, 109.23650894583395) && near(r.launch_deg, square.launch_deg)
			&& r.spray_deg === real.spray_deg && r.spray_deg * meant > 0.0,
			`slide ${r.oval.slide_m}, exit ${r.exit_mph} vs ${square.exit_mph}, spray ${r.spray_deg}`]);
	}
	const both = at(-0.035, { meant_s: -0.025 }), wrong = at(-0.010, {}), early = at(-0.035, {});
	out.push(["C3 fooled by 10 ms and 25 ms early on purpose slides 10 ms' worth and sprays 35 ms' worth",
		near(both.oval.slide_m, wrong.oval.slide_m) && wrong.oval.slide_m < 0.0 && both.spray_deg === early.spray_deg,
		`slide ${both.oval.slide_m} vs ${wrong.oval.slide_m}, spray ${both.spray_deg}`]);
	for (const over of [-0.5, 0.5]) {
		const r = at(0.0, { bat_over: over });
		out.push([`C4 the bat ${over} of the oval over the ball moves the launch angle, not the spray or the spot along the bat`,
			near(r.off_y, -over) && near(r.u.x, 0.0) && r.spray_deg === square.spray_deg
			&& (r.launch_deg - square.launch_deg) * over < 0.0 && r.kind === "in_play",
			`off_y ${r.off_y}, u.x ${r.u.x}, launch ${r.launch_deg} vs ${square.launch_deg}, ${r.kind}`]);
	}
	return out;
}

// The small ports the groups above do not reach: unit conversions, a bat's taper, a left-hander's pitch, a ball's carry
// and fence, the report's foul line. Expected values are hand-made (1 kg = 35.274 oz, polar -> chart) or orderings.
function groupHelpers() {
	const out = [["H1 one kilogram is 35.274 ounces", Math.abs(U.oz(1.0) - 35.274) < 1e-3, `${U.oz(1.0)}`]];
	const bat = Bat.make(0.86, 0.9), taper = [0.0, 0.43, 0.86].map((z) => bat.radius_at(z));
	out.push(["H2 a bat is thinnest at the knob and thickest at the barrel end, which is the barrel radius",
		taper[0] < taper[1] && taper[1] < taper[2] && Math.abs(taper[2] - Bat.BAT_R) < 1e-9, taper.map((r) => r.toFixed(4)).join(", ")]);
	const target = new Vec2(0.1, 0.8), right = PitchPath.make(RIGHT, PitchPath.kind_row("four-seam"), FOUR_SEAM_MPH, 1.0, target);
	const left = PitchPath.make(LEFT, PitchPath.kind_row("four-seam"), FOUR_SEAM_MPH, 1.0, new Vec2(-target.x, target.y));
	let off = right.samples.length === left.samples.length ? 0.0 : Infinity;
	right.samples.forEach(([p], i) => { off = Math.max(off, Math.abs(p.x + left.samples[i][0].x), Math.abs(p.y - left.samples[i][0].y), Math.abs(p.z - left.samples[i][0].z)); });
	const cross = left.position_at(left.time_at_z(Field.FRONT_Z));
	out.push(["H3 a left-hander's pitch is the right-hander's in a mirror, and arrives where it was aimed",
		off < 1e-9 && Math.abs(cross.x + target.x) < 1e-3 && Math.abs(cross.y - target.y) < 1e-3, `mirror off by ${off}, crosses at ${cross.x.toFixed(4)}, ${cross.y.toFixed(4)}`]);
	const row = PitchPath.kind_row("four-seam"), standard = PitchPath.standard(RIGHT, "four-seam", new Vec2(0.0, 0.8));
	out.push(["H4 a standard pitch leaves at its kind's own speed and reaches the plate in about 0.4 s",
		standard.release_mph === row.mph && standard.time_at_z(Field.FRONT_Z) > 0.38 && standard.time_at_z(Field.FRONT_Z) < 0.45, `${standard.release_mph} mph, ${standard.time_at_z(Field.FRONT_Z).toFixed(3)} s`]);
	const outcome = { pitch_ms: 38.0, attack_deg: 9.0, descent_deg: -6.0, spin_in: 0.0 };
	const fly = (mph) => Launch.launch_state(mph, 28.0, 0.0, outcome, new Vec2(0.0, 0.0));
	const [soft, hard] = [60.0, 110.0].map(fly);
	out.push(["H5 a 60 mph ball flies about 52 m and stays in, a 110 mph one about 124 m and clears the fence",
		Math.abs(Launch.carry_of_state(soft) - 52.0) < 3.0 && Math.abs(Launch.carry_of_state(hard) - 124.5) < 4.0
		&& !Launch.clears_fence(soft) && Launch.clears_fence(hard), `${Launch.carry_of_state(soft).toFixed(1)} m, ${Launch.carry_of_state(hard).toFixed(1)} m`]);
	const struck = new Vec3(0.2, 0.9, 0.5), origin = Launch.outcome_origin({ ...hard, contact_at: struck });
	out.push(["H6 a struck ball starts where it was hit, and from the plate at a meter high when nobody says",
		origin.x === 0.2 && origin.y === 0.9 && origin.z === 0.5 && Launch.outcome_origin({}).y === 1.0 && Launch.outcome_origin({}).x === 0.0,
		`${origin.x}, ${origin.y}, ${origin.z}`]);
	const spot = Launch.to_xy({ angle: 30.0, distance: 100.0 });
	out.push(["H7 100 m at 30 degrees is 50 m right and 86.6 m out on the chart", Math.abs(spot.x - 50.0) < 1e-9 && Math.abs(spot.y - 86.60254) < 1e-5, `${spot.x}, ${spot.y}`]);
	out.push(["H8 the report calls a spray past 45 degrees foul and one inside it fair",
		Contact.spray_foul_for_reports(45.5) && Contact.spray_foul_for_reports(-45.5) && !Contact.spray_foul_for_reports(44.5), "45.5, -45.5 and 44.5"]);
	return out;
}

// Run the page's adapter with real geometric contact and a controlled pitch.
function groupGeometricForgiveness() {
	const IN = pageDecl(PAGE, "IN"), ZONE_WIDTH_IN = pageDecl(PAGE, "ZONE_WIDTH_IN");
	const PLATE_DEPTH = pageDecl(PAGE, "PLATE_DEPTH", { IN, ZONE_WIDTH_IN });
	const ZONE = pageDecl(PAGE, "ZONE", { PLATE_W: ZONE_WIDTH_IN * IN });
	const BATTER = pageDecl(PAGE, "BATTER"), CONTACT_POSE_MS = pageDecl(PAGE, "CONTACT_POSE_MS");
	const TIMING_STRICTNESS = pageDecl(PAGE, "TIMING_STRICTNESS");
	const timingScale = pageDecl(PAGE, "GEOMETRIC_TIMING_SCALE");
	const v = (x, y, z) => ({ x, y, z, distanceTo(other) { return Math.hypot(x - other.x, y - other.y, z - other.z); } });
	const source = readText(PAGE);
	const TIMING_EDGE_MS = pageDecl(PAGE, "TIMING_EDGE_MS");
	// With the part before it, plate-reach.js, which it asks how far off the plate a swing reaches.
	const adapter = source.match(/^\/\/ ---- How far off the plate a swing can reach [\s\S]*?\n\/\/ ==== Tin League physics adapter ====\n[\s\S]*?(?=^function withBattedFlight\()/m)[0];
	const hasReach = /^const REACH_RANGE = /m.test(source);
	const reachRange = hasReach ? pageDecl(PAGE, "REACH_RANGE") : {};
	const REACH_RATINGS = hasReach ? pageDecl(PAGE, "REACH_RATINGS") : undefined;
	const pageTL = loadTL(["tl-physics"], PAGE);
	const timingShare = pageDecl(PAGE, "timingShare", { START_SCALES: pageDecl(PAGE, "START_SCALES") });
	const NEW_HITTING = { isNew: true }, STANDARD_HITTING = { isNew: false };
	const loadAdapter = (hittingChoice = NEW_HITTING, batter = BATTER, reachAt50In = reachRange.start) => vm.runInNewContext(adapter + "\n({ judgeSwing, throwPitch, fromTL, swingReachOval, sweetSpotOf, distanceInOval })", {
		clamp: pageDecl(PAGE, "clamp"), PLATE_REACH: pageDecl(PAGE, "PLATE_REACH"),
		TL: pageTL, makeGeometricBatting, hittingChoice, v, IN, PLATE_DEPTH, ZONE, BATTER: batter, CONTACT_POSE_MS,
		TIMING_STRICTNESS, GEOMETRIC_TIMING_SCALE: timingScale, TIMING_EDGE_MS, CATCH_DEPTH: pageDecl(PAGE, "CATCH_DEPTH", { IN }),
		bestMomentMs: pageDecl(PAGE, "bestMomentMs", { TL: pageTL }), timingOf: pageDecl(PAGE, "timingOf", { CONTACT_POSE_MS }),
		REACH_RATINGS, reachAt50In, SWEET_SPOT_SHARE: pageDecl(PAGE, "SWEET_SPOT_SHARE"),
		plateTarget: () => new pageTL.Vec2(0, (ZONE.top + ZONE.bottom) / 2),
		BALL_PER_TURN: {}, turnedToward: (_target, judge, _exitShare, _perTurn) => judge(0),   // the judge alone, with a swing nobody turns: turn-check.mjs has the turn
	});
	const { judgeSwing, throwPitch, fromTL } = loadAdapter();
	const release = fromTL(pageTL.Field.release_point(RIGHT));
	const makePitch = haste => throwPitch({ haste, type: { kind: "four-seam" }, speed: FOUR_SEAM_MPH }, release);
	const regular = makePitch(1), hasty = makePitch(1.3);
	const rawScales = { tap: 1, slide: 1 / (TIMING_STRICTNESS * timingScale) };
	const aimScales = { ...rawScales, tap: HitOval.aim_share(BATTER) };
	const timingScales = { ...rawScales, slide: .25 };
	const near = (got, want) => Math.abs(got - want) <= INVERSE_TOL;
	const tapAt = (pitch, offset = 0) => pitch.flightMs + pitch.bestMs + offset - CONTACT_POSE_MS;
	// How much later than a swing at its best moment the ball is as deep as the bat is planned to meet it.
	const toBat = pitch => pitch.meetMs - pitch.flightMs - pitch.bestMs;
	const lift = (point, inches) => v(point.x, point.y + inches * IN, point.z);

	const at = regular.crossing, wellTimed = tapAt(regular), lowIn = -3.5, lowAim = lift(at, lowIn);
	const rawAim = judgeSwing(regular, lowAim, wellTimed, rawScales);
	const forgivenAim = judgeSwing(regular, lowAim, wellTimed, aimScales);
	const rows = [["Geometric aim forgiveness", !rawAim.contact.contact && forgivenAim.contact.contact
		&& near(forgivenAim.contact.geometry.aim.y, at.y + lowIn * IN * aimScales.tap)
		&& near(forgivenAim.aimIn, -lowIn) && near(forgivenAim.timingMs, 0),
		"raw " + rawAim.contact.kind + ", scaled " + forgivenAim.contact.kind]];
	for (const pitch of [regular, hasty]) {
		const late = tapAt(pitch, 40);
		const rawTiming = judgeSwing(pitch, pitch.crossing, late, rawScales);
		const forgivenTiming = judgeSwing(pitch, pitch.crossing, late, timingScales);
		rows.push(["Geometric timing forgiveness (haste " + pitch.haste + ")", !rawTiming.contact.contact && forgivenTiming.contact.contact
			&& near(forgivenTiming.contact.geometry.plannedTime * 1000, pitch.meetMs + 40 * timingScales.slide * TIMING_STRICTNESS * timingScale)
			&& near(forgivenTiming.timingMs, 40) && forgivenTiming.tapMs === late && forgivenTiming.aimIn === 0,
			"raw " + rawTiming.contact.kind + ", scaled " + forgivenTiming.contact.kind]);
	}

	const timingWindows = [50, 85, 99].map(timing => {
		const batter = { ...BATTER, timing };
		const scales = { tap: pageTL.HitOval.aim_share(batter), slide: timingShare(timing) };
		const edges = hittingChoice => {
			const { judgeSwing } = loadAdapter(hittingChoice, batter);
			const offsets = lin(-120, 120, 241).filter(ms =>
				judgeSwing(regular, at, tapAt(regular, ms), scales).contact.kind === "in_play");
			return [offsets[0], offsets.at(-1)];
		};
		return { timing, geometric: edges(NEW_HITTING), old: edges(STANDARD_HITTING) };
	});
	// The last whole ms, by hand: 53.1 over the share of a miss that counts, 1, .616 and .507, but never past the cutoff.
	// That is 90 at the plate's very middle; this pitch crosses a hair beside it, where it is a hair less.
	const LAST_HIT_MS = [53, 86, 89];
	rows.push(["Geometric timing window ends where the counted miss passes 53.1 ms, or at the cutoff",
		timingWindows.every(({ geometric: [early, late] }, i) => early === -LAST_HIT_MS[i] && late === LAST_HIT_MS[i]),
		timingWindows.map(({ timing, geometric, old }) =>
			"timing " + timing + ": geometric " + geometric.join("..") + " ms, old " + old.join("..") + " ms").join(" | ")]);

	const aim = lift(hasty.crossing, 2), tapMs = tapAt(hasty, 12);
	const raw = makeGeometricBatting(pageTL).contact({
		pitch: hasty, aim, zone: ZONE, tapMs: tapMs + toBat(hasty), contactPoseMs: CONTACT_POSE_MS, batter: BATTER, type: NORMAL,
	});
	const unity = judgeSwing(hasty, aim, tapMs, rawScales);
	rows.push(["Geometric unity matches raw contact", raw.contact && isDeepStrictEqual(unity.contact, raw),
		"raw " + raw.kind + ", unity " + unity.contact.kind]);

	const chosenAim = lift(lowAim, 2), expectedY = at.y + lowIn * IN * aimScales.tap + 2 * IN;
	for (const [meantMs, missMs] of [[-18, 12], [18, -12]]) {
		const tapMs = tapAt(regular, meantMs + missMs);
		const chosen = judgeSwing(regular, lowAim, tapMs, { ...aimScales, slide: timingScales.slide },
			{ type: NORMAL, meantMs }, chosenAim);
		const expectedMs = regular.meetMs + (meantMs + missMs) * timingScales.slide * TIMING_STRICTNESS * timingScale;
		const plannedMs = chosen.contact.geometry.plannedTime * 1000;
		rows.push(["Geometric chosen aim stays at full strength, and the timing he means counts as any miss does (" + meantMs + " ms)",
			near(chosen.contact.geometry.aim.y, expectedY) && near(plannedMs, expectedMs)
				&& near(chosen.timingMs, meantMs + missMs) && chosen.tapMs === tapMs && near(chosen.aimIn, -lowIn),
			"planned " + plannedMs + " vs " + expectedMs + " ms"]);
	}

	// On a middle pitch the old oval leans at the league angle. Probe the short and long axes independently.
	const ringPoint = (x, y) => {
		const off = new Vec2(x * IN, y * IN).rotated(Launch.VBA_LEAGUE * Math.PI / 180);
		return v(at.x + off.x, at.y + off.y, at.z);
	};
	const radii = [];
	for (const [rating, limit, pointAt] of [[50, 6, d => ringPoint(0, -.58 * d)], [99, 9, d => ringPoint(d, 0)]]) {
		const batter = { ...BATTER, contact: rating };
		const { judgeSwing } = loadAdapter(NEW_HITTING, batter);
		const scales = { ...aimScales, tap: HitOval.aim_share(batter) };
		const inside = judgeSwing(regular, pointAt(limit - .1), wellTimed, scales);
		const outsidePoint = pointAt(limit + .1), late = tapAt(regular, 8);
		const outside = judgeSwing(regular, outsidePoint, late, scales);
		radii.push(inside.reach?.rx / IN);
		rows.push(["Geometric reach boundary at contact " + rating, inside.contact.contact
			&& outside.contact.kind === "swinging_strike" && !outside.contact.contact
			&& outside.contact.geometry.aim === outsidePoint
			&& near(outside.contact.geometry.plannedTime * 1000, late + CONTACT_POSE_MS + toBat(regular)),
			(limit - .1) + " in " + inside.contact.kind + ", " + (limit + .1) + " in " + outside.contact.kind]);
	}
	rows.push(["Geometric reach defaults to 6 in at contact 50 and 9 in at contact 99",
		near(radii[0], 6) && near(radii[1], 9), radii.map(r => r.toFixed(1)).join(" and ") + " in"]);
	const narrower = loadAdapter(NEW_HITTING, BATTER, 4).judgeSwing;
	const shortTap = ringPoint(0, -.58 * 5);
	const wideSwing = judgeSwing(regular, shortTap, wellTimed, aimScales);
	const narrowSwing = narrower(regular, shortTap, wellTimed, aimScales);
	const highRating = loadAdapter(NEW_HITTING, { ...BATTER, contact: 99 }, 4).judgeSwing(regular, at, wellTimed, aimScales);
	rows.push(["Geometric reach slider scales both ratings",
		wideSwing.contact.contact && !narrowSwing.contact.contact && near(narrowSwing.reach?.rx / IN, 4) && near(highRating.reach?.rx / IN, 6),
		"5 in tap at contact 50 with default " + wideSwing.contact.kind + ", with slider at 4 " + narrowSwing.contact.kind]);
	const past4 = ringPoint(5, 0), whole = [narrower, judgeSwing].map(judge => judge(regular, past4, wellTimed, rawScales).contact);
	rows.push(["Geometric reach also stops an aim whose whole miss counts", !whole[0].contact && whole[1].contact,
		"5 in off: reach 4 in " + whole[0].kind + ", reach 6 in " + whole[1].kind]);
	const { Hold } = loadPage(["tl-physics", "hold"], PAGE);
	const hitTypes = pageDecl(PAGE, "HIT_TYPES");
	function tapWithHit(hit, point, hittingChoice = NEW_HITTING) {
		const { judgeSwing, swingReachOval, sweetSpotOf, distanceInOval } = loadAdapter(hittingChoice);
		const pitch = { ...regular, stretch: 1, releaseAt: 0 };
		const game = { phase: "flight", pitch };
		const battingOptions = { swing: "normal", hit };
		const countedShare = pageDecl(PAGE, "countedShare", {
			hittingChoice, mode: "live", swingScales: aimScales, swingReachOval, sweetSpotOf, distanceInOval,
		});
		const swingAim = pageDecl(PAGE, "swingAim", { v, IN, Hold, hittingChoice, countedShare, aimChoice: { isAutomatic: false } });
		const swingFrom = pageDecl(PAGE, "swingFrom", {
			Hold, battingOptions, swingAim, judgeSwing, swingScales: aimScales, derbyMode: { exitShare: 1 },
			sinceRelease: (p, time) => time - p.releaseAt, drawOverlay() {},
			game, startSwing(p, swing) { game.swing = swing; },
		});
		pageDecl(PAGE, "handlePointer", {
			game, mode: "live", preset: "A", battingOptions,
			holdControls: () => false, pitchWaiting: () => false, inTouchArea: () => true, canSwing: () => true,
			pointerTime: () => wellTimed, platePoint: () => point, swingFrom,
		})({ isPrimary: true, button: 0 });
		return game.swing;
	}
	// At contact 50 the sweet spot reaches 3 in along the oval's long side and a third of a miss counts: of a tap 4.5 in out there, a third of 1.5 in.
	const tapped = v(at.x + IN, at.y - IN, at.z), pastSpot = ringPoint(4.5, 0), pastSent = ringPoint(1.5 / 3, 0);
	for (const hit of Object.values(hitTypes)) {
		for (const [where, point, sent, missIn] of [["in the sweet spot goes to the ball", tapped, at, Math.SQRT2],
			["past the sweet spot counts a third of what is beyond it", pastSpot, pastSent, 4.5]]) {
			const swing = tapWithHit(hit, point), effective = swing.contact.geometry.aim;
			rows.push(["Tap " + hit.label + " " + where + ", plus the hit's move",
				swing.point === point && near(effective.x, sent.x) && near(effective.y, sent.y + hit.aimUpIn * IN)
					&& near(swing.aimIn, missIn),
				"effective aim " + ((effective.x - at.x) / IN).toFixed(2) + " in across, " + ((effective.y - at.y) / IN).toFixed(2) + " in up"]);
		}
	}
	const checkReach = tapWithHit(hitTypes.ground, lift(at, 3.5));
	const shiftedReach = judgeSwing(regular, lift(at, 3.5 + hitTypes.ground.aimUpIn), wellTimed, aimScales);
	rows.push(["Tap reach uses the touch before applying the hit-type offset",
		!!checkReach.effectiveAim && !shiftedReach.effectiveAim, "touch within reach, offset aim outside"]);
	const standardTap = loadAdapter(STANDARD_HITTING).judgeSwing(regular, tapped, wellTimed, aimScales, { type: NORMAL });
	rows.push(["Standard taps keep the unshifted v64 result for every hit type",
		Object.values(hitTypes).every(hit => isDeepStrictEqual(tapWithHit(hit, tapped, STANDARD_HITTING).contact, standardTap.contact)),
		standardTap.contact.kind]);
	return rows;
}

// Ported: every group of contact_cases.gd `all()` (:66-79) but `edge` (its "exactly R" is the nearest FLOAT32 aim,
// tests/f32.gd - a float32 property this double port does not have), `tilt_mirror` (flies with `Ball.fly`, the
// ground game, not ported), and `plane`, `timing` and power's disc rows (the hit oval replaced the meeting point and
// the disc, SHEET-10). Then `oval`: Tin game's hit oval (plan-10 MUST-PLAN 3), and `bat_angle`: tin-look's spray
// (SHEET-15), and `forgive`: SHEET-17's rows.
const CONTACT_GROUPS = [
	["perfect", groupPerfect], ["barrel", groupBarrel], ["spray", groupSpray], ["offset_y", groupOffsetY],
	["power", groupPower], ["foul_bands", groupFoulBands], ["inverse", groupInverse], ["oval", groupOval], ["swing_height", swingHeight],
	["bat_angle", groupBatAngle], ["forgive", groupForgive],
	["chosen", groupChosen], ["helpers", groupHelpers],
	["geometric_forgiveness", groupGeometricForgiveness],
];
const CONTACT_SKIPPED = ["edge (float32 aims)", "tilt_mirror (needs Ball.fly)"];

// ---- run ----

let totalRows = 0;
let totalPassed = 0;
let anyFail = false;
for (const spec of SPECS) {
	const r = checkSpec(spec);
	totalRows += r.rows;
	totalPassed += r.passed;
	console.log(`${spec.name}: rows ${r.rows}, passed ${r.passed}, columns checked ${spec.outputs.length} `
		+ `(${r.checked} values), failures ${r.failures.length}`
		+ (spec.stepColumns ? `, one-step passes ${r.stepPasses} (${spec.stepColumns.join(",")})` : ""));
	console.log(`    worst abs ${fmtWorst(r.worstAbs)}`);
	console.log(`    worst rel ${fmtWorst(r.worstRel)}`);
	for (const f of r.failures) {
		console.log(`    FAIL ${f}`);
	}
	if (r.failures.length > 0 || r.checked === 0) {
		anyFail = true;
	}
}
console.log(`tolerance: |js - csv| <= max(${REL_TOL} * |csv|, ${ABS_TOL}); flight hang_s may also differ by one `
	+ `Flight.STEP (${Flight.STEP.toFixed(6)} s)`);

let contactCases = 0;
let contactFails = 0;
for (const [name, fn] of CONTACT_GROUPS) {
	const cases = fn();
	const fails = cases.filter((c) => !c[1]);
	contactCases += cases.length;
	contactFails += fails.length;
	console.log(`contact ${name}: ${cases.length - fails.length}/${cases.length} passed`);
	for (const [label, pass, detail] of cases) {
		if (!pass || /^O(?:6|1[5-9]|20)\b/.test(label) || /^Geometric (?:timing window|reach)/.test(label)) {
			console.log(`    ${pass ? "PASS" : "FAIL"} ${label}: ${detail}`);
		}
	}
	if (cases.length === 0) {
		contactFails += 1;
		console.log(`    FAIL group ${name} produced no cases`);
	}
}
console.log(`contact skipped: ${CONTACT_SKIPPED.join(", ")}`);
console.log(`CONTACT: ${contactCases - contactFails}/${contactCases} passed`);
if (contactFails > 0) {
	anyFail = true;
}

if (anyFail || totalRows === 0) {
	console.log(`PHYSICS: FAIL ${totalPassed}/${totalRows} rows, contact ${contactCases - contactFails}/${contactCases}`);
	process.exit(1);
}
console.log(`PHYSICS: PASS ${totalPassed}/${totalRows}`);
