// Tin League's computer pitcher: his plan for each pitch, the pitch he picks by its role, where he aims it, and how he
// throws it - his two meter clicks, his effort and speed, and where the meter law lands the pitch - ported line for
// line from GDScript to a classic browser script for the Count (SHEET-8, owner bb-1473: "I want him to have a
// strategy"; SHEET-12, owner bb-1501: Tin League's rated computer pitcher's throw in place of the random miss).
//
// Source: E:/dev/baseball-game-tin, branch tin-look, commit 1841a2a0 (read-only, `git show HEAD:<path>`),
// scripts/game/: pitching_plans.gd (not its aim: see PitchSpots), pitch_roles.gd, attack_zones.gd, pitch.gd (the zone
// mapping, the call zone), pitch_feel.gd (the choice weight), count.gd, pitcher.gd (PRACTICE_ROLES, best_pitch); `PitchMiss`'s oval
// shape and tilt are pitch_miss.gd's at e2fa660c^. The retired league-mean miss (pitch_miss.gd@e2fa660c^ `offset`) was
// removed by SHEET-12 (bb-1500); `PitchMiss` keeps only the oval shape and tilt the meter law reads.
// SHEET-12's objects - `PitchSpot`, `PitcherRatings`, `Stamina`, `Bisect`, `MeterLaw`, `ComputerMeter`, `ReachBack`,
// `Leverage`, `ComputerPitch` - and `Pitcher.mph_for` are the same repo at commit 148e8f15 (scripts/core/bisect.gd;
// scripts/game/: pitch_spot.gd, pitcher_ratings.gd, stamina.gd, meter_law.gd, computer_meter.gd, reach_back.gd,
// leverage.gd, pitcher.gd; scripts/exhibition/session.gd), copied from the port its measurement proved
// (artifacts/pitcher-measure/tin-pitcher-measure.mjs, the reference) and checked by pitcher-check.mjs.
// This is a different repo from the tl-physics and tl-play blocks' (E:/dev/tin-league); every function keeps its
// source's name (snake_case), so it reads against the source.
// Loads AFTER tl-play and REPLACES `globalThis.TL` with a frozen copy holding everything before plus the members below.
//
// Differences from the source, all deliberate:
// - Doubles throughout. Godot's Vector2 holds float32 (the trap attack_zones.gd:8-9 warns of); a `TL.Vec2` here holds
//   doubles, so every ring and cell stays 64-bit as the source's Arrays do.
// - Godot's RandomNumberGenerator is tl-play's `PlayCount.Rng` (randf, randfn, randi); see there. Tin draws the aim
//   from `pitcher_rng` and the throw from `cpu_meter_rng`; the Count has ONE seeded stream per pitch, choose's draws
//   first, then the throw's.
// - Bases are tl-play's (`Regulation.EMPTY` marks an empty base) where the source's are `null`: `ReachBack.big_spot`
//   and `Leverage.bases_mask` count the bases that are not `Regulation.EMPTY` where Tin counts the non-null ones.
// - The ball radius of the call zone is `Bat.BALL_R` (tl-physics, 0.037 m), the same 0.037 m as pitch.gd:121.
//   `Pitch.call_zone` / `in_zone` take the zone as an argument and are the one home of the grown-zone test: they
//   replace tl-physics' `Field.in_zone` (field.gd:56-64, Tin League's one fixed zone), which had no caller.
// - `Pitcher.mph_for(rated_mph, tiredness)` takes his rated speed as an argument where Tin reads `rated_mph(kind)`:
//   the Count supplies its own rated speed (SHEET-12 R4).
// - `ComputerPitch.throw` is an EXTRACTION of session.gd:576-585's computer branch (Tin has no function of that name),
//   and a card object stands in for the session's `pitcher.rating_of(kind)` and arm slot (see `ComputerPitch`).
// - `Leverage.TABLE` is a slice of Tin's table (the Count's one game situation, SHEET-12 R3), pasted from
//   leverage-slice.mjs's output; Tin reads the whole file.
// Not ported: the times-through rule `trip` and `LINEUP_SIZE` (the Count is one batter, trip 0: call 3);
// `PitchMiss`'s arm-slot table `SLOT_TILTS` and `tilt_deg` (the Count's pitcher has no slot: `POOLED_TILT_DEG`, call
// 4); `PitchSpot.DEFAULT_RATING`; the feel's start, score and miss scale (NORMAL on every pitch, call 2);
// `AttackZones.outside_m` (the computer batter's); the player's `PitchMeter`; `MeterLaw`'s stamina cost (`cost`,
// `reach_scale`, the dials `reach_cost` and `reach_stamina`), `effort_at`, `velocity_at` / `velocity_time`,
// `oval_axes_in` and `EffortThrower.flight_spin` / `miss_for` (nothing in the Count reads them).
(function () {
	"use strict";

	const TL0 = globalThis.TL;
	if (!TL0 || !TL0.PlayCount) {
		throw new Error("tl-pitching needs tl-physics and tl-play loaded first");
	}
	const { Vec2, Bat, Regulation, Units } = TL0;
	// `clampf` also stands for GDScript's `clampi` (`Leverage.li`): on integers the two give the same value.
	const { clampf, deg_to_rad, TAU } = TL0.Builtins;

	// ---- count.gd:31-32: the count's two ends ----
	const Count = {
		BALLS_FOR_WALK: 4,
		STRIKES_FOR_OUT: 3,
	};

	// ---- pitch_feel.gd: the feel's levels and its weight inside a role (pitch_feel.gd:11, 25, 60-61) ----
	const PitchFeel = {
		GOOD: 0,
		NORMAL: 1,
		OFF: 2,
		// M10: good x1.5, normal x1, off x0.5 (keyed by the levels above, below the object).
		CHOICE_WEIGHT: null,
		choice_weight(level) {
			return PitchFeel.CHOICE_WEIGHT[level];
		},
	};

	PitchFeel.CHOICE_WEIGHT = { [PitchFeel.GOOD]: 1.5, [PitchFeel.NORMAL]: 1.0, [PitchFeel.OFF]: 0.5 };

	// ---- pitch.gd: the kinds, the zone mapping, the call zone and the weighted scan ----
	const Pitch = {
		// The kinds in pitch.gd's order (:73-112; each row's physics is TL.Arsenal's, its aim cells are not ported).
		KIND_NAMES: ["four-seam", "sinker", "slider", "cutter", "splitter", "changeup", "curveball", "sweeper"],
		// pitch.gd:294-299.
		zone_point(ax, ay, zone) {
			const hw = zone.half_width;
			const bot = zone.bottom;
			const top = zone.top;
			return [ax * hw, bot + ay * (top - bot)];
		},
		// pitch.gd:302-307: `zone_point` inverted.
		zone_cell(x_m, y_m, zone) {
			const hw = zone.half_width;
			const bot = zone.bottom;
			const top = zone.top;
			return [x_m / hw, (y_m - bot) / (top - bot)];
		},
		// The zone that decides: the drawn zone grown by a ball radius on every side (pitch.gd:318-321).
		call_zone(zone) {
			return { half_width: zone.half_width + Bat.BALL_R, bottom: zone.bottom - Bat.BALL_R, top: zone.top + Bat.BALL_R };
		},
		// A strike: any part of the ball over any part of the zone (pitch.gd:324-327).
		in_zone(loc, zone) {
			const grown = Pitch.call_zone(zone);
			return Math.abs(loc.x) <= grown.half_width && loc.y >= grown.bottom && loc.y <= grown.top;
		},
		// The first index where `r` minus the weights so far reaches 0 or below; -1 past them all (pitch.gd:343-348).
		weighted_index(weights, r) {
			for (let i = 0; i < weights.length; i++) {
				r -= weights[i];
				if (r <= 0.0) {
					return i;
				}
			}
			return -1;
		},
		kind_names() {
			return [...Pitch.KIND_NAMES];
		},
	};

	// ---- attack_zones.gd: WHERE a pitch is, in rings of the call zone (Savant's attack-zone chart) ----
	const AttackZones = {
		HEART: 0,
		SHADOW: 1,
		CHASE: 2,
		WASTE: 3,
		BAND_NAMES: ["heart", "shadow", "chase", "waste"],
		// Each band's outer edge in rings; an edge is inside its band (attack_zones.gd:20-23).
		HEART_RING: 2.0 / 3.0,
		SHADOW_RING: 4.0 / 3.0,
		CHASE_RING: 2.0,
		// attack_zones.gd:29-31.
		to_rings(loc_m, zone) {
			const size = AttackZones._half_sizes(zone);
			return [loc_m.x / size[0], (loc_m.y - size[2]) / size[1]];
		},
		// attack_zones.gd:35-37.
		from_rings(px, py, zone) {
			const size = AttackZones._half_sizes(zone);
			return new Vec2(px * size[0], size[2] + py * size[1]);
		},
		// attack_zones.gd:41-43.
		ring_of(loc_m, zone) {
			const rings = AttackZones.to_rings(loc_m, zone);
			return Math.max(Math.abs(rings[0]), Math.abs(rings[1]));
		},
		// attack_zones.gd:55-63.
		band_of(loc_m, zone) {
			const ring = AttackZones.ring_of(loc_m, zone);
			if (ring <= AttackZones.HEART_RING) {
				return AttackZones.HEART;
			}
			if (ring <= AttackZones.SHADOW_RING) {
				return AttackZones.SHADOW;
			}
			if (ring <= AttackZones.CHASE_RING) {
				return AttackZones.CHASE;
			}
			return AttackZones.WASTE;
		},
		band_name(band) {
			return AttackZones.BAND_NAMES[band];
		},
		// [H, V, mid] of the call zone (attack_zones.gd:86-89).
		_half_sizes(zone) {
			const grown = Pitch.call_zone(zone);
			const bottom = grown.bottom;
			const top = grown.top;
			return [grown.half_width, (top - bottom) / 2.0, (top + bottom) / 2.0];
		},
	};

	// ---- pitch_roles.gd: the role table and the role-weight rule ----
	const PitchRoles = {
		MAIN: "main",
		OUT: "out",
		PACE: "pace",
		ROLES: null,
		POWER: "Power",
		BALANCED: "Balanced",
		CRAFTY: "Crafty",
		ROLE_PCT: null,
		// pitch_roles.gd:33-45.
		TRIP_CUT: 0.03,
		THIRD_MOVE: 0.05,
		STYLE_MOVE: 0.10,
		SINKER_LEAN: 0.02,
		SINKER: "sinker",

		// pitch_roles.gd:57-92, in A4's order (see there).
		weights(pitcher, situation, bases, outs, trip_n) {
			const row = PitchRoles.ROLE_PCT[situation];
			const roles = {};
			let total = 0.0;
			for (const r of PitchRoles.roles_of(pitcher)) {
				const share = row[PitchRoles.ROLES.indexOf(r)] / 100.0;
				roles[r] = share;
				total += share;
			}
			for (const r of Object.keys(roles)) {
				roles[r] = roles[r] / total;
			}
			const others = Object.keys(roles).filter((r) => r !== PitchRoles.MAIN);
			const early = PitchRoles._fewer_than_two_outs(outs);
			if (bases[2] !== Regulation.EMPTY && early && Object.hasOwn(roles, PitchRoles.OUT)) {
				PitchRoles._shift(roles, [PitchRoles.MAIN], [PitchRoles.OUT], PitchRoles.THIRD_MOVE);
			}
			PitchRoles._shift(roles, [PitchRoles.MAIN], others, PitchRoles.TRIP_CUT * trip_n);
			if (pitcher.style === PitchRoles.POWER) {
				PitchRoles._shift(roles, others, [PitchRoles.MAIN], PitchRoles.STYLE_MOVE);
			} else if (pitcher.style === PitchRoles.CRAFTY) {
				PitchRoles._shift(roles, [PitchRoles.MAIN], others, PitchRoles.STYLE_MOVE);
			}
			const probs = {};
			for (const p of pitcher.pitches) {
				probs[p.kind] = 0.0;
			}
			const lean = situation === PitchingPlans.BEHIND && Object.hasOwn(roles, PitchRoles.MAIN);
			for (const r of Object.keys(roles)) {
				if (lean && r === PitchRoles.MAIN) {
					continue;
				}
				const kinds = PitchRoles.kinds_in(pitcher, r);
				const feel_weights = kinds.map((k) => PitchFeel.choice_weight(pitcher.feel_level(k)));
				let feel_total = 0.0;
				for (const w of feel_weights) {
					feel_total += w;
				}
				for (let j = 0; j < kinds.length; j++) {
					probs[kinds[j]] = roles[r] * feel_weights[j] / feel_total;
				}
			}
			if (lean) {
				probs[pitcher.best_pitch()] += roles[PitchRoles.MAIN];
			}
			if (bases[0] !== Regulation.EMPTY && early && Object.hasOwn(probs, PitchRoles.SINKER)) {
				PitchRoles._shift(probs, Object.keys(probs).filter((k) => k !== PitchRoles.SINKER), [PitchRoles.SINKER],
					PitchRoles.SINKER_LEAN);
			}
			return probs;
		},
		// pitch_roles.gd:98-115: moves `amount` (at most what the sources hold) in proportion, in place.
		_shift(shares, from_keys, to_keys, amount) {
			let from_sum = 0.0;
			for (const k of from_keys) {
				from_sum += shares[k];
			}
			const moved = Math.min(amount, from_sum);
			if (moved <= 0.0) {
				return;
			}
			let to_sum = 0.0;
			for (const k of to_keys) {
				to_sum += shares[k];
			}
			const gains = {};
			for (const k of to_keys) {
				gains[k] = to_sum > 0.0 ? moved * shares[k] / to_sum : moved / to_keys.length;
			}
			for (const k of from_keys) {
				shares[k] = shares[k] - moved * shares[k] / from_sum;
			}
			for (const k of to_keys) {
				shares[k] = shares[k] + gains[k];
			}
		},
		// pitch_roles.gd:120-125.
		kinds_in(pitcher, role) {
			return pitcher.pitches.filter((p) => p.role === role).map((p) => p.kind);
		},
		// pitch_roles.gd:130-131.
		roles_of(pitcher) {
			return PitchRoles.ROLES.filter((r) => PitchRoles.kinds_in(pitcher, r).length > 0);
		},
		// pitch_roles.gd:135-136.
		_fewer_than_two_outs(outs) {
			return outs < Regulation.OUTS_PER_HALF - 1;
		},
	};
	PitchRoles.ROLES = [PitchRoles.MAIN, PitchRoles.OUT, PitchRoles.PACE];

	// ---- pitching_plans.gd: the situation and the choice ----
	const PitchingPlans = {
		FASTBALL: 0,
		BREAKING: 1,
		OFFSPEED: 2,
		FAMILY_OF: null,
		PUT_AWAY: "put_away",
		CHANGE_SPEEDS: "change_speeds",
		BEHIND: "behind",
		FIRST_PITCH: "first_pitch",
		EVEN: "even",
		TWO_STRIKES: Count.STRIKES_FOR_OUT - 1,
		THREE_BALLS: Count.BALLS_FOR_WALK - 1,

		// pitching_plans.gd:50-54: an unknown name is an error, and FASTBALL.
		family(kind_name) {
			if (!Object.hasOwn(PitchingPlans.FAMILY_OF, kind_name)) {
				console.error("pitching_plans: no family for a pitch called '" + kind_name + "'");
				return PitchingPlans.FASTBALL;
			}
			return PitchingPlans.FAMILY_OF[kind_name];
		},
		// pitching_plans.gd:61-71: the first that applies.
		situation(count, kinds_this_pa) {
			if (count.strikes >= PitchingPlans.TWO_STRIKES && count.balls < PitchingPlans.THREE_BALLS) {
				return PitchingPlans.PUT_AWAY;
			}
			const n = kinds_this_pa.length;
			if (n >= 2 && PitchingPlans.family(kinds_this_pa[n - 1]) === PitchingPlans.FASTBALL
				&& PitchingPlans.family(kinds_this_pa[n - 2]) === PitchingPlans.FASTBALL) {
				return PitchingPlans.CHANGE_SPEEDS;
			}
			if (count.balls > count.strikes) {
				return PitchingPlans.BEHIND;
			}
			if (count.balls === 0 && count.strikes === 0) {
				return PitchingPlans.FIRST_PITCH;
			}
			return PitchingPlans.EVEN;
		},
		// pitching_plans.gd:150-152.
		pick(weights, r) {
			const i = Pitch.weighted_index(weights, r);
			return i >= 0 ? i : weights.length - 1;
		},
		// pitching_plans.gd:162-181: role (randf), then kind (randf); then PitchSpots.aim's four draws, the Count's own.
		choose(count, kinds_this_pa, trip_n, zone, rng, pitcher, bases, outs, bats_right) {
			const plan = PitchingPlans.situation(count, kinds_this_pa);
			const probs = PitchRoles.weights(pitcher, plan, bases, outs, trip_n);
			const roles = PitchRoles.roles_of(pitcher);
			const role_shares = [];
			for (const r of roles) {
				let share = 0.0;
				for (const k of PitchRoles.kinds_in(pitcher, r)) {
					share += probs[k];
				}
				role_shares.push(share);
			}
			const ri = PitchingPlans.pick(role_shares, rng.randf());
			const role = roles[ri];
			const kinds = PitchRoles.kinds_in(pitcher, role);
			const role_share = role_shares[ri];
			const kind = kinds[PitchingPlans.pick(kinds.map((k) => probs[k] / role_share), rng.randf())];
			const spot = PitchSpots.aim(kind, count, zone, rng, bats_right);
			return { kind: kind, family: PitchingPlans.family(kind), role: role, situation: plan, band: spot.band, aim: spot.aim };
		},
	};

	// ---- The Count's own: the spot he throws for (v48) ----
	// Tin League aims every pitch of a count at one band (pitching_plans.gd:78-145), which needs a pitcher who misses
	// widely; the rated pitcher misses by inches, so every 0-0 pitch was a strike over the heart. Here he picks by odds:
	// how far off the middle by the count, then which way by the pitch. Both tables are where MLB's pitches went on ten
	// days of 2025 (43,550 pitches, Baseball Savant; build-48/make-tables.mjs).
	const PitchSpots = {
		// Each count's heart / shadow / chase / waste %, in AttackZones' band order.
		BAND_PCT: {
			"0-0": [30, 44, 20, 6], "0-1": [25, 43, 24, 8], "0-2": [16, 36, 30, 19],
			"1-0": [33, 43, 19, 5], "1-1": [27, 45, 21, 7], "1-2": [19, 39, 28, 14],
			"2-0": [33, 46, 17, 5], "2-1": [32, 46, 18, 4], "2-2": [24, 42, 24, 9],
			"3-0": [36, 47, 15, 3], "3-1": [36, 44, 16, 4], "3-2": [34, 44, 17, 5],
		},
		// Outside the heart, which way off the middle, %: away from the batter, up and away, up, up and in, in, low and
		// in, low, low and away. In the heart every way is alike. Right-handers to right-handed batters, as the Count's all
		// are (build-50/tables.mjs).
		WAY_PCT: {
			"four-seam": [19, 16, 19, 17, 8, 3, 6, 13],
			"sinker": [12, 3, 6, 15, 25, 12, 13, 14],
			"cutter": [31, 10, 10, 6, 4, 2, 7, 30],
			"slider": [18, 2, 3, 4, 4, 4, 15, 51],
			"sweeper": [28, 3, 3, 4, 5, 2, 10, 45],
			"changeup": [4, 1, 1, 6, 15, 18, 31, 25],
			"splitter": [2, 1, 2, 6, 12, 17, 33, 28],
			"curveball": [12, 1, 4, 5, 7, 6, 24, 42],
		},
		ANY_WAY: [1, 1, 1, 1, 1, 1, 1, 1],
		// The bands' edges in rings, the waste band as deep as the chase band is.
		EDGES: [0, AttackZones.HEART_RING, AttackZones.SHADOW_RING, AttackZones.CHASE_RING,
			2 * AttackZones.CHASE_RING - AttackZones.SHADOW_RING],

		// The index drawn from `weights`, whatever they add up to.
		_draw(weights, u) {
			return PitchingPlans.pick(weights, u * weights.reduce((a, w) => a + w, 0));
		},
		// EXACTLY four draws (randf): the band, the way, the angle within that way, the ring within the band. Returns the
		// band and the aim, zone-normalized as `Pitch.zone_point` reads it; never lower than a ball on the ground. `lean`,
		// a pitcher's own {bands, ways}, multiplies the two tables' odds; its `edge` is his own shadow band, in rings.
		aim(kind_name, count, zone, rng, bats_right, lean = {}) {
			const leaning = (weights, by) => by ? weights.map((w, i) => w * by[i]) : weights;
			const bands = PitchSpots.BAND_PCT[`${count.balls}-${count.strikes}`], ways = PitchSpots.WAY_PCT[kind_name];
			if (!bands || !ways) {
				throw new Error(`PitchSpots: no odds for a ${kind_name} at ${count.balls}-${count.strikes}`);
			}
			const band = PitchSpots._draw(leaning(bands, lean.bands), rng.randf());
			const way = PitchSpots._draw(leaning(band === AttackZones.HEART ? PitchSpots.ANY_WAY : ways, lean.ways), rng.randf());
			const angle = (way - 0.5 + rng.randf()) * Math.PI / 4;
			const u = rng.randf(), [lo, hi] = band === AttackZones.SHADOW && lean.edge || [PitchSpots.EDGES[band], PitchSpots.EDGES[band + 1]];
			const ring = band === AttackZones.HEART ? hi * Math.sqrt(u) : lo + (hi - lo) * u;
			const x = Math.cos(angle), y = Math.sin(angle), far = ring / Math.max(Math.abs(x), Math.abs(y));
			const at = AttackZones.from_rings((bats_right ? 1 : -1) * x * far, y * far, zone);
			const cell = Pitch.zone_cell(at.x, Math.max(at.y, Bat.BALL_R), zone);
			return { band: band, aim: new Vec2(cell[0], cell[1]) };
		},
	};
	PitchingPlans.FAMILY_OF = {
		"four-seam": PitchingPlans.FASTBALL, "sinker": PitchingPlans.FASTBALL, "cutter": PitchingPlans.FASTBALL,
		"slider": PitchingPlans.BREAKING, "curveball": PitchingPlans.BREAKING, "changeup": PitchingPlans.OFFSPEED,
		"splitter": PitchingPlans.OFFSPEED, "sweeper": PitchingPlans.BREAKING,
	};
	// Each situation's main / out / pace %, in ROLES order (pitch_roles.gd:24-30).
	PitchRoles.ROLE_PCT = {
		[PitchingPlans.PUT_AWAY]: [38, 45, 17],
		[PitchingPlans.CHANGE_SPEEDS]: [56, 29, 15],
		[PitchingPlans.BEHIND]: [54, 26, 20],
		[PitchingPlans.FIRST_PITCH]: [55, 29, 16],
		[PitchingPlans.EVEN]: [45, 38, 17],
	};

	// ---- pitcher.gd: the practice machine's roles, the best pitch and the speed he throws at ----
	const Pitcher = {
		// pitcher.gd:87-89 (design M6).
		PRACTICE_ROLES: {
			"four-seam": PitchRoles.MAIN, "sinker": PitchRoles.MAIN, "cutter": PitchRoles.MAIN,
			"slider": PitchRoles.OUT, "curveball": PitchRoles.OUT, "splitter": PitchRoles.OUT,
			"changeup": PitchRoles.PACE, "sweeper": PitchRoles.OUT,
		},
		// A pitcher throwing `kinds` (in his list order), each in its PRACTICE_ROLES role: Balanced, every pitch NORMAL
		// and every rating the same (SHEET-8 call 2), as `PitchRoles.weights` and `PitchingPlans.choose` read him.
		practice(kinds) {
			const pitcher = {
				pitches: kinds.map((k) => ({ kind: k, role: Pitcher.PRACTICE_ROLES[k] })),
				style: PitchRoles.BALANCED,
				feel_level() {
					return PitchFeel.NORMAL;
				},
				// pitcher.gd:228-234: the highest rated; a tie goes to the kind earlier in `Pitch.kind_names()`. Every
				// rating is the same here, so it is that first kind.
				best_pitch() {
					const listed = pitcher.pitches.map((p) => p.kind);
					return Pitch.kind_names().find((k) => listed.includes(k));
				},
			};
			return pitcher;
		},
		// pitcher.gd:162-163 (@148e8f15): what he throws at, mph: his rated speed `rated_mph` less `Stamina.mph_loss` at
		// tiredness `tiredness`, never below 0. Tin reads `rated_mph(kind)`; the Count supplies its own rated speed
		// (SHEET-12 R4), so it is an argument.
		mph_for(rated_mph, tiredness) {
			return Math.max(0.0, rated_mph - Stamina.mph_loss(tiredness));
		},
	};

	// ---- pitch_miss.gd: the miss oval's shape and tilt, which the meter law reads ----
	const PitchMiss = {
		// The oval's principal-axis SDs, inches; only their ratio shapes it (pitch_miss.gd:25-29).
		LONG_SD_IN: 10.8,
		SHORT_SD_IN: 6.8,
		AXIS_RATIO: null,
		// The tilt pooled over every slot: a pitcher with no slot (pitch_miss.gd:39).
		POOLED_TILT_DEG: 55.0,
		// Turned toward high + arm side (-x, +y) (pitch_miss.gd:69-71).
		turned(u, v, tilt_deg) {
			const tilt = deg_to_rad(tilt_deg);
			return [-u * Math.cos(tilt) + v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];
		},
	};
	PitchMiss.AXIS_RATIO = PitchMiss.SHORT_SD_IN / PitchMiss.LONG_SD_IN;

	// ---- pitch_spot.gd: a rating's scale ----
	const PitchSpot = {
		RATING_MIN: 1, // pitch_spot.gd:18
		RATING_MAX: 99, // pitch_spot.gd:19
		PERCENT: 100.0, // pitch_spot.gd:22
	};

	// ---- pitcher_ratings.gd: the reach-back tendency of a pitcher with none rated ----
	const PitcherRatings = {
		REACH_BACK_UNRATED: 0.5, // pitcher_ratings.gd:33 (pitcher.gd:58, a bare Pitcher's default)
	};

	// ---- stamina.gd: what tiredness costs ----
	const Stamina = {
		MPH_AT_EMPTY: 3.0, // stamina.gd:16
		MISS_AT_EMPTY: 0.15, // stamina.gd:18
		// stamina.gd:53-54: how many mph slower he throws at tiredness `f`.
		mph_loss(f) {
			return Stamina.MPH_AT_EMPTY * f;
		},
		// stamina.gd:64-65: how many times bigger a miss is at tiredness `f`.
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

	// ---- meter_law.gd: the pitching meter's law (effort, band, marker, landing, speed) ----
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
		MPH_EASE: 0.12, // :75
		EASE_SPAN: 0.5, // :77
		GLIDE_JITTER: 0.6, // :82
		RADIUS_SPLIT: 50.0, // :87
		RADIUS_HIGH_IN: 7.0, // :88
		RADIUS_LOW_IN: 12.0, // :89
		RADIUS_DROP_IN: 5.0, // :90
		LATE_IN_PER_PX: 0.12, // :93
		MAX_DRAWS: 40, // :95
		DRIFT_CLAMP_RAD: 1.57, // :97

		// :102-145, `Dials`' defaults: every dial the computer's throw reads (break_scale, reach_cost and reach_stamina
		// have no reader here and are not ported).
		dials() {
			return {
				curve: 2.0, drift_deg: 35.0, power_drift: 0.0, band_full: 0.6, band_eased: 1.2, red_speed: 0.6,
				exhausted_f: 0.8, red_end: MeterLaw.EFFORT_FLOOR, spread: 0.4, glide_px: 40.0, reach_mph: 2.0,
				pressure_ramp: 0.30, li_calm: 1.0, li_peak: 3.0, composure_share: 0.6, band_min_s: 0.0167,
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

		// :199-200: how far past MAX effort `e` reaches, 0 at MAX and below, 1 at the track's end.
		over(e) {
			return Math.max(0.0, (e - MeterLaw.EFFORT_MAX) / MeterLaw.OVER_SPAN);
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
		// :320-321: his speed at effort `e`, mph, from his fresh rated speed `rated` and his speed now `now`: `now`
		// exactly at MAX.
		mph(rated, now, e, d) {
			return now + rated * MeterLaw.MPH_EASE * (Math.min(e, MeterLaw.EFFORT_MAX) - MeterLaw.EFFORT_MAX)
				+ d.reach_mph * MeterLaw.over(e);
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
			return [r / Math.sqrt(PitchMiss.AXIS_RATIO), r * Math.sqrt(PitchMiss.AXIS_RATIO)];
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
		// :373-402, inches [x across, y up] from the spot. Past the band, a landing still inside the oval after
		// MAX_DRAWS tries is pushed out past it (:398), so a past-band landing is always outside the oval.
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
					// meter_law.gd:398 `Pitch.BALL_R` (pitch.gd:121, 0.037 m) is tl-physics' `Bat.BALL_R`.
					const out = 1.0 / Math.sqrt(reach) + Bat.BALL_R * Units.M_TO_IN / Math.sqrt(u * u + v * v);
					u *= out;
					v *= out;
				}
			}
			return PitchMiss.turned(u, v, arm.tilt_deg);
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

	// ---- computer_meter.gd: the computer's two meter clicks ----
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

	// ---- reach_back.gd: the computer's velocity target ----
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
		// :51-52: two strikes, or at least BIG_SPOT_RUNNERS runners on `bases` (tl-play's, index 0 = first; an empty
		// base is `Regulation.EMPTY` where Tin's is null).
		big_spot(strikes, bases) {
			return strikes >= ReachBack.BIG_SPOT_STRIKES
				|| bases.length - bases.filter((b) => b === Regulation.EMPTY).length >= ReachBack.BIG_SPOT_RUNNERS;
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

	// ---- leverage.gd: the Leverage Index of a pitch, 1.0 = the average pitch ----
	const Leverage = {
		// Each base's bit in the table's bases mask, first to third (leverage.gd:11).
		BASE_BITS: [1, 2, 4],
		// The game situation the Count's pitches are thrown in (`SITUATION`: inning, half, home score difference) and
		// the slice of Tin's table that holds it (`TABLE`, Tin's format).
		// Generated by leverage-slice.mjs from E:/dev/baseball-game-tin @ 148e8f15:data/pitch_leverage.json
		// (git blob ad3bf68479239678b59f7b3fe0054368db06e361),
		// slice {"innings":1,"halves":[0],"outs":[0,1,2],"masks":[0,1,2,3,4,5,6,7],"diff_min":0,"diff_max":0}: paste its output again, never edit by hand.
		SITUATION: {"inning":1,"half":0,"diff":0},
		TABLE: {"counts":["0-0","0-1","0-2","1-0","1-1","1-2","2-0","2-1","2-2","3-0","3-1","3-2"],"diff_min":0,"diff_max":0,"innings":1,"rows":{"1,0,0,0":[[0.51,0.747,0.804,0.81,0.933,1.01,1.099,1.225,1.326,0.951,1.664,2.007]],"1,0,0,1":[[1.003,1.342,1.443,1.417,1.578,1.705,1.886,1.987,2.184,1.528,2.696,3.196]],"1,0,0,2":[[0.939,1.284,1.305,1.167,1.406,1.498,1.376,1.696,1.861,0.971,1.925,2.537]],"1,0,0,3":[[1.358,1.768,1.863,1.836,2.07,2.212,2.346,2.54,2.819,2.178,3.58,4.16]],"1,0,0,4":[[0.861,1.105,1.196,1.124,1.337,1.463,1.246,1.53,1.563,1.081,1.885,2.475]],"1,0,0,5":[[1.202,1.54,1.641,1.468,1.743,1.95,1.947,2.009,2.365,1.682,2.535,3.256]],"1,0,0,6":[[1.095,1.59,1.634,1.296,1.59,1.913,1.483,1.926,2.344,1.14,2.381,2.893]],"1,0,0,7":[[1.572,2.015,2.318,2.113,2.504,2.786,2.659,2.977,3.427,2.376,4.09,4.437]],"1,0,1,0":[[0.374,0.528,0.571,0.58,0.666,0.715,0.799,0.877,0.956,0.664,1.182,1.448]],"1,0,1,1":[[0.797,1.081,1.174,1.105,1.281,1.408,1.423,1.565,1.766,1.164,2.105,2.567]],"1,0,1,2":[[0.812,1.136,1.24,1.097,1.338,1.484,1.223,1.564,1.797,0.823,1.726,2.412]],"1,0,1,3":[[1.246,1.71,1.872,1.76,2.048,2.24,2.281,2.424,2.769,1.869,3.19,4.064]],"1,0,1,4":[[1.018,1.437,1.753,1.198,1.626,1.95,1.184,1.806,2.346,0.941,1.903,2.762]],"1,0,1,5":[[1.387,1.911,2.323,1.722,2.141,2.558,1.861,2.414,2.949,1.42,2.605,3.735]],"1,0,1,6":[[1.228,1.998,2.328,1.555,2.085,2.618,1.474,2.203,2.957,0.908,2.285,3.479]],"1,0,1,7":[[1.776,2.371,2.723,2.47,2.792,3.18,3.129,3.458,3.894,2.959,4.542,5.46]],"1,0,2,0":[[0.238,0.336,0.374,0.356,0.42,0.457,0.465,0.534,0.597,0.354,0.682,0.863]],"1,0,2,1":[[0.56,0.743,0.793,0.748,0.886,0.966,0.941,1.08,1.205,0.675,1.354,1.728]],"1,0,2,2":[[0.75,1.083,1.17,0.965,1.247,1.394,1.038,1.405,1.644,0.52,1.455,2.09]],"1,0,2,3":[[1.041,1.519,1.559,1.451,1.743,1.904,1.687,1.971,2.379,1.076,2.405,3.101]],"1,0,2,4":[[0.79,1.169,1.361,1.105,1.382,1.519,1.132,1.566,1.846,0.496,1.637,2.386]],"1,0,2,5":[[1.122,1.598,1.762,1.471,1.89,1.973,1.686,2.105,2.484,1.14,2.308,3.315]],"1,0,2,6":[[1.357,1.963,2.024,1.685,2.269,2.333,1.774,2.472,2.859,0.964,2.441,3.562]],"1,0,2,7":[[1.841,2.388,2.647,2.574,2.977,3.156,3.398,3.902,4.188,2.465,4.937,6.171]]}},
		// leverage.gd:25-30: the table's bases mask of `bases` (tl-play's, index 0 = first), the sum of BASE_BITS over
		// the bases that are not `Regulation.EMPTY` (Tin's: not null).
		bases_mask(bases) {
			let mask = 0;
			for (let i = 0; i < bases.length; i++) {
				if (bases[i] !== Regulation.EMPTY) {
					mask += Leverage.BASE_BITS[i];
				}
			}
			return mask;
		},
		// leverage.gd:37-45: the LI at `inning`, `half`, `outs`, bases `mask`, home score difference `diff` and the count
		// `balls`-`strikes`, the inning clamped to the table's last and the difference to its range. A missing row or
		// count is an error and reads as the average pitch, 1.0 (leverage.gd:35-36): Tin's `push_error` is the console
		// error here, which every browser spec counts.
		li(inning, half, outs, mask, diff, balls, strikes) {
			const t = Leverage.TABLE;
			const key = `${clampf(inning, 1, t.innings)},${half},${outs},${mask}`;
			const d = clampf(diff, t.diff_min, t.diff_max);
			const count = `${balls}-${strikes}`;
			const at = t.counts.indexOf(count);
			if (!Object.hasOwn(t.rows, key) || at < 0) {
				console.error(`Leverage: no LI for row ${key} count ${count}`);
				return 1.0;
			}
			return t.rows[key][d - t.diff_min][at];
		},
	};

	// ---- session.gd (scripts/exhibition/): the computer's throw ----
	// A pitcher's card, `{ control: { <kind>: rating }, composure, tilt_deg, reach_back }`, stands in for the session's
	// `pitcher`: `rating_of(kind)`, `composure`, the tilt of his arm slot (`PitchMiss.tilt_deg(arm_slot_deg)`) and
	// `reach_back`. A missing entry throws, so no lookup puts `undefined` into the law.
	const ComputerPitch = {
		// The card's control rating on `kind` (Tin's `pitcher.rating_of(kind)`).
		_control_of(card, kind) {
			const rating = card.control[kind];
			if (!Number.isFinite(rating)) {
				throw new Error(`ComputerPitch: the card has no control for ${kind}`);
			}
			return rating;
		},
		// The card's number `field` (composure, tilt_deg, reach_back).
		_number_of(card, field) {
			const value = card[field];
			if (!Number.isFinite(value)) {
				throw new Error(`ComputerPitch: the card's ${field} is not a number`);
			}
			return value;
		},
		// session.gd:454-456 `meter_arm_for`: the Arm on `kind` at tiredness `f` and the card's tilt, pressed at LI `li`
		// and the card's composure. The one builder of the computer's Arm.
		meter_arm_for(card, kind, f, li, d) {
			const arm = MeterLaw.arm(ComputerPitch._control_of(card, kind), f, ComputerPitch._number_of(card, "tilt_deg"));
			return MeterLaw.pressed(arm, li, ComputerPitch._number_of(card, "composure"), d);
		},
		// session.gd:462-466 `computer_clicks`: `ComputerMeter.clicks` on that Arm, aiming the velocity click at effort
		// `target` under `ceiling`; the result with `arm` added.
		computer_clicks(card, kind, f, li, target, ceiling, d, uniform) {
			const arm = ComputerPitch.meter_arm_for(card, kind, f, li, d);
			const c = ComputerMeter.clicks(target, ceiling, arm, card.composure, d, uniform);
			c.arm = arm;
			return c;
		},
		// session.gd:472-478 `velocity_choice`: `ReachBack.choose` at the card's reach-back tendency, from two uniforms
		// ALWAYS drawn first (so the stream's order never depends on the case); {target, case, big_spot}.
		velocity_choice(card, f, strikes, bases, d, uniform) {
			const u_reach = uniform();
			const u_push = uniform();
			const big = ReachBack.big_spot(strikes, bases);
			const v = ReachBack.choose(ComputerPitch._number_of(card, "reach_back"), f, big, u_reach, u_push, d);
			v.big_spot = big;
			return v;
		},
		// session.gd:576-585's computer branch after `choose`: the velocity choice, the two clicks under its case's
		// ceiling, and the law's landing on the same stream, metres [x, y] from the aim (`shift`, :585); his effort,
		// and his speed at it (`EffortThrower.mph_for`, meter_law.gd:188-189) from his rated speed `rated_mph`.
		throw(card, kind, f, li, strikes, bases, rated_mph, d, uniform) {
			const v = ComputerPitch.velocity_choice(card, f, strikes, bases, d, uniform);
			const c = ComputerPitch.computer_clicks(card, kind, f, li, v.target, ReachBack.ceiling(v.case, f, d), d, uniform);
			const landing = MeterLaw.landing_from_click(c.offset, c.effort, c.arm, d, uniform);
			const shift = landing.map((inches) => inches / Units.M_TO_IN);
			return { shift, effort: c.effort, mph: MeterLaw.mph(rated_mph, Pitcher.mph_for(rated_mph, f), c.effort, d) };
		},
	};

	globalThis.TL = Object.freeze(Object.assign({}, TL0, {
		Count, PitchFeel, Pitch, AttackZones, PitchRoles, PitchingPlans, PitchSpots, Pitcher, PitchMiss, PitchSpot,
		PitcherRatings,
		Stamina, Bisect, MeterLaw, ComputerMeter, ReachBack, Leverage, ComputerPitch,
	}));
})();
