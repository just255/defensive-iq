// Tin League's play layer, the part that decides outs, hits and runs, ported from GDScript to a classic
// browser script for the Count (sub-sheet 5b).
//
// Source: E:/dev/tin-league (read-only). Loads AFTER tl-physics.js and uses its chain (TL.Flight, TL.Field, TL.Launch,
// TL.Park, TL.Vec3, ...); never re-describes it. Every constant is TL's, cited `file.gd:line`, with TL's reason shortened.
// Every function keeps TL's name (snake_case), so this file reads against the source. No import/export, no DOM, no
// three.js. It REPLACES `globalThis.TL` with a frozen copy holding tl-physics.js's members plus the ones below
// (tl-physics.js freezes TL, so it cannot be added to in place).
//
// Ported: sim/physics/ball.gd, bounce.gd (off_ground, roll_step), surface.gd (the surfaces, the fence and foul-wall
// rebounds, the poles), park.gd's ground part (the foul wall, the closed field, the lips) and data/park.json's polygons;
// sim/play/body.gd, defense.gd (+ data/defense.json), read.gd, field_clamp.gd, covers.gd, outs.gd, throw.gd, choice.gd,
// runners.gd, play_end.gd, scorer.gd, play.gd; sim/rules/play_resolve.gd and the few sim/rules values they read.
//
// Differences from TL, all deliberate (each repeated where it applies):
// - THE PARK IS A PARAMETER. Every fence, wall, field or surface question goes to a `park` object (last argument,
//   default `TL_PARK`, Tin League's own park). The Count uses its drawn fence and backstop.
// - HOME IS COVERED on an infield ball only with a runner on second or third (TL always covers it); with nobody there
//   the catcher backs up first (Covers).
// - WHICH OUT (Choice.pick): TL always plays the lead runner it can get. Here, with two out the surest force wins, and
//   with fewer the force at second comes first while the batter can still be doubled up; otherwise TL's lead runner.
// - THE CUTOFF: on a ball an outfielder fields, the middle infielder who does not cover second stands on the line to a
//   base, `Covers.CUTOFF_FRACTION` of the way (`Covers.cutoff`, `cutoff_spot`), and every throw from that outfielder goes
//   to him (`Play._choose`). The base is the first one the LEAD runner cannot reach in time, else home
//   (`Choice.line_up`, `Runners.bases_ahead`). TL has no cutoff man: its outfielder throws to a base.
// - A RUNNER TIMES THE RELAY: while that outfielder has the ball, or is about to, a runner's read goes by the throw through
//   the cutoff man (`Play._relayed`), not by one straight to the base.
// - BACKUP JOBS: every man with no ball, base or cutoff to see to backs up a throw or a fielder, or shades toward the ball
//   (`Covers.support`, `spot_for`). In TL he stays on his spot.
// - EARLY RUNNER READS: a runner who waits on a ball in the air leaves as soon as he is sure it drops, not when it lands
//   (`Runners.READS_AIR`, `watches_air`, `sure_it_drops`, `Read.in_air`, `Play._read_air`).
// - A RUNNER'S CAUTION is his own, by his aggressiveness (`Runners.margin_of`); TL's margin is the same for all.
// - TWO MEN MAY RUN HOME one behind the other (`Runners.cap_behind`), and a man held up by the one ahead looks again when
//   that one goes on (`Runners.base_opens`). In TL the second man stops one base short.
// - NO THROW AFTER THE LAST RUNNER is done: one not yet released is chosen again, and held (`Play._defend`).
// - REACTIONS are slower (`Body.REACT_OF_MEAN`, `REACT_IF_MEAN`), and the pitcher and the catcher need a moment more to be
//   set (`Body.SET_PENALTY`).
// - A POP-UP OR INFIELD FLY sends the man on first back to his base, as TL's others go; TL sends him halfway and he is
//   doubled off. Only a fly ball to the outfield takes him halfway.
// - J2's checks of the finished play (`PlayEnd.checked` -> sim/rules/play_check.gd, play_resolve.gd) are not ported:
//   `run()` returns the play unchecked.
// - Random: Godot's RandomNumberGenerator is `Rng(uniform)` over the page's seeded uniform in [0,1); `randfn` is
//   Box-Muller from two uniforms per call, log's draw first (Godot's own randfn is Box-Muller of two `randd()` draws,
//   INFERRED from Godot's source, not opened here); `1 - u` keeps log's argument in (0, 1]. Draw ORDER is TL's: the nine
//   fielders' reactions in position order 1-9, then each runner decision's error as the play reaches it.
//   `randi` is `floor(uniform * 2^32)`, Godot's uint32 (tl-pitching's aim cell).
// - Dictionaries become plain objects; an empty Dictionary that means "none" becomes `null`.
// A new copy from Tin League would erase every one of these differences.
(function () {
	"use strict";

	const TL0 = globalThis.TL;
	if (!TL0 || !TL0.Flight) {
		throw new Error("tl-play.js needs tl-physics.js loaded first");
	}
	const { Vec2, Vec3, Field, Air, Flight, Launch, Park, Bat, BallType, Teams } = TL0;
	const U = TL0.Units;

	// ---- GDScript built-ins, from tl-physics.js (their one home) ----
	const { clampf, deg_to_rad, rad_to_deg } = TL0.Builtins;

	// A Vec3 that is exactly zero (Godot's `v == Vector3.ZERO`).
	function is_zero3(v) {
		return v.x === 0.0 && v.y === 0.0 && v.z === 0.0;
	}

	// The ground point of a Vec3 as a Vec2 (x, z).
	function flat(p) {
		return new Vec2(p.x, p.z);
	}

	// ---- Godot's RandomNumberGenerator over an injected uniform generator ----
	function Rng(uniform) {
		return {
			randf: uniform,
			randfn(mean, sd) {
				const u_log = 1.0 - uniform();
				const u_cos = uniform();
				return mean + sd * Math.cos(2.0 * Math.PI * u_cos) * Math.sqrt(-2.0 * Math.log(u_log));
			},
			randi() { return Math.floor(uniform() * 4294967296); },
		};
	}

	// ---- sim/rules: the values the play reads (regulation.gd:22-45, bases.gd) ----
	const Regulation = {
		OUTS_PER_HALF: 3,
		// Bases 0 (the batter) to 4 (home, scored) (regulation.gd:22-27).
		HOME_PLATE: 4,
		LAST_BASE: 3,
		EMPTY: -1,
		EMPTY_BASES: Object.freeze([-1, -1, -1]),
		WHO: Object.freeze(["batter", "r1", "r2", "r3"]),
		// 9.05, 9.06; the ground-rule double is two bases (regulation.gd:35-37).
		HIT_BASES: Object.freeze({ single: 1, double: 2, triple: 3, home_run: 4, ground_rule_double: 2 }),
		OUT_HOW: Object.freeze(["caught", "tag", "base", "appeal"]),
		// The hit worth `bases`, never "ground_rule_double" (regulation.gd:61-67).
		hit_for_bases(bases) {
			for (const hit of Object.keys(Regulation.HIT_BASES)) {
				if (hit !== "ground_rule_double" && Regulation.HIT_BASES[hit] === bases) {
					return hit;
				}
			}
			return "";
		},
	};

	const Bases = {
		// The base a play's `who` began on (bases.gd:9-12).
		start_of(who) {
			return Regulation.WHO.indexOf(who);
		},
		// The base numbers (1..3, in that order) that hold a runner (bases.gd:19-25).
		occupied(bases) {
			return [1, 2, 3].filter((base) => bases[base - 1] !== Regulation.EMPTY);
		},
		// A walk: the batter takes first, each forced runner moves up one, a man forced from third scores. Returns
		// {bases, scored}, the slots that scored (bases.gd:39-56).
		award_first(bases, batter_slot) {
			const after = bases.slice();
			const scored = [];
			for (let base = Regulation.LAST_BASE; base > 0; base--) {
				const slot = bases[base - 1];
				if (slot === Regulation.EMPTY || !Bases.forced(bases, base)) {
					continue;
				}
				if (base === Regulation.LAST_BASE) {
					scored.push(slot);
				} else {
					after[base] = slot;
				}
				after[base - 1] = Regulation.EMPTY;
			}
			after[0] = batter_slot;
			return { bases: after, scored: scored };
		},
		// FORCE PLAY: forced only when every base behind him is occupied (bases.gd:28-36).
		forced(bases, base) {
			for (let b = 1; b < base; b++) {
				if (bases[b - 1] === Regulation.EMPTY) {
					return false;
				}
			}
			return true;
		},
	};

	// ---- data/park.json: the ground plan, verbatim (play-check.mjs compares every number with the file). `wall` is
	// TL.Park.FENCE and `wall_h` TL.Park.FENCE_H (tl-physics.js); `warning_track` and `fair_grass` are home plus that
	// same wall (park.json:11-12), so they are built from it below, not typed twice. ----
	const PARK_JSON = Object.freeze({
		poles: [[-70.045998, -70.045998], [71.123628, -71.123628]],
		pole_h: 13.716,
		home_circle: [[0.0, -3.9624], [0.517197, -3.928501], [1.025545, -3.827384], [1.516345, -3.66078], [1.9812, -3.431539], [2.412156, -3.143583], [2.80184, -2.80184], [3.143583, -2.412156], [3.431539, -1.9812], [3.66078, -1.516345], [3.827384, -1.025545], [3.928501, -0.517197], [3.9624, 0.0], [3.928501, 0.517197], [3.827384, 1.025545], [3.66078, 1.516345], [3.431539, 1.9812], [3.143583, 2.412156], [2.80184, 2.80184], [2.412156, 3.143583], [1.9812, 3.431539], [1.516345, 3.66078], [1.025545, 3.827384], [0.517197, 3.928501], [0.0, 3.9624], [-0.517197, 3.928501], [-1.025545, 3.827384], [-1.516345, 3.66078], [-1.9812, 3.431539], [-2.412156, 3.143583], [-2.80184, 2.80184], [-3.143583, 2.412156], [-3.431539, 1.9812], [-3.66078, 1.516345], [-3.827384, 1.025545], [-3.928501, 0.517197], [-3.9624, 0.0], [-3.928501, -0.517197], [-3.827384, -1.025545], [-3.66078, -1.516345], [-3.431539, -1.9812], [-3.143583, -2.412156], [-2.80184, -2.80184], [-2.412156, -3.143583], [-1.9812, -3.431539], [-1.516345, -3.66078], [-1.025545, -3.827384], [-0.517197, -3.928501]],
		mound: [[0.0, -20.7264], [0.358059, -20.702932], [0.709992, -20.632928], [1.049777, -20.517586], [1.3716, -20.358881], [1.669954, -20.159527], [1.939735, -19.922935], [2.176327, -19.653154], [2.375681, -19.3548], [2.534386, -19.032977], [2.649728, -18.693192], [2.719732, -18.341259], [2.7432, -17.9832], [2.719732, -17.625141], [2.649728, -17.273208], [2.534386, -16.933423], [2.375681, -16.6116], [2.176327, -16.313246], [1.939735, -16.043465], [1.669954, -15.806873], [1.3716, -15.607519], [1.049777, -15.448814], [0.709992, -15.333472], [0.358059, -15.263468], [0.0, -15.24], [-0.358059, -15.263468], [-0.709992, -15.333472], [-1.049777, -15.448814], [-1.3716, -15.607519], [-1.669954, -15.806873], [-1.939735, -16.043465], [-2.176327, -16.313246], [-2.375681, -16.6116], [-2.534386, -16.933423], [-2.649728, -17.273208], [-2.719732, -17.625141], [-2.7432, -17.9832], [-2.719732, -18.341259], [-2.649728, -18.693192], [-2.534386, -19.032977], [-2.375681, -19.3548], [-2.176327, -19.653154], [-1.939735, -19.922935], [-1.669954, -20.159527], [-1.3716, -20.358881], [-1.049777, -20.517586], [-0.709992, -20.632928], [-0.358059, -20.702932]],
		infield_grass: [[-2.079636, -3.372793], [-1.595415, -3.627019], [-1.080801, -3.812149], [-0.545597, -3.924658], [0.0, -3.9624], [0.545597, -3.924658], [1.080801, -3.812149], [1.595415, -3.627019], [2.079636, -3.372793], [16.024561, -17.317718], [15.770334, -17.801938], [15.585204, -18.316552], [15.472696, -18.851756], [15.434953, -19.397353], [15.472696, -19.942951], [15.585204, -20.478154], [15.770334, -20.992768], [16.024561, -21.476989], [2.079636, -35.421914], [1.595415, -35.167688], [1.080801, -34.982557], [0.545597, -34.870049], [0.0, -34.832306], [-0.545597, -34.870049], [-1.080801, -34.982557], [-1.595415, -35.167688], [-2.079636, -35.421914], [-16.024561, -21.476989], [-15.770334, -20.992768], [-15.585204, -20.478154], [-15.472696, -19.942951], [-15.434953, -19.397353], [-15.472696, -18.851756], [-15.585204, -18.316552], [-15.770334, -17.801938], [-16.024561, -17.317718]],
		infield_skin: [[-0.646578, 0.646578], [-27.80756, -26.514403], [-27.538792, -27.388296], [-27.032755, -28.817302], [-26.452622, -30.217866], [-25.799985, -31.586149], [-25.076632, -32.9184], [-24.284545, -34.210968], [-23.425896, -35.46031], [-22.503038, -36.663001], [-21.518502, -37.815746], [-20.474984, -38.915384], [-19.375346, -39.958902], [-18.222601, -40.943438], [-17.01991, -41.866296], [-15.770568, -42.724945], [-14.478, -43.517032], [-13.145749, -44.240385], [-11.777466, -44.893022], [-10.376902, -45.473155], [-8.947896, -45.979192], [-7.494364, -46.409748], [-6.020291, -46.763642], [-4.529716, -47.039904], [-3.026726, -47.237776], [-1.51544, -47.356717], [0.0, -47.3964], [1.51544, -47.356717], [3.026726, -47.237776], [4.529716, -47.039904], [6.020291, -46.763642], [7.494364, -46.409748], [8.947896, -45.979192], [10.376902, -45.473155], [11.777466, -44.893022], [13.145749, -44.240385], [14.478, -43.517032], [15.770568, -42.724945], [17.01991, -41.866296], [18.222601, -40.943438], [19.375346, -39.958902], [20.474984, -38.915384], [21.518502, -37.815746], [22.503038, -36.663001], [23.425896, -35.46031], [24.284545, -34.210968], [25.076632, -32.9184], [25.799985, -31.586149], [26.452622, -30.217866], [27.032755, -28.817302], [27.538792, -27.388296], [27.80756, -26.514403], [0.646578, 0.646578]],
		warning_inner: [[0.0, 0.0], [-66.813106, -66.813106], [-59.994656, -78.186558], [-51.308, -88.868063], [-40.824669, -98.559469], [-28.399696, -105.989109], [-14.720222, -111.811186], [0.0, -115.824], [14.760006, -112.113378], [28.557472, -106.577937], [41.174594, -99.404264], [51.8668, -89.835933], [60.798708, -79.234419], [67.890736, -67.890736]],
		foul_wall: [[71.123628, -71.123628], [42.027599, -33.406553], [33.406553, -10.129729], [18.750775, 4.526049], [12.192, 16.1544], [-12.192, 16.1544], [-18.750775, 4.526049], [-33.406553, -10.129729], [-42.027599, -33.406553], [-70.045998, -70.045998]],
		foul_wall_kind: ["side", "side", "dugout", "side", "backstop", "side", "dugout", "side", "side"],
		side_wall_h: 1.2192,
		net_h: 7.3152,
		dugout_open_h: 1.0668,
		dugout_roof_h: 1.2192,
		dugout_lip_d: 0.6096,
		stands_aisle_d: 2.1336,
		dugout_lips: [[[33.406553, -10.129729], [18.750775, 4.526049], [19.181827, 4.957101], [33.837605, -9.698677]], [[-18.750775, 4.526049], [-33.406553, -10.129729], [-33.837605, -9.698677], [-19.181827, 4.957101]]],
		foul_track: [[[45.861001, -45.861001], [71.123628, -71.123628], [42.027599, -33.406553], [33.406553, -10.129729], [18.750775, 4.526049], [12.192, 16.1544], [-12.192, 16.1544], [-18.750775, 4.526049], [-33.406553, -10.129729], [-42.027599, -33.406553], [-70.045998, -70.045998], [-45.58473, -45.58473], [-37.978693, -35.638374], [-29.466504, -12.655465], [-15.075734, 1.735306], [-9.521647, 11.5824], [9.521647, 11.5824], [15.075734, 1.735306], [29.466504, -12.655465], [37.982127, -35.647645]]],
	});

	// [[x, z], ...] -> [Vec2, ...].
	function vec2s(points) {
		return points.map((p) => new Vec2(p[0], p[1]));
	}

	// ---- sim/physics/park.gd's ground part: the per-edge geometry every park shares ----
	// The foul-wall edge kinds (park.json's `foul_wall_kind`): TL's park and the Count's spread them.
	const WALL_KIND = Object.freeze({ SIDE: "side", BACKSTOP: "backstop", DUGOUT: "dugout" });
	const ParkGeom = {
		// Even-odd ray cast (park.gd:226-244).
		inside(poly, x, z) {
			const n = poly.length;
			if (n < 3) {
				return false;
			}
			let hit = false;
			let j = n - 1;
			for (let i = 0; i < n; i++) {
				const a = poly[i];
				const b = poly[j];
				if ((a.y > z) !== (b.y > z)) {
					const t = (z - a.y) / (b.y - a.y);
					if (x < a.x + t * (b.x - a.x)) {
						hit = !hit;
					}
				}
				j = i;
			}
			return hit;
		},
		// The clamped projection onto segment a->b, 0 at a, 1 at b (park.gd:247-253).
		segment_t(p, a, b) {
			const ab = b.sub(a);
			return clampf(p.sub(a).dot(ab) / ab.length_squared(), 0.0, 1.0);
		},
		closest_on_segment(p, a, b) {
			return a.lerp(b, ParkGeom.segment_t(p, a, b));
		},
		// The unit normal of edge a->b that points at home plate, the inside (park.gd:262-271).
		inward(a, b) {
			const ab = b.sub(a);
			let perp = new Vec2(-ab.y, ab.x).normalized();
			if (perp.dot(a.mul(-1.0)) < 0.0) {
				perp = perp.mul(-1.0);
			}
			return perp;
		},
		// The nearest point to `p` on the boundaries of `polys` (park.gd:302-316's loop).
		nearest_on(polys, p) {
			let best = new Vec2(Infinity, Infinity);
			let best_d = Infinity;
			for (const poly of polys) {
				const n = poly.length;
				for (let i = 0; i < n; i++) {
					const q = ParkGeom.closest_on_segment(p, poly[i], poly[(i + 1) % n]);
					const d = p.sub(q).length_squared();
					if (d < best_d) {
						best = q;
						best_d = d;
					}
				}
			}
			return best;
		},
		// Foul-wall edge k's normal out of the field (park.gd:274-276).
		out_normal(wall, k) {
			return ParkGeom.inward(wall[k], wall[k + 1]).mul(-1.0);
		},
		// The foul-wall edge step a->b crosses OUTWARD, {edge, t}, or null (park.gd:319-340).
		foul_crossing(wall, a, b) {
			const r = b.sub(a);
			let best = null;
			for (let k = 0; k < wall.length - 1; k++) {
				const e = wall[k];
				const s = wall[k + 1].sub(e);
				const den = r.cross(s);
				if (den === 0.0 || r.dot(ParkGeom.out_normal(wall, k)) <= 0.0) {
					continue;
				}
				const t = e.sub(a).cross(s) / den;
				const u = e.sub(a).cross(r) / den;
				if (t < 0.0 || t > 1.0 || u < 0.0 || u > 1.0) {
					continue;
				}
				if (best === null || t < best.t) {
					best = { edge: k, t: t };
				}
			}
			return best;
		},
	};

	// A park.json key's polygons: one polygon, or a list of them (surface.gd:335-341).
	function shapes(value) {
		const nested = value.length > 0 && Array.isArray(value[0]) && value[0].length > 0 && Array.isArray(value[0][0]);
		return (nested ? value : [value]).map(vec2s);
	}

	// ---- Tin League's park: tl-physics.js's fence (TL.Park) plus the ground part of park.gd and park.json ----
	const TL_PARK = (function () {
		const fence = Park.FENCE;
		const home_and_wall = [Vec2.ZERO].concat(fence);
		const foul_wall = vec2s(PARK_JSON.foul_wall);
		const lips = shapes(PARK_JSON.dugout_lips);
		// FENCE and then FOUL_WALL without its two end points: the closed field (park.gd:30-35, 120-142).
		const field = fence.concat(foul_wall.slice(1, -1));
		const polys = {
			home_circle: shapes(PARK_JSON.home_circle),
			mound: shapes(PARK_JSON.mound),
			infield_grass: shapes(PARK_JSON.infield_grass),
			infield_skin: shapes(PARK_JSON.infield_skin),
			warning_inner: shapes(PARK_JSON.warning_inner),
			warning_track: [home_and_wall],
			fair_grass: [home_and_wall],
			foul_track: shapes(PARK_JSON.foul_track),
			dugout_lips: lips,
		};
		const park = {
			name: "Tin League",
			FENCE_H: Park.FENCE_H,
			CAP_DEPTH: Park.CAP_DEPTH,
			solve: Park.solve,
			radius_at: Park.radius_at,
			clears: Park.clears,
			over_top: Park.over_top,
			// The poles are the fence's two ends (park.gd:75-78; park.json:2,4).
			POLES: [fence[0], fence[fence.length - 1]],
			POLE_H: PARK_JSON.pole_h,
			// Half the drawn 0.35 m pole box (park.gd:57).
			POLE_HALF: 0.175,
			...WALL_KIND,
			SIDE_WALL_H: PARK_JSON.side_wall_h,
			NET_H: PARK_JSON.net_h,
			DUGOUT_OPEN_H: PARK_JSON.dugout_open_h,
			DUGOUT_ROOF_H: PARK_JSON.dugout_roof_h,
			DUGOUT_LIP_D: PARK_JSON.dugout_lip_d,
			STANDS_AISLE_D: PARK_JSON.stands_aisle_d,
			FOUL_WALL: foul_wall,
			FOUL_WALL_KIND: PARK_JSON.foul_wall_kind,
			DUGOUT_LIPS: lips,
			FIELD: field,
			// Is ground point (x, z) inside any polygon of surface layer `key` (surface.gd:258-264)?
			in_layer(key, x, z) {
				for (const poly of polys[key] || []) {
					if (ParkGeom.inside(poly, x, z)) {
						return true;
					}
				}
				return false;
			},
			// The inward normal of the fence panel nearest `p`, y 0 (surface.gd:532-556).
			wall_normal(p) {
				let bd = Infinity;
				let best = Vec2.ZERO;
				for (let i = 0; i < fence.length - 1; i++) {
					const a = fence[i];
					const b = fence[i + 1];
					if (b.sub(a).length_squared() < 0.000001) {
						continue;
					}
					const d = p.sub(ParkGeom.closest_on_segment(p, a, b)).length_squared();
					if (d < bd) {
						bd = d;
						best = ParkGeom.inward(a, b);
					}
				}
				return best.x === 0.0 && best.y === 0.0 ? Vec3.ZERO : new Vec3(best.x, 0.0, best.y);
			},
			// Foul-wall edge k's normal out of the field (ParkGeom.out_normal).
			out_normal(k) {
				return ParkGeom.out_normal(foul_wall, k);
			},
			// How far `p` lies past edge k's LINE, perpendicular (park.gd:279-283).
			behind(p, k) {
				return p.sub(foul_wall[k]).dot(park.out_normal(k));
			},
			// On the field of play: FIELD, or with `lips` either dugout lip (park.gd:286-299).
			in_field(p, with_lips) {
				const list = with_lips ? [field].concat(lips) : [field];
				return list.some((poly) => ParkGeom.inside(poly, p.x, p.y));
			},
			// `p` on the field, else the nearest point of its boundary (park.gd:302-316).
			nearest_in_field(p, with_lips) {
				if (park.in_field(p, with_lips)) {
					return p;
				}
				return ParkGeom.nearest_on(with_lips ? [field].concat(lips) : [field], p);
			},
			// The foul-wall edge step a->b crosses OUTWARD, {edge, t}, or null (ParkGeom.foul_crossing).
			foul_crossing(a, b) {
				return ParkGeom.foul_crossing(foul_wall, a, b);
			},
			// The ball's HIGHEST point below the roof's underside (park.gd:220-224).
			under_roof(centre_y, ball_r) {
				return centre_y + ball_r < PARK_JSON.dugout_open_h;
			},
		};
		return Object.freeze(park);
	})();

	// TL's warning track is 15 ft wide: the wall minus warning_inner at center field (park.json:10-11, measured from
	// TL's data at bearing 0, never typed).
	const TRACK_WIDTH_M = (function () {
		const centre = PARK_JSON.warning_inner.find((p) => p[0] === 0.0 && p[1] < 0.0);
		return Park.solve(0.0) - Math.abs(centre[1]);
	})();
	// The Count shares Tin League's infield.
	const INFIELD_LAYERS = ["home_circle", "mound", "infield_grass", "infield_skin"];

	// The backstop the Count draws and plays against (SHEET-9): PARK_JSON's "backstop" foul-wall edge (TL's 80 ft
	// segment, centered on the line through home), the padded wall's and the net's heights.
	const BACKSTOP = (function () {
		const k = PARK_JSON.foul_wall_kind.indexOf(WALL_KIND.BACKSTOP);
		const a = PARK_JSON.foul_wall[k];
		const b = PARK_JSON.foul_wall[k + 1];
		return Object.freeze({ halfWidth: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.0, wallH: PARK_JSON.side_wall_h,
			netH: PARK_JSON.net_h, distanceFt: 60 });
	})();

	const WALL_FT = 400;
	// The Count's fence and backstop, with Tin League's infield and warning track.
	const COUNT_PARK = (function () {
		const D = BACKSTOP.distanceFt / U.M_TO_FT;
		const R = WALL_FT / U.M_TO_FT;
		const infield = Object.fromEntries(INFIELD_LAYERS.map((key) => [key, shapes(PARK_JSON[key])]));
		// The backstop: one foul-wall edge, kind backstop, D behind the plate's back point (+x to -x, as TL's edge 4->5),
		// and the strip behind it, as wide as it, which is out of the field (the stand behind home stands there).
		const wall = [new Vec2(BACKSTOP.halfWidth, D), new Vec2(-BACKSTOP.halfWidth, D)];
		const behind_backstop = (p) => Math.abs(p.x) < BACKSTOP.halfWidth && p.y > D;
		const park = {
			name: "Count",
			FENCE_H: 3.0,
			CAP_DEPTH: Park.CAP_DEPTH,
			...WALL_KIND,
			NET_H: BACKSTOP.netH,
			// The fence's radius along a bearing, -1 past the foul lines (park.gd:144-148's contract).
			solve(bearing_deg) {
				return Math.abs(bearing_deg) <= Field.FOUL_LINE_DEG ? park.radius_at(bearing_deg) : -1.0;
			},
			// Past either foul line, use that line's distance.
			radius_at(bearing_deg) {
				return R * Park.rounded_fence(bearing_deg).share;
			},
			over_top: Park.over_top,
			clears(centre_y, ball_r) {
				return Park.over_top(centre_y, ball_r, park.FENCE_H);
			},
			POLES: [],
			FOUL_WALL: wall,
			FOUL_WALL_KIND: [WALL_KIND.BACKSTOP],
			in_layer(key, x, z) {
				if (infield[key]) {
					return infield[key].some((poly) => ParkGeom.inside(poly, x, z));
				}
				const p = new Vec3(x, 0.0, z);
				const d = Field.ground_distance(p);
				const radius = park.solve(Field.bearing_of(p));
				if (key === "warning_inner") {
					return d < radius - TRACK_WIDTH_M;
				}
				if (key === "warning_track" || key === "fair_grass") {
					return d < radius;
				}
				return false;
			},
			// The radius and its perpendicular give the inward normal to the curve.
			wall_normal(p) {
				const n = p.normalized();
				const bearing = rad_to_deg(Math.atan2(p.x, -p.y));
				const { share, slope } = Park.rounded_fence(bearing);
				return new Vec3(-share * n.x - slope * n.y, 0.0, -share * n.y + slope * n.x).normalized();
			},
			// The field of play: everything but beyond the fence (which stands only between the foul lines) and the
			// strip behind the backstop.
			in_field(p) {
				const g = new Vec3(p.x, 0.0, p.y);
				const radius = park.solve(Field.bearing_of(g));
				return (radius < 0.0 || Field.ground_distance(g) <= radius) && !behind_backstop(p);
			},
			// `p` on the field; else the strip's nearer edge; else the nearer of the fence (radially) and the foul line
			// past the fence's end.
			nearest_in_field(p) {
				if (park.in_field(p)) {
					return p;
				}
				// In the strip: the nearer of its front (the backstop line) and its side, the front on a tie.
				if (behind_backstop(p)) {
					const front = new Vec2(p.x, D);
					const side = new Vec2(p.x >= 0.0 ? BACKSTOP.halfWidth : -BACKSTOP.halfWidth, p.y);
					return p.sub(front).length_squared() <= p.sub(side).length_squared() ? front : side;
				}
				const g = new Vec3(p.x, 0.0, p.y);
				const on_fence = p.normalized().mul(park.radius_at(Field.bearing_of(g)));
				const side = Field.line_side(g);
				const line_bearing = side * Field.FOUL_LINE_DEG;
				const line = Field.ground_point(line_bearing, Math.max(park.radius_at(line_bearing), Field.along_line(g, side)));
				const on_line = flat(line);
				return p.sub(on_fence).length_squared() <= p.sub(on_line).length_squared() ? on_fence : on_line;
			},
			out_normal(k) {
				return ParkGeom.out_normal(wall, k);
			},
			foul_crossing(a, b) {
				return ParkGeom.foul_crossing(wall, a, b);
			},
		};
		return Object.freeze(park);
	})();

	// ---- sim/physics/surface.gd: what the ball bounces on, the fence and foul-wall rebounds, the poles ----
	const Surface = {
		// Outfield grass; `roll` player-validated, `restitution`/`bite` measured (surface.gd:86-105).
		GRASS: Object.freeze({ name: "grass", restitution: 0.45, friction: 0.55, roll: 0.34, bite: 0.679 }),
		// Skinned dirt: livelier, and slick so the ball skids (surface.gd:107-115).
		SKIN: Object.freeze({ name: "skin", restitution: 0.55, friction: 0.38, roll: 0.232, bite: 0.781 }),
		// The infield cut, a touch faster to roll on (surface.gd:117-124).
		INFIELD_GRASS: Object.freeze({ name: "infield grass", restitution: 0.45, friction: 0.55, roll: 0.29, bite: 0.679 }),
		// The warning track is skinned dirt, not the deadest thing in the park (surface.gd:126-142).
		TRACK: Object.freeze({ name: "warning track", restitution: 0.52, friction: 0.42, roll: 0.265, bite: 0.750 }),
		// UNMEASURED: padded walls deaden the ball (surface.gd:370-373); the padding grabs (:375-376).
		WALL_RESTITUTION: 0.35,
		WALL_TANGENT_KEEP: 0.75,
		BALL_CLEAR: 0.02,

		// Which surface is at a ground point, outermost last; grass when no layer holds it (surface.gd:226-236).
		at(x, z, park = TL_PARK) {
			for (const layer of Surface.LAYERS) {
				if (park.in_layer(layer[0], x, z)) {
					return layer[1];
				}
			}
			return Surface.GRASS;
		},
		// How far the fence is along `bearing_deg`, or -1 (surface.gd:400-408).
		wall_radius_at(bearing_deg, park = TL_PARK) {
			return park.solve(bearing_deg);
		},
		// Touching the fence: the ball is a sphere, contact at radius - BALL_R (surface.gd:431-457).
		beyond_wall(at, park = TL_PARK) {
			if (park.clears(at.y, Bat.BALL_R)) {
				return false;
			}
			const g = flat(at);
			if (g.length() < 1.0) {
				return false;
			}
			const r = Surface.wall_radius_at(rad_to_deg(Math.atan2(at.x, -at.z)), park);
			if (r < 0.0) {
				return false;
			}
			return g.length() > r - Bat.BALL_R;
		},
		// Put the ball back along its own bearing inside the radius that judged it, and bounce it off the panel's
		// normal; `[pos, vel, hit]` (surface.gd:460-495).
		wall_bounce(pos, vel, park = TL_PARK) {
			if (!Surface.beyond_wall(pos, park)) {
				return [pos, vel, false];
			}
			const bearing = rad_to_deg(Math.atan2(pos.x, -pos.z));
			const r = Surface.wall_radius_at(bearing, park);
			if (r < 0.0) {
				return [pos, vel, false];
			}
			const a = deg_to_rad(bearing);
			const ray = new Vec2(Math.sin(a), -Math.cos(a));
			const inside_r = Math.max(0.5, r - Bat.BALL_R - Surface.BALL_CLEAR);
			const back = new Vec3(ray.x * inside_r, pos.y, ray.y * inside_r);
			const n = park.wall_normal(flat(pos));
			if (is_zero3(n)) {
				return [back, vel, true];
			}
			return [back, Surface.reflect_off_wall(vel, n), true];
		},
		// The one rebound for every wall (surface.gd:498-509).
		reflect_off_wall(vel, n) {
			const vn = vel.dot(n);
			let v = vel;
			if (vn < 0.0) {
				const normal_part = n.mul(vn);
				const tangent = vel.sub(normal_part);
				v = tangent.mul(Surface.WALL_TANGENT_KEEP).sub(normal_part.mul(Surface.WALL_RESTITUTION));
			}
			return v;
		},
		// Off foul-wall edge k: back along the edge's normal, then the one rebound (surface.gd:512-521).
		foul_wall_bounce(at, k, vel, park = TL_PARK) {
			const inward = park.out_normal(k).mul(-1.0);
			const n = new Vec3(inward.x, 0.0, inward.y);
			return [at.add(n.mul(Bat.BALL_R + Surface.BALL_CLEAR)), Surface.reflect_off_wall(vel, n)];
		},
		// Which pole the segment swept, or -1: swept, because a point test tunnels (surface.gd:592-622).
		pole_swept(from, to, park = TL_PARK) {
			const reach = park.POLE_HALF + Bat.BALL_R;
			const a = flat(from);
			const b = flat(to);
			const l2 = b.sub(a).length_squared();
			for (let i = 0; i < park.POLES.length; i++) {
				const c = park.POLES[i];
				let t = 0.0;
				if (l2 > 0.000001) {
					t = ParkGeom.segment_t(c, a, b);
				}
				if (a.lerp(b, t).distance_to(c) > reach) {
					continue;
				}
				const y = from.y + (to.y - from.y) * t;
				if (y >= 0.0 && y <= park.POLE_H) {
					return i;
				}
			}
			return -1;
		},
	};
	// Tested outermost-last: the layers are stacked areas, not a partition (surface.gd:200-220).
	Surface.LAYERS = Object.freeze([
		["home_circle", Surface.SKIN],
		["mound", Surface.SKIN],
		["infield_grass", Surface.INFIELD_GRASS],
		["infield_skin", Surface.SKIN],
		["warning_inner", Surface.GRASS],
		["warning_track", Surface.TRACK],
		["fair_grass", Surface.GRASS],
		["foul_track", Surface.TRACK],
		["dugout_lips", Surface.SKIN],
	]);

	// ---- sim/physics/bounce.gd: the bounce (Cross's rigid-sphere oblique impact) and the roll ----
	const Bounce = {
		R: Bat.BALL_R,
		// A solid uniform sphere (bounce.gd:32-35).
		I_OVER_MR2: 0.4,
		// The normal approach speed the measured COR is at, 40.2 * sin(0.44) (bounce.gd:66-71).
		REST_REF_VN: 17.06,
		// Restitution falls as the ball presses harder; only ever reduces (bounce.gd:73-92).
		REST_FADE: 0.70,
		// THE FALLBACK ONLY: every real bounce reads its surface (bounce.gd:111-125).
		RESTITUTION: 0.50,
		FRICTION: 0.50,
		BITE: 0.85,
		// sin(0.44 rad), the angle `bite` is calibrated at (bounce.gd:127-133).
		SIN_TEST_ANGLE: 0.42594,
		// The floor is what lets a skipping ball settle (bounce.gd:135-140).
		DIG_MIN: 0.45,
		DIG_MAX: 1.80,
		ROLL_RESIST: 0.20,
		// Below this a bounce is not a bounce (Zeno) (bounce.gd:150-153).
		MIN_BOUNCE_MS: 0.35,
		// Below this the ball is stopped (bounce.gd:155-160).
		STOP_MS: 0.90,
		GROUND_Y: Flight.GROUND_Y,

		_rest_at(surf, vn) {
			const e = Number(surf.restitution !== undefined ? surf.restitution : Bounce.RESTITUTION);
			const v = Math.abs(vn);
			if (v <= Bounce.REST_REF_VN || v < 0.001) {
				return e;
			}
			return e * Math.pow(Bounce.REST_REF_VN / v, Bounce.REST_FADE);
		},
		// One bounce: grip or slide is decided, not picked; the surface gives way by how steeply the ball arrives
		// (bounce.gd:166-250).
		off_ground(vel, spin, surf = {}) {
			const vn = vel.y;
			if (vn >= 0.0) {
				return [vel, spin];
			}
			const e = Bounce._rest_at(surf, vn);
			const mu = Number(surf.friction !== undefined ? surf.friction : Bounce.FRICTION);
			const r = Vec3.UP.mul(-Bounce.R);
			const v_t = new Vec3(vel.x, 0.0, vel.z);
			let v_c = v_t.add(spin.cross(r));
			v_c = new Vec3(v_c.x, 0.0, v_c.z);
			const jn = -(1.0 + e) * vn;
			let jt = Vec3.ZERO;
			const need = v_c.length() / Bounce.GRIP_LEVER;
			if (v_c.length() > 0.0001) {
				if (need <= mu * jn) {
					jt = v_c.div(-Bounce.GRIP_LEVER);
				} else {
					jt = v_c.normalized().mul(-(mu * jn));
				}
			}
			let bite = clampf(Number(surf.bite !== undefined ? surf.bite : Bounce.BITE), 0.0, 1.0);
			const speed_in = vel.length();
			let dig = 1.0;
			if (speed_in > 0.001) {
				dig = clampf((Math.abs(vn) / speed_in) / Bounce.SIN_TEST_ANGLE, Bounce.DIG_MIN, Bounce.DIG_MAX);
			}
			bite = clampf(1.0 - (1.0 - bite) * dig, 0.0, 1.0);
			const out_v0 = vel.add(Vec3.UP.mul(jn)).add(jt);
			const out_v = new Vec3(out_v0.x * bite, out_v0.y, out_v0.z * bite);
			const out_w = spin.add(r.cross(jt).div(Bounce.I_OVER_MR2 * Bounce.R * Bounce.R)).mul(bite);
			return [out_v, out_w];
		},
		// One step of rolling: rolling resistance plus the air's drag (bounce.gd:253-290).
		roll_step(pos, vel, dt, surf = {}, density = 1.0) {
			let v = new Vec3(vel.x, 0.0, vel.z);
			const speed = v.length();
			if (speed <= Bounce.STOP_MS) {
				return [new Vec3(pos.x, Bounce.GROUND_Y, pos.z), Vec3.ZERO];
			}
			const roll = Number(surf.roll !== undefined ? surf.roll : Bounce.ROLL_RESIST);
			const decel = (roll * Flight.G + Flight.DRAG_K * density * speed * speed) * dt;
			const ns = Math.max(0.0, speed - decel);
			v = v.normalized().mul(ns);
			const p = pos.add(v.mul(dt));
			return [new Vec3(p.x, Bounce.GROUND_Y, p.z), v];
		},
	};
	// The contact point's velocity changes by Jt * (1 + 1/k) (bounce.gd:37-43).
	Bounce.GRIP_LEVER = 1.0 + 1.0 / Bounce.I_OVER_MR2;

	// ---- sim/physics/ball.gd: THE one step for a ball in play - air, walls, poles, ground, roll ----
	const Ball = {
		LANDED: "landed",
		BOUNCE: "bounce",
		WALL: "wall",
		POLE: "pole",
		OVER_FENCE: "over_fence",
		BOUNCED_OVER: "bounced_over",
		OUT_OF_PLAY: "out_of_play",
		STOPPED: "stopped",
		TIMEOUT: "timeout",
		// `Bounce.path`'s cap; a ball that reaches it is a bug, reported as `timeout` (ball.gd:66-71).
		MAX_SECONDS: 20.0,
		OUT_AISLE: "aisle",
		OUT_LIP: "lip",
		OUT_NET: "net",
		IN_FIELD: -1,

		is_out(s) {
			return (s.out !== undefined ? s.out : Ball.IN_FIELD) >= 0;
		},
		start(pos, vel, spin) {
			return { pos: pos, vel: vel, spin: spin, rolling: false, grounded_once: false, done: false,
				out: Ball.IN_FIELD, out_mode: "" };
		},
		// One Flight.STEP; a finished ball does not move (ball.gd:95-106).
		step(s, air, park = TL_PARK) {
			const out = Object.assign({}, s);
			out.events = [];
			if (s.done) {
				return out;
			}
			if (s.rolling) {
				Ball._roll(out, air, park);
			} else {
				Ball._fly_step(out, air, park);
			}
			return out;
		},
		// Step until done (or `until(state)`); every state from `s` on, each with its `t` (ball.gd:109-129).
		fly(s, air, until = null, park = TL_PARK) {
			let cur = Object.assign({}, s);
			cur.t = 0.0;
			if (!cur.events) {
				cur.events = [];
			}
			const states = [cur];
			let n = 0;
			while (!cur.done) {
				if (until && until(cur)) {
					break;
				}
				if (n >= Ball.MAX_STEPS) {
					Ball._emit(cur, Ball.TIMEOUT, cur.pos);
					cur.done = true;
					break;
				}
				cur = Ball.step(cur, air, park);
				n += 1;
				cur.t = n * Flight.STEP;
				states.push(cur);
			}
			return states;
		},
		// Along the ground: roll, fence, foul wall, out of play, stopped - no pole check here (ball.gd:132-163).
		_roll(s, air, park) {
			const pos = s.pos;
			const rr = Bounce.roll_step(pos, s.vel, Flight.STEP, Surface.at(pos.x, pos.z, park), Number(air.density));
			let p = rr[0];
			let v = rr[1];
			const stopped = is_zero3(v);
			const wb = Surface.wall_bounce(p, v, park);
			if (wb[2]) {
				p = wb[0];
				v = wb[1];
				Ball._emit(s, Ball.WALL, p);
			}
			const fw = Ball._foul_wall(s, pos, p, v, park);
			s.pos = fw[0];
			s.vel = fw[1];
			if (Ball._boundary_dead(s, park)) {
				return;
			}
			if (stopped) {
				Ball._emit(s, Ball.STOPPED, s.pos);
				s.done = true;
			}
		},
		// Through the air: flight, the poles, the fence along the segment, the foul wall, the ground, out of play
		// (ball.gd:166-240).
		_fly_step(s, air, park) {
			const pos = s.pos;
			const spin = s.spin;
			const fr = Flight.step(pos, s.vel, Flight.STEP, spin, Number(air.density), air.wind);
			let p = fr[0];
			let v = fr[1];
			const grounded = s.grounded_once;
			// The pole is fair and out of the park - if the ball is above the fence there (ball.gd:178-191).
			if (Surface.pole_swept(pos, p, park) >= 0 && park.clears(Math.min(pos.y, p.y), Bat.BALL_R)) {
				s.pos = p;
				s.vel = v;
				Ball._emit(s, grounded ? Ball.BOUNCED_OVER : Ball.POLE, p, true);
				s.done = true;
				return;
			}
			// The fence is judged where the segment crosses it (ball.gd:193-213).
			const c = Ball._fence_crossing(pos, p, park);
			if (c !== null) {
				if (park.clears(c.y, Bat.BALL_R)) {
					s.pos = c;
					s.vel = v;
					Ball._emit(s, grounded ? Ball.BOUNCED_OVER : Ball.OVER_FENCE, c, true);
					s.done = true;
					return;
				}
				const wb = Surface.wall_bounce(c, v, park);
				if (wb[2]) {
					p = wb[0];
					v = wb[1];
					Ball._emit(s, Ball.WALL, p);
				}
			}
			const fw = Ball._foul_wall(s, pos, p, v, park);
			p = fw[0];
			v = fw[1];
			// The ground, by Bounce.path's rule (ball.gd:218-237).
			if (p.y <= Flight.GROUND_Y && v.y < 0.0) {
				let f = 0.0;
				if (Math.abs(p.y - pos.y) > 0.000001) {
					f = (pos.y - Flight.GROUND_Y) / (pos.y - p.y);
				}
				const l = pos.lerp(p, clampf(f, 0.0, 1.0));
				const g = new Vec3(l.x, Flight.GROUND_Y, l.z);
				if (!grounded) {
					Ball._emit(s, Ball.LANDED, g);
					s.grounded_once = true;
				}
				const br = Bounce.off_ground(v, spin, Surface.at(g.x, g.z, park));
				v = br[0];
				s.spin = br[1];
				Ball._emit(s, Ball.BOUNCE, g);
				p = g;
				if (v.y < Bounce.MIN_BOUNCE_MS) {
					v = new Vec3(v.x, 0.0, v.z);
					s.rolling = true;
				}
			}
			s.pos = p;
			s.vel = v;
			Ball._boundary_dead(s, park);
		},
		// Where segment a->b crosses the fence from inside, or null (ball.gd:243-255).
		_fence_crossing(a, b, park) {
			const ra = Surface.wall_radius_at(Field.bearing_of(a), park);
			const rb = Surface.wall_radius_at(Field.bearing_of(b), park);
			if (ra < 0.0 || rb < 0.0) {
				return null;
			}
			const gap_a = Field.ground_distance(a) - ra;
			const gap_b = Field.ground_distance(b) - rb;
			if (gap_a >= 0.0 || gap_b <= 0.0) {
				return null;
			}
			return a.lerp(b, gap_a / (gap_a - gap_b));
		},
		// The foul wall along a->b for a ball inside the field; `[pos, vel]` (ball.gd:258-286).
		_foul_wall(s, a, b, v, park) {
			if (Ball.is_out(s)) {
				return [b, v];
			}
			const hit = park.foul_crossing(flat(a), flat(b));
			if (hit === null) {
				return [b, v];
			}
			const k = hit.edge;
			const c = a.lerp(b, hit.t);
			const kind = park.FOUL_WALL_KIND[k];
			let mode = "";
			if (kind === park.DUGOUT && park.under_roof(c.y, Bat.BALL_R)) {
				mode = Ball.OUT_LIP;
			} else if (park.over_top(c.y, Bat.BALL_R, Ball._top(kind, park))) {
				mode = kind === park.BACKSTOP ? Ball.OUT_NET : Ball.OUT_AISLE;
			}
			if (mode !== "") {
				s.out = k;
				s.out_mode = mode;
				return [b, v];
			}
			const fb = Surface.foul_wall_bounce(c, k, v, park);
			Ball._emit(s, Ball.WALL, fb[0]);
			return fb;
		},
		// The top of a foul-wall edge of `kind` (ball.gd:289-297).
		_top(kind, park) {
			if (kind === park.SIDE) {
				return park.SIDE_WALL_H;
			}
			if (kind === park.BACKSTOP) {
				return park.NET_H;
			}
			if (kind !== park.DUGOUT) {
				throw new Error("a foul-wall edge is side, backstop or dugout, got \"" + kind + "\"");
			}
			return park.DUGOUT_ROOF_H;
		},
		// Is a ball past the foul wall dead, by its edge's rule? Emits out_of_play and ends it (ball.gd:300-326).
		_boundary_dead(s, park) {
			if (!Ball.is_out(s)) {
				return false;
			}
			const k = s.out;
			const p = s.pos;
			const g = flat(p);
			if (park.in_field(g, false)) {
				s.out = Ball.IN_FIELD;
				s.out_mode = "";
				return false;
			}
			let live = false;
			if (s.out_mode === Ball.OUT_LIP) {
				live = park.behind(g, k) <= park.DUGOUT_LIP_D;
			} else if (s.out_mode === Ball.OUT_AISLE) {
				live = Ball._over_aisle(p, k, park);
			}
			if (live) {
				return false;
			}
			Ball._emit(s, Ball.OUT_OF_PLAY, p);
			s.done = true;
			return true;
		},
		// Still over the stands' front aisle (ball.gd:329-338).
		_over_aisle(p, k, park) {
			const g = flat(p);
			return g.distance_to(park.nearest_in_field(g, false)) <= park.STANDS_AISLE_D
				&& !Ball._beyond_pole(p, park)
				&& park.over_top(p.y, Bat.BALL_R, Ball._top(park.FOUL_WALL_KIND[k], park));
		},
		// Beyond the pole along the foul line on its side (ball.gd:341-348).
		_beyond_pole(p, park) {
			const side = Field.line_side(p);
			const pole = park.POLES[side > 0.0 ? 1 : 0];
			return Field.along_line(p, side) > Field.along_line(new Vec3(pole.x, 0.0, pole.y), side);
		},
		// `fair` on an event is geometry, not the ruling (ball.gd:351-355).
		_emit(s, kind, pos, fair_by_rule = false) {
			s.events.push({ kind: kind, pos: pos, fair: fair_by_rule || Field.fair_territory(pos) });
		},
	};
	Ball.MAX_STEPS = Math.round(Ball.MAX_SECONDS / Flight.STEP);

	// ---- sim/play/body.gd: one body for fielders and runners ----
	const Body = {
		// Statcast sprint speed 2025: 25.0 ft/s at a 0, 30.0 at a 99 (body.gd:16-20).
		TOP_SPEED_MIN_FTS: 25.0,
		TOP_SPEED_SPAN_FTS: 5.0,
		RATING_AVERAGE: Teams.RATING_AVERAGE,
		// Fitted to Statcast's running splits at speed 50 (body.gd:24-29).
		TAU: 0.7887,
		SOLVE_TOL_S: 1e-6,
		// Outfield: mean from Statcast's jump, SD a starting value (body.gd:33-46).
		// COUNT EXTENSION (bb-1607): 0.80, not Statcast's 0.6464: ours runs straight to the landing spot the moment he
		// moves, where a real outfielder still reads the ball. At 0.80 MLB 2025's balls fall in as often as they really
		// did (build-41/outcomes.mjs; liners caught 44% of the time at 0.6464, 36% for real).
		REACT_OF_MEAN: 0.80,
		REACT_OF_SD: 0.1527,
		// Infield, P and C: the orchestrator's values (body.gd:47-50). COUNT EXTENSION: the mean was 0.25, with no source;
		// at 0.38 MLB 2025's ground balls get through as often as they really did (build-41/outcomes.mjs).
		REACT_IF_MEAN: 0.38,
		REACT_IF_SD: 0.08,
		// COUNT EXTENSION: seconds added to the reaction of a fielder who is not set at contact: the pitcher has just
		// finished his delivery and the catcher is in his crouch. Tin game's own rule and values
		// (E:/dev/baseball-game-tin/scripts/game/fielding.gd:203); sim/play/body.gd has none.
		SET_PENALTY: Object.freeze({ P: 0.38, C: 0.32 }),
		// Reach, the orchestrator's values (body.gd:52-58); a dive's get-up (body.gd:59-61).
		REACH_M: 0.9,
		REACH_HIGH_M: 2.4,
		// COUNT EXTENSION: his shoulder, m. Above it the arm swings in an arc, so the higher the ball the less he reaches
		// to the side: REACH_M at the shoulder, nothing at REACH_HIGH_M.
		SHOULDER_M: 1.5,
		DIVE_M: 1.5,
		LOW_M: 1.5,
		DIVE_GETUP_S: 1.0,

		top_speed(speed) {
			return (Body.TOP_SPEED_MIN_FTS + Body.TOP_SPEED_SPAN_FTS * speed / Teams.RATING_MAX) / U.M_TO_FT;
		},
		// The integral of v(t) = vmax (1 - exp(-t / TAU)) (body.gd:69-74).
		run_distance(t, vmax) {
			if (t <= 0.0) {
				return 0.0;
			}
			return vmax * (t - Body.TAU * (1.0 - Math.exp(-t / Body.TAU)));
		},
		// The inverse of run_distance from speed v0, by bisection (body.gd:77-95).
		time_to(dist_m, vmax_ms, v0 = 0.0) {
			if (dist_m <= 0.0) {
				return 0.0;
			}
			const t0 = Body.curve_time(v0, vmax_ms);
			dist_m += Body.run_distance(t0, vmax_ms);
			let lo = 0.0;
			let hi = dist_m / vmax_ms + Body.TAU;
			while (hi - lo > Body.SOLVE_TOL_S) {
				const mid = (lo + hi) / 2.0;
				if (Body.run_distance(mid, vmax_ms) < dist_m) {
					lo = mid;
				} else {
					hi = mid;
				}
			}
			return (lo + hi) / 2.0 - t0;
		},
		curve_time(v0, vmax) {
			if (!(v0 >= 0.0 && v0 < vmax)) {
				throw new Error("a speed on the curve is 0 up to vmax, got " + v0 + " of " + vmax);
			}
			return -Body.TAU * Math.log(1.0 - v0 / vmax);
		},
		_curve_at(t, vmax, v0) {
			return Body.curve_time(v0, vmax) + Math.max(t, 0.0);
		},
		run_from(t, vmax, v0 = 0.0) {
			return Body.run_distance(Body._curve_at(t, vmax, v0), vmax) - Body.run_distance(Body.curve_time(v0, vmax), vmax);
		},
		speed_at(t, vmax, v0 = 0.0) {
			return vmax * (1.0 - Math.exp(-Body._curve_at(t, vmax, v0) / Body.TAU));
		},
		// max(0, normal(mean, sd)) from the seeded generator (body.gd:120-125).
		reaction(outfielder, rng) {
			if (outfielder) {
				return Math.max(0.0, rng.randfn(Body.REACT_OF_MEAN, Body.REACT_OF_SD));
			}
			return Math.max(0.0, rng.randfn(Body.REACT_IF_MEAN, Body.REACT_IF_SD));
		},
	};

	// ---- sim/play/defense.gd + data/defense.json: where the nine stand ----
	const Defense = {
		POSITIONS: Object.freeze(["P", "C", "1B", "2B", "3B", "SS", "LF", "CF", "RF"]),
		// Standard coaching priority (defense.gd:18-20).
		TIE_PRIORITY: Object.freeze(["CF", "LF", "RF", "SS", "2B", "3B", "1B", "C", "P"]),
		OUTFIELD: Object.freeze(["LF", "CF", "RF"]),
		// The catcher crouches 2.5 ft behind the plate's back point (defense.gd:22-23).
		CATCHER_BEHIND_FT: 2.5,
		MIDDLE_INFIELD: Object.freeze(["2B", "SS"]),
		// data/defense.json: the midpoints of Statcast's standard zones by the batter's hand (defense.json:2-11).
		SPOTS: Object.freeze({
			"1B": { depth_ft: 107.5, bearing_deg: { L: 36.5, R: 30.5 } },
			"2B": { depth_ft: 145.0, bearing_deg: { L: 20.0, R: 9.0 } },
			"SS": { depth_ft: 145.0, bearing_deg: { L: -9.0, R: -18.0 } },
			"3B": { depth_ft: 105.0, bearing_deg: { L: -27.0, R: -36.0 } },
			"LF": { depth_ft: 290.0, bearing_deg: { L: -27.0, R: -27.0 } },
			"CF": { depth_ft: 315.0, bearing_deg: { L: -0.5, R: -0.5 } },
			"RF": { depth_ft: 290.0, bearing_deg: { L: 27.0, R: 27.0 } },
		}),

		priority(position) {
			const k = Defense.TIE_PRIORITY.indexOf(position);
			if (k < 0) {
				throw new Error("no position \"" + position + "\"");
			}
			return k;
		},
		is_outfielder(position) {
			return Defense.OUTFIELD.includes(position);
		},
		// Every fielder's spot, {position: Vec3}: P at TL's release distance, C behind the plate, the rest from
		// defense.json; double-play depth with a man on first and fewer than two out; the first baseman on the bag with
		// a man on first and second open (defense.gd:41-75).
		place(situation) {
			const spots = {};
			spots.P = new Vec3(0.0, 0.0, Field.RELEASE_Z);
			spots.C = new Vec3(0.0, 0.0, Defense.CATCHER_BEHIND_FT / U.M_TO_FT);
			for (const position of Object.keys(Defense.SPOTS)) {
				const spot = Defense.SPOTS[position];
				spots[position] = Field.ground_point(spot.bearing_deg[situation.bats], spot.depth_ft / U.M_TO_FT);
			}
			const [first_on, second_on] = situation.bases.map((b) => b !== Regulation.EMPTY);
			if (first_on && situation.outs < Regulation.OUTS_PER_HALF - 1) {
				for (const position of Defense.MIDDLE_INFIELD) {
					spots[position] = Defense._double_play_depth(spots[position]);
				}
			}
			if (first_on && !second_on) {
				spots["1B"] = Field.base_pos(1);
			}
			return spots;
		},
		// "About 3 steps", ft (defense.gd:24-27).
		DOUBLE_PLAY_STEP_FT: 7.5,
		// That far toward home, then that far toward second base (defense.gd:70-75).
		_double_play_depth(spot) {
			const toward = (from, base) => from.add(Field.base_pos(base).sub(from).normalized()
				.mul(Defense.DOUBLE_PLAY_STEP_FT / U.M_TO_FT));
			return toward(toward(spot, 0), 2);
		},
	};

	// ---- sim/play/field_clamp.gd: keeping a ground point on the field (sim-boundary D4) ----
	const FieldClamp = {
		// The ground move from a ball past the field to the field's nearest point; ZERO inside (field_clamp.gd:21-30).
		pull(state, park = TL_PARK) {
			if (!Ball.is_out(state)) {
				return Vec3.ZERO;
			}
			const b = flat(state.pos);
			const f = park.nearest_in_field(b, state.out_mode === Ball.OUT_LIP);
			return new Vec3(f.x - b.x, 0.0, f.y - b.y);
		},
		// A fielder's position kept on the field, lips included (field_clamp.gd:33-37).
		feet(pos, park = TL_PARK) {
			const f = park.nearest_in_field(flat(pos), true);
			return new Vec3(f.x, pos.y, f.y);
		},
	};

	// ---- sim/play/read.gd: reading the ball - where each fielder can meet it, off the same path ----
	const Read = {
		STANDING: "standing",
		DIVE: "dive",
		PICKUP: "pickup",

		ball_at(path, i) {
			return path[Math.min(i, path.length - 1)];
		},
		first_with(path, kinds) {
			for (let i = 0; i < path.length; i++) {
				for (const e of path[i].events) {
					if (kinds.includes(e.kind)) {
						return i;
					}
				}
			}
			return path.length;
		},
		// How far to the side (m) he reaches a ball `y` m up.
		side_reach(y) {
			const up = clampf((y - Body.SHOULDER_M) / (Body.REACH_HIGH_M - Body.SHOULDER_M), 0.0, 1.0);
			return Body.REACH_M * Math.sqrt(1.0 - up * up);
		},
		// How far (m) he must run to a ball `y` m up, standing or diving; Infinity when he cannot get it there.
		_stand_need(over, gap, y) {
			const reach = Read.side_reach(y);
			return over <= reach ? gap - (reach - over) : Infinity;
		},
		_dive_need(over, gap, y) {
			return y <= Body.LOW_M && over === 0.0 ? gap - Body.REACH_M - Body.DIVE_M : Infinity;
		},
		// One fielder's earliest standing, dive and pickup samples, or -1 (read.gd:69-95).
		options(path, spot, vmax, reaction, last_i, park = TL_PARK) {
			const touch = Read.first_with(path, Read.TOUCHES);
			const exit = Read.first_with(path, Read.EXITS);
			const end = exit < path.length ? Math.min(last_i, exit - 1) : last_i;
			const out = { standing: -1, dive: -1, pickup: -1 };
			for (let i = 0; i <= end; i++) {
				const tau = i * Flight.STEP;
				if (tau < reaction) {
					continue;
				}
				const st = Read.ball_at(path, i);
				const b = st.pos;
				const off = FieldClamp.pull(st, park);
				const over = off.length();
				const gap = Field.ground_distance(b.add(off).sub(spot));
				const run = Body.run_distance(tau - reaction, vmax);
				if (i < touch) {
					if (out.standing < 0 && b.y <= Body.REACH_HIGH_M && Read._stand_need(over, gap, b.y) <= run) {
						out.standing = i;
					}
					if (out.dive < 0 && Read._dive_need(over, gap, b.y) <= run) {
						out.dive = i;
					}
				} else if (b.y <= Body.LOW_M && Read._stand_need(over, gap, b.y) <= run) {
					out.pickup = i;
					break;
				}
			}
			return out;
		},
		// What a runner watches on a ball in the air: {spare, land_t}. `spare[i]` is the time (s) the best-placed fielder has
		// left over at the best chance still to come at sample i, negative by as much as he is late, -Infinity with none to
		// come; `land_t` is when it comes down, from contact.
		in_air(path, fielders, last_i, park = TL_PARK) {
			const end = Math.min(last_i, Read.first_with(path, Read.TOUCHES), Read.first_with(path, Read.EXITS));
			const spare = new Array(end).fill(-Infinity);
			for (let i = end - 1; i >= 0; i--) {
				spare[i] = spare[i + 1] ?? -Infinity;
				const st = Read.ball_at(path, i);
				const b = st.pos;
				if (b.y > Body.REACH_HIGH_M) {
					continue;
				}
				const off = FieldClamp.pull(st, park);
				const over = off.length();
				for (const f of fielders) {
					const gap = Field.ground_distance(b.add(off).sub(f.spot));
					const need = Math.min(Read._stand_need(over, gap, b.y), Read._dive_need(over, gap, b.y));
					if (need < Infinity) {
						spare[i] = Math.max(spare[i], i * Flight.STEP - f.reaction - Body.time_to(Math.max(0.0, need), f.vmax));
					}
				}
			}
			return { spare: spare, land_t: end * Flight.STEP };
		},
		// The primary: any standing catch, then any dive, then the earliest pickup; a tie goes to the lower priority
		// (read.gd:98-117). {fielder, kind, i} or null.
		primary(path, fielders, last_i, park = TL_PARK) {
			const opts = fielders.map((f) => Read.options(path, f.spot, f.vmax, f.reaction, last_i, park));
			for (const kind of Read.PRIMARY_ORDER) {
				let best = null;
				for (let k = 0; k < fielders.length; k++) {
					const i = opts[k][kind];
					if (i < 0) {
						continue;
					}
					if (best === null || i < best.i
						|| (i === best.i && fielders[k].priority < fielders[best.fielder].priority)) {
						best = { fielder: k, kind: kind, i: i };
					}
				}
				if (best !== null) {
					return best;
				}
			}
			return null;
		},
	};
	Read.PRIMARY_ORDER = Object.freeze([Read.STANDING, Read.DIVE, Read.PICKUP]);
	// The events that end the catch windows / that leave the field (read.gd:43-46).
	Read.TOUCHES = Object.freeze([Ball.WALL, Ball.LANDED]);
	Read.EXITS = Object.freeze([Ball.OVER_FENCE, Ball.POLE, Ball.BOUNCED_OVER, Ball.OUT_OF_PLAY]);

	// ---- sim/play/outs.gd: every out rule and the one "at the base" geometry ----
	const Outs = {
		OWES_FORCE: "force",
		OWES_RETOUCH: "retouch",

		base_distance(pos, base) {
			return Field.ground_distance(pos.sub(Field.base_pos(base)));
		},
		// A base is reached within Body.REACH_M of its point (outs.gd:26-34).
		gap_to_base(pos, base) {
			return Outs.base_distance(pos, base) - Body.REACH_M;
		},
		at_base(pos, base) {
			return Outs.gap_to_base(pos, base) <= 0.0;
		},
		reach_time(pos, base, vmax) {
			return Body.time_to(Math.max(0.0, Outs.gap_to_base(pos, base)), vmax);
		},
		hold_base(pos) {
			for (const b of [1, 2, 3, Regulation.HOME_PLATE]) {
				if (Outs.at_base(pos, b)) {
					return b;
				}
			}
			return -1;
		},
		// The tie goes to the runner (outs.gd:52-55).
		ball_first(ball_step, runner_step) {
			return ball_step < runner_step;
		},
		out_event(t, who, base, how, force) {
			if (!Regulation.OUT_HOW.includes(how)) {
				throw new Error("an out is one of " + Regulation.OUT_HOW + ", got \"" + how + "\"");
			}
			return { kind: "out", who: who, base: base, how: how, force: force, t: t };
		},
		safe_event(t, who, base) {
			return { kind: "safe", who: who, base: base, t: t };
		},
		// The outs made by the ball newly held at `base` (outs.gd:69-81).
		hold_outs(base, hold_step, t, men) {
			const out = [];
			for (const man of men) {
				const reached = man.reached_step;
				if (man.owes === base && (reached < 0 || Outs.ball_first(hold_step, reached))) {
					const force = man.owes_kind === Outs.OWES_FORCE;
					const event = Outs.out_event(t, man.who, man.last_base, force ? "base" : "appeal", force);
					out.push({ event: event, at: base });
				}
			}
			return out;
		},
		// The out made on a man reaching `base` where the ball is held since `held_step`, or null (outs.gd:84-91).
		reach_out(base, step, t, held_step, man) {
			if (held_step < 0 || !Outs.ball_first(held_step, step)) {
				return null;
			}
			const retouch = man.owes === base && man.owes_kind === Outs.OWES_RETOUCH;
			return { event: Outs.out_event(t, man.who, man.last_base, retouch ? "appeal" : "tag", false), at: base };
		},
		caught(t) {
			return { event: Outs.out_event(t, "batter", 0, "caught", false), at: 0 };
		},
	};

	// ---- sim/play/choice.gd: which runner the holder plays, and when he decides ----
	const Choice = {
		// The least margin a play needs (choice.gd:6-8).
		THROW_MARGIN_S: 0.2,
		THROW: "throw",
		CARRY: "carry",
		HOLD: "hold",

		// Of the candidates whose margin is at least THROW_MARGIN_S (choice.gd:16-27), null when there are none and he holds:
		// with two `outs` the surest force, which also keeps a run from counting; with fewer the force at second while the
		// batter is still short of first, the double play; else the lead runner, TL's own rule.
		pick(cands, deliveries, outs = 0) {
			const makeable = Choice._lead_first(cands).map((cand) => {
				const { t, carry } = deliveries.get(cand.target);
				return { who: cand.who, base: cand.target, margin: cand.arrive_t - t, carry: carry, forced: cand.forced };
			}).filter(({ margin }) => Choice._beats_runner(margin));
			const forces = makeable.filter((play) => play.forced);
			const [lead = null] = makeable;
			if (outs === Regulation.OUTS_PER_HALF - 1) {
				return forces.sort((a, b) => b.margin - a.margin)[0] ?? lead;
			}
			const batter_forced = cands.some((cand) => cand.who === "batter" && cand.forced);
			return (batter_forced && forces.find((play) => play.base === 2)) || lead;
		},
		line_up(entries) {
			const first = entries.find(({ arrive_t, throw_t }) => Choice._beats_runner(arrive_t - throw_t));
			return (first ?? entries.at(-1))?.base ?? Regulation.HOME_PLATE;
		},
		_beats_runner(margin) {
			return margin >= Choice.THROW_MARGIN_S;
		},
		// RD8's five triggers (choice.gd:30-37).
		decision_point(came_to_hold, ready_reached, carry_ended, commits, outs_at_base) {
			return came_to_hold || ready_reached || carry_ended || commits > 0 || outs_at_base > 0;
		},
		// By target, highest first, stable (choice.gd:40-48).
		_lead_first(cands) {
			return cands.map((c, i) => [c, i]).sort((a, b) => (b[0].target - a[0].target) || (a[1] - b[1]))
				.map((ci) => ci[0]);
		},
	};

	// ---- sim/play/throw.gd: release speed, exchange, flight, release time, throw or carry ----
	const Throw = {
		// Slot -> [p5 at arm 0, median at arm 50, best at arm 99], mph; Savant 2025 arm strength (throw.gd:16-31).
		ARM_MPH: Object.freeze({
			"1B": [65.7, 75.0, 88.2],
			"2B": [74.2, 78.2, 85.7],
			"3B": [79.6, 83.3, 91.6],
			"SS": [79.2, 82.9, 92.9],
			"LF": [80.5, 86.2, 93.5],
			"CF": [83.0, 87.7, 98.2],
			"RF": [83.7, 89.1, 97.4],
			"C": [77.7, 82.6, 89.0],
			"P": [75.4, 81.9, 92.5],
		}),
		// The exchange, hold to release, s: the orchestrator's starting values (throw.gd:33-39).
		EXCHANGE_C_S: 0.65,
		EXCHANGE_INFIELD_S: 0.70,
		EXCHANGE_PIVOT_S: 0.45,
		EXCHANGE_OUTFIELD_S: 0.90,
		// Kagan's 90 mph throw: 90/180/270 ft in 0.743/1.646/2.75 s (throw.gd:41-47).
		KAGAN_MPH: 90.0,
		KAGAN_FT: Object.freeze([90.0, 180.0, 270.0]),
		KAGAN_S: Object.freeze([0.743, 1.646, 2.75]),
		K_AT_ZERO: 1.0,

		fts(mph) {
			return U.ms(mph) * U.M_TO_FT;
		},
		// The flight factor, linear between Kagan's points, clamped past 270 ft (throw.gd:56-69).
		k_of(d_ft) {
			const xs = [0.0];
			const ks = [Throw.K_AT_ZERO];
			for (let j = 0; j < Throw.KAGAN_FT.length; j++) {
				xs.push(Throw.KAGAN_FT[j]);
				ks.push(Throw.KAGAN_FT[j] / (Throw.fts(Throw.KAGAN_MPH) * Throw.KAGAN_S[j]));
			}
			const d = Math.min(d_ft, xs[xs.length - 1]);
			let i = 1;
			while (i < xs.length - 1 && d > xs[i]) {
				i += 1;
			}
			return ks[i - 1] + (ks[i] - ks[i - 1]) * ((d - xs[i - 1]) / (xs[i] - xs[i - 1]));
		},
		flight_s(d_ft, mph) {
			return d_ft / (Throw.fts(mph) * Throw.k_of(d_ft));
		},
		// Two pieces through the median at arm 50 (throw.gd:77-89).
		release_mph(fielder) {
			const row = Throw.ARM_MPH[fielder.position];
			if (!row) {
				throw new Error("no arm row for slot \"" + fielder.position + "\"");
			}
			const x = Teams.rating(fielder, "arm");
			const mid = Body.RATING_AVERAGE / Teams.RATING_MAX;
			if (x <= mid) {
				return row[0] + (row[1] - row[0]) * x / mid;
			}
			return row[1] + (row[2] - row[1]) * (x - mid) / (1.0 - mid);
		},
		exchange_s(position, received) {
			if (received) {
				return Throw.EXCHANGE_PIVOT_S;
			}
			if (position === "C") {
				return Throw.EXCHANGE_C_S;
			}
			if (Defense.is_outfielder(position)) {
				return Throw.EXCHANGE_OUTFIELD_S;
			}
			return Throw.EXCHANGE_INFIELD_S;
		},
		// Q16's one formula (throw.gd:104-108).
		release_t(hold, exchange, touch, now) {
			return Math.max(Math.max(hold + exchange, touch + Throw.EXCHANGE_PIVOT_S), now);
		},
		_release_from(holder, now) {
			return Throw.release_t(holder.hold, holder.exchange, holder.touch, now);
		},
		_arrival_t(holder, to, release_t) {
			return release_t + Throw.flight_s(Field.ground_distance(to.sub(holder.pos)) * U.M_TO_FT, holder.mph);
		},
		to_base(holder, base, cover_t, now) {
			const to = Field.base_pos(base);
			const release_t = Throw._release_from(holder, now);
			const arrive_t = Throw._arrival_t(holder, to, release_t);
			return { to: to, release_t: release_t, arrive_t: arrive_t, t: Math.max(arrive_t, cover_t) };
		},
		// The first sample after release that the throw can reach.
		to_moving(holder, now, pos_at, time_at, first_step, limit) {
			const release_t = Throw._release_from(holder, now);
			for (let n = first_step; n < limit; n++) {
				const t = time_at(n);
				if (t <= release_t) {
					continue;
				}
				const to = pos_at(t);
				const arrive_t = Throw._arrival_t(holder, to, release_t);
				if (arrive_t <= t) {
					return { to: to, release_t: release_t, arrive_t: arrive_t, t: t };
				}
			}
			return null;
		},
		hold_record(fielder, pos, hold, received, touch, vmax) {
			const slot = fielder.position;
			return { position: slot, pos: pos, hold: hold, exchange: Throw.exchange_s(slot, received), touch: touch,
				mph: Throw.release_mph(fielder), vmax: vmax };
		},
		_runs_to(motion, base) {
			return motion !== null && motion.to_base === base;
		},
		// When the ball reaches `base` from the holder's record: the sooner of a throw (waiting for its cover) and a
		// carry; an exact tie is a carry (throw.gd:135-152).
		delivery(holder, base, cover_t, now, motion = null) {
			if (Throw._runs_to(motion, base)) {
				return { t: motion.arrive_t, carry: true };
			}
			const carry_t = Math.max(now, holder.hold) + Outs.reach_time(holder.pos, base, holder.vmax);
			if (cover_t === Infinity) {
				return { t: carry_t, carry: true };
			}
			const thrown = Throw.to_base(holder, base, cover_t, now);
			if (carry_t <= thrown.t) {
				return { t: carry_t, carry: true };
			}
			return { ...thrown, carry: false };
		},
		// The NEXT holder's record, a pure selector (throw.gd:155-168).
		next_hold(holder, plan, receiver, carrier_at_x, predicted) {
			const kind = plan !== null ? plan.kind : "";
			if (kind === Choice.THROW) {
				return receiver;
			}
			if (kind === Choice.CARRY) {
				return carrier_at_x;
			}
			if (holder !== null) {
				return holder;
			}
			return predicted;
		},
		next_carry(motion, pos, base, now, vmax) {
			if (Throw._runs_to(motion, base)) {
				return motion;
			}
			return { from: pos, to: Field.base_pos(base), start_t: now, to_base: base,
				arrive_t: now + Outs.reach_time(pos, base, vmax) };
		},
	};

	// ---- sim/play/covers.gd and DPB responsibility.gd: jobs at contact ----
	const Covers = {
		CUTOFF_FRACTION: 0.38, // DPB scripts/game/responsibility.gd:113.
		INFIELD_EDGE_M: 150.0 / U.M_TO_FT, // DPB scripts/game/fielding.gd:584.
		BACKUP_DEPTH_M: 38.0 / U.M_TO_FT, // DPB scripts/game/responsibility.gd:29.
		OUTFIELD_BACKUP_M: 30.0 / U.M_TO_FT, // DPB scripts/game/responsibility.gd:32.
		BACKUP_MIN_LINE_M: 0.01 / U.M_TO_FT, // DPB scripts/game/responsibility.gd:121.
		SHADE_M: 14.0 / U.M_TO_FT, // DPB scripts/game/play.gd:88, 688-693.
		BACKUP_SPACING_M: 2.0, // The Count adds spacing for backups assigned to the same line.

		to_outfield(target) {
			return Field.ground_distance(target) > Covers.INFIELD_EDGE_M;
		},

		// Third, second, home if covered, first, in TL's insertion order (covers.gd:12-23). `bases`: before the play.
		assign(primary, target, bases) {
			const third = Covers._unless_primary("3B", primary, "SS");
			let second = Field.bearing_of(target) >= 0.0 ? "SS" : "2B";
			if (second === primary || second === third) {
				second = Covers._other_middle(second);
			}
			const covers = new Map([[3, third], [2, second]]);
			if (primary === "C" || Covers.to_outfield(target) || Bases.occupied(bases).some((base) => base > 1)) {
				covers.set(Regulation.HOME_PLATE, Covers._unless_primary("C", primary, "P"));
			}
			covers.set(1, Covers._unless_primary("1B", primary, "P"));
			return covers;
		},
		cutoff(primary, covers) {
			return Defense.is_outfielder(primary) ? Covers._other_middle(covers.get(2)) : "";
		},
		cutoff_spot(from, base) {
			return from.lerp(Field.base_pos(base), Covers.CUTOFF_FRACTION);
		},
		support(primary, target, line_up_base, covers) {
			const occupied = new Set([primary, Covers.cutoff(primary, covers), ...covers.values()]);
			const backup_jobs = Covers.to_outfield(target)
				? [["P", line_up_base === Regulation.HOME_PLATE ? Regulation.HOME_PLATE : 3],
					...Defense.OUTFIELD.map((position) => [position, null])]
				: [["RF", 1], ["C", 1], ["LF", 3], ["CF", 2], ["P", 1]];
			const jobs = new Map();
			const next_slot = new Map();
			for (const [position, base] of backup_jobs) {
				if (!occupied.has(position)) {
					const slot = next_slot.get(base) ?? 0;
					jobs.set(position, { role: Play.BACKUP, base: base, slot: slot });
					next_slot.set(base, slot + 1);
				}
			}
			for (const position of Defense.POSITIONS) {
				if (!occupied.has(position) && !jobs.has(position)) {
					jobs.set(position, { role: Play.HOLD });
				}
			}
			return jobs;
		},
		spot_for(job, target, start) {
			if (job.role === Play.HOLD) {
				const line = target.sub(start);
				return line.length() <= Covers.SHADE_M ? target : start.add(line.normalized().mul(Covers.SHADE_M));
			}
			const spacing = job.slot * Covers.BACKUP_SPACING_M;
			if (job.base === null) {
				const line = target.sub(Field.base_pos(Regulation.HOME_PLATE));
				return target.add(line.normalized().mul(Covers.OUTFIELD_BACKUP_M + spacing));
			}
			const bag = Field.base_pos(job.base);
			const line = bag.sub(target);
			const depth = line.length() < Covers.BACKUP_MIN_LINE_M ? 0.0 : Covers.BACKUP_DEPTH_M;
			return bag.add(line.normalized().mul(depth + spacing));
		},
		ready_t(spot, base, start_t, t_contact, vmax) {
			if (Outs.at_base(spot, base)) {
				return t_contact;
			}
			return start_t + Outs.reach_time(spot, base, vmax);
		},
		_unless_primary(position, primary, stand_in) {
			return position === primary ? stand_in : position;
		},
		_other_middle(position) {
			return Defense.MIDDLE_INFIELD[1 - Defense.MIDDLE_INFIELD.indexOf(position)];
		},
	};

	// ---- sim/play/runners.gd: where each runner is, when he moves, what he decides, and the one-base cap ----
	const Runners = {
		// The leads at contact and a fly ball's halfway point, ft (runners.gd:27-32).
		LEAD_FIRST_FT: 15.3,
		LEAD_OTHER_FT: 11.7,
		HALFWAY_FT: Field.BASE_FT / 2.0,
		// The runner's read: his time + RUN_MARGIN_S against the defense's + an error of SD RUN_EST_SD_S; the
		// orchestrator's starting values (runners.gd:33-37).
		RUN_MARGIN_S: 0.3,
		RUN_EST_SD_S: 0.25,
		// He reads a ball in the air and leaves as soon as he is sure it drops (the Count's own; off, he waits for it to land).
		READS_AIR: true,
		// Two men running home stay at least this far apart, s.
		BEHIND_S: 0.3,
		TWO_OUT: "two_out",
		LINE_DRIVE: "line_drive",
		FLY: "fly",
		GROUND: "ground",
		FROZEN: "frozen",
		HALFWAY: "halfway",
		TAGGING: "tagging",
		UNDECIDED: "undecided",
		RUNNING: "running",
		RETURNING: "returning",
		STANDING: "standing",
		OUT: "out",
		SCORED: "scored",
		RETURN: "return",
		RUN: "run",
		DECIDE: "decide",
		SCORE: "score",

		lead_first(records) {
			return records.slice().sort((a, b) => b.start - a.start);
		},
		_base_m(b) {
			return b * Field.BASE;
		},
		// On the straight line between the two bases `path_m` lies between (runners.gd:81-84).
		pos_of(path_m) {
			const k = clampf(Math.floor(path_m / Field.BASE), 0, Regulation.LAST_BASE);
			return Field.base_pos(k).lerp(Field.base_pos(k + 1), (path_m - Runners._base_m(k)) / Field.BASE);
		},
		_past_base_m(b, ft) {
			return Runners._base_m(b) + ft / U.M_TO_FT;
		},
		// A runner's path point at contact, his lead; the batter at home (runners.gd:87-91).
		lead_path_m(start) {
			if (start === 0) {
				return 0.0;
			}
			return Runners._past_base_m(start, start === 1 ? Runners.LEAD_FIRST_FT : Runners.LEAD_OTHER_FT);
		},
		// A runner's record at contact, at his lead; the batter at home with no reaction (runners.gd:94-102).
		// How much time a runner wants to spare, by his aggressiveness (0-99): Tin League's margin at 50, none at 100.
		margin_of(aggressive) {
			return Runners.RUN_MARGIN_S * 2.0 * (1.0 - aggressive / Teams.RATING_MAX);
		},
		at_contact(who, start, speed, reaction, t_contact, margin_s = Runners.RUN_MARGIN_S) {
			const react = start === 0 ? 0.0 : reaction;
			const path_m = Runners.lead_path_m(start);
			return { who: who, start: start, speed: speed, vmax: Body.top_speed(speed), margin_s: margin_s, reaction: react,
				react_end: t_contact + react, path_m: path_m, pos: Runners.pos_of(path_m), last_base: start, prev_base: start,
				target: start, on_base: -1, state: Runners.STANDING, mode: "", motion: null, reached: new Map(),
				v_through: 0.0, owes: -1, owes_kind: "", last_e: 0.0, air_e: null, air_sure: false, held_up: false };
		},
		mode_at_contact(ball_type, outs) {
			if (outs === Regulation.OUTS_PER_HALF - 1) {
				return Runners.TWO_OUT;
			}
			if (ball_type === BallType.LINE_DRIVE) {
				return Runners.LINE_DRIVE;
			}
			if (ball_type === BallType.FLY_BALL || ball_type === BallType.POPUP) {
				return Runners.FLY;
			}
			return Runners.GROUND;
		},
		// The batter runs to first in every mode, and with two outs everyone runs; a line drive freezes a runner; on a
		// fly to the outfield the man on first goes halfway, and any other runner on a fly goes back to tag; on a ground ball a forced runner runs and
		// the others decide when their reaction ends (runners.gd:117-135).
		on_contact(r, mode, forced, t_contact, deep_fly) {
			if (r.start === 0 || mode === Runners.TWO_OUT) {
				Runners.advance(r, t_contact);
			} else if (mode === Runners.LINE_DRIVE) {
				r.mode = Runners.FROZEN;
			} else if (mode === Runners.FLY && r.start === 1 && deep_fly) {
				r.mode = Runners.HALFWAY;
				Runners.start_run(r, Runners._past_base_m(r.start, Runners.HALFWAY_FT), -1, t_contact);
			} else if (mode === Runners.FLY) {
				r.mode = Runners.TAGGING;
				Runners.start_run(r, Runners._base_m(r.start), r.start, t_contact);
			} else if (forced) {
				Runners.advance(r, t_contact);
			} else {
				r.mode = Runners.UNDECIDED;
			}
		},
		move_start_t(r, trigger_t) {
			return Math.max(trigger_t, r.react_end);
		},
		// Going on he keeps the speed carried through a base; reversing starts from rest (runners.gd:144-155).
		start_run(r, goal, goal_base, t) {
			const s0 = r.path_m;
			if (goal === s0) {
				Runners._stand_on(r, goal_base);
				return;
			}
			const dir = Math.sign(goal - s0);
			r.motion = { s0: s0, dir: dir, t0: Runners.move_start_t(r, t), v0: dir > 0.0 ? Runners.carried_v(r) : 0.0,
				goal: goal, goal_base: goal_base, arrived: false };
			r.on_base = -1;
		},
		_stand_on(r, base) {
			r.motion = null;
			r.on_base = base;
		},
		// He stops dead at his goal (runners.gd:164-173).
		path_m_at(r, t) {
			const m = r.motion;
			if (m === null) {
				return r.path_m;
			}
			if (t <= m.t0) {
				return m.s0;
			}
			return m.s0 + m.dir * Math.min(Body.run_from(t - m.t0, r.vmax, m.v0), Math.abs(m.goal - m.s0));
		},
		_time_at(r, point_m) {
			const m = r.motion;
			return m.t0 + Body.time_to(Math.abs(point_m - m.s0), r.vmax, m.v0);
		},
		arrival_t(r, base) {
			return Runners._time_at(r, Runners._base_m(base));
		},
		// The bases ahead of him at contact, and when he would reach each running all the way from his reaction's end.
		bases_ahead(r) {
			const out = [];
			for (let base = r.start + 1; base <= Regulation.HOME_PLATE; base += 1) {
				out.push({ base: base, arrive_t: r.react_end + Body.time_to(Runners._base_m(base) - r.path_m, r.vmax, 0.0) });
			}
			return out;
		},
		done(r) {
			return r.state === Runners.OUT || r.state === Runners.SCORED;
		},
		_under_way(m) {
			return m !== null && !m.arrived;
		},
		// Moves him to `t`, step `n`; the base reached in this step, else -1 (runners.gd:197-226).
		step_to(r, t, n) {
			if (Runners.done(r)) {
				return -1;
			}
			r.v_through = 0.0;
			const m = r.motion;
			let hit = -1;
			if (Runners._under_way(m)) {
				const goal_t = Runners._time_at(r, m.goal);
				if (t >= goal_t) {
					r.path_m = m.goal;
					m.arrived = true;
					const b = m.goal_base;
					if (b >= 0) {
						hit = b;
						r.on_base = b;
						r.prev_base = r.last_base;
						r.last_base = b;
						if (!r.reached.has(b)) {
							r.reached.set(b, n);
						}
						if (m.dir > 0.0) {
							r.v_through = Body.speed_at(goal_t - m.t0, r.vmax, m.v0);
						}
					}
				} else {
					r.path_m = Runners.path_m_at(r, t);
					if (m.dir > 0.0) {
						r.v_through = Body.speed_at(Math.max(0.0, t - m.t0), r.vmax, m.v0);
					}
				}
			}
			r.pos = Runners.pos_of(r.path_m);
			r.state = Runners._state(r, t);
			return hit;
		},
		_state(r, t) {
			const m = r.motion;
			if (!Runners._under_way(m) || t <= m.t0) {
				return Runners.STANDING;
			}
			return m.dir > 0.0 ? Runners.RUNNING : Runners.RETURNING;
		},
		next_base(r) {
			return r.last_base + 1;
		},
		carried_v(r) {
			return r.v_through;
		},
		time_to_next(r, t) {
			return (Runners.move_start_t(r, t) - t)
				+ Body.time_to(Runners._base_m(Runners.next_base(r)) - r.path_m, r.vmax, Runners.carried_v(r));
		},
		advances(time_to_b, defense_dt, e, margin_s = Runners.RUN_MARGIN_S) {
			return time_to_b + margin_s < defense_dt + e;
		},
		draw_error(rng) {
			return rng.randfn(0.0, Runners.RUN_EST_SD_S);
		},
		_waits_on_air(r) {
			return [Runners.FROZEN, Runners.HALFWAY, Runners.TAGGING].includes(r.mode);
		},
		// He watches a ball in the air from his reaction's end, once the man ahead has made up his mind. A man on third need not
		// hurry: he leaves in time to be home just after it comes down at `land_t`.
		watches_air(r, t, ahead, land_t) {
			return Runners.READS_AIR && Runners._waits_on_air(r) && !r.air_sure && t >= r.react_end
				&& (ahead === undefined || Runners.done(ahead) || !Runners._waits_on_air(ahead))
				&& (r.start < Regulation.LAST_BASE || t + Runners.time_to_next(r, t) > land_t);
		},
		// Is he sure it drops? The fielder is late by more than his caution and his own misjudgment, and both shrink to nothing
		// as it comes down: `left` is the share of the flight still to come.
		sure_it_drops(r, spare, left) {
			return r.margin_s * left < -spare + r.air_e * left;
		},
		advance(r, t) {
			r.mode = "";
			const b = Runners.next_base(r);
			r.target = b;
			Runners.start_run(r, Runners._base_m(b), b, t);
		},
		_go_back(r, base, t) {
			const m = r.motion;
			if (Runners._under_way(m) && m.goal_base === base) {
				return;
			}
			Runners.start_run(r, Runners._base_m(base), base, t);
		},
		hold(r, t) {
			r.mode = "";
			const b = r.last_base;
			r.target = b;
			if (r.on_base !== b) {
				Runners._go_back(r, b, t);
			}
		},
		return_to_start(r, t) {
			r.mode = "";
			r.target = r.start;
			Runners._go_back(r, r.start, t);
		},
		decide(r, t, defense_dt, e) {
			r.last_e = e;
			r.held_up = false;
			if (Runners.advances(Runners.time_to_next(r, t), defense_dt, e, r.margin_s)) {
				Runners.advance(r, t);
				return true;
			}
			Runners.hold(r, t);
			return false;
		},
		// Removed once the BATTER is put out, or a following runner on a force (runners.gd:313-322).
		force_removed(r, outs) {
			for (const o of outs) {
				const e = o.event;
				const from = Bases.start_of(e.who);
				if (from === 0 || (e.force && from < r.start)) {
					return true;
				}
			}
			return false;
		},
		is_forced(r, bases_before, outs) {
			return Bases.forced(bases_before, r.start) && !r.reached.has(r.start + 1) && !Runners.force_removed(r, outs);
		},
		// Right after a catch every runner off his start base must retouch it (runners.gd:333-345).
		owe_after_catch(runners) {
			for (const r of Runners.lead_first(runners)) {
				if (r.start === 0 || Runners.done(r) || r.on_base === r.start) {
					continue;
				}
				r.owes = r.start;
				r.owes_kind = Outs.OWES_RETOUCH;
				r.reached.delete(r.start);
				r.last_base = r.start;
			}
		},
		// His target for the one-base cap of the man behind (runners.gd:362-368).
		cap_target(r) {
			if (Runners._waits_on_air(r) || r.mode === Runners.UNDECIDED) {
				return r.start + 1;
			}
			return r.target;
		},
		_home_t(r, t) {
			const m = r.motion;
			return Runners._under_way(m) && m.goal_base === Regulation.HOME_PLATE ? Runners.arrival_t(r, Regulation.HOME_PLATE)
				: t + Runners.time_to_next(r, t);
		},
		// The farthest base the man behind `ahead` may have: one short of his, but both may run home, the man behind second
		// (the Count's own).
		cap_behind(ahead, r, t) {
			const m = ahead.motion;
			if (Runners.next_base(r) === Regulation.HOME_PLATE && Runners._under_way(m) && m.goal_base === Regulation.HOME_PLATE
				&& Runners._home_t(r, t) > Runners.arrival_t(ahead, Regulation.HOME_PLATE) + Runners.BEHIND_S) {
				return Regulation.HOME_PLATE;
			}
			return Runners.cap_target(ahead) - 1;
		},
		// The man ahead held him at his base and has now gone on: he looks again (the Count's own).
		base_opens(r, ahead, t) {
			return r.held_up && r.on_base >= 0 && ahead !== undefined
				&& (Runners.done(ahead) || Runners.cap_behind(ahead, r, t) >= Runners.next_base(r));
		},
		// One base, one runner: lead runner first, each man's target stays below the man's ahead (runners.gd:371-399).
		apply_caps(runners, t) {
			const live = Runners.lead_first(runners).filter((r) => !Runners.done(r));
			for (let i = 1; i < live.length; i++) {
				const r = live[i];
				const cap = Runners.cap_behind(live[i - 1], r, t);
				if (r.target <= cap) {
					continue;
				}
				r.target = cap;
				r.held_up = true;
				const cap_m = Runners._base_m(cap);
				if (r.path_m > cap_m) {
					Runners.start_run(r, cap_m, cap, t);
				} else if (r.path_m === cap_m) {
					Runners._stand_on(r, cap);
					r.v_through = 0.0;
				} else if (Runners._under_way(r.motion) && r.motion.goal > cap_m) {
					r.motion.goal = cap_m;
					r.motion.goal_base = cap;
				}
			}
		},
		out_man(r, bases_before, outs, arriving = false) {
			let owes = r.owes;
			let kind = r.owes_kind;
			if (owes < 0 && Runners.is_forced(r, bases_before, outs)) {
				owes = r.start + 1;
				kind = Outs.OWES_FORCE;
			}
			return { who: r.who, owes: owes, owes_kind: kind,
				reached_step: r.reached.has(owes) ? r.reached.get(owes) : -1,
				last_base: arriving ? r.prev_base : r.last_base };
		},
		// The defense's candidates at `t` (runners.gd:395-412).
		candidates(runners, t, bases_before, outs) {
			const out = [];
			for (const r of Runners.lead_first(runners)) {
				if (Runners.done(r)) {
					continue;
				}
				const forced = Runners.is_forced(r, bases_before, outs);
				if (t < r.react_end) {
					if (forced) {
						out.push({ who: r.who, target: r.start + 1, arrive_t: t + Runners.time_to_next(r, t), forced: true });
					}
					continue;
				}
				const m = r.motion;
				if (Runners._under_way(m) && m.goal_base >= 0) {
					out.push({ who: r.who, target: m.goal_base, arrive_t: Runners.arrival_t(r, m.goal_base),
						forced: forced && m.goal_base === r.start + 1 });
				}
			}
			return out;
		},
		_run_if_forced(answer, forced) {
			return answer === Runners.DECIDE && forced ? Runners.RUN : answer;
		},
		on_catch(r) {
			return r.on_base === r.start ? Runners.DECIDE : Runners.RETURN;
		},
		on_touch(r, forced) {
			if (Runners._waits_on_air(r)) {
				return Runners._run_if_forced(Runners.DECIDE, forced);
			}
			return "";
		},
		on_arrival(r, base) {
			if (base === Regulation.HOME_PLATE) {
				return Runners.SCORE;
			}
			if (r.mode === Runners.TAGGING) {
				return "";
			}
			return Runners.DECIDE;
		},
		on_release(r) {
			return r.on_base >= 0 ? Runners.DECIDE : "";
		},
		on_reaction_end(r) {
			return r.mode === Runners.UNDECIDED ? Runners.DECIDE : "";
		},
		// The first answer of catch, touch, arrival, reaction end, release (runners.gd:454-469).
		action(r, ev, forced) {
			let got = "";
			if (ev.catch) {
				got = Runners.on_catch(r);
			}
			if (got === "" && ev.touch) {
				got = Runners.on_touch(r, forced);
			}
			if (got === "" && ev.arrived >= 0) {
				got = Runners.on_arrival(r, ev.arrived);
			}
			if (got === "" && ev.reaction_end) {
				got = Runners.on_reaction_end(r);
			}
			if (got === "" && ev.release) {
				got = Runners.on_release(r);
			}
			if (got === "" && ev.opens) {
				got = Runners.DECIDE;
			}
			return Runners._run_if_forced(got, forced);
		},
	};

	// ---- sim/play/play.gd: the play, from contact until it is over - one stepping loop ----
	class Play {
		constructor() {
			// The view-facing state (play.gd:74-83).
			this.ball = null;
			this.ball_pos = Vec3.ZERO;
			this.fielders = [];
			this.runners = [];
			this.holder = "";
			this.throw = null;
			this.decision = null;
			this.play_over = false;
			this.ruling = "";
			this.t_contact = 0.0;
			this.t = 0.0;
			this.path = [];
			this.i = 0;
			this._park = TL_PARK;
			this._spots = [];
			this._spot_targets = [];
			this._vmax = [];
			this._primary = null;
			this._touched = false;
			this._result = null;
			this._bases_before = [];
			this._outs_before = 0;
			this._rng = null;
			this._runner_error = null;
			this._in_air = null;
			this._covers = new Map();
			this._cover_t = new Map();
			this._cutoff = null;
			this._reached_now = new Map();
			this._holder_k = -1;
			this._hold = null;
			this._has_held = new Set();
			this._plan = null;
			this._carry = null;
			this._held_base = -1;
			this._held_step = -1;
			this._events = [];
			this._outs = [];
			this._run_result = null;
		}

		// A play from contact (play.gd:132-185). `launch` {velocity, spin, contact_at}; `situation` {bats, bases,
		// outs, speeds}; `defense` nine {position, speed, arm}; `rng` an `Rng`. `reactions` and
		// `runner_error` are TL's test seams (nine reactions in position order; one error for every runner decision).
		// `runner_reactions` is one too: r1, r2, r3 in that order.
		static make(launch, t_contact_s, situation, defense, rng, reactions = [], runner_error = null, park = TL_PARK,
			runner_reactions = []) {
			if (!(reactions.length === 0 || reactions.length === Defense.POSITIONS.length)) {
				throw new Error("reactions: nine, or none");
			}
			const p = new Play();
			p._park = park;
			p.t_contact = t_contact_s;
			p.path = Ball.fly(Ball.start(launch.contact_at, launch.velocity, launch.spin), Air.still(), null, park);
			const by_position = {};
			for (const player of defense) {
				by_position[player.position] = player;
			}
			if (Object.keys(by_position).length !== Defense.POSITIONS.length) {
				throw new Error("a defense is nine players, one per position");
			}
			const spots = Defense.place(situation);
			const readers = [];
			for (let k = 0; k < Defense.POSITIONS.length; k++) {
				const position = Defense.POSITIONS[k];
				const player = by_position[position];
				const reaction = reactions.length > 0 ? reactions[k]
					: Body.reaction(Defense.is_outfielder(position), rng) + (Body.SET_PENALTY[position] ?? 0.0);
				const vmax = Body.top_speed(Number(player.speed));
				p.fielders.push({ position: position, pos: spots[position], speed: player.speed, arm: player.arm,
					reaction: reaction, role: Play.IDLE });
				p._spots.push(spots[position]);
				p._vmax.push(vmax);
				readers.push({ priority: Defense.priority(position), spot: spots[position], vmax: vmax, reaction: reaction });
			}
			p._primary = Read.primary(p.path, readers, Play.LIMIT_STEPS, park);
			p._in_air = Read.in_air(p.path, readers, Play.LIMIT_STEPS, park);
			if (p._primary !== null) {
				p.fielders[p._primary.fielder].role = Play.PRIMARY;
			}
			p._bases_before = situation.bases;
			p._outs_before = situation.outs;
			p._rng = rng;
			p._runner_error = runner_error;
			p._place_runners(situation.speeds, runner_reactions, situation.margins);
			p._runners_on_contact(launch);
			p._assign_covers();
			p._enter(0);
			return p;
		}

		// r1, r2, r3 for the occupied bases, each reaction drawn after the fielders', then the batter, with none
		// (play.gd:188-201).
		_place_runners(speeds, runner_reactions, margins = {}) {
			const placed = Bases.occupied(this._bases_before).map((start) => {
				const who = Regulation.WHO[start];
				const reaction = runner_reactions.length > 0 ? runner_reactions[start - 1] : Body.reaction(false, this._rng);
				return Runners.at_contact(who, start, Number(speeds[who]), reaction, this.t_contact, margins[who]);
			});
			placed.push(Runners.at_contact("batter", 0, Number(speeds.batter), 0.0, this.t_contact, margins.batter));
			this.runners = Runners.lead_first(placed);
		}

		_runners_on_contact(launch) {
			const ball_type = BallType.of(Launch.launch_deg_of(launch.velocity));
			const mode = Runners.mode_at_contact(ball_type, this._outs_before);
			const deep_fly = ball_type === BallType.FLY_BALL
				&& (this._primary === null || Covers.to_outfield(Read.ball_at(this.path, this._primary.i).pos));
			for (const r of this.runners) {
				Runners.on_contact(r, mode, Runners.is_forced(r, this._bases_before, []), this.t_contact, deep_fly);
			}
		}

		// All assignments are fixed at contact (play.gd:212-224 for covers).
		_assign_covers() {
			if (this._primary === null) {
				return;
			}
			const k = this._primary.fielder;
			const position = this.fielders[k].position;
			const at_intercept = Read.ball_at(this.path, this._primary.i);
			const p = at_intercept.pos;
			const target = new Vec3(p.x, 0.0, p.z).add(FieldClamp.pull(at_intercept, this._park));
			this._spot_targets[k] = target;
			const covers = Covers.assign(position, target, this._bases_before);
			for (const [base, position] of covers) {
				const c = Defense.POSITIONS.indexOf(position);
				this._covers.set(base, c);
				this._spot_targets[c] = Field.base_pos(base);
				this.fielders[c].role = Play.COVER;
				this._cover_t.set(base, Covers.ready_t(this._spots[c], base, this._spot_start_t(c), this.t_contact,
					this._vmax[c]));
			}
			const cutoff = Covers.cutoff(position, covers);
			const hold = this._predicted_hold();
			const base = Choice.line_up(Runners.bases_ahead(this.runners[0]).map(({ base, arrive_t }) => ({
				base: base, arrive_t: arrive_t, throw_t: covers.has(base)
					? Throw.to_base(hold, base, this._cover_time(base), this.t_contact).t : Infinity,
			})));
			if (cutoff !== "") {
				const fielder = Defense.POSITIONS.indexOf(cutoff);
				this._cutoff = { fielder: fielder, to: Covers.cutoff_spot(target, base) };
				this._spot_targets[fielder] = this._cutoff.to;
				this.fielders[fielder].role = Play.CUTOFF;
			}
			for (const [slot, job] of Covers.support(position, target, base, covers)) {
				const fielder = Defense.POSITIONS.indexOf(slot);
				this.fielders[fielder].role = job.role;
				this._spot_targets[fielder] = Covers.spot_for(job, target, this._spots[fielder]);
			}
		}

		step() {
			if (this.play_over) {
				return;
			}
			this._enter(this.i + 1);
		}

		// The ball result: {ruling, t, fielder, pos, dive, ready_t, fair} (play.gd:234-241).
		run_ball() {
			if (!this._advance_until(() => this._result !== null)) {
				return Object.assign(this._ball_result(Play.ERROR, this.ball.pos, false, null),
					{ error: "undecided " + (this.t - this.t_contact).toFixed(1) + " s after contact" });
			}
			return this._result;
		}

		// J2's pitch result: {kind: "foul"} | {kind: "in_play", play: {events, scoring, over_fence}} | {kind: "error"}
		// (play.gd:244-261). J2's checks (`PlayEnd.checked`) are not ported: the play goes out unchecked.
		run() {
			if (this._run_result !== null) {
				return this._run_result;
			}
			if (!this._advance_until(() => this.play_over)) {
				this._run_result = { kind: "error",
					error: "play still running " + (this.t - this.t_contact).toFixed(1) + " s after contact" };
			} else if (this.ruling === Play.FOUL) {
				this._run_result = { kind: "foul" };
			} else {
				const evs = PlayEnd.ordered(this._events);
				const primary = this._primary === null ? "" : this.fielders[this._primary.fielder].position;
				const sc = Scorer.score(this.ruling, evs, this._scored_outs(), primary, this._outs_before);
				this._run_result = { kind: "in_play", play: { events: evs, scoring: sc.scoring, over_fence: sc.over_fence } };
			}
			return this._run_result;
		}

		_scored_outs() {
			return this._outs.map((o) => ({ who: o.event.who, start: Bases.start_of(o.event.who), at: o.at,
				force: o.event.force }));
		}

		// The one guarded stepping loop (play.gd:273-283).
		_advance_until(done) {
			while (!done()) {
				if (this.play_over) {
					return false;
				}
				if (this.i >= Play.LIMIT_STEPS) {
					return false;
				}
				this.step();
			}
			return true;
		}

		// Move to sample `n`: everyone moves, then the call, steps (1)-(3), and where the ball is drawn
		// (play.gd:286-302).
		_enter(n) {
			this.i = n;
			this.t = this._time_at(n);
			this.ball = Read.ball_at(this.path, n);
			this._move_fielders();
			this._move_runners();
			const carry_ended = this._carry_step();
			const was_live = this._result === null;
			const was_touched = this._touched;
			if (this._result === null) {
				this._judge(n < this.path.length ? this.ball.events : []);
			}
			this._phases(was_live, carry_ended, this._touched && !was_touched);
			this._place_ball();
		}

		_phases(was_live, carry_ended, first_touch) {
			const happened = this._ball_phase(was_live, carry_ended);
			const end = PlayEnd.over_ball(this.ruling, this._outs_before, this._outs.length);
			if (end !== "") {
				this._end(end === PlayEnd.DEAD);
				return;
			}
			const commits = this._runners_phase(happened, first_touch);
			this._defend(happened, carry_ended, commits);
		}

		_time_at(n) {
			return this.t_contact + n * Flight.STEP;
		}

		// Move each fielder toward his assignment through the same body rule.
		_move_fielders() {
			if (this._primary === null) {
				return;
			}
			for (let k = 0; k < this.fielders.length; k++) {
				this._move_mover(k);
			}
		}

		_move_mover(k) {
			if (k === this._holder_k && this._carry !== null) {
				this.fielders[k].pos = this._toward(this._carry.from, this._carry.to,
					Body.run_distance(this.t - this._carry.start_t, this._vmax[k]));
			} else if (!this._has_held.has(k)) {
				this.fielders[k].pos = this._spot_pos_at(k, this.t);
			}
		}

		_move_runners() {
			this._reached_now = new Map();
			for (const r of this.runners) {
				const base = Runners.step_to(r, this.t, this.i);
				if (base >= 0) {
					this._reached_now.set(r.who, base);
				}
			}
		}

		_spot_pos_at(k, at_t) {
			return this._toward(this._spots[k], this._spot_run_target(k), this._run_from_spot(k, at_t));
		}

		_spot_run_target(k) {
			return this._spot_targets[k];
		}

		_spot_start_t(k) {
			return this.t_contact + this.fielders[k].reaction;
		}

		_run_from_spot(k, at_t) {
			return Body.run_distance(at_t - this._spot_start_t(k), this._vmax[k]);
		}

		// `run` m from `spot` toward `target`, stopping there, feet kept on the field (play.gd:380-385).
		_toward(spot, target, run) {
			const dist = Field.ground_distance(target.sub(spot));
			return FieldClamp.feet(dist <= 0.0 ? spot : spot.add(target.sub(spot).div(dist).mul(Math.min(run, dist))),
				this._park);
		}

		// The call at the current sample, in Decided 7's order (play.gd:388-421).
		_judge(events) {
			const pos = this.ball.pos;
			const kind = this._primary !== null ? this._primary.kind : "";
			if (this._primary !== null && this._primary.i === this.i && kind !== Read.PICKUP) {
				this._decide(Play.CAUGHT, pos, Field.fair_territory(pos));
				return;
			}
			for (const e of events) {
				const at = e.pos;
				switch (e.kind) {
					case Ball.OVER_FENCE:
					case Ball.POLE:
						this._decide(Play.HOME_RUN, at, true);
						break;
					case Ball.WALL:
						if (!this._touched) {
							this._touched = true;
							this._call(at);
						}
						break;
					case Ball.LANDED:
						this._touched = true;
						if (Field.beyond_bases(at)) {
							this._call(at);
						}
						break;
					case Ball.STOPPED:
						this._call(at);
						break;
					case Ball.BOUNCED_OVER:
					case Ball.OUT_OF_PLAY:
						this._call(at);
						if (this.ruling === Play.FAIR) {
							this._decide(Play.GROUND_RULE_DOUBLE, at, true);
						}
						break;
				}
				if (this._result !== null) {
					return;
				}
			}
			if (this._touched && Field.beyond_bases(pos)) {
				this._call(pos);
			}
			if (this._result === null && kind === Read.PICKUP && this._primary.i === this.i) {
				this._call(pos);
				if (this.ruling === Play.FAIR) {
					this._decide(Play.FIELDED, pos, true);
				}
			}
		}

		// Fair or foul, once; foul ends the ball (play.gd:424-431).
		_call(at) {
			if (this.ruling !== "") {
				return;
			}
			if (Field.fair_territory(at)) {
				this.ruling = Play.FAIR;
			} else {
				this._decide(Play.FOUL, at, false);
			}
		}

		_decide(what, at, fair) {
			const by_fielder = what === Play.CAUGHT || what === Play.FIELDED;
			this._result = this._ball_result(what, at, fair, by_fielder ? this._primary : null);
			this.ruling = what;
		}

		_ball_result(what, at, fair, by) {
			let fielder = "";
			let dive = false;
			let ready_t = -1.0;
			if (by !== null) {
				fielder = this.fielders[by.fielder].position;
				dive = this._is_dive(by);
				ready_t = this._ready_after(this.t, dive);
			}
			return { ruling: what, t: this.t, fielder: fielder, pos: at, dive: dive, ready_t: ready_t, fair: fair };
		}

		_is_dive(by) {
			return by.kind === Read.DIVE;
		}

		_ready_after(at_t, dive) {
			return at_t + (dive ? Body.DIVE_GETUP_S : 0.0);
		}

		// Step A's carry; true when it ended now (play.gd:463-476).
		_carry_step() {
			if (this._carry === null) {
				return false;
			}
			const pos = this.fielders[this._holder_k].pos;
			if (!Outs.at_base(pos, this._carry.to_base)) {
				this._hold.pos = pos;
				return false;
			}
			this._hold = this._carrier_at_x();
			this._carry = null;
			this._plan = null;
			return true;
		}

		// Step (1), the ball (play.gd:479-507).
		_ball_phase(was_live, carry_ended) {
			let came_to_hold = false;
			let released = false;
			if (was_live && this._result !== null && this._result.fielder !== "") {
				const k = this._primary.fielder;
				this._take_ball(k, this._fielding_record(k, this.fielders[k].pos, this._result.ready_t));
				came_to_hold = true;
			}
			if (this._plan_kind() === Choice.THROW) {
				if (!this._plan.in_flight && this.i > this._plan.decided_n && this.t >= this._plan.release_t) {
					this._release();
					released = true;
				}
				if (this._plan.in_flight && this.t >= this._plan.held_t) {
					this._take_ball(this._plan.receiver, this._receiver_record());
					this.throw = null;
					this._plan = null;
					came_to_hold = true;
				}
			}
			const caught = was_live && this.ruling === Play.CAUGHT;
			if (caught) {
				this._record_out(Outs.caught(this.t));
				Runners.owe_after_catch(this.runners);
			}
			let outs_at_base = 0;
			if (came_to_hold || carry_ended) {
				outs_at_base += this._new_hold_outs();
			}
			outs_at_base += this._reach_outs();
			this._score_runs();
			return { came_to_hold: came_to_hold, caught: caught, released: released, outs_at_base: outs_at_base };
		}

		_take_ball(k, rec) {
			this._holder_k = k;
			this._hold = rec;
			this._has_held.add(k);
			this.holder = this.fielders[k].position;
		}

		_release() {
			this.throw = { by: this.holder, from: this.fielders[this._holder_k].pos, to_base: this._plan.base,
				to: this._plan.to, release_t: this._plan.release_t, arrive_t: this._plan.arrive_t, held_t: this._plan.held_t };
			this._plan.in_flight = true;
			this._holder_k = -1;
			this._hold = null;
			this.holder = "";
			this._held_base = -1;
			this._held_step = -1;
		}

		_fielding_record(k, pos, hold, received = false) {
			return Throw.hold_record(this.fielders[k], pos, hold, received, Outs.hold_base(pos) >= 0 ? hold : -Infinity,
				this._vmax[k]);
		}

		_predicted_hold() {
			const k = this._primary.fielder;
			const at_t = this._time_at(this._primary.i);
			return this._fielding_record(k, this._spot_pos_at(k, at_t), this._ready_after(at_t, this._is_dive(this._primary)));
		}

		_receiver_record() {
			return this._fielding_record(this._plan.receiver, this._plan.to, this._plan.held_t, true);
		}

		_carrier_at_x() {
			if (this._carry === null) {
				return this._hold;
			}
			return Object.assign({}, this._hold, { pos: this._carry.to, touch: this._carry.arrive_t });
		}

		_next_hold() {
			const kind = this._plan_kind();
			return Throw.next_hold(this._hold, this._plan, kind === Choice.THROW ? this._receiver_record() : null,
				kind === Choice.CARRY ? this._carrier_at_x() : null,
				this._has_held.size === 0 && this._primary !== null ? this._predicted_hold() : null);
		}

		_cover_time(b) {
			if (!this._covers.has(b) || this._covers.get(b) === this._holder_k) {
				return Infinity;
			}
			return this._cover_t.get(b);
		}

		_defense_dt(b) {
			const rec = this._relayed(this._next_hold());
			if (rec === null) {
				return Infinity;
			}
			return Throw.delivery(rec, b, this._cover_time(b), this.t, this._carry).t - this.t;
		}

		// The outfielder who has the ball, or is about to, throws to the cutoff: the cutoff's hold is the one a runner is timed against.
		_relayed(rec) {
			if (rec === null || this._cutoff === null || rec.position !== this.fielders[this._primary.fielder].position) {
				return rec;
			}
			const k = this._cutoff.fielder;
			const got = Throw.to_moving(rec, this.t, (t) => this._spot_pos_at(k, t), (n) => this._time_at(n), this.i + 1,
				Play.LIMIT_STEPS);
			return got === null ? rec : this._fielding_record(k, got.to, got.t, true);
		}

		_live_runners() {
			return this.runners.filter((r) => !Runners.done(r));
		}

		_reached(r) {
			return this._reached_now.has(r.who) ? this._reached_now.get(r.who) : -1;
		}

		_in_this_step(at_t) {
			return this._time_at(this.i - 1) < at_t && at_t <= this.t;
		}

		_out_man(r, arriving = false) {
			return Runners.out_man(r, this._bases_before, this._outs, arriving);
		}

		_new_hold_outs() {
			const b = Outs.hold_base(this._hold.pos);
			if (b < 0) {
				return 0;
			}
			this._held_base = b;
			this._held_step = this.i;
			const men = this._live_runners().map((r) => this._out_man(r));
			const made = Outs.hold_outs(b, this.i, this.t, men);
			for (const rec of made) {
				this._record_out(rec);
			}
			return made.length;
		}

		_reach_outs() {
			let made = 0;
			for (const r of this._live_runners()) {
				const base = this._reached(r);
				if (base < 0) {
					continue;
				}
				const rec = Outs.reach_out(base, this.i, this.t, base === this._held_base ? this._held_step : -1,
					this._out_man(r, true));
				if (rec !== null) {
					this._record_out(rec);
					made += 1;
				}
			}
			return made;
		}

		_score_runs() {
			for (const r of this._live_runners()) {
				if (this._reached(r) === Regulation.HOME_PLATE) {
					this._events.push(Outs.safe_event(this.t, r.who, Regulation.HOME_PLATE));
					r.state = Runners.SCORED;
				}
			}
		}

		_record_out(rec) {
			this._outs.push(rec);
			this._events.push(rec.event);
			for (const r of this.runners) {
				if (r.who === rec.event.who) {
					r.state = Runners.OUT;
				}
			}
		}

		_man_ahead(r) {
			return this._live_runners().filter((o) => o.start > r.start).at(-1);
		}

		_runner_e() {
			return this._runner_error !== null ? this._runner_error : Runners.draw_error(this._rng);
		}

		// He leaves early when he is sure the ball drops and the next base is there for him; else he waits for it to land.
		_read_air(r) {
			if (this._touched || this._result !== null || !Runners.watches_air(r, this.t, this._man_ahead(r), this.t_contact + this._in_air.land_t)) {
				return false;
			}
			r.air_e ??= this._runner_e();
			const left = clampf(1.0 - (this.t - this.t_contact) / this._in_air.land_t, 0.0, 1.0);
			if (!Runners.sure_it_drops(r, this._in_air.spare[this.i] ?? -Infinity, left)) {
				return false;
			}
			r.air_sure = true;
			if (!Runners.is_forced(r, this._bases_before, this._outs)
				&& !Runners.advances(Runners.time_to_next(r, this.t), this._defense_dt(Runners.next_base(r)), this._runner_e(),
					r.margin_s)) {
				return false;
			}
			Runners.advance(r, this.t);
			return true;
		}

		// Step (2), the runners, lead first, then the one-base cap (play.gd:657-675).
		_runners_phase(happened, first_touch) {
			let commits = 0;
			for (const r of this._live_runners()) {
				if (this._read_air(r)) {
					continue;
				}
				const ev = { catch: happened.caught, touch: first_touch, arrived: this._reached(r),
					reaction_end: this._in_this_step(r.react_end), release: happened.released,
					opens: Runners.base_opens(r, this._man_ahead(r), this.t) };
				switch (Runners.action(r, ev, Runners.is_forced(r, this._bases_before, this._outs))) {
					case Runners.DECIDE: {
						if (Runners.decide(r, this.t, this._defense_dt(Runners.next_base(r)), this._runner_e())) {
							commits += 1;
						}
						break;
					}
					case Runners.RUN:
						Runners.advance(r, this.t);
						break;
					case Runners.RETURN:
						Runners.return_to_start(r, this.t);
						break;
				}
			}
			Runners.apply_caps(this.runners, this.t);
			return commits;
		}

		// Step (3), the defense, then end check (c) (play.gd:678-689).
		_defend(happened, carry_ended, commits) {
			if (this._holder_k >= 0 && this.t >= this._hold.hold) {
				const ready_reached = !happened.came_to_hold && this._in_this_step(this._hold.hold);
				// A throw not yet released when the last runner is done is chosen again, and held.
				const no_runner_left = this._plan_kind() === Choice.THROW && !this._plan.in_flight
					&& this._live_runners().length === 0;
				if (no_runner_left || Choice.decision_point(happened.came_to_hold, ready_reached, carry_ended, commits,
					happened.outs_at_base)) {
					this._choose();
				}
			}
			if (this._over_held()) {
				this._end(false);
			}
		}

		// Hold, carry, or throw (play.gd:692-721).
		_choose() {
			const k = this._holder_k;
			const cands = Runners.candidates(this.runners, this.t, this._bases_before, this._outs);
			const deliveries = new Map();
			for (const cand of cands) {
				deliveries.set(cand.target, Throw.delivery(this._hold, cand.target, this._cover_time(cand.target), this.t,
					this._carry));
			}
			let pick = Choice.pick(cands, deliveries, this._outs_before + this._outs.length);
			if (pick?.carry) {
				if (pick.base !== this._held_base) {
					this._carry = Throw.next_carry(this._carry, this.fielders[k].pos, pick.base, this.t, this._vmax[k]);
					// He leaves the base he held: no later runner is tagged out at it.
					this._held_base = -1;
				}
				this._plan = { kind: Choice.CARRY };
			} else {
				let receiver;
				let delivery;
				if (this._cutoff !== null && k === this._primary.fielder) {
					pick = null;
					if (this._live_runners().length > 0) {
						receiver = this._cutoff.fielder;
						delivery = Throw.to_moving(this._hold, this.t, (t) => this._spot_pos_at(receiver, t),
							(n) => this._time_at(n), this.i + 1, Play.LIMIT_STEPS);
					}
				} else if (pick !== null) {
					receiver = this._covers.get(pick.base);
					delivery = deliveries.get(pick.base);
				}
				this._plan = delivery ? { kind: Choice.THROW, in_flight: false, receiver: receiver,
					to: delivery.to, release_t: delivery.release_t, arrive_t: delivery.arrive_t, held_t: delivery.t,
					decided_n: this.i } : { kind: Choice.HOLD };
				this._carry = null;
			}
			const base = pick?.base ?? -1;
			this._plan.base = base;
			this.decision = { t: this.t, by: this.holder, kind: this._plan.kind, base: base,
				who: pick?.who ?? "", margin: pick?.margin ?? 0.0 };
		}

		_over_held() {
			const men = this.runners.map((r) => ({ done: Runners.done(r), on_base: r.on_base >= 0 }));
			return PlayEnd.over_held(this._plan_kind(), this._plan !== null && this._plan.in_flight === true, men);
		}

		_plan_kind() {
			return this._plan !== null ? this._plan.kind : "";
		}

		// The end: dead-ball awards, or each man left at his terminal base (play.gd:737-746).
		_end(dead) {
			this.play_over = true;
			const men = this._live_runners();
			if (!dead) {
				this._events.push(...PlayEnd.terminal_bases(men, this.t));
			} else if (this.ruling !== Play.FOUL) {
				this._events.push(...PlayEnd.awards(this.ruling, men, this._result.t));
			}
		}

		// The free ball, the holder's position or the throw's ground line (play.gd:749-760).
		_place_ball() {
			if (this._holder_k >= 0) {
				this.ball_pos = this.fielders[this._holder_k].pos;
			} else if (this.throw !== null) {
				const release_t = this.throw.release_t;
				const f = clampf((this.t - release_t) / (this.throw.arrive_t - release_t), 0.0, 1.0);
				this.ball_pos = this.throw.from.lerp(this.throw.to, f);
			} else {
				this.ball_pos = this.ball.pos;
			}
		}
	}
	Play.CAUGHT = "caught";
	Play.FOUL = "foul";
	Play.HOME_RUN = "home_run";
	Play.GROUND_RULE_DOUBLE = "ground_rule_double";
	Play.FIELDED = "fielded";
	Play.ERROR = "error";
	Play.FAIR = "fair";
	Play.PRIMARY = "primary";
	Play.COVER = "cover";
	Play.CUTOFF = "cutoff";
	Play.BACKUP = "backup";
	Play.HOLD = "hold";
	Play.IDLE = "idle";
	// A ball undecided this long after contact is a bug; it bounds the whole play (play.gd:68-72).
	Play.UNDECIDED_LIMIT_S = 30.0;
	Play.LIMIT_STEPS = Math.round(Play.UNDECIDED_LIMIT_S / Flight.STEP);

	// ---- sim/play/play_end.gd: every end of the play ----
	const PlayEnd = {
		DEAD_RULINGS: Object.freeze([Play.FOUL, Play.HOME_RUN, Play.GROUND_RULE_DOUBLE]),
		DEAD: "dead",
		THIRD_OUT: "third_out",

		over_ball(ruling, outs_before, outs_now) {
			if (PlayEnd.DEAD_RULINGS.includes(ruling)) {
				return PlayEnd.DEAD;
			}
			if (outs_before + outs_now >= Regulation.OUTS_PER_HALF) {
				return PlayEnd.THIRD_OUT;
			}
			return "";
		},
		over_held(plan, throw_in_flight, men) {
			if (plan !== Choice.HOLD || throw_in_flight) {
				return false;
			}
			return men.every((man) => man.done || man.on_base);
		},
		// R2: each man left between bases gets his target, never below his last base, the batter at least first
		// (play_end.gd:48-64).
		terminal_bases(men, t) {
			const given = [];
			const events = [];
			for (const man of Runners.lead_first(men)) {
				let base = man.target;
				while (given.includes(base)) {
					base -= 1;
				}
				base = Math.max(base, Math.max(man.last_base, man.who === "batter" ? 1 : 0));
				if (base !== Regulation.HOME_PLATE) {
					given.push(base);
				}
				events.push(Outs.safe_event(t, man.who, base));
			}
			return events;
		},
		// A home run puts every man at home; a ground-rule double moves each two bases (play_end.gd:67-80).
		awards(ruling, men, t) {
			if (ruling !== Play.HOME_RUN && ruling !== Play.GROUND_RULE_DOUBLE) {
				throw new Error("no award on a \"" + ruling + "\"");
			}
			return Runners.lead_first(men).map((man) => {
				let base = Regulation.HOME_PLATE;
				if (ruling === Play.GROUND_RULE_DOUBLE) {
					base = Math.min(man.start + Regulation.HIT_BASES.ground_rule_double, Regulation.HOME_PLATE);
				}
				return Outs.safe_event(t, man.who, base);
			});
		},
		// Time order; within one t outs first, then the lead runner (play_end.gd:83-108).
		ordered(events) {
			return events.slice().sort((a, b) => {
				if (a.t !== b.t) {
					return a.t - b.t;
				}
				if (a.kind !== b.kind) {
					return a.kind === "out" ? -1 : 1;
				}
				return Bases.start_of(b.who) - Bases.start_of(a.who);
			});
		},
	};

	// ---- sim/rules/play_resolve.gd: which outs and runs of a finished play count ----
	// The walk-off cut is not ported: the Count has no score, so no run ends a game.
	const PlayResolve = {
		// {out_events, run_events: event indexes, third_out, on_base: who -> base (1-3)} (play_resolve.gd:22-70).
		resolve(events, outs_before) {
			const third = PlayResolve._third_out(events, outs_before);
			const out_events = [];
			const on_base = {};
			for (let i = 0; i < (third < 0 ? events.length : third + 1); i++) {
				if (events[i].kind === "out") {
					out_events.push(i);
				} else if (events[i].base < Regulation.HOME_PLATE) {
					on_base[events[i].who] = events[i].base;
				}
			}
			return { out_events: out_events, run_events: PlayResolve._counted_runs(events, third), third_out: third >= 0,
				on_base: on_base };
		},
		// The index of the out that makes three, or -1.
		_third_out(events, outs_before) {
			let outs = outs_before;
			return events.findIndex((e) => e.kind === "out" && ++outs === Regulation.OUTS_PER_HALF);
		},
		// 5.08(a): no run when the third out is the batter before first or a force; else only runs before that out.
		_counted_runs(events, third) {
			const last = events[third];
			if (third >= 0 && (last.who === "batter" && last.base === 0 || last.force)) {
				return [];
			}
			return events.flatMap((e, i) => e.kind === "safe" && e.base === Regulation.HOME_PLATE
				&& (third < 0 || i < third && e.t < last.t) ? [i] : []);
		},
	};

	// ---- sim/play/scorer.gd: the official scorer's call, seven rules in order ----
	const Scorer = {
		score(ruling, events, outs, primary, outs_before) {
			if (ruling === Play.HOME_RUN) {
				return Scorer._call("home_run", true);
			}
			if (ruling === Play.GROUND_RULE_DOUBLE) {
				return Scorer._call("ground_rule_double");
			}
			const batter_i = events.findIndex((e) => e.who === "batter");
			const batter = events[batter_i];
			const batter_out = batter.kind === "out";
			// 3: caught - a sacrifice fly or an out.
			if (batter_out && batter.how === "caught") {
				const fly = Scorer._run_after(events, batter_i, outs_before);
				return Scorer._call(fly ? "sacrifice_fly" : "out");
			}
			// 4: out at first.
			if (batter_out && batter.base === 0) {
				return Scorer._call("out");
			}
			const runner_outs = Scorer._runner_outs(outs);
			// 5: another runner forced out.
			for (const o of runner_outs) {
				if (o.force) {
					return Scorer._call(Scorer._choice_or_out(batter_out));
				}
			}
			// 6: an infielder's ball and a runner put out without a force advancing one base or returning.
			if (Defense.POSITIONS.includes(primary) && !Defense.is_outfielder(primary)) {
				for (const o of runner_outs) {
					if (!o.force && (o.at === o.start + 1 || o.at === o.start)) {
						return Scorer._call(Scorer._choice_or_out(batter_out));
					}
				}
			}
			// 7: a hit.
			return Scorer._call(Regulation.hit_for_bases(Scorer._hit_bases(batter, runner_outs)));
		},
		// Rule 3's "a run that counts scored after the catch" (scorer.gd:51-58).
		_run_after(events, batter_i, outs_before) {
			return PlayResolve.resolve(events, outs_before).run_events.some((i) => i > batter_i);
		},
		_hit_bases(batter, runner_outs) {
			let bases = batter.base;
			for (const o of runner_outs) {
				if (o.start === 1 && o.at === Regulation.LAST_BASE) {
					bases = Math.min(bases, Regulation.HIT_BASES.single);
				}
				if (o.at === Regulation.HOME_PLATE) {
					bases = Math.min(bases, Regulation.HIT_BASES.double);
				}
			}
			return bases;
		},
		_runner_outs(outs) {
			return outs.filter((o) => o.who !== "batter");
		},
		_choice_or_out(batter_out) {
			return batter_out ? "out" : "fielders_choice";
		},
		_call(scoring, over_fence = false) {
			return { scoring: scoring, over_fence: over_fence };
		},
	};

	// ---- The Count's entry point (sub-sheet 5b, "Interface") ----
	const BASE_NAMES = Object.freeze(["home", "first", "second", "third", "home"]);
	const RELEASE_H_FT = 5.2; // relay.gd:24
	const PITCHER_HEIGHT = 1.88;
	const FIELDER_SCALE = PITCHER_HEIGHT / 1.84;
	// The play's phase in one frame: the ball in the air untouched, loose on the ground (or off the wall), in a
	// fielder's hand, thrown, or the play over.
	const PHASES = Object.freeze({ AIR: "air", GROUND: "ground", HELD: "held", THROW: "throw", OVER: "over" });

	// A runner with no place in a batting order, as in a play given no men, holds his base as this slot.
	const RUNNER = 0;

	// The Count's situation: a right-handed batter and any runners. `men`: who -> {speed, aggressive}; a man it does not
	// name is rated league average (body.gd:21-22).
	function count_situation(bases = Regulation.EMPTY_BASES, outs = 0, men = {}) {
		const speeds = {};
		const margins = {};
		for (const who of Regulation.WHO) {
			speeds[who] = men[who]?.speed ?? Body.RATING_AVERAGE;
			margins[who] = Runners.margin_of(men[who]?.aggressive ?? Body.RATING_AVERAGE);
		}
		return { bats: Field.RIGHT, bases: bases.slice(), outs: outs, speeds: speeds, margins: margins };
	}

	// Nine fielders rated league average, speed and arm (sub-sheet 5b, "Ratings").
	function count_defense() {
		return Defense.POSITIONS.map((position) => ({ position: position, speed: Body.RATING_AVERAGE,
			arm: Body.RATING_AVERAGE }));
	}

	// One frame of the view: where the ball is drawn, the nine and the runners, the holder, the phase.
	function snapshot(play) {
		let phase = PHASES.AIR;
		if (play.play_over) {
			phase = PHASES.OVER;
		} else if (play.holder !== "") {
			phase = PHASES.HELD;
		} else if (play.throw !== null) {
			phase = PHASES.THROW;
		} else if (play.ball.grounded_once || play._touched) {
			phase = PHASES.GROUND;
		}
		// `vel`: the free ball's velocity (the page's landing ring flies it on, SHEET-6); zero before the first step.
		return { ball: play.ball_pos, vel: play.ball !== null ? play.ball.vel : Vec3.ZERO,
			fielders: play.fielders.map((f) => f.pos), runners: play.runners.map((r) => ({ pos: r.pos, scored: r.state === Runners.SCORED })), holder: play.holder,
			throw: play.throw, phase: phase };
	}

	// How the batter was put out, in words, or "".
	function out_words(play, batter_event, throws) {
		if (!batter_event || batter_event.kind !== "out") {
			return "";
		}
		if (batter_event.how === "caught") {
			return "caught";
		}
		const rec = play._outs.find((o) => o.event === batter_event);
		const thrown = throws.some((th) => th.to_base === rec.at);
		return (thrown ? "thrown out at " : "out unassisted at ") + BASE_NAMES[rec.at];
	}

	// What the play leaves behind, `batter` being the batter's own slot: {outs, runs, scored: the slots that scored,
	// third_out, bases_after, runner_out: the name of the base where the first
	// runner was put out, or ""}. A play with no events (a foul, an error) changes nothing.
	function settle(play, events, batter = RUNNER) {
		if (events.length === 0) {
			return { outs: 0, runs: 0, scored: [], third_out: false, bases_after: play._bases_before, runner_out: "" };
		}
		const { out_events, run_events, third_out, on_base } = PlayResolve.resolve(events, play._outs_before);
		const bases_after = Regulation.EMPTY_BASES.slice();
		const slot_of = (who) => who === "batter" ? batter : play._bases_before[Bases.start_of(who) - 1];
		if (!third_out) {
			for (const [who, base] of Object.entries(on_base)) {
				bases_after[base - 1] = slot_of(who);
			}
		}
		const runner_out = play._outs.find((o) => o.event.who !== "batter");
		return { outs: out_events.length, runs: run_events.length, scored: run_events.map((i) => slot_of(events[i].who)),
			third_out: third_out, bases_after: bases_after,
			runner_out: runner_out ? BASE_NAMES[runner_out.at] : "" };
	}

	// Simulate one batted ball with `bases` and `outs` before it (none and 0 by default), by `batter` (his slot) with `men`
	// (count_situation). rng () => [0,1); reactions,
	// runner_error and runner_reactions are test seams.
	function simulate(opts) {
		const play = Play.make(opts.launch, opts.t_contact, count_situation(opts.bases, opts.outs, opts.men), count_defense(),
			opts.rng ? Rng(opts.rng) : null, opts.reactions || [], opts.runner_error ?? null, COUNT_PARK,
			opts.runner_reactions || []);
		return record(play, opts.launch, opts.batter);
	}

	// Step the play to its end, one frame per Flight.STEP, and build the result and its sample(t).
	function record(play, launch, batter) {
		const hand_y = RELEASE_H_FT * FIELDER_SCALE / U.M_TO_FT;
		const frames = [snapshot(play)];
		const throws = [];
		while (!play.play_over && play.i < Play.LIMIT_STEPS) {
			play.step();
			if (play.throw !== null && !throws.includes(play.throw)) {
				throws.push(play.throw);
			}
			frames.push(snapshot(play));
		}
		const answer = play.run();
		const ball = play._result;
		const events = answer.kind === "in_play" ? answer.play.events : [];
		const scoring = answer.kind === "in_play" ? answer.play.scoring : "";
		const hit = Object.prototype.hasOwnProperty.call(Regulation.HIT_BASES, scoring);
		const batter_event = events.find((e) => e.who === "batter");
		const t0 = play.t_contact;
		const last = frames.length - 1;
		// Frame k is at the play's own `_time_at(k)`; (t - t0) / STEP can land a hair below k at exactly that time, so the
		// frame is the last one whose time is not after `t`.
		function sample(t) {
			const f = clampf((t - t0) / Flight.STEP, 0.0, last);
			let k = Math.min(Math.floor(f), last);
			if (k < last && play._time_at(k + 1) <= t) {
				k += 1;
			}
			const a = frames[k];
			const b = frames[Math.min(k + 1, last)];
			const w = clampf(f - k, 0.0, 1.0);
			let ball = a.ball.lerp(b.ball, w);
			if (a.throw !== null) {
				const duration = a.throw.arrive_t - a.throw.release_t;
				const share = clampf((t - a.throw.release_t) / duration, 0.0, 1.0);
				const rise = Flight.G * duration ** 2 * share * (1.0 - share) / 2.0;
				ball = new Vec3(ball.x, hand_y + rise, ball.z);
			} else if (a.holder !== "") {
				ball = new Vec3(ball.x, hand_y, ball.z);
			}
			return {
				ball: ball,
				vel: a.vel.lerp(b.vel, w),
				fielders: Defense.POSITIONS.map((position, j) => ({ position: position,
					pos: a.fielders[j].lerp(b.fielders[j], w) })),
				runners: play.runners.map(({ who }, j) => ({ who: who, pos: a.runners[j].pos.lerp(b.runners[j].pos, w), scored: a.runners[j].scored })),
				holder: a.holder,
				phase: a.phase,
			};
		}
		return {
			ruling: answer.kind === "error" ? Play.ERROR : play.ruling,
			fair: ball !== null && ball.fair,
			hit: hit,
			bases: hit ? Regulation.HIT_BASES[scoring] : 0,
			scoring: scoring,
			out_how: out_words(play, batter_event, throws),
			...settle(play, events, batter),
			fielder: ball !== null ? ball.fielder : "",
			ball_type: BallType.of(Launch.launch_deg_of(launch.velocity)),
			t_ball: ball !== null ? ball.t : -1.0,
			t_end: play.t,
			events: events,
			throws: throws,
			error: answer.kind === "error" ? answer.error : "",
			sample: sample,
		};
	}

	const PlayCount = Object.freeze({
		BACKSTOP: BACKSTOP,
		RUNNER: RUNNER,
		simulate: simulate,
		COUNT_PARK,
		WALL_FT,
		PITCHER_HEIGHT,
		FIELDER_SCALE,
		TL_PARK: TL_PARK,
		Rng: Rng,
		situation: count_situation,
		defense: count_defense,
		PHASES: PHASES,
		DATA: Object.freeze({ park: PARK_JSON, defense: Defense.SPOTS }),
	});

	globalThis.TL = Object.freeze(Object.assign({}, TL0, {
		Regulation, Bases, Surface, Bounce, Ball, Body, Defense, FieldClamp, Read, Outs, Choice, Throw, Covers, Runners,
		Play, PlayEnd, PlayResolve, Scorer, PlayCount,
	}));
})();
