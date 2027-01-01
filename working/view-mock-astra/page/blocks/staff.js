// The five pitchers: what each throws, how well, how he thinks, and what he learns about the batter (bb-1609, bb-1628).
// Pure. Their pitches, roles, control and velocity are Tin League's starters (E:/dev/baseball-game-tin,
// data/pitcher_types.json and data/pitcher_ratings.json, read 2026-12-16); their plans are the Count's own.
// Loads after tl-pitching.
globalThis.Staff = (() => {
	const { AttackZones, Pitch, PitchFeel, PitchMiss, PitchRoles, PitchSpots, PitchingPlans, Regulation } = TL;
	const { POWER, BALANCED, CRAFTY, MAIN, OUT, PACE } = PitchRoles;

	// Every kind he can have. `ratio`: its speed over the same man's four-seamer, MLB 2025 (build-50/tables.mjs);
	// `color` on the night field, `ink` on a card.
	const KINDS = {
		"four-seam": { name: "4-seam", ratio: 1, color: "#ffc56e", ink: "#b3261e" },
		"sinker": { name: "Sinker", ratio: 0.996, color: "#ff9d7a", ink: "#b55a12" },
		"cutter": { name: "Cutter", ratio: 0.949, color: "#f3a6c8", ink: "#9c2f6c" },
		"slider": { name: "Slider", ratio: 0.910, color: "#c9b2ff", ink: "#5b3fa8" },
		"sweeper": { name: "Sweeper", ratio: 0.877, color: "#e3d46a", ink: "#7a6a00" },
		"changeup": { name: "Changeup", ratio: 0.917, color: "#9edcb7", ink: "#1d7a4f" },
		"splitter": { name: "Splitter", ratio: 0.914, color: "#7fdbe0", ink: "#0f6f78" },
		"curveball": { name: "Curveball", ratio: 0.851, color: "#a7c8f8", ink: "#1f5fae" },
	};

	// ---- What MLB does, the start of every plan and every guess (build-50/tables.mjs, 2025) ----
	const COUNT_RUNS = { "0-0": 0, "0-1": -0.034, "0-2": -0.085, "1-0": 0.03, "1-1": -0.012, "1-2": -0.07, "2-0": 0.088,
		"2-1": 0.034, "2-2": -0.033, "3-0": 0.198, "3-1": 0.134, "3-2": 0.056 };
	// A walk, a strikeout or any out, and a ball in play by its bases (0 an out), runs, beside COUNT_RUNS' 0 at 0-0.
	const WALK_RUNS = 0.33, OUT_RUNS = -0.26, HIT_RUNS = [OUT_RUNS, 0.48, 0.79, 1.10, 1.41];
	// How often a batter swings, %, by where the pitch is and what the count is; and what a swing there is worth, runs.
	const SWING_PCT = {
		first: { in: 45, up: 12, down: 19, side: 15 }, even: { in: 75, up: 22, down: 33, side: 28 },
		behind: { in: 62, up: 18, down: 25, side: 22 }, two: { in: 88, up: 37, down: 38, side: 38 },
	};
	const SWING_RUNS = { in: -0.011, up: -0.055, down: -0.063, side: -0.035 };
	// The fastball family's share of the pitches at each count, %.
	const FAST_PCT = { "0-0": 60, "0-1": 49, "0-2": 41, "1-0": 60, "1-1": 52, "1-2": 42, "2-0": 69, "2-1": 59, "2-2": 48,
		"3-0": 93, "3-1": 77, "3-2": 63 };

	// "first" pitch, "two" strikes, "behind" (more balls than strikes) or "even".
	const stageOf = ({ balls, strikes }) => balls + strikes === 0 ? "first" : strikes === 2 ? "two" : balls > strikes ? "behind" : "even";
	// Where `at` (metres) is: "in" the called zone, or which way off it.
	function regionOf(at, zone) {
		if (Pitch.in_zone(at, zone)) {
			return "in";
		}
		const [x, y] = AttackZones.to_rings(at, zone);
		return Math.abs(x) > Math.abs(y) ? "side" : y > 0 ? "up" : "down";
	}
	const runsAt = ({ balls, strikes }) => balls > 3 ? WALK_RUNS : strikes > 2 ? OUT_RUNS : COUNT_RUNS[`${balls}-${strikes}`];
	// What ended the pitch is worth to the batter, runs: the count after it, or the `bases` of a ball in play.
	const worthOf = (before, after, bases = null) => (bases === null ? runsAt(after) : HIT_RUNS[bases]) - runsAt(before);

	// ---- What he learns about the batter: the player's own habits, pitch by pitch ----
	// PLACEHOLDERS: how many pitches of evidence an average batter's swing rate, and his results, stand against; how much
	// a pitch counts for another count or a pitch of the same family; and how fast an old one fades.
	const MEMORY = { swings: 8, results: 15, otherStage: 0.35, otherSide: 0.5, family: 0.5, fade: 0.985, most: 160 };
	function memory() {
		const seen = [];
		// How far the batter is from the average one, over the pitches `like` gives a weight to.
		function drift(like, off, prior) {
			let sum = 0, weight = prior;
			for (let i = seen.length - 1, fresh = 1; i >= 0; i--, fresh *= MEMORY.fade) {
				const w = fresh * like(seen[i]);
				sum += w * off(seen[i]);
				weight += w;
			}
			return sum / weight;
		}
		return {
			get seen() { return seen; },
			// `pitch`: {kind, stage, region, swung, worth}.
			add(pitch) {
				seen.push(pitch);
				if (seen.length > MEMORY.most) {
					seen.shift();
				}
			},
			// How often he swings there, 0 to 1.
			swings(stage, region) {
				const off = drift((p) => (p.region === region ? 1 : p.region === "in" || region === "in" ? 0 : MEMORY.otherSide)
					* (p.stage === stage ? 1 : MEMORY.otherStage), (p) => p.swung - SWING_PCT[p.stage][p.region] / 100, MEMORY.swings);
				return Math.min(0.98, Math.max(0.02, SWING_PCT[stage][region] / 100 + off));
			},
			// How much more his swings at `kind` have been worth than an average batter's, runs a swing.
			damage(kind) {
				const family = PitchingPlans.family(kind);
				return drift((p) => !p.swung ? 0 : p.kind === kind ? 1 : PitchingPlans.family(p.kind) === family ? MEMORY.family : 0,
					(p) => p.worth - SWING_RUNS[p.region], MEMORY.results);
			},
			// What stands out about him, in words; "" until something does.
			tell() {
				const stages = { first: "first pitches", two: "two-strike pitches" };
				const sides = { up: "high", down: "low", side: "outside the zone" };
				const found = [];
				const note = (like, chase, take) => {
					const same = seen.filter(like), n = same.length;
					if (n < TELL.pitches) {
						return;
					}
					const gap = same.reduce((sum, p) => sum + p.swung - SWING_PCT[p.stage][p.region] / 100, 0) / n;
					if (Math.abs(gap) > TELL.gap) {
						found.push([Math.abs(gap), gap > 0 ? chase : take]);
					}
				};
				for (const [side, where] of Object.entries(sides)) {
					note((p) => p.region === side, side === "side" ? `you chase ${where}` : `you chase ${where} pitches`, `you don’t chase ${side === "side" ? where : `${where} pitches`}`);
				}
				for (const [stage, when] of Object.entries(stages)) {
					note((p) => p.stage === stage && p.region === "in", `you swing at ${when}`, `you take ${when}`);
				}
				note((p) => p.region === "in" && !stages[p.stage], "you swing at most strikes", "you take a lot of strikes");
				return found.sort((a, b) => b[0] - a[0])[0]?.[1] ?? "";
			},
		};
	}
	const TELL = { pitches: 6, gap: 0.2 };

	// ---- The five ----
	// `pitches`: kind, its role in Tin League's plan, his control of it. `lean` multiplies MLB's own odds of where a
	// pitch goes: `bands` by the stage of the count, heart / shadow / chase / waste, and `ways` by the kind, from away
	// around through up, in and low; `edge` is how near the
	// plate's edge he works, in rings (PitchSpots' shadow band without it). `kinds` does the same to what he throws. `reads`: how hard he plays what he knows
	// of the batter. `same`: the odds of throwing the last kind again. The leans and `reads` are his personality, the
	// Count's own.
	const HIGH = [1, 2.2, 3, 2.2, 1, 0.4, 0.3, 0.4], LOW = [1, 0.35, 0.25, 0.35, 1, 2, 2.4, 2], EVEN = [1, 1, 1, 1];
	const PITCHERS = [
		{ id: "holloway", no: 48, name: "Wade Holloway", type: "Power", photo: "pit-lift", fastball: 99, composure: 61,
			reach_back: 0.9, style: POWER, reads: 10, same: 1,
			pitches: [["four-seam", MAIN, 66], ["curveball", OUT, 51], ["slider", OUT, 59], ["changeup", PACE, 59]],
			lean: { bands: { first: [1.2, 1, 0.8, 0.8], even: [1.1, 1, 1, 1], behind: [1.2, 1, 0.7, 0.7], two: [1, 1, 1, 0.8] }, ways: { "four-seam": HIGH } },
			plan: "High heat, and harder in trouble", beat: `Be ready for the ${KINDS["four-seam"].name}; let the high one go` },
		{ id: "brannigan", no: 31, name: "Cole Brannigan", type: "Ground ball", photo: "pit-finish", fastball: 94.5, composure: 60,
			reach_back: 0.42, style: BALANCED, reads: 16, same: 1,
			pitches: [["sinker", MAIN, 56], ["sweeper", OUT, 48], ["changeup", PACE, 48], ["four-seam", OUT, 54], ["cutter", MAIN, 54]],
			lean: { bands: { two: [0.9, 1.1, 1, 0.8] }, ways: { "sinker": LOW, "sweeper": LOW, "changeup": LOW, "cutter": LOW }, kinds: { sinker: 1.6, "four-seam": 0.5 }, runner: { sinker: 1.5 } },
			plan: "Keeps it low for the ground ball", beat: "Make him bring it up" },
		{ id: "mercer", no: 22, name: "Julian Mercer", type: "Painter", photo: "pit-set", fastball: 92.5, composure: 80,
			reach_back: 0.24, style: BALANCED, reads: 20, same: 1,
			pitches: [["four-seam", MAIN, 74], ["cutter", MAIN, 74], ["slider", OUT, 65], ["changeup", OUT, 66], ["curveball", PACE, 57]],
			lean: { bands: { first: [0.5, 1.4, 0.8, 0.5], even: [0.5, 1.4, 0.8, 0.5], behind: [0.5, 1.4, 0.9, 0.5], two: [0.4, 1.4, 1, 0.5] }, edge: [0.8, 1.2] },
			plan: "Lives on the edges and won’t give in", beat: "Be patient and get ahead" },
		{ id: "serrano", no: 17, name: "Theo Serrano", type: "Chaser", photo: "pit-release", fastball: 91.5, composure: 69,
			reach_back: 0.43, style: BALANCED, reads: 20, same: 1,
			pitches: [["four-seam", MAIN, 55], ["sinker", MAIN, 58], ["slider", PACE, 49], ["splitter", OUT, 47]],
			lean: { bands: { first: [1.3, 1.2, 0.5, 0.4], even: [1.1, 1.2, 0.8, 0.6], two: [0.4, 0.9, 1.9, 0.9] }, ways: { "splitter": LOW }, stage: { first: { splitter: 0.35 }, even: { splitter: 0.6 }, two: { splitter: 2.2 } } },
			plan: "Early strikes, then the splitter in the dirt", beat: "Swing early; lay off low with two strikes" },
		{ id: "dufresne", no: 56, name: "Hank Dufresne", type: "Crafty", photo: "pit-drive", fastball: 89.5, composure: 73,
			reach_back: 0.33, style: CRAFTY, reads: 36, same: 0.4,
			pitches: [["sinker", MAIN, 82], ["cutter", MAIN, 79], ["curveball", OUT, 61], ["changeup", PACE, 71], ["four-seam", MAIN, 79]],
			lean: { bands: { first: [0.8, 1.2, 1, 0.6], even: [0.8, 1.2, 1, 0.6], behind: [0.8, 1.2, 1, 0.6], two: [0.7, 1.2, 1.1, 0.6] } }, flat: true,
			plan: "The pitch you don’t expect; learns you fastest", beat: "Keep changing your approach" },
	];
	// Each man's season, 180 innings against average hitters: written by `node build-50/season.mjs --write`, never typed.
	const SEASONS = {
		holloway: { ip: 180, era: "2.63", h: 147, hr: 20, r: 53, bb: 33, so: 216, avg: ".216" },
		brannigan: { ip: 180, era: "3.52", h: 177, hr: 18, r: 70, bb: 58, so: 147, avg: ".251" },
		mercer: { ip: 180, era: "3.30", h: 160, hr: 23, r: 66, bb: 41, so: 184, avg: ".231" },
		serrano: { ip: 180, era: "3.77", h: 175, hr: 28, r: 75, bb: 45, so: 173, avg: ".248" },
		dufresne: { ip: 180, era: "3.28", h: 163, hr: 22, r: 66, bb: 43, so: 154, avg: ".235" },
	};
	for (const man of PITCHERS) {
		man.season = SEASONS[man.id];
	}

	// ---- How he picks a pitch ----
	// He thinks of IDEAS pitches from his own plan and leans toward the ones that would do best against this batter, here
	// (`edge`). Against an average batter with nobody on they are all as good, and the plan alone decides.
	const IDEAS = 12;
	// PitchSpots' odds are where MLB's pitches landed, the misses included, so a man aims nearer the middle by what he
	// will miss (`aimShare`). SPREAD is that table's spread, across and up, metres, and USUAL_MISS the spread of the miss
	// of a pitcher of control 50 and composure 50 (build-50/spread.mjs). A man reckons on a miss halfway between that one
	// and his own: good control buys him both the edges and a few more strikes.
	const SPREAD = [0.244, 0.309], USUAL_MISS = [0.141, 0.196], SAMPLE = 600;
	// How near the middle the man with `card` aims, across and up, as a share of the table's own distance.
	function aimShare(card) {
		const kinds = Object.keys(card.control), dials = TL.MeterLaw.dials(), sums = [0, 0];
		let state = 1;
		// A fixed run of uniforms (Lehmer's), so the same man always aims the same way.
		const uniform = () => (state = state * 48271 % 2147483647) / 2147483647;
		for (let i = 0; i < SAMPLE; i++) {
			const { shift } = TL.ComputerPitch.throw(card, kinds[i % kinds.length], 0, 1, i % 3, Regulation.EMPTY_BASES, 90, dials, uniform);
			shift.forEach((miss, axis) => { sums[axis] += miss * miss; });
		}
		return sums.map((sum, axis) => {
			const miss = (Math.sqrt(sum / SAMPLE) + USUAL_MISS[axis]) / 2;
			return Math.sqrt(1 - Math.min(0.9, (miss / SPREAD[axis]) ** 2));
		});
	}
	const odds = (share) => share / (1 - share);

	// A man of PITCHERS as Tin League's role rules read a pitcher.
	function reader(man) {
		const pitches = man.pitches.map(([kind, role, control]) => ({ kind, role, control }));
		return {
			pitches, style: man.style, feel_level: () => PitchFeel.NORMAL,
			best_pitch: () => pitches.reduce((best, p) => p.control > best.control ? p : best).kind,
		};
	}
	// The stage his leans go by: at three balls he needs a strike, whatever the strikes are.
	const leaning = (count) => count.balls === 3 ? "behind" : stageOf(count);
	// The odds of each of his kinds: Tin League's by role, its fastballs moved as far as MLB's move from count to count
	// then his own leans. A `flat` man throws all of them alike at every count, so the count says nothing.
	function kindOdds(man, count, kinds, bases, outs) {
		const { situation } = PitchingPlans, usual = situation(count, []);
		const weights = man.flat ? Object.fromEntries(man.pitches.map(([kind]) => [kind, 1]))
			: PitchRoles.weights(reader(man), situation(count, kinds), bases, outs, 0);
		const move = man.flat ? 1 : odds(FAST_PCT[`${count.balls}-${count.strikes}`] / 100) / odds(PitchRoles.ROLE_PCT[usual][0] / 100);
		const last = kinds[kinds.length - 1], stage = man.lean.stage?.[leaning(count)], runner = bases[0] !== Regulation.EMPTY && man.lean.runner;
		for (const kind of Object.keys(weights)) {
			weights[kind] *= (PitchingPlans.family(kind) === PitchingPlans.FASTBALL ? move : 1) * (man.lean.kinds?.[kind] ?? 1)
				* (stage?.[kind] ?? 1) * ((runner && runner[kind]) || 1) * (kind === last ? man.same : 1);
		}
		return weights;
	}
	// What an idea saves, runs, against this batter in this spot, beside an average batter with nobody on. A walk costs
	// less with first base open behind a runner in scoring position and more with the bases full; a strike to a man with
	// power (`power`, at 99) costs more, and what this batter does to his pitches costs more with each man on.
	// PLACEHOLDERS, all four.
	const SPOT = { open: 0.6, full: 1.3, runner: 0.2, power: 0.03 };
	function edge(idea, { count, zone, bases, outs, power, known }) {
		const stage = stageOf(count), [x, y] = Pitch.zone_point(idea.aim.x, idea.aim.y, zone), region = regionOf(new TL.Vec2(x, y), zone);
		const { balls, strikes } = count, on = TL.Bases.occupied(bases), strike = region === "in";
		const taken = worthOf(count, strike ? { balls, strikes: strikes + 1 } : { balls: balls + 1, strikes });
		const walk = strike ? 1 : on.length === 3 ? SPOT.full : on.length && !on.includes(1) && outs > 0 ? SPOT.open : 1;
		const usual = SWING_PCT[stage][region] / 100, swings = known.swings(stage, region);
		const harm = known.damage(idea.kind) + (strike ? SPOT.power * (power - 50) / 49 : 0);
		const worth = SWING_RUNS[region] + harm * (strike ? 1 + SPOT.runner * on.length : 1);
		return usual * SWING_RUNS[region] + (1 - usual) * taken - swings * worth - (1 - swings) * taken * walk;
	}
	// The pitch he means to throw, as PitchingPlans.choose gives it. `share`: his aimShare. `spot`: {count, kinds (the at-bat's so far), zone,
	// bases, outs, bats_right, power, known (a memory)}.
	function choose(man, share, spot, rng) {
		const { count, kinds, zone, bases, outs, bats_right } = spot, weights = kindOdds(man, count, kinds, bases, outs);
		const names = Object.keys(weights), shares = Object.values(weights), bands = man.lean.bands[leaning(count)] ?? EVEN;
		const ideas = Array.from({ length: IDEAS }, () => {
			const kind = names[PitchSpots._draw(shares, rng.randf())];
			const { band, aim } = PitchSpots.aim(kind, count, zone, rng, bats_right, { bands, ways: man.lean.ways?.[kind], edge: man.lean.edge });
			return { kind, band, aim: new TL.Vec2(aim.x * share[0], 0.5 + (aim.y - 0.5) * share[1]) };
		});
		const { kind, band, aim } = ideas[PitchSpots._draw(ideas.map((idea) => Math.exp(man.reads * edge(idea, spot))), rng.randf())];
		return { kind, band, aim, family: PitchingPlans.family(kind), role: man.pitches.find(([name]) => name === kind)[1],
			situation: PitchingPlans.situation(count, kinds) };
	}

	// A man ready to pitch: his pitches as the page shows them, his card for the throw, and his head.
	function arm(man) {
		const card = { control: Object.fromEntries(man.pitches.map(([kind, , control]) => [kind, control])), composure: man.composure,
			tilt_deg: PitchMiss.POOLED_TILT_DEG, reach_back: man.reach_back };
		const share = aimShare(card);
		return {
			man, fastball: man.fastball, card, choose: (spot, rng) => choose(man, share, spot, rng),
			types: man.pitches.map(([kind]) => {
				const { name, color, ink, ratio } = KINDS[kind];
				return { kind, name, color, ink, speedRatio: ratio };
			}),
		};
	}
	// The next game's pitcher: anyone in the pool but `last`, by `u` in 0 to 1.
	const next = (last, u, pool = PITCHERS) => {
		const rest = pool.filter((man) => man.id !== last);
		return rest[Math.min(rest.length - 1, Math.floor(u * rest.length))];
	};

	return { PITCHERS, KINDS, SWING_PCT, SWING_RUNS, FAST_PCT, COUNT_RUNS, HIT_RUNS, arm, next, memory, stageOf, regionOf, worthOf, edge, kindOdds };
})();
