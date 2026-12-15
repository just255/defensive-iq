// Pitcher measurement (SHEET.md, owner bb-1501 option A): Tin League's rated computer pitcher - his two meter clicks
// and the meter law's landing - run in the Count's at-bats, in place of the Count's retired random miss
// (`TL.PitchMiss.offset`). A MEASUREMENT ONLY: nothing in the Count's page changes.
//
// Source: Tin League, E:/dev/baseball-game-tin at commit 148e8f15 (branch tin-look), read with `git show`; every port
// below cites its file:line there. 64-bit doubles throughout (Tin's `_semi_axes_in` is 64-bit too; its `Vector2`
// landing is float32, so a parity row on a landing is judged to 1e-6, as Tin's own L6 is).
//
// Usage: node tin-pitcher-measure.mjs [parity|all] [N]
//   parity  run only the parity rows (Tin's tests/exhibition/meter_law_cases.gd and control_2b_cases.gd U1/U2)
//   all     parity, then the measurements (the default), N at-bats per cell (default 5000)
// Exits 1 if any parity row fails (and then measures nothing).

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { loadTL, pageLevels, pageNumber, checker, DEFAULT_PAGE } from "file:///E:/dev/defensive-iq/working/view-mock-astra/tl-blocks.mjs";

const TL = loadTL(["tl-physics", "tl-play", "tl-pitching"]);
const { clampf, deg_to_rad } = TL.Builtins;
const TAU = 2.0 * Math.PI;

// ---- Tin's source ----
const TIN_REPO = "E:/dev/baseball-game-tin";
const TIN_COMMIT = "148e8f15";

// A file of Tin's at TIN_COMMIT, read-only (`git show`; the work tree is never touched).
function tinFile(path) {
	return execFileSync("git", ["-C", TIN_REPO, "show", `${TIN_COMMIT}:${path}`], { encoding: "utf8" });
}

// ---- The Count's seeded uniform: index.html:6518-6529 `seededRandom`, copied (tl-blocks exports none) ----
function seededRandom(key) {
	let state = 2166136261;
	for (const character of key) {
		state = Math.imul(state ^ character.charCodeAt(0), 16777619);
	}
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let value = Math.imul(state ^ (state >>> 15), state | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
}

// ================================ Tin ports ================================

// ---- scripts/game/pitch_spot.gd ----
const PitchSpot = {
	RATING_MIN: 1, // pitch_spot.gd:18
	RATING_MAX: 99, // pitch_spot.gd:19
	DEFAULT_RATING: 50, // pitch_spot.gd:20
	PERCENT: 100.0, // pitch_spot.gd:22
};

// ---- scripts/game/pitcher_ratings.gd: the reach-back tendency of a pitcher with none rated ----
const REACH_BACK_UNRATED = 0.5; // pitcher_ratings.gd:33 (pitcher.gd:58, a bare Pitcher's default)

// ---- scripts/game/pitch_miss.gd: the slot's tilt (the axes' ratio and `turned` are the Count's own port) ----
const PitchMiss = {
	SLOT_TILTS: [[0.0, 28.0], [20.0, 49.0], [40.0, 62.0], [55.0, 74.0]], // pitch_miss.gd:33
	NO_SLOT: -1.0, // pitch_miss.gd:38
	// pitch_miss.gd:58-65.
	tilt_deg(slot_deg) {
		if (slot_deg === PitchMiss.NO_SLOT) {
			return TL.PitchMiss.POOLED_TILT_DEG;
		}
		let tilt = PitchMiss.SLOT_TILTS[0][1];
		for (const row of PitchMiss.SLOT_TILTS) {
			if (slot_deg >= row[0]) {
				tilt = row[1];
			}
		}
		return tilt;
	},
};

// ---- scripts/game/stamina.gd ----
const Stamina = {
	MISS_AT_EMPTY: 0.15, // stamina.gd:18
	// stamina.gd:64-65.
	miss_scale(f) {
		return 1.0 + Stamina.MISS_AT_EMPTY * f;
	},
};

// ---- scripts/core/bisect.gd:12-19 ----
const Bisect = {
	solve(above, lo, hi, steps) {
		for (let i = 0; i < steps; i++) {
			const m = (lo + hi) / 2.0;
			if (above(m)) {
				lo = m;
			} else {
				hi = m;
			}
		}
		return (lo + hi) / 2.0;
	},
};

// ---- scripts/game/meter_law.gd ----
const MeterLaw = {
	TRACK_PX: 560.0, // meter_law.gd:40
	MAX_AT: 0.8, // :42
	EFFORT_MAX: 1.0, // :44
	BAND_CENTER: 0.1, // :50
	RETURN_SECONDS: 1.35, // :54
	EFFORT_FLOOR: 0.3, // :56
	BAND_MIN_PX: 30.0, // :61
	BAND_SPAN_PX: 60.0, // :62
	BAND_CAP_PX: 104.0, // :67
	SHRINK: 0.4, // :69
	RED_DEPTH: 4.0, // :72
	RED_CAP: 1.5, // :73
	EASE_SPAN: 0.5, // :77
	GLIDE_JITTER: 0.6, // :82
	RADIUS_SPLIT: 50.0, // :87
	RADIUS_HIGH_IN: 7.0, // :88
	RADIUS_LOW_IN: 12.0, // :89
	RADIUS_DROP_IN: 5.0, // :90
	LATE_IN_PER_PX: 0.12, // :93
	MAX_DRAWS: 40, // :95
	DRIFT_CLAMP_RAD: 1.57, // :97

	// :102-145, `Dials`' defaults (the computer's throw reads every dial but break_scale and the reach-back's mph/cost).
	dials() {
		return {
			curve: 2.0, drift_deg: 35.0, power_drift: 0.0, band_full: 0.6, band_eased: 1.2, red_speed: 0.6,
			exhausted_f: 0.8, red_end: MeterLaw.EFFORT_FLOOR, spread: 0.4, glide_px: 40.0, pressure_ramp: 0.30,
			li_calm: 1.0, li_peak: 3.0, composure_share: 0.6, band_min_s: 0.0167,
		};
	},

	// :150-172, `Arm`: rating, f, tilt_deg; li 1.0, pressure 1.0, composure NaN until `pressed`.
	arm(rating, tiredness, tilt) {
		return { rating, f: tiredness, tilt_deg: tilt, li: 1.0, pressure: 1.0, composure: NaN };
	},
	// :168-172, `Arm.pressed`.
	pressed(arm, at_li, by_composure, d) {
		arm.li = at_li;
		arm.composure = by_composure;
		arm.pressure = MeterLaw.pressure(at_li, by_composure, d);
		return arm;
	},

	// :205-208.
	red_edge(f, d) {
		if (f <= d.exhausted_f) {
			return MeterLaw.EFFORT_END - MeterLaw.OVER_SPAN * f / d.exhausted_f;
		}
		return MeterLaw.EFFORT_MAX - (MeterLaw.EFFORT_MAX - d.red_end) * Math.min(1.0, MeterLaw.exhausted_share(f, d));
	},
	// :213-214.
	exhausted_share(f, d) {
		return (f - d.exhausted_f) / (1.0 - d.exhausted_f);
	},
	// :219-220.
	red(e, f, d) {
		return clampf((e - MeterLaw.red_edge(f, d)) * MeterLaw.RED_DEPTH, 0.0, MeterLaw.RED_CAP);
	},
	// :225-226.
	unsteady(control) {
		return 1.0 - control / PitchSpot.PERCENT;
	},
	// :231-232.
	band_px(control) {
		return MeterLaw.BAND_MIN_PX + MeterLaw.BAND_SPAN_PX * (control - MeterLaw.CONTROL_MIN) / MeterLaw.CONTROL_SPAN;
	},
	// :237-242.
	band_mult(e, arm, d) {
		let eased = d.band_full;
		if (e <= MeterLaw.EFFORT_MAX) {
			eased = d.band_full + (d.band_eased - d.band_full) * Math.min(1.0, (MeterLaw.EFFORT_MAX - e) / MeterLaw.EASE_SPAN);
		}
		const narrowed = 1.0 - MeterLaw.SHRINK * Math.min(1.0, MeterLaw.red(e, arm.f, d)) * MeterLaw.unsteady(arm.rating);
		return Math.min(MeterLaw.BAND_CAP_PX / MeterLaw.band_px(arm.rating), eased * narrowed);
	},
	// :246-247.
	half_band(e, arm, d) {
		return MeterLaw.band_px(arm.rating) * MeterLaw.band_mult(e, arm, d) / 2.0 / MeterLaw.TRACK_PX;
	},
	// :252-253.
	in_band(off, e, arm, d) {
		return Math.abs(off) <= MeterLaw.half_band(e, arm, d);
	},
	// :257-258.
	marker_mult(e, f, d) {
		return 1.0 + d.red_speed * MeterLaw.red(e, f, d);
	},
	// :265-267.
	pressure(li, composure, d) {
		const p = 1.0 + d.pressure_ramp * clampf((li - d.li_calm) / (d.li_peak - d.li_calm), 0.0, 1.0);
		return Math.max(1.0, 1.0 + (p - 1.0) * (1.0 - d.composure_share * composure / PitchSpot.RATING_MAX));
	},
	// :273-275.
	speed_mult(e, arm, d) {
		const mult = MeterLaw.marker_mult(e, arm.f, d) * arm.pressure;
		return mult * Math.min(1.0, MeterLaw.band_s(e, arm, d, mult) / d.band_min_s);
	},
	// :279-280.
	band_s(e, arm, d, mult) {
		return 2.0 * MeterLaw.half_band(e, arm, d) * MeterLaw.RETURN_SECONDS / mult;
	},
	// :284-285.
	marker_speed(e, arm, d) {
		return MeterLaw.speed_mult(e, arm, d) / MeterLaw.RETURN_SECONDS;
	},
	// :295-296.
	start_at(e) {
		return e * MeterLaw.MAX_AT;
	},
	// :300-301.
	room(e) {
		return MeterLaw.start_at(e) - MeterLaw.BAND_CENTER;
	},
	// :327-331. Draws ONE uniform, and only when exhausted.
	glide(arm, d, uniform) {
		if (arm.f < d.exhausted_f) {
			return 0.0;
		}
		return (d.glide_px / MeterLaw.TRACK_PX * MeterLaw.exhausted_share(arm.f, d) * MeterLaw.unsteady(arm.rating)
			* (1.0 + uniform() * MeterLaw.GLIDE_JITTER));
	},
	// :336-337.
	released_offset(click_off, e, arm, d, uniform) {
		return Math.min(click_off + MeterLaw.glide(arm, d, uniform), MeterLaw.room(e));
	},
	// :350-354, [long, short] in 64-bit floats.
	_semi_axes_in(control) {
		let r = MeterLaw.RADIUS_LOW_IN - MeterLaw.RADIUS_DROP_IN * (control - MeterLaw.CONTROL_MIN) / MeterLaw.RADIUS_SPAN;
		if (control >= MeterLaw.RADIUS_SPLIT) {
			r = MeterLaw.RADIUS_HIGH_IN - MeterLaw.RADIUS_DROP_IN * (control - MeterLaw.RADIUS_SPLIT) / MeterLaw.RADIUS_SPAN;
		}
		return [r / Math.sqrt(TL.PitchMiss.AXIS_RATIO), r * Math.sqrt(TL.PitchMiss.AXIS_RATIO)];
	},
	// :358-365, Box-Muller; a uniform of exactly 0 is drawn again.
	gauss(uniform) {
		let u = 0.0;
		let v = 0.0;
		while (u === 0.0) {
			u = uniform();
		}
		while (v === 0.0) {
			v = uniform();
		}
		return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v);
	},
	// :373-402, inches [x across, y up] from the spot.
	landing_in(off, e, arm, d, uniform) {
		const half = MeterLaw.half_band(e, arm, d);
		const [a, b] = MeterLaw._semi_axes_in(arm.rating);
		const g = off < 0.0 ? 1.0 : -1.0;
		let u;
		let v;
		if (MeterLaw.in_band(off, e, arm, d)) {
			const t = Math.pow(Math.abs(off) / half, d.curve);
			const power = 1.0 + d.power_drift * Math.min(e, MeterLaw.EFFORT_END) / MeterLaw.EFFORT_END;
			const ph = clampf(MeterLaw.gauss(uniform) * deg_to_rad(d.drift_deg) * power, -MeterLaw.DRIFT_CLAMP_RAD,
				MeterLaw.DRIFT_CLAMP_RAD);
			u = g * t * a * Math.cos(ph);
			v = t * b * Math.sin(ph);
		} else {
			const dist = (a + (Math.abs(off) - half) * MeterLaw.TRACK_PX * MeterLaw.LATE_IN_PER_PX) * Stamina.miss_scale(arm.f);
			let n = 0;
			while (true) {
				u = g * dist + MeterLaw.gauss(uniform) * a * d.spread;
				v = MeterLaw.gauss(uniform) * b * d.spread;
				n += 1;
				if (MeterLaw._oval_reach(u, v, a, b) >= 1.0 || n >= MeterLaw.MAX_DRAWS) {
					break;
				}
			}
			const reach = MeterLaw._oval_reach(u, v, a, b);
			if (reach < 1.0) {
				// meter_law.gd:398 `Pitch.BALL_R` (pitch.gd:121, 0.037 m): the Count's port holds it as `Bat.BALL_R`.
				const out = 1.0 / Math.sqrt(reach) + TL.Bat.BALL_R * TL.Units.M_TO_IN / Math.sqrt(u * u + v * v);
				u *= out;
				v *= out;
			}
		}
		return TL.PitchMiss.turned(u, v, arm.tilt_deg);
	},
	// :407-408: the glide's uniform first, then the landing's.
	landing_from_click(click_off, e, arm, d, uniform) {
		return MeterLaw.landing_in(MeterLaw.released_offset(click_off, e, arm, d, uniform), e, arm, d, uniform);
	},
	// :412-413.
	_oval_reach(u, v, a, b) {
		return (u / a) * (u / a) + (v / b) * (v / b);
	},
	// :431-432.
	accuracy_at(e, arm, d, dt) {
		return MeterLaw.start_at(e) - MeterLaw.marker_speed(e, arm, d) * dt;
	},
	// :437-438.
	auto_release_s(e, arm, d) {
		return 2.0 * MeterLaw.room(e) / MeterLaw.marker_speed(e, arm, d);
	},
	// :443-444.
	click_offset(e, arm, d, dt) {
		return MeterLaw.BAND_CENTER - MeterLaw.accuracy_at(e, arm, d, dt);
	},
};
MeterLaw.EFFORT_END = MeterLaw.EFFORT_MAX / MeterLaw.MAX_AT; // :46
MeterLaw.OVER_SPAN = MeterLaw.EFFORT_END - MeterLaw.EFFORT_MAX; // :48
MeterLaw.CONTROL_MIN = PitchSpot.RATING_MIN; // :64
MeterLaw.CONTROL_SPAN = PitchSpot.RATING_MAX - PitchSpot.RATING_MIN; // :65
MeterLaw.RADIUS_SPAN = MeterLaw.RADIUS_SPLIT - MeterLaw.CONTROL_MIN; // :91

// ---- scripts/game/computer_meter.gd ----
const ComputerMeter = {
	AIM_EFFORT: 0.95, // computer_meter.gd:17
	VEL_SD_MIN: 0.01, // :20
	VEL_SD_SPAN: 0.05, // :21
	CLAMP_LO: 0.005, // :24
	CLAMP_HI: 0.995, // :25
	REF_CONTROL: 50.0, // :28
	SIG_LO_PX: 0.1, // :30
	SIG_HI_PX: 5000.0, // :31
	SIG_STEPS: 60, // :32
	ERF_P: 0.3275911, // :34
	ERF_A: [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429], // :35

	// :40-47.
	erf(x) {
		const s = Math.sign(x);
		const ax = Math.abs(x);
		const t = 1.0 / (1.0 + ComputerMeter.ERF_P * ax);
		let poly = ComputerMeter.ERF_A[ComputerMeter.ERF_A.length - 1];
		for (let k = ComputerMeter.ERF_A.length - 2; k > -1; k--) {
			poly = poly * t + ComputerMeter.ERF_A[k];
		}
		return s * (1.0 - poly * t * Math.exp(-ax * ax));
	},
	// :51-52.
	composure_fraction(composure) {
		return composure / PitchSpot.PERCENT;
	},
	// :57-58.
	vel_sd(composure) {
		return ComputerMeter.VEL_SD_MIN + ComputerMeter.VEL_SD_SPAN * (1.0 - ComputerMeter.composure_fraction(composure));
	},
	// :63-64.
	ref_half_px(d) {
		return MeterLaw.half_band(ComputerMeter.AIM_EFFORT, MeterLaw.arm(ComputerMeter.REF_CONTROL, 0.0, 0.0), d)
			* MeterLaw.TRACK_PX;
	},
	// :71-76.
	sigma_s(composure, d) {
		const p = clampf(ComputerMeter.composure_fraction(composure), ComputerMeter.CLAMP_LO, ComputerMeter.CLAMP_HI);
		const half = ComputerMeter.ref_half_px(d);
		const sig_px = Bisect.solve((m) => ComputerMeter.erf(half / (m * Math.sqrt(2.0))) > p,
			ComputerMeter.SIG_LO_PX, ComputerMeter.SIG_HI_PX, ComputerMeter.SIG_STEPS);
		return sig_px * MeterLaw.RETURN_SECONDS / MeterLaw.TRACK_PX;
	},
	// :85-93. Four uniforms (two gauss): the velocity click's, then the accuracy click's.
	clicks(target_e, ceiling, arm, composure, d, uniform) {
		const effort = clampf(target_e + ComputerMeter.vel_sd(composure) * MeterLaw.gauss(uniform), MeterLaw.EFFORT_FLOOR,
			Math.min(ceiling, MeterLaw.EFFORT_END));
		const v = MeterLaw.marker_speed(effort, arm, d);
		const dt = clampf(MeterLaw.room(effort) / v + ComputerMeter.sigma_s(composure, d) * MeterLaw.gauss(uniform), 0.0,
			MeterLaw.auto_release_s(effort, arm, d));
		const offset = MeterLaw.click_offset(effort, arm, d, dt);
		return { effort, offset, great: MeterLaw.in_band(offset, effort, arm, d) };
	},
};

// ---- scripts/game/reach_back.gd ----
const ReachBack = {
	REACH_EFFORT: 1.10, // reach_back.gd:23
	BACK_OFF: 0.02, // :25
	BIG_SPOT_PUSH: 0.25, // :27
	PUSH_CAP: 0.95, // :29
	BIG_SPOT_STRIKES: 2, // :31
	BIG_SPOT_RUNNERS: 2, // :32
	FRESH: "fresh", // :36
	BACKING_OFF: "back off", // :37
	PUSHING: "push", // :38
	REACHING: "reach", // :39
	// :51-52, given the runners on as a count: Tin counts the non-null entries of `Rules.bases`, the Count encodes an
	// empty base as -1 (`TL.Regulation.EMPTY_BASES`).
	big_spot(strikes, runners_on) {
		return strikes >= ReachBack.BIG_SPOT_STRIKES || runners_on >= ReachBack.BIG_SPOT_RUNNERS;
	},
	// :58-59.
	tired(f, d) {
		return ReachBack.backed_off(f, d) <= ComputerMeter.AIM_EFFORT;
	},
	// :63-64.
	backed_off(f, d) {
		return MeterLaw.red_edge(f, d) - ReachBack.BACK_OFF;
	},
	// :73-81.
	choose(tendency, f, big, u_reach, u_push, d) {
		if (big && u_reach < tendency) {
			return { target: ReachBack.REACH_EFFORT, case: ReachBack.REACHING };
		}
		if (ReachBack.tired(f, d)) {
			if (u_push < Math.min(tendency + (big ? ReachBack.BIG_SPOT_PUSH : 0.0), ReachBack.PUSH_CAP)) {
				return { target: ComputerMeter.AIM_EFFORT, case: ReachBack.PUSHING };
			}
			return { target: ReachBack.backed_off(f, d), case: ReachBack.BACKING_OFF };
		}
		return { target: ComputerMeter.AIM_EFFORT, case: ReachBack.FRESH };
	},
	// :87-93.
	ceiling(kase, f, d) {
		switch (kase) {
			case ReachBack.FRESH:
				return Math.min(MeterLaw.EFFORT_MAX, MeterLaw.red_edge(f, d));
			case ReachBack.BACKING_OFF:
				return MeterLaw.red_edge(f, d);
		}
		return MeterLaw.EFFORT_END;
	},
};

// ---- scripts/exhibition/session.gd: the computer's throw ----
// One pitch's landing, inches [x, y] from the aim spot, for a pitcher of `card` ({rating_of(kind), composure,
// slot_deg, reach_back}) throwing `kind` at LI `li` with `strikes` strikes and `runners_on` runners, fresh (f 0).
// session.gd:454-456 `meter_arm_for` (the Arm: rating on the kind, tiredness, tilt from the slot, pressed at the LI and
// his composure); :472-478 `velocity_choice` (u_reach, u_push ALWAYS drawn first, then `ReachBack.choose`); :462-466
// `computer_clicks` (`ComputerMeter.clicks` under `ReachBack.ceiling` of the case, :583); :585 the landing
// (`MeterLaw.landing_from_click` on the same stream). Tin draws the aim from `pitcher_rng` and these from
// `cpu_meter_rng`; here both come from the Count's one stream per pitch, choose's draws first (SHEET.md).
const FRESH_F = 0.0;
function computerLanding(card, kind, li, strikes, runners_on, d, uniform) {
	const arm = MeterLaw.pressed(MeterLaw.arm(card.rating_of(kind), FRESH_F, PitchMiss.tilt_deg(card.slot_deg)), li,
		card.composure, d);
	const u_reach = uniform();
	const u_push = uniform();
	const big = ReachBack.big_spot(strikes, runners_on);
	const v = ReachBack.choose(card.reach_back, arm.f, big, u_reach, u_push, d);
	const c = ComputerMeter.clicks(v.target, ReachBack.ceiling(v.case, arm.f, d), arm, card.composure, d, uniform);
	return MeterLaw.landing_from_click(c.offset, c.effort, arm, d, uniform);
}

// ================================ Parity ================================
// Tin's own rows on the functions ported above, their inputs and expected values read from the test files and typed
// here as literals (never from the port). Rows or parts on functions NOT ported (cost, mph, effort_at, PitchMeter) are
// listed as skipped.

const TOL = 1e-12; // meter_law_cases.gd:17
// A row's result when it touches no ported function: printed as [SKIP], counted as neither pass nor fail.
const SKIP = null;

function near(a, b, tol = TOL) {
	return Math.abs(a - b) <= tol;
}

// meter_law_cases.gd:40-43: a stream that always returns `x`, counting its draws in drawn[0].
function steadyUniform(x, drawn = [0]) {
	return () => {
		drawn[0] += 1;
		return x;
	};
}

function parityRows() {
	const rows = [];
	const add = (id, ok, detail) => rows.push([id, ok, detail]);
	const D = () => MeterLaw.dials();

	// 2a-L1 (meter_law_cases.gd:55-70).
	{
		const d = D();
		const fs = [0.0, 0.4, 0.5, 0.8, 0.9, 1.0, 1.5, 2.0];
		const want = [1.25, 1.125, 1.09375, 1.0, 0.65, 0.3, 0.3, 0.3];
		const edges = fs.map((f) => MeterLaw.red_edge(f, d));
		let ok = edges.every((x, i) => near(x, want[i]));
		const freshRed = Math.max(...[0.3, 0.8, 1.0, 1.2, 1.25].map((e) => MeterLaw.red(e, 0.0, d)));
		ok = ok && freshRed === 0.0;
		add("2a-L1", ok, `red edge ${edges} (want ${want}); deepest fresh red ${freshRed}`);
	}
	// 2a-L2 (:77-93).
	{
		const d = D();
		const mults = [MeterLaw.marker_mult(0.6, 0.9, d), MeterLaw.marker_mult(0.9, 0.9, d), MeterLaw.marker_mult(1.25, 0.9, d)];
		const wantMults = [1.0, 1.6, 1.9];
		const tired = MeterLaw.arm(50.0, 0.9, 0.0);
		const fresh = MeterLaw.arm(50.0, 0.0, 0.0);
		const bands = [MeterLaw.band_mult(0.6, tired, d), MeterLaw.band_mult(0.6, fresh, d), MeterLaw.band_mult(0.9, tired, d),
			MeterLaw.band_mult(0.9, fresh, d)];
		const wantBands = [1.08, 1.08, 0.576, 0.72];
		const ok = mults.every((x, i) => near(x, wantMults[i])) && bands.every((x, i) => near(x, wantBands[i]));
		add("2a-L2", ok, `marker x ${mults} (want ${wantMults}); band mult ${bands} (want ${wantBands})`);
	}
	// 2a-L3 (:99-111).
	{
		const d = D();
		const drawn = [0];
		const uniform = steadyUniform(0.5, drawn);
		const at21 = MeterLaw.glide(MeterLaw.arm(50.0, 0.79, 0.0), d, uniform);
		const drawn21 = drawn[0];
		const at19 = MeterLaw.glide(MeterLaw.arm(50.0, 0.81, 0.0), d, uniform);
		const empty = MeterLaw.glide(MeterLaw.arm(50.0, 1.0, 0.0), d, uniform);
		const past = MeterLaw.glide(MeterLaw.arm(50.0, 1.5, 0.0), d, uniform);
		const ok = at21 === 0.0 && drawn21 === 0 && near(at19, 1.3 / 560.0, 1e-9) && near(empty, 26.0 / 560.0)
			&& near(past, 91.0 / 560.0) && past > empty;
		add("2a-L3", ok, `glide px ${[at21, at19, empty, past].map((x) => (x * 560).toFixed(6))} (want 0/1.3/26/91), `
			+ `draws at 21% ${drawn21}`);
	}
	// 2a-L4 (:116-120): only `room` is ported; `effort_at(0.1)` is not (the computer clamps its own effort), so its
	// expected 0.3 is the input here.
	{
		const r = MeterLaw.room(0.3);
		add("2a-L4 (room part; effort_at not ported)", near(r, 0.14) && r > 0.0, `room at e 0.3 = ${r} (want 0.14)`);
	}
	// 2a-L5 (:126-134).
	{
		const d = D();
		const uniform = steadyUniform(0.5);
		const fresh = MeterLaw.arm(50.0, 0.0, 0.0);
		const never = MeterLaw.click_offset(1.0, fresh, d, MeterLaw.auto_release_s(1.0, fresh, d));
		const unclicked = MeterLaw.released_offset(never, 1.0, fresh, d, uniform);
		const glided = MeterLaw.released_offset(0.69, 1.0, MeterLaw.arm(1.0, 1.5, 0.0), d, uniform);
		add("2a-L5", near(unclicked, 0.7) && near(glided, 0.7), `un-clicked ${unclicked}, 0.69 + glide ${glided} (want 0.7)`);
	}
	// 2a-L6 (:144-165).
	{
		const gz = -Math.sqrt(2.0 * Math.log(2.0));
		const a = 7.0 / Math.sqrt(6.8 / 10.8);
		const b = 7.0 * Math.sqrt(6.8 / 10.8);
		const u = a + 0.5 * 0.12 + gz * a * 0.4;
		const v = gz * b * 0.4;
		const reach = (u / a) * (u / a) + (v / b) * (v / b);
		const t = 62.0 * Math.PI / 180.0;
		const k = 1.0 / Math.sqrt(reach);
		const ex = (-u * Math.cos(t) + v * Math.sin(t)) * k;
		const ey = (u * Math.sin(t) + v * Math.cos(t)) * k;
		const [px, py] = MeterLaw.landing_in(-18.5 / 560.0, 1.0, MeterLaw.arm(50.0, 0.0, 62.0), D(), steadyUniform(0.5));
		const cross = px * ey - py * ex;
		const len = Math.hypot(px, py);
		const gap = len - Math.hypot(ex, ey);
		const ok = reach < 1.0 && Math.abs(cross) / (len * Math.hypot(ex, ey)) < 1e-6 && Math.abs(gap - 0.037 * 39.37007874) < 1e-6;
		add("2a-L6", ok, `reach ${reach.toFixed(4)}, landing (${px.toFixed(6)}, ${py.toFixed(6)}), cross ${cross}, `
			+ `past the oval by ${gap.toFixed(7)} in (want 1.4566929)`);
	}
	add("2a-L7", SKIP, "cost and mph: not ported (the throw's landing does not read them)");
	add("2a-L8", SKIP, "PitchMeter (the player's meter on a clock): not ported");
	// 2a-L9 (:299-333): the defaults, and each ported dial moves its output (reach_mph, reach_cost, reach_stamina feed
	// mph/cost, not ported: their defaults are checked, their moves skipped).
	{
		const names = ["curve", "drift_deg", "power_drift", "band_full", "band_eased", "red_speed", "exhausted_f", "red_end",
			"spread", "glide_px", "reach_mph", "reach_cost", "reach_stamina", "pressure_ramp", "li_calm", "li_peak",
			"composure_share", "band_min_s"];
		const want = [2.0, 35.0, 0.0, 0.6, 1.2, 0.6, 0.8, 0.3, 0.4, 40.0, 2.0, 1.0, 1.0, 0.30, 1.0, 3.0, 0.6, 0.0167];
		const unported = new Set(["reach_mph", "reach_cost", "reach_stamina"]);
		const steps = { exhausted_f: -0.2 };
		const d0 = D();
		const got = names.map((n) => d0[n]);
		const outputs = (d) => {
			const arm = MeterLaw.arm(50.0, 1.0, 45.0);
			const inside = MeterLaw.landing_in(-0.01, 1.0, arm, d, steadyUniform(0.5));
			const past = MeterLaw.landing_in(0.09, 1.0, arm, d, steadyUniform(0.3));
			const pressure = MeterLaw.pressure(2.0, 50.0, d);
			return [inside, inside, inside, MeterLaw.band_mult(1.0, MeterLaw.arm(50.0, 0.0, 45.0), d),
				MeterLaw.band_mult(0.3, arm, d), MeterLaw.marker_mult(1.25, 1.0, d), MeterLaw.red_edge(0.9, d),
				MeterLaw.red_edge(1.0, d), past, MeterLaw.glide(arm, d, steadyUniform(0.5)), null, null, null,
				pressure, pressure, pressure, pressure, MeterLaw.speed_mult(1.25, arm, d)].map((x) => JSON.stringify(x));
		};
		const moved = [];
		names.forEach((name, i) => {
			if (unported.has(name)) {
				return;
			}
			const changed = D();
			changed[name] += steps[name] ?? 0.5;
			if (outputs(changed)[i] !== outputs(D())[i]) {
				moved.push(name);
			}
		});
		const portedCount = names.length - unported.size;
		const ok = names.every((n, i) => unported.has(n) || got[i] === want[i]) && moved.length === portedCount;
		add("2a-L9 (15 of 18 dials)", ok, `defaults ${got} (want ${want}); dials that move their output ${moved.length} of `
			+ `${portedCount} ported`);
	}
	// RC-R2 (:343-372): the red edge and glide parts (cost and the panel's sliders: not ported).
	{
		const d = D();
		const knee = D();
		knee.exhausted_f = 0.6;
		const edges = [MeterLaw.red_edge(0.9, knee), MeterLaw.red_edge(0.9, d), MeterLaw.red_edge(0.7, knee),
			MeterLaw.red_edge(0.7, d)];
		const edgesWant = [0.475, 0.65, 0.825, 1.03125];
		const arm = MeterLaw.arm(50.0, 0.7, 0.0);
		const glides = [MeterLaw.glide(arm, d, steadyUniform(0.5)), MeterLaw.glide(arm, knee, steadyUniform(0.5))];
		const lowEnd = D();
		lowEnd.red_end = 0.8;
		const endEdge = MeterLaw.red_edge(1.0, lowEnd);
		const ok = glides[0] === 0.0 && glides[1] > 0.0 && near(endEdge, 0.8) && edges.every((x, i) => near(x, edgesWant[i]));
		add("RC-R2 (edge, glide parts)", ok, `edges ${edges} (want ${edgesWant}); glides ${glides} (want 0, more); `
			+ `edge at f 1 red_end 0.8: ${endEdge}`);
	}
	add("RC-R4", SKIP, "cost by stamina rating: not ported");
	// RC-U1 (:401-411).
	{
		const d = D();
		const knee = D();
		knee.exhausted_f = 0.6;
		const got = [MeterLaw.exhausted_share(0.8, d), MeterLaw.exhausted_share(1.0, d), MeterLaw.exhausted_share(1.1, d),
			MeterLaw.exhausted_share(0.9, knee)];
		const want = [0.0, 1.0, 1.5, 0.75];
		add("RC-U1", got.every((x, i) => near(x, want[i])), `exhausted_share ${got} (want ${want})`);
	}
	add("RC-U2/U3/U5, ST-A6", SKIP, "reach_scale, cost, Pitcher.stamina: not ported");
	// RC-U6 (:461-469).
	{
		const d = D();
		const atKnee = [0];
		const before = [0];
		MeterLaw.glide(MeterLaw.arm(50.0, d.exhausted_f, 0.0), d, steadyUniform(0.5, atKnee));
		MeterLaw.glide(MeterLaw.arm(50.0, 0.79, 0.0), d, steadyUniform(0.5, before));
		add("RC-U6", atKnee[0] === 1 && before[0] === 0, `glide draws at the knee ${atKnee[0]} (want 1), at 0.79 ${before[0]} (want 0)`);
	}
	// control_2b_cases.gd U1 (:328-342; composures :92, dial sets :286-290): the reference half against the mock's
	// formula, and the spread's pin at each composure.
	{
		const second = D();
		second.band_full = 0.8;
		second.band_eased = 1.5;
		let ok = true;
		const notes = [];
		for (const d of [D(), second]) {
			const half = ComputerMeter.ref_half_px(d);
			const want = 30.0 * Math.min(104.0 / 60.0, d.band_full + (d.band_eased - d.band_full) * 0.1);
			ok = ok && Math.abs(half - want) <= 1e-12;
			notes.push(`half ${half} (mock ${want})`);
			for (const c of [0.2, 1.0, 20.0, 50.0, 80.0, 99.0, 99.9]) {
				const sig = ComputerMeter.sigma_s(c, d) * MeterLaw.TRACK_PX / MeterLaw.RETURN_SECONDS;
				const pin = ComputerMeter.erf(half / (sig * Math.sqrt(2.0)));
				ok = ok && Math.abs(pin - Math.min(0.995, Math.max(0.005, c / 100.0))) <= 1e-9;
			}
		}
		add("2b-U1", ok, notes.join("; ") + "; pins at 7 composures x 2 dial sets within 1e-9");
	}
	// control_2b_cases.gd U2 (:347-356): erf against A&S table 7.1.
	{
		const xs = [0.5, 1.0, 2.0];
		const want = [0.5204998778, 0.8427007929, 0.9953222650];
		const got = xs.map((x) => ComputerMeter.erf(x));
		const ok = ComputerMeter.erf(-1.0) === -ComputerMeter.erf(1.0) && got.every((x, i) => Math.abs(x - want[i]) <= 1.5e-7);
		add("2b-U2", ok, `erf ${got} (want ${want} within 1.5e-7)`);
	}
	// control_2b_cases.gd U4 (:377-394; U4_PRESSURE 1.3 :102, CLICK_DRAWS 4 :33, `_gauss_pair` :304-305): forced
	// gausses 0 and 0.7 at target 1.10, ceiling EFFORT_END, composure 50, control 50, f 0.9, pressure 1.3: the offset is
	// 0.7 * sigma_s * marker_mult(1.10, 0.9) * 1.3 / 1.35 to 1e-12, in four draws.
	{
		const d = D();
		const pair = (g) => [Math.exp(-g * g / 2.0), g >= 0.0 ? 1.0 : 0.5];
		const values = [...pair(0.0), ...pair(0.7)];
		const drawn = [];
		const arm = MeterLaw.arm(50.0, 0.9, 0.0);
		arm.pressure = 1.3;
		const c = ComputerMeter.clicks(1.10, MeterLaw.EFFORT_END, arm, 50.0, d, () => {
			drawn.push(values[drawn.length]);
			return drawn[drawn.length - 1];
		});
		const want = 0.7 * ComputerMeter.sigma_s(50.0, d) * MeterLaw.marker_mult(1.10, 0.9, d) * 1.3 / 1.35;
		const ok = c.effort === 1.10 && 1.10 > MeterLaw.red_edge(0.9, d) && Math.abs(c.offset - want) <= 1e-12
			&& drawn.length === 4;
		add("2b-U4", ok, `effort ${c.effort}, offset ${c.offset} (want ${want}), ${drawn.length} draws`);
	}
	return rows;
}

// ================================ The Count's at-bats ================================

// The Count's LEVELS rows (index.html:4863-4872): the zone from tl-blocks' `pageLevels` (its one reader), and the
// two fields it does not read, `curves` and `command`, from the same rows' first lines.
function countLevels() {
	const levels = pageLevels();
	const text = readFileSync(DEFAULT_PAGE, "utf8");
	for (const row of text.match(/^const LEVELS = \{\n([\s\S]*?)\n\};$/m)[1].matchAll(/^ {2}"?(\w+)"?:\s*\{(.*)$/gm)) {
		const curves = row[2].match(/\bcurves:\s*(true|false)/);
		const command = row[2].match(/\bcommand:\s*"(\w+)"/);
		if (!curves || !command || !levels[row[1]]) {
			throw new Error(`countLevels: LEVELS row ${row[1]} lacks curves or command`);
		}
		levels[row[1]].curves = curves[1] === "true";
		levels[row[1]].command = command[1];
	}
	return levels;
}

// The Count's pitch kinds (index.html:4880-4884 PITCH_TYPES' `kind`s), less the curveball where the level throws
// none (index.html:6532-6534 `pitchesOf`).
const COUNT_KINDS = ["four-seam", "changeup", "curveball"];
function kindsOf(level) {
	return COUNT_KINDS.filter((k) => level.curves || k !== "curveball");
}
// index.html:6537 `zoneOf`; PLATE_W is the page's ZONE_WIDTH_IN (index.html:4840) times its IN (index.html:4849-4850;
// that line declares FT and IN together, which `pageNumber` does not read, so IN is copied here).
const PAGE_IN = 0.0254;
const PLATE_W = pageNumber(DEFAULT_PAGE, "ZONE_WIDTH_IN") * PAGE_IN;
function zoneOf(level) {
	return { half_width: PLATE_W / 2, bottom: level.zone[0], top: level.zone[1] };
}
// index.html:6541-6546 `cellOf`, `pitchXY`.
const cellOf = ({ x, y }) => [x, (1 - y) / 2];
const pitchXY = ([ax, ay]) => ({ x: ax, y: 1 - 2 * ay });
// The Count's at-bats are bases-empty (makePitch passes TL.Regulation.EMPTY_BASES): no runners on for the big spot.
const RUNNERS_ON = 0;
// The Count's batter bats right (index.html:4890 BATTER, makePitch's `BATTER.bats === TL.Field.RIGHT`).
const BATS_RIGHT = true;

// N never-swing at-bats at `level`: each pitch as makePitch (index.html:6559-6573) builds it - its own seeded stream,
// `PitchingPlans.choose`'s draws first, then `landing(rng, plan, strikes)` (inches [x, y]) where makePitch had
// `PitchMiss.offset` - the location's round trip through the Count's pitch frame, and `inCallZone`. A strike if in
// zone, else a ball. Returns the tallies.
function atBats(level, n, landing) {
	const zone = zoneOf(level);
	const pitcher = TL.Pitcher.practice(kindsOf(level));
	const t = { pitches: 0, strikes: 0, within3: 0, within6: 0, missSum: 0, walks: 0, pa: n };
	let number = 0;
	for (let pa = 0; pa < n; pa++) {
		let balls = 0;
		let strikes = 0;
		const kinds = [];
		while (balls < TL.Count.BALLS_FOR_WALK && strikes < TL.Count.STRIKES_FOR_OUT) {
			number++;
			const rng = TL.PlayCount.Rng(seededRandom(`s|pitch|${number}`));
			const plan = TL.PitchingPlans.choose({ balls, strikes }, kinds, 0, zone, rng, pitcher, TL.Regulation.EMPTY_BASES,
				0, BATS_RIGHT);
			const miss = landing(rng, plan, strikes);
			const aimM = TL.Pitch.zone_point(plan.aim.x, plan.aim.y, zone);
			const at = pitchXY(TL.Pitch.zone_cell(aimM[0] + miss[0] / TL.Units.M_TO_IN, aimM[1] + miss[1] / TL.Units.M_TO_IN, zone));
			const strike = TL.Pitch.in_zone(new TL.Vec2(...TL.Pitch.zone_point(...cellOf(at), zone)), zone);
			const missIn = Math.hypot(miss[0], miss[1]);
			t.pitches++;
			t.missSum += missIn;
			if (missIn <= 3) t.within3++;
			if (missIn <= 6) t.within6++;
			kinds.push(plan.kind);
			if (strike) {
				t.strikes++;
				strikes++;
			} else {
				balls++;
			}
		}
		if (balls === TL.Count.BALLS_FOR_WALK) t.walks++;
	}
	return t;
}

// Tin's computer pitcher as the landing: `card` at LI `li`.
function tinLanding(card, li, d) {
	return (rng, plan, strikes) => computerLanding(card, plan.kind, li, strikes, RUNNERS_ON, d, rng.randf);
}
// The Count's current miss (index.html:6565), in inches.
function countLanding(level) {
	return (rng) => TL.PitchMiss.offset(TL.PitchMiss.mean_m(level.command), TL.PitchMiss.POOLED_TILT_DEG, rng)
		.map((m) => m * TL.Units.M_TO_IN);
}

// A synthetic card: every pitch rated `control` (pitcher.gd:232-235 `rate_every_pitch`), composure `composure`, and
// otherwise Tin's unrated pitcher: no slot (pitch_miss.gd:38, the pooled tilt) and the unrated reach-back tendency.
function gridCard(control, composure) {
	return { rating_of: () => control, composure, slot_deg: PitchMiss.NO_SLOT, reach_back: REACH_BACK_UNRATED };
}
// A real card from pitcher_ratings.json: his rating on a kind, `PitchSpot.DEFAULT_RATING` for a kind off his list
// (pitcher.gd:226-227 `rating_of`).
function ratedCard(entry) {
	return { rating_of: (k) => entry.ratings[k] ?? PitchSpot.DEFAULT_RATING, composure: entry.composure,
		slot_deg: entry.slot_deg, reach_back: entry.reach_back };
}

const pct = (a, n) => (100 * a / n).toFixed(1).padStart(5);
const row = (t) => [pct(t.within3, t.pitches), pct(t.within6, t.pitches), (t.missSum / t.pitches).toFixed(2).padStart(6),
	pct(t.strikes, t.pitches), pct(t.walks, t.pa)];
const HEAD = "   <=3in  <=6in  mean in  zone%  walk%";

function median(xs) {
	const s = [...xs].sort((a, b) => a - b);
	const m = s.length >> 1;
	return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function measure(n) {
	const d = MeterLaw.dials();
	const levels = countLevels();
	const CONTROLS = [20, 35, 50, 65, 80, 95];
	const COMPOSURES = [20, 35, 50, 65, 80];
	const LIS = [1.0, 3.0];
	console.log(`\n== 1. Grid at HS (zone ${levels.hs.zone}), ${n} never-swing at-bats per cell, fresh (f 0), no slot `
		+ `(tilt ${PitchMiss.tilt_deg(PitchMiss.NO_SLOT)}), reach-back tendency ${REACH_BACK_UNRATED} (unrated)`);
	for (const li of LIS) {
		console.log(`\n-- LI ${li} --\nctl cmp${HEAD}`);
		for (const control of CONTROLS) {
			for (const composure of COMPOSURES) {
				const t = atBats(levels.hs, n, tinLanding(gridCard(control, composure), li, d));
				console.log(`${String(control).padStart(3)} ${String(composure).padStart(3)}  ${row(t).join("  ")}`);
			}
		}
	}
	console.log(`\n== 1b. Zone rate / walk rate by level, three cards (control/composure), ${n} at-bats per cell`);
	for (const li of LIS) {
		console.log(`\n-- LI ${li} --\ncard    ` + Object.keys(levels).map((k) => `${k.padEnd(13)}`).join(""));
		for (const c of [35, 50, 80]) {
			const cells = Object.values(levels).map((level) => {
				const t = atBats(level, n, tinLanding(gridCard(c, c), li, d));
				return `${pct(t.strikes, t.pitches)}/${pct(t.walks, t.pa)}  `;
			});
			console.log(`${c}/${c}   ${cells.join("")}`);
		}
	}
	const ratings = JSON.parse(tinFile("data/pitcher_ratings.json"));
	const pitchers = [];
	for (const [team, staff] of Object.entries(ratings.teams)) {
		for (const [slot, entry] of Object.entries(staff)) {
			pitchers.push({ id: `${team}-${slot}`, entry });
		}
	}
	console.log(`\n== 2. Tin's real cards (data/pitcher_ratings.json @ ${TIN_COMMIT}, ${pitchers.length} pitchers), LI 1, `
		+ `${n} at-bats each. READING A, PENDING A RULING: the Count's kinds (${COUNT_KINDS}), each rated by his card, `
		+ `${PitchSpot.DEFAULT_RATING} for a kind off his list (pitcher.gd:226-227).`);
	for (const kind of COUNT_KINDS) {
		const off = pitchers.filter((p) => p.entry.ratings[kind] === undefined).length;
		console.log(`  ${kind}: off the list of ${off} of ${pitchers.length} pitchers`);
	}
	for (const key of ["hs", "mlb"]) {
		const level = levels[key];
		const each = pitchers.map((p) => ({ id: p.id, t: atBats(level, n, tinLanding(ratedCard(p.entry), 1.0, d)) }));
		const sum = (f) => each.reduce((s, e) => s + e.t[f], 0);
		const zr = each.map((e) => 100 * e.t.strikes / e.t.pitches);
		const wr = each.map((e) => 100 * e.t.walks / e.t.pa);
		console.log(`\n-- ${key} zone ${level.zone} --\nleague (pooled): zone ${pct(sum("strikes"), sum("pitches"))}%, `
			+ `walks ${pct(sum("walks"), sum("pa"))}%, <=3in ${pct(sum("within3"), sum("pitches"))}%, `
			+ `<=6in ${pct(sum("within6"), sum("pitches"))}%, mean miss ${(sum("missSum") / sum("pitches")).toFixed(2)} in`);
		console.log(`median pitcher: zone ${median(zr).toFixed(1)}%, walks ${median(wr).toFixed(1)}% `
			+ `(medians of the ${each.length} per-pitcher rates; range zone ${Math.min(...zr).toFixed(1)}-${Math.max(...zr).toFixed(1)}, `
			+ `walks ${Math.min(...wr).toFixed(1)}-${Math.max(...wr).toFixed(1)})`);
		console.log("  per pitcher (zone/walk%): " + each.map((e) => `${e.id} ${pct(e.t.strikes, e.t.pitches).trim()}/`
			+ `${pct(e.t.walks, e.t.pa).trim()}`).join(", "));
	}
	console.log(`\n== 3. The Count's current random miss (TL.PitchMiss.offset at the level's command, pooled tilt), `
		+ `${n} at-bats, same seeds\nlevel${HEAD}`);
	for (const [key, level] of Object.entries(levels)) {
		console.log(`${key.padEnd(5)}  ${row(atBats(level, n, countLanding(level))).join("  ")}`);
	}
}

// ================================ main ================================
const mode = process.argv[2] ?? "all";
const N = Number(process.argv[3] ?? 5000);
const { check, passed, failures } = checker();
console.log(`Tin source ${TIN_REPO} @ ${TIN_COMMIT}; node ${process.version}\n== Parity`);
let skipped = 0;
for (const [id, ok, detail] of parityRows()) {
	if (ok === SKIP) {
		skipped++;
		console.log(`[SKIP] ${id} | ${detail}`);
	} else {
		check(id, ok, detail);
	}
}
console.log(`parity: ${passed()} passed, ${failures.length} failed, ${skipped} skipped`);
if (failures.length > 0 || passed() === 0) {
	process.exit(1);
}
if (mode === "all") {
	measure(N);
}
