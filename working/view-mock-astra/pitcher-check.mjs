// Checks the port of Tin League's rated computer pitcher's throw in the page's tl-pitching block (SHEET-12): the
// meter law, the computer's clicks, the reach-back, the speed, the Leverage Index slice and the throw's draw order.
// Run: node pitcher-check.mjs [page]   (page defaults to the index.html beside this file; exit 0 on PASS, 1 on any
// failure; one [PASS]/[FAIL] line per row, last line PITCHER: PASS n / PITCHER: FAIL <rows>)
//
// Every expected value is a literal from Tin League's own tests at 148e8f15 (tests/exhibition/meter_law_cases.gd and
// control_2b_cases.gd, each row citing its lines; most rows moved from the measurement's `parityRows`,
// artifacts/pitcher-measure/tin-pitcher-measure.mjs:459-665), from Tin's table read with `git show`
// (leverage-slice.mjs), or from the lead probe the row names - never read from the code under test.

import { isDeepStrictEqual } from "node:util";
import { readFileSync } from "node:fs";
import { argPage, checker, loadTL, mulberry32 } from "./tl-blocks.mjs";
import { COUNT_SITUATION, COUNT_SLICE, PAGE_SLICES, TIN_SOURCE, cut, cutAll, tinBlob, tinTable } from "./leverage-slice.mjs";

const PAGE = argPage();
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching"];

// meter_law_cases.gd:17.
const TOL = 1e-12;
// The 80/80 card of the lead probes (lead12_probe1.mjs, lead-probe3.mjs, lead-probe4.mjs `gridCard(80, 80)`): control
// and composure 80, no slot (pitch_miss.gd:39, the pooled tilt 55) and the unrated reach-back 0.5
// (pitcher_ratings.gd:33).
const CARD = { control: { "four-seam": 80 }, composure: 80, tilt_deg: 55.0, reach_back: 0.5 };
// Tin's table blob at 148e8f15 (plan-12 F4, lead-probe1.txt).
const TABLE_BLOB = "ad3bf68479239678b59f7b3fe0054368db06e361";
// K-LI-TABLE's second slice (plan-12 MUST-PLAN 2): 2 innings x 2 halves x 2 outs x 2 masks = 16 rows, 3 diffs.
const SECOND_SLICE = { innings: 2, halves: [0, 1], outs: [0, 2], masks: [0, 7], diff_min: -1, diff_max: 1 };
const SECOND_ROWS = 16;
// K-DRAWS (b): seeded throws, and the landing's try limit (meter_law.gd:95 MAX_DRAWS).
const SEEDED_THROWS = 10000;
const TRY_LIMIT = 40;
// K-LI-PRESS (lead-probe4.mjs STREAM and lead-probe4.txt, sha256 aba0465f...): the stream, and the landing in inches
// at LI 1.0 and at LI 2.007 (Tin row "1,0,0,0" diff 0, count 3-2).
const PRESS_STREAM = [0.9, 0.9, 0.3, 0.1, 0.7, 0.2, 0.4, 0.6, 0.35, 0.15, 0.55, 0.45, 0.25, 0.65, 0.8, 0.05];
const PRESS_WANT = [[1.0, [0.017232328459905973, -0.11482251970335834]],
	[2.007, [0.020018489834928800, -0.13338728128648561]]];

const { row, passed, failures } = checker();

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

// A stream that returns `values` in order (cycled when `cycle`), counting its draws in drawn[0]; past the end of an
// uncycled list it throws, so a row that draws more than it scripted fails loudly.
function scripted(values, drawn, cycle = false) {
	return () => {
		if (!cycle && drawn[0] >= values.length) {
			throw new Error(`scripted stream: draw ${drawn[0] + 1} past its ${values.length} values`);
		}
		return values[drawn[0]++ % values.length];
	};
}

// The message `body()` throws, or "" when it does not throw.
function thrown(body) {
	try {
		body();
	} catch (e) {
		return e.message;
	}
	return "";
}

// ---- K0: the blocks load and the new members are there ----
let TL = null;
row("K0 loadTL; MeterLaw ComputerMeter ReachBack Stamina Bisect Leverage ComputerPitch PitchSpot PitcherRatings present; "
	+ "Builtins.TAU; the card's missing kind and missing composure throw", () => {
	TL = loadTL(BLOCKS, PAGE);
	const names = ["MeterLaw", "ComputerMeter", "ReachBack", "Stamina", "Bisect", "Leverage", "ComputerPitch", "PitchSpot",
		"PitcherRatings"];
	const present = names.filter((k) => TL && TL[k]);
	const tau = TL.Builtins.TAU === 2 * Math.PI;
	const d = TL.MeterLaw.dials();
	const noKind = thrown(() => TL.ComputerPitch.meter_arm_for(CARD, "slider", 0.0, 1.0, d));
	const noComposure = { ...CARD };
	delete noComposure.composure;
	const noCalm = thrown(() => TL.ComputerPitch.meter_arm_for(noComposure, "four-seam", 0.0, 1.0, d));
	const ok = present.length === names.length && tau && noKind === "ComputerPitch: the card has no control for slider"
		&& noCalm === "ComputerPitch: the card's composure is not a number";
	return [ok, `present ${present.length} of ${names.length}; TAU === 2 pi ${tau}; "slider": "${noKind}"; `
		+ `no composure: "${noCalm}"`];
});

if (TL) {
	const { MeterLaw, ComputerMeter, ReachBack, Leverage, ComputerPitch, Pitcher } = TL;
	const D = () => MeterLaw.dials();
	const E = TL.Regulation.EMPTY;

	// 2a-L1 (meter_law_cases.gd:55-70).
	row("2a-L1 red edge by f; no red when fresh", () => {
		const d = D();
		const fs = [0.0, 0.4, 0.5, 0.8, 0.9, 1.0, 1.5, 2.0];
		const want = [1.25, 1.125, 1.09375, 1.0, 0.65, 0.3, 0.3, 0.3];
		const edges = fs.map((f) => MeterLaw.red_edge(f, d));
		const freshRed = Math.max(...[0.3, 0.8, 1.0, 1.2, 1.25].map((e) => MeterLaw.red(e, 0.0, d)));
		const ok = edges.every((x, i) => near(x, want[i])) && freshRed === 0.0;
		return [ok, `red edge ${edges} (want ${want}); deepest fresh red ${freshRed}`];
	});

	// 2a-L2 (:77-93).
	row("2a-L2 marker speed and band multiplier", () => {
		const d = D();
		const mults = [MeterLaw.marker_mult(0.6, 0.9, d), MeterLaw.marker_mult(0.9, 0.9, d), MeterLaw.marker_mult(1.25, 0.9, d)];
		const wantMults = [1.0, 1.6, 1.9];
		const tired = MeterLaw.arm(50.0, 0.9, 0.0);
		const fresh = MeterLaw.arm(50.0, 0.0, 0.0);
		const bands = [MeterLaw.band_mult(0.6, tired, d), MeterLaw.band_mult(0.6, fresh, d), MeterLaw.band_mult(0.9, tired, d),
			MeterLaw.band_mult(0.9, fresh, d)];
		const wantBands = [1.08, 1.08, 0.576, 0.72];
		const ok = mults.every((x, i) => near(x, wantMults[i])) && bands.every((x, i) => near(x, wantBands[i]));
		return [ok, `marker x ${mults} (want ${wantMults}); band mult ${bands} (want ${wantBands})`];
	});

	// 2a-L3 (:99-111).
	row("2a-L3 the glide by f, and its draw", () => {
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
		return [ok, `glide px ${[at21, at19, empty, past].map((x) => (x * 560).toFixed(6))} (want 0/1.3/26/91), `
			+ `draws at 21% ${drawn21}`];
	});

	// 2a-L4 (:116-120): only `room` is ported; `effort_at(0.1)` is not (the computer clamps its own effort), so its
	// expected 0.3 is the input here.
	row("2a-L4 (room part; effort_at not ported)", () => {
		const r = MeterLaw.room(0.3);
		return [near(r, 0.14) && r > 0.0, `room at e 0.3 = ${r} (want 0.14)`];
	});

	// 2a-L5 (:126-134).
	row("2a-L5 an un-clicked or glided release stops at the room", () => {
		const d = D();
		const uniform = steadyUniform(0.5);
		const fresh = MeterLaw.arm(50.0, 0.0, 0.0);
		const never = MeterLaw.click_offset(1.0, fresh, d, MeterLaw.auto_release_s(1.0, fresh, d));
		const unclicked = MeterLaw.released_offset(never, 1.0, fresh, d, uniform);
		const glided = MeterLaw.released_offset(0.69, 1.0, MeterLaw.arm(1.0, 1.5, 0.0), d, uniform);
		return [near(unclicked, 0.7) && near(glided, 0.7), `un-clicked ${unclicked}, 0.69 + glide ${glided} (want 0.7)`];
	});

	// 2a-L6 (:144-165).
	row("2a-L6 a late click's landing is pushed out past the oval", () => {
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
		const ok = reach < 1.0 && Math.abs(cross) / (len * Math.hypot(ex, ey)) < 1e-6
			&& Math.abs(gap - 0.037 * 39.37007874) < 1e-6;
		return [ok, `reach ${reach.toFixed(4)}, landing (${px.toFixed(6)}, ${py.toFixed(6)}), cross ${cross}, `
			+ `past the oval by ${gap.toFixed(7)} in (want 1.4566929)`];
	});

	// 2a-L7 (:168-183), the mph part: at MAX a pitch flies at exactly his speed now (`MeterLaw.mph(rated, now, 1.0)`
	// == `now`). Tin's row rates a slider of velocity 0.7 at f 0.6; that rated speed comes from Tin's arsenal, which is
	// not ported, so the row takes rated 90 and now = Pitcher.mph_for(90, 0.6) = 90 - 3 x 0.6 = 88.2 (stamina.gd:16).
	// Its cost part is skipped: MeterLaw.cost is not ported.
	row("2a-L7 (mph part; cost not ported) at MAX the pitch flies at his speed now (rated 90, f 0.6)", () => {
		const now = Pitcher.mph_for(90.0, 0.6);
		const atMax = MeterLaw.mph(90.0, now, 1.0, D());
		return [near(now, 88.2) && atMax === now, `now ${now} (want 88.2); mph at MAX ${atMax} (want exactly now)`];
	});

	// 2a-L9 (:299-333): the defaults, and each ported dial moves its output. reach_cost and reach_stamina feed the
	// stamina cost, not ported: skipped (neither in the ported dials nor checked).
	row("2a-L9 (16 of 18 dials; reach_cost, reach_stamina not ported) defaults and moves", () => {
		const names = ["curve", "drift_deg", "power_drift", "band_full", "band_eased", "red_speed", "exhausted_f", "red_end",
			"spread", "glide_px", "reach_mph", "reach_cost", "reach_stamina", "pressure_ramp", "li_calm", "li_peak",
			"composure_share", "band_min_s"];
		const want = [2.0, 35.0, 0.0, 0.6, 1.2, 0.6, 0.8, 0.3, 0.4, 40.0, 2.0, 1.0, 1.0, 0.30, 1.0, 3.0, 0.6, 0.0167];
		const unported = new Set(["reach_cost", "reach_stamina"]);
		// meter_law_cases.gd `_DIAL_STEPS`: exhausted_f moves by -0.2, every other dial by 0.5 (`_DIAL_STEP`).
		const steps = { exhausted_f: -0.2 };
		const d0 = D();
		const ported = names.filter((n) => !unported.has(n));
		const keys = Object.keys(d0).sort().join() === [...ported].sort().join();
		const outputs = (d) => {
			const arm = MeterLaw.arm(50.0, 1.0, 45.0);
			const inside = MeterLaw.landing_in(-0.01, 1.0, arm, d, steadyUniform(0.5));
			const past = MeterLaw.landing_in(0.09, 1.0, arm, d, steadyUniform(0.3));
			const pressure = MeterLaw.pressure(2.0, 50.0, d);
			return [inside, inside, inside, MeterLaw.band_mult(1.0, MeterLaw.arm(50.0, 0.0, 45.0), d),
				MeterLaw.band_mult(0.3, arm, d), MeterLaw.marker_mult(1.25, 1.0, d), MeterLaw.red_edge(0.9, d),
				MeterLaw.red_edge(1.0, d), past, MeterLaw.glide(arm, d, steadyUniform(0.5)), MeterLaw.mph(95.0, 92.0, 1.25, d),
				null, null, pressure, pressure, pressure, pressure, MeterLaw.speed_mult(1.25, arm, d)].map((x) => JSON.stringify(x));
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
		const ok = keys && names.every((n, i) => unported.has(n) || d0[n] === want[i]) && moved.length === ported.length;
		return [ok, `dials() keys are the ${ported.length} ported ${keys}; defaults ${ported.map((n) => d0[n])}; dials that `
			+ `move their output ${moved.length} of ${ported.length}; skipped ${[...unported]}`];
	});

	// RC-R2 (:343-372): the red edge and glide parts (cost and the panel's sliders: not ported).
	row("RC-R2 (edge, glide parts) the knee and the end move the red edge and the glide", () => {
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
		return [ok, `edges ${edges} (want ${edgesWant}); glides ${glides} (want 0, more); edge at f 1 red_end 0.8: ${endEdge}`];
	});

	// RC-U1 (:401-411).
	row("RC-U1 exhausted_share", () => {
		const d = D();
		const knee = D();
		knee.exhausted_f = 0.6;
		const got = [MeterLaw.exhausted_share(0.8, d), MeterLaw.exhausted_share(1.0, d), MeterLaw.exhausted_share(1.1, d),
			MeterLaw.exhausted_share(0.9, knee)];
		const want = [0.0, 1.0, 1.5, 0.75];
		return [got.every((x, i) => near(x, want[i])), `exhausted_share ${got} (want ${want})`];
	});

	// RC-U6 (:461-469).
	row("RC-U6 the glide draws only from the knee on", () => {
		const d = D();
		const atKnee = [0];
		const before = [0];
		MeterLaw.glide(MeterLaw.arm(50.0, d.exhausted_f, 0.0), d, steadyUniform(0.5, atKnee));
		MeterLaw.glide(MeterLaw.arm(50.0, 0.79, 0.0), d, steadyUniform(0.5, before));
		return [atKnee[0] === 1 && before[0] === 0,
			`glide draws at the knee ${atKnee[0]} (want 1), at 0.79 ${before[0]} (want 0)`];
	});

	// control_2b_cases.gd U1 (:328-342; composures :92, dial sets :286-290): the reference half against the mock's
	// formula, and the spread's pin at each composure.
	row("2b-U1 the reference half and the click spread's pin at each composure", () => {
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
		return [ok, notes.join("; ") + "; pins at 7 composures x 2 dial sets within 1e-9"];
	});

	// control_2b_cases.gd U2 (:347-356): erf against A&S table 7.1.
	row("2b-U2 erf", () => {
		const xs = [0.5, 1.0, 2.0];
		const want = [0.5204998778, 0.8427007929, 0.9953222650];
		const got = xs.map((x) => ComputerMeter.erf(x));
		const ok = ComputerMeter.erf(-1.0) === -ComputerMeter.erf(1.0) && got.every((x, i) => Math.abs(x - want[i]) <= 1.5e-7);
		return [ok, `erf ${got} (want ${want} within 1.5e-7)`];
	});

	// control_2b_cases.gd U4 (:377-394; U4_PRESSURE 1.3 :102, CLICK_DRAWS 4 :33, `_gauss_pair` :304-305): forced
	// gausses 0 and 0.7 at target 1.10, ceiling EFFORT_END, composure 50, control 50, f 0.9, pressure 1.3: the offset is
	// 0.7 * sigma_s * marker_mult(1.10, 0.9) * 1.3 / 1.35 to 1e-12, in four draws.
	row("2b-U4 the clicks' offset and draws under forced gausses", () => {
		const d = D();
		const pair = (g) => [Math.exp(-g * g / 2.0), g >= 0.0 ? 1.0 : 0.5];
		const drawn = [0];
		const arm = MeterLaw.arm(50.0, 0.9, 0.0);
		arm.pressure = 1.3;
		const c = ComputerMeter.clicks(1.10, MeterLaw.EFFORT_END, arm, 50.0, d, scripted([...pair(0.0), ...pair(0.7)], drawn));
		const want = 0.7 * ComputerMeter.sigma_s(50.0, d) * MeterLaw.marker_mult(1.10, 0.9, d) * 1.3 / 1.35;
		const ok = c.effort === 1.10 && 1.10 > MeterLaw.red_edge(0.9, d) && Math.abs(c.offset - want) <= 1e-12
			&& drawn[0] === 4;
		return [ok, `effort ${c.effort}, offset ${c.offset} (want ${want}), ${drawn[0]} draws`];
	});

	// control_2b_cases.gd U20 (:1029-1040): a big spot is two strikes or two runners on; Tin's null base is
	// Regulation.EMPTY here.
	row("U20 big_spot by strikes and bases", () => {
		const rows = [[2, [E, E, E], true], [1, [1, 1, E], true], [1, [E, 1, 1], true], [1, [1, E, E], false],
			[0, [E, E, E], false], [2, [1, 1, 1], true]];
		const got = rows.map(([strikes, bases]) => ReachBack.big_spot(strikes, bases));
		return [got.every((g, i) => g === rows[i][2]), `big_spot ${got} (want ${rows.map((r) => r[2])})`];
	});

	// control_2b_cases.gd U22 (:1043-1089, constants :42-61, :85): `ReachBack.choose`'s target and case, `tired`,
	// `ceiling` against the hand oracle `_red_edge` (:1016-1021), and the oracle against U22_ORACLE_WANT.
	row("U22 choose, tired and ceiling against the hand oracle", () => {
		const C7_AIM = 0.95;
		const C9_REACH = 1.10;
		const [FRESH, BACK_OFF, PUSH, REACH] = ["fresh", "back off", "push", "reach"];
		const [RED_END, RED_MAX, RED_KNEE, RED_FLOOR, C8_BACK_OFF, A10_TIRED] = [1.25, 1.0, 0.8, 0.3, 0.02, 0.9];
		const ORACLE_FS = [0.0, 0.4, 0.8, 0.9, 1.0, 1.5];
		const ORACLE_WANT = [1.25, 1.125, 1.0, 0.65, 0.3, 0.3];
		const redEdge = (f, knee = RED_KNEE, end = RED_FLOOR) => (f <= knee ? RED_END - (RED_END - RED_MAX) * f / knee
			: RED_MAX - (RED_MAX - end) * Math.min(1.0, (f - knee) / (1.0 - knee)));
		const d = D();
		const f = A10_TIRED;
		const back = redEdge(f) - C8_BACK_OFF;
		const rows = [[0.6, 0.0, false, 0.0, 0.0, C7_AIM, FRESH], [0.6, 0.0, true, 0.59, 0.0, C9_REACH, REACH],
			[0.6, 0.0, true, 0.61, 0.0, C7_AIM, FRESH], [0.6, f, false, 0.0, 0.59, C7_AIM, PUSH],
			[0.6, f, false, 0.0, 0.61, back, BACK_OFF], [0.6, f, true, 0.7, 0.84, C7_AIM, PUSH],
			[0.6, f, true, 0.7, 0.86, back, BACK_OFF], [0.8, f, true, 0.9, 0.94, C7_AIM, PUSH],
			[0.8, f, true, 0.9, 0.96, back, BACK_OFF], [0.6, f, true, 0.1, 0.0, C9_REACH, REACH]];
		let ok = true;
		const bad = [];
		for (const r of rows) {
			const got = ReachBack.choose(r[0], r[1], r[2], r[3], r[4], d);
			const good = Math.abs(got.target - r[5]) <= 1e-12 && got.case === r[6];
			ok = ok && good;
			if (!good) {
				bad.push(`[${r.slice(0, 5)}] ${got.case} ${got.target} (want ${r[6]} ${r[5]})`);
			}
		}
		const tired = [ReachBack.tired(0.80, d), ReachBack.tired(0.81, d)];
		ok = ok && tired[0] === false && tired[1] === true;
		const freshFs = [0.0, 0.4, 0.805, f];
		const ceilings = freshFs.map((x) => ReachBack.ceiling(FRESH, x, d));
		const ceilingsWant = freshFs.map((x) => Math.min(RED_MAX, redEdge(x)));
		ceilings.push(ReachBack.ceiling(BACK_OFF, f, d), ReachBack.ceiling(PUSH, f, d), ReachBack.ceiling(REACH, f, d));
		ceilingsWant.push(redEdge(f), RED_END, RED_END);
		ok = ok && ceilings.every((c, i) => Math.abs(c - ceilingsWant[i]) <= 1e-12);
		const oracle = ORACLE_FS.map((x) => redEdge(x));
		ok = ok && oracle.every((x, i) => Math.abs(x - ORACLE_WANT[i]) <= 1e-12);
		return [ok, `choose ${rows.length - bad.length} of ${rows.length} rows${bad.length ? " (bad: " + bad.join("; ") + ")" : ""}; `
			+ `tired at 0.80/0.81 ${tired}; ceilings ${ceilings} (want ${ceilingsWant}); oracle ${oracle}`];
	});

	// K-MPH (meter_law.gd:318-321's mock formula, literals 0.12 and 2; stamina.gd:16's 3 mph at an empty bar).
	row("K-MPH the speed at an effort, and his speed now", () => {
		const d = D();
		const got = [MeterLaw.mph(95.0, 92.0, 0.5, d), MeterLaw.mph(95.0, 92.0, 1.25, d), Pitcher.mph_for(95.0, 0.0),
			Pitcher.mph_for(95.0, 1.0)];
		const want = [86.3, 94.0, 95.0, 92.0];
		return [got.every((x, i) => near(x, want[i])), `mph(95, 92, 0.5 / 1.25), mph_for(95, 0 / 1) ${got} (want ${want})`];
	});

	// K-LI-TABLE (plan-12 MUST-PLAN 2): the page's slice is Tin's table cut by leverage-slice.mjs.
	// Tin's full table, read once by the first row that needs it (inside the row, so a git failure is that row's FAIL).
	const src = TIN_SOURCE;
	let fullTable = null;
	const tinFull = () => (fullTable ??= tinTable(src.repo, src.commit, src.path));
	row("K-LI-TABLE the page's TABLE and SITUATION are leverage-slice's; the blob; a second slice equals the full table; "
		+ "an off-table slice throws", () => {
		const full = tinFull();
		const plain = (x) => JSON.parse(JSON.stringify(x));
		const table = isDeepStrictEqual(plain(Leverage.TABLE), plain(cutAll(full, PAGE_SLICES)));
		const situation = isDeepStrictEqual(plain(Leverage.SITUATION), plain(COUNT_SITUATION));
		const blob = tinBlob(src.repo, src.commit, src.path);
		const inPage = [...readFileSync(PAGE, "utf8").matchAll(/\(git blob ([0-9a-f]{40})\)/g)].map((m) => m[1]);
		const blobOk = blob === TABLE_BLOB && inPage.length === 1 && inPage[0] === blob;
		const second = cut(full, SECOND_SLICE);
		const s = SECOND_SLICE;
		let reads = 0;
		let differ = 0;
		for (let inning = 1; inning <= s.innings; inning++) {
			for (const half of s.halves) {
				for (const outs of s.outs) {
					for (const mask of s.masks) {
						const key = `${inning},${half},${outs},${mask}`;
						for (let diff = s.diff_min; diff <= s.diff_max; diff++) {
							full.counts.forEach((count, i) => {
								reads += 1;
								if (second.rows[key][diff - second.diff_min][i] !== full.rows[key][diff - full.diff_min][i]) {
									differ += 1;
								}
							});
						}
					}
				}
			}
		}
		const rows = Object.keys(second.rows).length;
		const off = thrown(() => cut(full, { ...COUNT_SLICE, outs: [3] }));
		const ok = table && situation && blobOk && rows === SECOND_ROWS && reads === SECOND_ROWS * 3 * 12 && differ === 0
			&& off === "leverage-slice: row outside the table: 1,0,3,0";
		return [ok, `TABLE ${table}, SITUATION ${situation}; blob ${blob} (page ${inPage}); second slice rows ${rows}, `
			+ `reads ${reads}, differ ${differ}; outs [3]: "${off}"`];
	});

	// K-LI-READ: `li` on the page's slice against the FULL table at the Count's situation, the bases mask, and an
	// off-slice read (Tin's contract, leverage.gd:35-36: an error, read as 1.0).
	row("K-LI-READ li at the 12 counts against the full table; bases_mask; an off-slice read is 1.0 and one console error",
		() => {
			const full = tinFull();
			const S = COUNT_SITUATION;
			const key = `${S.inning},${S.half},0,0`;
			const bad = [];
			full.counts.forEach((count, i) => {
				const [balls, strikes] = count.split("-").map(Number);
				const got = Leverage.li(S.inning, S.half, 0, 0, S.diff, balls, strikes);
				const want = full.rows[key][S.diff - full.diff_min][i];
				if (got !== want) {
					bad.push(`${count} ${got} (want ${want})`);
				}
			});
			const masks = [Leverage.bases_mask(TL.Regulation.EMPTY_BASES), Leverage.bases_mask([7, E, 9])];
			const logged = [];
			const error = console.error;
			console.error = (...args) => logged.push(args.join(" "));
			let off;
			try {
				off = Leverage.li(S.inning, S.half, 3, 0, S.diff, 0, 0);
			} finally {
				console.error = error;
			}
			const ok = bad.length === 0 && masks[0] === 0 && masks[1] === 5 && off === 1.0 && logged.length === 1
				&& logged[0] === "Leverage: no LI for row 1,0,3,0 count 0-0";
			return [ok, `counts ${full.counts.length - bad.length} of ${full.counts.length} equal${bad.length ? " (bad: "
				+ bad.join("; ") + ")" : ""}; bases_mask ${masks} (want 0,5); outs 3 reads ${off}, logged ${JSON.stringify(logged)}`];
		});

	// K-DRAWS (plan-12 MUST-PLAN 1's draw order): (a) a scripted stream - u_reach 0.1 under the tendency 0.5 at two
	// strikes (a big spot) reaches back, and each gauss pair (1, 1) is 0 - 8 draws, effort exactly 1.10 (C9_REACH), mph
	// 90 + 2 x 0.4 (reach_mph x over(1.10)), the landing on the spot (lead-probe3.mjs: 8 draws, effort 1.1); (b) seeded
	// throws: in band 2 + 4 + 2 = 8 draws, past it 2 + 4 + 4k with k the landing's tries, 1 <= k <= MAX_DRAWS (40).
	row(`K-DRAWS (a) a scripted reach-back throw; (b) ${SEEDED_THROWS} seeded throws draw 8 or 6 + 4k`, () => {
		const d = D();
		const drawn = [0];
		const a = ComputerPitch.throw(CARD, "four-seam", 0.0, 1.0, 2, TL.Regulation.EMPTY_BASES, 90.0, d,
			scripted([0.1, 0.9, 1, 1, 1, 1, 1, 1], drawn));
		const okA = drawn[0] === 8 && a.effort === 1.10 && near(a.mph, 90.8) && Math.hypot(...a.shift) <= 1e-12;
		const byK = new Map();
		let badB = 0;
		for (let i = 0; i < SEEDED_THROWS; i++) {
			const n = [0];
			const base = mulberry32(i + 1);
			ComputerPitch.throw(CARD, "four-seam", 0.0, 1.0, i % 3, TL.Regulation.EMPTY_BASES, 90.0, d, () => (n[0] += 1, base()));
			const k = n[0] === 8 ? 0 : (n[0] - 6) / 4;
			if (n[0] !== 8 && !(Number.isInteger(k) && k >= 1 && k <= TRY_LIMIT)) {
				badB += 1;
			}
			byK.set(k, (byK.get(k) ?? 0) + 1);
		}
		const ks = [...byK.keys()].sort((x, y) => x - y);
		return [okA && badB === 0, `(a) ${drawn[0]} draws, effort ${a.effort}, mph ${a.mph}, |shift| ${Math.hypot(...a.shift)} m; `
			+ `(b) bad ${badB}; in band ${byK.get(0) ?? 0}; past it by k ${ks.filter((k) => k > 0).map((k) => `${k}:${byK.get(k)}`)}; `
			+ `reached k = ${TRY_LIMIT}: ${byK.get(TRY_LIMIT) ?? 0}`];
	});

	// K-LI-PRESS: the LI reaches the throw (`meter_arm_for` presses the Arm at it) and the landing is metres: one
	// scripted stream at LI 1.0 and 2.007 against lead-probe4.txt's inches, to 1e-12 in.
	row("K-LI-PRESS the throw at LI 1.0 and 2.007 lands where the lead probe's port does, and the two differ", () => {
		const d = D();
		const got = PRESS_WANT.map(([li]) => {
			const drawn = [0];
			const t = ComputerPitch.throw(CARD, "four-seam", 0.0, li, 2, TL.Regulation.EMPTY_BASES, 90.0, d,
				scripted(PRESS_STREAM, drawn, true));
			return { inches: t.shift.map((m) => TL.Units.inches(m)), draws: drawn[0] };
		});
		const match = got.every((g, i) => g.draws === 8 && g.inches.every((x, j) => near(x, PRESS_WANT[i][1][j])));
		const differ = got[0].inches.some((x, j) => x !== got[1].inches[j]);
		return [match && differ, got.map((g, i) => `li ${PRESS_WANT[i][0]}: (${g.inches}) in, ${g.draws} draws`).join("; ")
			+ ` (want ${PRESS_WANT.map((w) => `(${w[1]})`).join(", ")}); differ ${differ}`];
	});
}

if (failures.length === 0) {
	console.log(`PITCHER: PASS ${passed()}`);
} else {
	console.log(`PITCHER: FAIL ${failures.map((n) => n.split(" ")[0]).join(" ")}`);
	process.exitCode = 1;
}
