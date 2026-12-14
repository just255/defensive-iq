// Checks the JavaScript port in the page's tl-pitching block (SHEET-8): Tin League's computer pitcher - the situation,
// the intent, the aim, the role weights, the draw order, the miss and the call zone.
// Run: node pitch-check.mjs [page]   (page defaults to the index.html beside this file; exit 0 on PASS, 1 on any
// failure; one [PASS]/[FAIL] line per row P0-P9, last line PITCH: PASS n / PITCH: FAIL <rows>)
//
// Every expected value comes from strategy-cases.mjs (the lead-made tables and Tin League's own TL_CASES) or is a
// source literal written here with its citation - never read from the code under test. Each row runs over its whole
// input set and prints how many inputs it checked and how many failed.

import { checker, loadTL, mulberry32, pageLevels } from "./tl-blocks.mjs";
import { tally } from "./input-tally.mjs";
import * as C from "./strategy-cases.mjs";

const PAGE = process.argv[2] ?? new URL("index.html", import.meta.url);
const BLOCKS = ["tl-physics", "tl-play", "tl-pitching"];

// P5's tolerance on a role-weight probability (plan-8 P5).
const WEIGHT_TOL = 1e-12;
// P6: `offset` draws 2 + NU randfn, NU = 6 / 0.6 + 4 = 14 (pitch_miss.gd:45-48, @e2fa660c^:73-84), each two uniforms
// through tl-play's Box-Muller `randfn`.
const OFFSET_RANDFN = 16;
const OFFSET_UNIFORMS = 2 * OFFSET_RANDFN;
// P7: draws per league, and the miss oval's source shape (pitch_miss.gd:25-29, 39, 45-48): the tilt, the
// principal-axis SDs (inches) and the excess kurtosis, with the plan's tolerances.
const MISS_DRAWS = 200000;
const MISS_TILT_DEG = 55;
const MISS_LONG_SD_IN = 10.8;
const MISS_SHORT_SD_IN = 6.8;
const MISS_KURTOSIS = 0.6;
const MISS_MEAN_REL_TOL = 0.01;
const MISS_AXIS_TOL_DEG = 1;
const MISS_RATIO_REL_TOL = 0.02;
const MISS_KURTOSIS_TOL = 0.2;
// P4: at most this many one-double steps in from an exact band edge (the measured need is 1-2; see atOrUnder).
const EDGE_MAX_STEPS = 8;
// P8: how far past a grown edge the "ball" point lies, metres.
const EDGE_PAST_M = 1e-9;
// P9: aim_cell is given randi values lap * length + i for each cell index i and each of these laps, so the cell it
// draws must be index i whatever the lap (pitch.gd:311-313).
const DRAW_LAPS = [0, 1, 1000];
// The Count's batter is right-handed (index.html BATTER).
const BATS_RIGHT = true;
// Degrees per radian, for P7's axis angles.
const DEG = 180 / Math.PI;

const { check, passed, failures } = checker();

// Runs one row; an exception is that row's [FAIL], never a crash.
function row(name, body) {
	try {
		const [ok, detail] = body();
		check(name, ok, detail);
	} catch (e) {
		check(name, false, e && e.stack ? e.stack.split("\n").slice(0, 3).join(" ") : String(e));
	}
}

// "b-s" as a count.
function countOf(name) {
	const [balls, strikes] = name.split("-").map(Number);
	return { balls, strikes };
}

// The Count's four zones read from the page's LEVELS text (bottom/top, through tl-blocks' pageLevels), each with
// tl-physics' plate half width, and the keys found (pageLevels' error instead, when it throws).
function countZones() {
	let levels = {};
	let error = "";
	try {
		levels = pageLevels(PAGE);
	} catch (e) {
		error = e.message;
	}
	const zones = {};
	for (const [key, { zone: [bottom, top] }] of Object.entries(levels)) {
		zones[key] = { half_width: TL.Field.PLATE_HALF, bottom, top };
	}
	const found = error || Object.keys(zones).sort().join();
	return { zones, found, all: found === Object.keys(C.PITCH_LIST).sort().join() };
}

// `zone`'s call zone written out from BALL_R_M (the drawn zone grown by a ball radius; T11's _call_sizes,
// run.gd:735-740), never read through `Pitch.call_zone`: its half width, bottom, top, half height and middle, metres.
function grown(zone) {
	const bottom = zone.bottom - C.BALL_R_M;
	const top = zone.top + C.BALL_R_M;
	return { h: zone.half_width + C.BALL_R_M, bottom, top, v: (top - bottom) / 2, mid: (top + bottom) / 2 };
}

// The kinds the Count throws: every kind of every PITCH_LIST list.
const COUNT_KINDS = [...new Set(Object.values(C.PITCH_LIST).flat())];

// Every history of length 0-3 over the Count's kinds.
function allHistories() {
	let all = [[]];
	let last = [[]];
	for (let len = 1; len <= 3; len++) {
		last = last.flatMap((h) => COUNT_KINDS.map((k) => [...h, k]));
		all = all.concat(last);
	}
	return all;
}

// ---- P0: the three blocks load ----
let TL = null;
row("P0 loadTL loads tl-physics, tl-play, tl-pitching; TL.Pitch/PitchingPlans/PitchMiss present, Field.in_zone gone",
	() => {
		TL = loadTL(BLOCKS, PAGE);
		const present = ["Pitch", "PitchingPlans", "PitchMiss"].filter((k) => TL && TL[k]);
		const gone = TL && TL.Field && !("in_zone" in TL.Field);
		return [present.length === 3 && gone, `present ${present.join(" ")}; Field.in_zone absent ${gone}`];
	});

if (TL) {
	const P = TL.PitchingPlans;
	const Z = TL.AttackZones;
	const { zones: COUNT_ZONES, found: ZONE_KEYS, all: ALL_ZONES } = countZones();
	const ZONES = { DEFAULT: C.DEFAULT_ZONE, ...COUNT_ZONES };
	// P3 and P4 fail unless pageLevels found exactly the 4 levels of PITCH_LIST.
	const expectAllZones = (t) => t.expect(ALL_ZONES, `pageLevels found [${ZONE_KEYS}], want the keys of PITCH_LIST`);

	row("P1 situation over 12 counts x every history (0-3 of the Count's kinds), D-T3's rows, family of every kind", () => {
		const t = tally();
		const hist = allHistories();
		for (const name of C.COUNTS) {
			for (const h of hist) {
				const got = P.situation(countOf(name), h);
				t.expect(got === C.situationAfter(name, h), `${name} after [${h}] is ${got}`);
			}
		}
		for (const [balls, strikes, kinds, want] of C.TL_CASES.SITUATION_ROWS) {
			const got = P.situation({ balls, strikes }, kinds);
			t.expect(got === want, `D-T3 ${balls}-${strikes} after [${kinds}] is ${got}, want ${want}`);
		}
		for (const [kind, family] of Object.entries(C.FAMILY_OF)) {
			t.expect(P.family(kind) === P[family], `family(${kind}) is ${P.family(kind)}, want ${family}`);
		}
		return [t.ok(), t.detail(`histories ${hist.length}`)];
	});

	row("P2 intent at all 12 counts", () => {
		const t = tally();
		for (const name of C.COUNTS) {
			const got = P.INTENT_NAMES[P.intent(countOf(name))];
			t.expect(got === C.INTENT[name], `${name} is ${got}, want ${C.INTENT[name]}`);
		}
		return [t.ok(), t.detail()];
	});

	row("P3 every aim's rings on AIM_RING and its x ring >= 0 (5 zones x the Count's kinds x their cells x 5 intents)",
		() => {
			const t = tally();
			expectAllZones(t);
			let worst = 0;
			for (const [zn, zone] of Object.entries(ZONES)) {
				for (const kind of COUNT_KINDS) {
					for (const cell of TL.Pitch.kind_named(kind).aim) {
						for (let intent = 0; intent < P.INTENT_NAMES.length; intent++) {
							const a = P.intent_target(kind, cell, intent, zone, BATS_RIGHT);
							const m = TL.Pitch.zone_point(a.x, a.y, zone);
							const r = Z.to_rings(new TL.Vec2(m[0], m[1]), zone);
							const want = C.AIM_RING[P.INTENT_NAMES[intent]][kind];
							const off = C.aimRingError(want, r);
							worst = Math.max(worst, off);
							t.expect(off <= C.AIM_TOL,
								`${zn} ${kind} [${cell}] ${P.INTENT_NAMES[intent]} rings [${r}], want ${want.join(" ")}`);
						}
					}
				}
			}
			return [t.ok(), t.detail(`zones ${Object.keys(ZONES).join(" ")}, worst ring error ${worst.toExponential(2)}`)];
		});

	row("P4 band names and middles, the to/from-rings round trip, each band edge in its band and just past it in the next",
		() => {
			const t = tally();
			const T = C.TL_CASES;
			expectAllZones(t);
			const names = Object.keys(C.BAND_MIDDLES);
			for (let i = 0; i < names.length; i++) {
				t.expect(Z.band_name(i) === names[i] && Math.abs(Z.band_middle(i) - C.BAND_MIDDLES[names[i]]) <= T.ZONES_TOL,
					`band ${i} is ${Z.band_name(i)} at ${Z.band_middle(i)}, want ${names[i]} at ${C.BAND_MIDDLES[names[i]]}`);
			}
			for (const [zn, zone] of Object.entries(ZONES)) {
				for (const [x, y] of T.ROUND_TRIP_POINTS) {
					const r = Z.to_rings(new TL.Vec2(x, y), zone);
					const back = Z.from_rings(r[0], r[1], zone);
					const off = Math.max(Math.abs(back.x - x), Math.abs(back.y - y));
					t.expect(off <= T.ZONES_TOL, `${zn} (${x}, ${y}) comes back ${off} m off`);
				}
				const { h, v, mid } = grown(zone);
				for (const [e, inner] of T.BAND_EDGES) {
					const ways = {
						across: [(c) => new TL.Vec2(c, mid), e * h, new TL.Vec2((e + T.ZONES_PAST_EDGE) * h, mid)],
						up: [(c) => new TL.Vec2(0.0, c), mid + e * v, new TL.Vec2(0.0, mid + (e + T.ZONES_PAST_EDGE) * v)],
					};
					for (const [way, [pointAt, edge, past]] of Object.entries(ways)) {
						const at = atOrUnder(pointAt, edge, e, zone);
						const ring = Z.ring_of(at, zone);
						const bands = [Z.band_of(at, zone), Z.band_of(past, zone)];
						t.expect(bands[0] === inner && bands[1] === inner + 1 && ring <= e && e - ring < T.ZONES_PAST_EDGE,
							`${zn} edge ${e.toFixed(4)} ${way}: bands [${bands}], ring at the edge ${ring}`);
					}
				}
			}
			return [t.ok(), t.detail()];
		});

	row("P5 PitchRoles.weights on every WEIGHT_CASES row", () => {
		const t = tally();
		const E = TL.Regulation.EMPTY;
		let worst = 0;
		for (const c of C.WEIGHT_CASES) {
			const pitcher = TL.Pitcher.practice(c.kinds);
			pitcher.style = c.style;
			const bases = [c.first ? 1 : E, E, c.third ? 3 : E];
			const w = TL.PitchRoles.weights(pitcher, c.situation, bases, c.outs, c.trip);
			const keys = Object.keys(w).sort().join() === Object.keys(c.probs).sort().join();
			const off = Math.max(...Object.keys(c.probs).map((k) => Math.abs(w[k] - c.probs[k])));
			worst = Math.max(worst, off);
			t.expect(keys && off <= WEIGHT_TOL, `${c.label}: worst ${off}`);
		}
		return [t.ok(), t.detail(`worst ${worst.toExponential(2)}`)];
	});

	row("P6 draw order: choose takes randf, randf, randi; offset 16 randfn, 32 uniforms (5 situations x 2 lists)", () => {
		const t = tally();
		const situations = new Map();
		for (const r of C.TL_CASES.SITUATION_ROWS) {
			if (!situations.has(r[3])) {
				situations.set(r[3], r);
			}
		}
		const lists = [...new Map(Object.entries(C.PITCH_LIST).map(([lv, l]) => [l.join(), [lv, l]])).values()];
		let seed = 0;
		for (const [want, [balls, strikes, kinds]] of situations) {
			for (const [level, list] of lists) {
				seed += 1;
				const log = [];
				const inner = TL.PlayCount.Rng(mulberry32(seed));
				const rec = {
					randf: () => (log.push("randf"), inner.randf()),
					randi: () => (log.push("randi"), inner.randi()),
					randfn: (mean, sd) => (log.push("randfn"), inner.randfn(mean, sd)),
				};
				const plan = P.choose({ balls, strikes }, kinds, 0, C.DEFAULT_ZONE, rec, TL.Pitcher.practice(list),
					TL.Regulation.EMPTY_BASES, 0, BATS_RIGHT);
				t.expect(plan.situation === want && log.join() === "randf,randf,randi",
					`${want} ${level}: situation ${plan.situation}, choose drew [${log}]`);
				const league = C.LEVEL_LEAGUE[level];
				log.length = 0;
				TL.PitchMiss.offset(TL.PitchMiss.mean_m(league), TL.PitchMiss.POOLED_TILT_DEG, rec);
				t.expect(log.length === OFFSET_RANDFN && log.every((d) => d === "randfn"),
					`${want} ${level}: offset drew ${log.length} [${[...new Set(log)]}]`);
				let uniforms = 0;
				const base = mulberry32(seed);
				const counted = TL.PlayCount.Rng(() => (uniforms += 1, base()));
				TL.PitchMiss.offset(TL.PitchMiss.mean_m(league), TL.PitchMiss.POOLED_TILT_DEG, counted);
				t.expect(uniforms === OFFSET_UNIFORMS, `${want} ${level}: offset took ${uniforms} uniforms`);
			}
		}
		return [t.ok(), t.detail(`situations ${situations.size}, lists ${lists.length}`)];
	});

	row(`P7 the miss: ${MISS_DRAWS} offset draws per league - mean length, long axis, SD ratio, kurtosis`, () => {
		const t = tally();
		const notes = [];
		const leagues = Object.keys(C.LEAGUE_MISS_IN);
		// The long axis (-cos 55, sin 55) as an axis angle in [0, 180), and the SD ratio.
		const wantDeg = (Math.atan2(Math.sin(MISS_TILT_DEG / DEG), -Math.cos(MISS_TILT_DEG / DEG)) * DEG + 180) % 180;
		const wantRatio = MISS_SHORT_SD_IN / MISS_LONG_SD_IN;
		for (let li = 0; li < leagues.length; li++) {
			const league = leagues[li];
			const { len, theta, ratio, kurtosis } = missShape(league, li + 1);
			const gotDeg = (theta * DEG + 180) % 180;
			const axisOff = Math.min(Math.abs(gotDeg - wantDeg), 180 - Math.abs(gotDeg - wantDeg));
			const wantMean = C.LEAGUE_MISS_IN[league] / TL.Units.M_TO_IN;
			const meanOff = len / wantMean - 1;
			t.expect(Math.abs(meanOff) <= MISS_MEAN_REL_TOL, `${league} mean ${len} m, want ${wantMean} m`);
			t.expect(axisOff <= MISS_AXIS_TOL_DEG, `${league} long axis ${gotDeg.toFixed(3)} deg, want ${wantDeg.toFixed(3)}`);
			t.expect(Math.abs(ratio / wantRatio - 1) <= MISS_RATIO_REL_TOL, `${league} SD ratio ${ratio}, want ${wantRatio}`);
			t.expect(Math.abs(kurtosis - MISS_KURTOSIS) <= MISS_KURTOSIS_TOL, `${league} excess kurtosis ${kurtosis}`);
			notes.push(`${league}: mean ${(meanOff * 100).toFixed(3)}%, axis ${gotDeg.toFixed(3)} deg, `
				+ `ratio ${ratio.toFixed(4)}, kurtosis ${kurtosis.toFixed(3)}`);
		}
		return [t.ok(), t.detail(notes.join("; "))];
	});

	row("P8 in_zone on DEFAULT_ZONE at the grown edges written out from BALL_R_M (4 edges x 3 points x on/past)", () => {
		const t = tally();
		const zone = C.DEFAULT_ZONE;
		const { h: x, bottom, top, mid } = grown(zone);
		// Each edge: its three points (middle and both corners) and the outward step.
		const edges = {
			right: [[[x, bottom], [x, mid], [x, top]], [EDGE_PAST_M, 0]],
			left: [[[-x, bottom], [-x, mid], [-x, top]], [-EDGE_PAST_M, 0]],
			bottom: [[[-x, bottom], [0, bottom], [x, bottom]], [0, -EDGE_PAST_M]],
			top: [[[-x, top], [0, top], [x, top]], [0, EDGE_PAST_M]],
		};
		for (const [name, [points, [dx, dy]]] of Object.entries(edges)) {
			for (const [px, py] of points) {
				t.expect(TL.Pitch.in_zone(new TL.Vec2(px, py), zone) === true, `${name} (${px}, ${py}) on the edge is a ball`);
				t.expect(TL.Pitch.in_zone(new TL.Vec2(px + dx, py + dy), zone) === false,
					`${name} (${px}, ${py}) ${EDGE_PAST_M} m past is a strike`);
			}
		}
		return [t.ok(), t.detail()];
	});

	row("P9 the Count's kinds' aim cells on AIM_CELLS (pitch.gd), and aim_cell draws cell randi() % length", () => {
		const t = tally();
		const cellKinds = Object.keys(C.AIM_CELLS).sort().join();
		t.expect(cellKinds === [...COUNT_KINDS].sort().join(), `AIM_CELLS holds [${cellKinds}], want [${COUNT_KINDS}]`);
		for (const [kind, cells] of Object.entries(C.AIM_CELLS)) {
			const ported = TL.Pitch.kind_named(kind);
			t.expect(JSON.stringify(ported?.aim) === JSON.stringify(cells),
				`${kind} aim ${JSON.stringify(ported?.aim)}, want ${JSON.stringify(cells)}`);
			for (let i = 0; i < cells.length; i++) {
				for (const lap of DRAW_LAPS) {
					const r = lap * cells.length + i;
					const drawn = ported ? TL.Pitch.aim_cell(ported, { randi: () => r }) : null;
					t.expect(JSON.stringify(drawn) === JSON.stringify(cells[i]),
						`${kind} randi ${r} drew ${JSON.stringify(drawn)}, want ${JSON.stringify(cells[i])}`);
				}
			}
		}
		return [t.ok(), t.detail()];
	});
}

// `MISS_DRAWS` misses of `league`'s mean through `PitchMiss.offset` (seeded `seed`) and their shape: the mean 2-D
// length (m), the long axis's angle (radians), the short/long SD ratio and the long axis's excess kurtosis.
function missShape(league, seed) {
	const rng = TL.PlayCount.Rng(mulberry32(seed));
	const xs = new Float64Array(MISS_DRAWS);
	const ys = new Float64Array(MISS_DRAWS);
	let len = 0;
	let mx = 0;
	let my = 0;
	for (let i = 0; i < MISS_DRAWS; i++) {
		const [x, y] = TL.PitchMiss.offset(TL.PitchMiss.mean_m(league), TL.PitchMiss.POOLED_TILT_DEG, rng);
		xs[i] = x;
		ys[i] = y;
		len += Math.hypot(x, y);
		mx += x;
		my += y;
	}
	len /= MISS_DRAWS;
	mx /= MISS_DRAWS;
	my /= MISS_DRAWS;
	let sxx = 0;
	let syy = 0;
	let sxy = 0;
	for (let i = 0; i < MISS_DRAWS; i++) {
		const dx = xs[i] - mx;
		const dy = ys[i] - my;
		sxx += dx * dx;
		syy += dy * dy;
		sxy += dx * dy;
	}
	sxx /= MISS_DRAWS;
	syy /= MISS_DRAWS;
	sxy /= MISS_DRAWS;
	const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
	const half = (sxx + syy) / 2;
	const spread = Math.hypot((sxx - syy) / 2, sxy);
	const ratio = Math.sqrt((half - spread) / (half + spread));
	const ux = Math.cos(theta);
	const uy = Math.sin(theta);
	let m2 = 0;
	let m4 = 0;
	for (let i = 0; i < MISS_DRAWS; i++) {
		const p = (xs[i] - mx) * ux + (ys[i] - my) * uy;
		m2 += p * p;
		m4 += p * p * p * p;
	}
	m2 /= MISS_DRAWS;
	m4 /= MISS_DRAWS;
	const kurtosis = m4 / (m2 * m2) - 3;
	return { len, theta, ratio, kurtosis };
}

// The point at `coord` (> 0) along a band edge, stepped down one double at a time until its ring is at or under `e`:
// T11 builds its at-edge point as "the float32 at or just under the edge" (run.gd:750-756); this is that in doubles,
// where the exact edge can round one or two ulps past the ring.
function atOrUnder(pointAt, coord, e, zone) {
	const bits = new Float64Array([coord]);
	const word = new BigInt64Array(bits.buffer);
	for (let step = 0; step < EDGE_MAX_STEPS && TL.AttackZones.ring_of(pointAt(bits[0]), zone) > e; step++) {
		word[0] -= 1n;
	}
	return pointAt(bits[0]);
}

if (failures.length === 0) {
	console.log(`PITCH: PASS ${passed()}`);
} else {
	console.log(`PITCH: FAIL ${failures.map((n) => n.split(" ")[0]).join(" ")}`);
	process.exitCode = 1;
}
