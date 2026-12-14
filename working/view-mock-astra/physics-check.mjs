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
// CONTACT: groups ported from TL's tests/batting/contact_cases.gd, with its own sheet numbers and tolerances.

import { readFileSync } from "node:fs";
import vm from "node:vm";

const HERE = new URL(".", import.meta.url);
const BASELINE_DIR = "E:/dev/tin-league/tests/physics/baseline/";
const REL_TOL = 1e-3;
const ABS_TOL = 2e-3;
// The CSV's inputs are lin() values written to 4 decimals (csv.gd:17); a generated input matches within half a unit.
const INPUT_TOL = 5e-5;

// The one place the port's source is read: the page's own classic script block `<script id="tl-physics">` in index.html, so the checks test the code the
// page runs.
function loadPhysicsSource() {
	const page = readFileSync(new URL("index.html", HERE), "utf8");
	const found = page.match(/<script id="tl-physics">\n([\s\S]*?)\n<\/script>/);
	if (!found) {
		throw new Error('index.html has no <script id="tl-physics"> block');
	}
	return found[1];
}

function loadTL() {
	const context = vm.createContext({ console });
	vm.runInContext(loadPhysicsSource(), context, { filename: "tl-physics.js" });
	if (!context.TL) {
		throw new Error("tl-physics.js did not set globalThis.TL");
	}
	return context.TL;
}

const TL = loadTL();
const { Vec2, Vec3, Units: U, Field, Arsenal, PitchPath, Spin, Bat, Swing, Contact, Launch, Flight } = TL;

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

const SHEET_DISC_IN = { normal: 4.5, power: 3.2 };
const SHEET_SWING_S = { normal: 0.200, power: 0.230 };
const SHEET_BAT_MPH = { normal: 70.0, power: 74.0 };
const SHEET_ATTACK_DEG = { normal: 9.0, power: 13.0 };
const SHEET_DISC_SCALE_MIN = 0.85;
const SHEET_DISC_SCALE_SPAN = 0.30;
const SHEET_POWER_MPH_MIN = -4.0;
const SHEET_POWER_MPH_SPAN = 8.0;
const SHEET_RATING_MAX = 99.0;
const SHEET_BARREL_M = 0.10;
const SHEET_FOUL_TIP = 0.95;
const SHEET_FOUL_BACK = 0.75;
const FOUL_MARGIN = 0.005;
const FOUR_SEAM_MPH = 94.0;
const CHANGEUP_MPH = 85.0;
const CURVEBALL_MPH = 79.0;
// Statcast bat tracking: max exit ~ 1.23 bat + 0.23 pitch; a perfect swing within 1.5 mph (contact_cases.gd:46-50).
const MAX_EV_BAT = 1.23;
const MAX_EV_PITCH = 0.23;
const MAX_EV_TOL = 1.5;
const EXIT_TOL = 0.001; // mph
const LAUNCH_TOL = 0.0001; // deg
const PLANE_TOL = 1e-9; // m
const INVERSE_TOL = 1e-9;
const GROUND_BALL_DEG = 10.0;

const NORMAL = "normal";
const POWER = "power";
const RIGHT = "R";
const LEFT = "L";

// A test batter, every rating 50 (contact_cases.gd:82-84).
function batter(bats) {
	return { name: "Test Batter", bats, contact: 50, power: 50, eye: 50 };
}

// tests/pitching/pitch_cases.gd:57-58: the middle of the zone, on the front plane.
function middle() {
	return new Vec2(0.0, (Field.ZONE_BOTTOM + Field.ZONE_TOP) / 2.0);
}

function pitch(kind, mph, target) {
	return PitchPath.make(RIGHT, PitchPath.kind_row(kind), mph, 1.0, target);
}

function sheetReach(type, b) {
	const scale = SHEET_DISC_SCALE_MIN + SHEET_DISC_SCALE_SPAN * b.contact / SHEET_RATING_MAX;
	return SHEET_DISC_IN[type] / U.M_TO_IN * scale + Bat.BALL_R;
}

function sheetBatMph(type, b) {
	return SHEET_BAT_MPH[type] + SHEET_POWER_MPH_MIN + SHEET_POWER_MPH_SPAN * b.power / SHEET_RATING_MAX;
}

function plate(p) {
	const t = p.time_at_z(Field.FRONT_Z);
	return { t, p: p.position_at(t), v: p.velocity_at(t) };
}

// The swing that meets `p` with timing `dt` and offset `u` (in sheet reaches); the meeting point is the sheet's
// formula typed here (contact_cases.gd:109-119).
function swingAt(p, type, b, dt, u) {
	const at = plate(p);
	const c = at.p;
	const v = at.v;
	const a = SHEET_ATTACK_DEG[type] * Math.PI / 180.0;
	const meet = new Vec2(c.x + dt * v.x, c.y + dt * (v.y + Math.tan(a) * v.z));
	const aim = meet.sub(u.mul(sheetReach(type, b)));
	return { type, click_t: at.t + dt - SHEET_SWING_S[type], aim };
}

function resolveAt(p, type, b, dt, u) {
	return Contact.resolve(p, swingAt(p, type, b, dt, u), b);
}

function modelExitMph(type, b, p, along_m) {
	const bat = new Bat();
	const z_ss = bat.sweet_spot() * bat.length;
	const w = U.ms(sheetBatMph(type, b)) / z_ss;
	return U.mph(bat.exit_speed(z_ss + along_m, w, p.plate_speed()));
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
			const headOn = modelExitMph(type, b, p, 0.0);
			out.push([`perfect exit = bat model head-on (${where})`,
				r.kind === "in_play" && Math.abs(r.exit_mph - headOn) <= EXIT_TOL, `${r.kind} ${r.exit_mph} vs ${headOn}`]);
			const relation = MAX_EV_BAT * sheetBatMph(type, b) + MAX_EV_PITCH * pitchMph;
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
		const toEnd = modelExitMph(NORMAL, b, p, SHEET_BARREL_M * 0.5);
		const toHandle = modelExitMph(NORMAL, b, p, -SHEET_BARREL_M * 0.5);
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
	const glancing = modelExitMph(NORMAL, b, p, 0.0) * Math.cos(Math.asin(0.4));
	out.push(["off_y +0.4 exits at cos(asin(0.4)) of head-on", Math.abs(under.exit_mph - glancing) <= EXIT_TOL,
		`${under.exit_mph} vs ${glancing}`]);
	out.push(["square contact does NOT lose cos(asin(0.4))", Math.abs(square.exit_mph - glancing) > EXIT_TOL,
		`${square.exit_mph} vs ${glancing}`]);
	return out;
}

// contact_cases.gd:256-278
function groupPlane() {
	const out = [];
	for (const [kind, mph] of [["four-seam", FOUR_SEAM_MPH], ["curveball", CURVEBALL_MPH]]) {
		const p = pitch(kind, mph, middle());
		const at = plate(p);
		const c = at.p;
		const aim = new Vec2(c.x, c.y);
		const matched = -p.descent_deg();
		let worstMatched = 0.0;
		let leastLevel = Infinity;
		for (const dt of [-0.060, -0.030, 0.030, 0.060]) {
			const d0 = Contact.meet_offset(c, at.v, aim, 0.0, matched).y;
			worstMatched = Math.max(worstMatched, Math.abs(Contact.meet_offset(c, at.v, aim, dt, matched).y - d0));
			const l0 = Contact.meet_offset(c, at.v, aim, 0.0, 0.0).y;
			leastLevel = Math.min(leastLevel, Math.abs(Contact.meet_offset(c, at.v, aim, dt, 0.0).y - l0));
		}
		out.push([`match the plane keeps d_y within 1e-9 m (${kind})`, worstMatched <= PLANE_TOL, `${worstMatched}`]);
		out.push([`a level swing does NOT (${kind})`, leastLevel > PLANE_TOL, `${leastLevel}`]);
	}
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
	const mishitWant = modelExitMph(POWER, b, p, 0.0) * Math.cos(Math.asin(0.9));
	const squareWant = modelExitMph(NORMAL, b, p, 0.0);
	out.push(["power: a mishit (u.y 0.9) is NOT faster than a squared-up normal",
		Math.abs(mishit.exit_mph - mishitWant) <= EXIT_TOL && Math.abs(normal.exit_mph - squareWant) <= EXIT_TOL
		&& mishit.exit_mph < normal.exit_mph, `${mishit.exit_mph} vs ${normal.exit_mph}`]);
	const error = (sheetReach(POWER, b) + sheetReach(NORMAL, b)) / 2.0;
	const aimOff = (type) => swingAt(p, type, b, 0.0, new Vec2(error / sheetReach(type, b), 0.0));
	const withNormal = Contact.resolve(p, aimOff(NORMAL), b);
	const withPower = Contact.resolve(p, aimOff(POWER), b);
	out.push(["power: the mid-reach aim error misses with the power swing", !withPower.contact, withPower.kind]);
	out.push(["power: ... and does NOT miss with the normal swing", withNormal.contact, withNormal.kind]);
	return out;
}

// contact_cases.gd:316-332
function groupTiming() {
	const out = [];
	const p = pitch("four-seam", FOUR_SEAM_MPH, middle());
	const b = batter(RIGHT);
	for (const type of [NORMAL, POWER]) {
		for (const sign of [-1.0, 1.0]) {
			const which = `${sign < 0.0 ? "early" : "late"}, ${type}`;
			const inside = resolveAt(p, type, b, sign * 0.059, Vec2.ZERO);
			const outside = resolveAt(p, type, b, sign * 0.061, Vec2.ZERO);
			out.push([`timing: 59 ms ${which} contacts`, inside.contact, `${inside.kind}, dt ${inside.dt_ms} ms`]);
			out.push([`timing: 61 ms ${which} does NOT contact`, !outside.contact && outside.kind === "swinging_strike",
				`${outside.kind}, dt ${outside.dt_ms} ms`]);
		}
	}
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

// Ported: every group of contact_cases.gd `all()` (:66-79) but `edge` (its "exactly R" is the nearest FLOAT32 aim,
// tests/f32.gd - a float32 property this double port does not have) and `tilt_mirror` (flies with `Ball.fly`, the
// ground game, not ported).
const CONTACT_GROUPS = [
	["perfect", groupPerfect], ["barrel", groupBarrel], ["spray", groupSpray], ["offset_y", groupOffsetY],
	["plane", groupPlane], ["power", groupPower], ["timing", groupTiming], ["foul_bands", groupFoulBands],
	["inverse", groupInverse],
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
	for (const f of fails) {
		console.log(`    FAIL ${f[0]}: ${f[2]}`);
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
