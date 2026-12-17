// v48: the pitcher picks his spot by odds (PitchSpots) in place of one fixed target per count. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
const F = 'index.html';
let s = readFileSync(F, 'utf8');
const crlf = s.includes('\r\n');
if (crlf) s = s.replaceAll('\r\n', '\n');
const once = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`${n} of: ${a.slice(0, 90)}`); s = s.replace(a, () => b); };
const cut = (from, to, b) => { const i = s.indexOf(from), j = s.indexOf(to, i); if (i < 0 || j < 0 || s.indexOf(from, i + 1) >= 0) throw new Error('cut ' + from.slice(0, 60)); s = s.slice(0, i) + b + s.slice(j); };

// the fixed target and all it needed
once(`		ATTACK: 0,
		WASTE: 1,
		EXPAND: 2,
		EDGE: 3,
		HEART: 4,
		INTENT_NAMES: ["attack", "waste", "expand", "edge", "heart"],
		LOW: 0,
		OFF_PLATE: 1,
		HIGH: 2,
`, '');
once(`		TWO_STRIKES: Count.STRIKES_FOR_OUT - 1,
		THREE_BALLS: Count.BALLS_FOR_WALK - 1,

`, `		TWO_STRIKES: Count.STRIKES_FOR_OUT - 1,
		THREE_BALLS: Count.BALLS_FOR_WALK - 1,

`);
cut('		// pitching_plans.gd:78-85.\n		intent(count) {', '		// pitching_plans.gd:150-152.\n		pick(weights, r) {', '');
once(`		// pitching_plans.gd:162-181: EXACTLY three draws in this order - role (randf), kind (randf), cell (randi).
`, `		// pitching_plans.gd:162-181: role (randf), then kind (randf); then PitchSpots.aim's four draws, the Count's own.
`);
once(`			const cell = Pitch.aim_cell(Pitch.kind_named(kind), rng);
			const want = PitchingPlans.intent(count);
			return { kind: kind, family: PitchingPlans.family(kind), role: role, situation: plan, intent: want,
				aim: PitchingPlans.intent_target(kind, cell, want, zone, bats_right) };
		},
	};
`, `			const spot = PitchSpots.aim(kind, count, zone, rng, bats_right);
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
		// in, low, low and away. In the heart every way is alike.
		WAY_PCT: {
			"four-seam": [17, 21, 19, 13, 10, 6, 6, 8],
			"changeup": [18, 6, 1, 2, 4, 13, 29, 26],
			"curveball": [13, 6, 4, 2, 5, 20, 27, 22],
		},
		ANY_WAY: [1, 1, 1, 1, 1, 1, 1, 1],
		// The bands' edges in rings, the waste band as deep as the chase band is.
		EDGES: [0, AttackZones.HEART_RING, AttackZones.SHADOW_RING, AttackZones.CHASE_RING,
			2 * AttackZones.CHASE_RING - AttackZones.SHADOW_RING],

		// The index drawn from \`weights\`, whatever they add up to.
		_draw(weights, u) {
			return PitchingPlans.pick(weights, u * weights.reduce((a, w) => a + w, 0));
		},
		// EXACTLY four draws (randf): the band, the way, the angle within that way, the ring within the band. Returns the
		// band and the aim, zone-normalized as \`Pitch.zone_point\` reads it; never lower than a ball on the ground.
		aim(kind_name, count, zone, rng, bats_right) {
			const bands = PitchSpots.BAND_PCT[\`\${count.balls}-\${count.strikes}\`], ways = PitchSpots.WAY_PCT[kind_name];
			if (!bands || !ways) {
				throw new Error(\`PitchSpots: no odds for a \${kind_name} at \${count.balls}-\${count.strikes}\`);
			}
			const band = PitchSpots._draw(bands, rng.randf());
			const way = PitchSpots._draw(band === AttackZones.HEART ? PitchSpots.ANY_WAY : ways, rng.randf());
			const angle = (way - 0.5 + rng.randf()) * Math.PI / 4;
			const u = rng.randf(), lo = PitchSpots.EDGES[band], hi = PitchSpots.EDGES[band + 1];
			const ring = band === AttackZones.HEART ? hi * Math.sqrt(u) : lo + (hi - lo) * u;
			const x = Math.cos(angle), y = Math.sin(angle), far = ring / Math.max(Math.abs(x), Math.abs(y));
			const at = AttackZones.from_rings((bats_right ? 1 : -1) * x * far, y * far, zone);
			const cell = Pitch.zone_cell(at.x, Math.max(at.y, Bat.BALL_R), zone);
			return { band: band, aim: new Vec2(cell[0], cell[1]) };
		},
	};
`);
// the aim cells nothing draws any more
once(`		// One of \`kind\`'s aim cells, one \`randi\` (pitch.gd:311-314).
		aim_cell(kind, rng) {
			const aims = kind.aim;
			return aims[rng.randi() % aims.length];
		},
`, '');
cut("	// The breaking balls' aim cells, the slider's and the sweeper's (pitch.gd:40).\n", '	// ---- attack_zones.gd: WHERE a pitch is', '\n');
once("		// Zone-normalized aim cells, x in half widths of the drawn zone, y 0 at its bottom to 1 at its top (pitch.gd:40,\n		// 73-112: each KINDS row's \"aim\"; the rest of each row is pitch physics, which the Count takes from TL.Arsenal).\n		KINDS: null,\n",
	"		// The kinds in pitch.gd's order (:73-112; each row's physics is TL.Arsenal's, its aim cells are not ported).\n		KIND_NAMES: [\"four-seam\", \"sinker\", \"slider\", \"cutter\", \"splitter\", \"changeup\", \"curveball\", \"sweeper\"],\n");
once("			return Pitch.KINDS.map((k) => k.name);\n", "			return [...Pitch.KIND_NAMES];\n");
once("		// The KINDS entry called `name`, `null` when there is none (pitch.gd:385-389).\n		kind_named(name) {\n			return Pitch.KINDS.find((k) => k.name === name) ?? null;\n		},\n", '');
once('	// ---- pitch.gd: the aim cells, the zone mapping,', '	// ---- pitch.gd: the kinds, the zone mapping,');
cut('		// attack_zones.gd:74-82.\n		band_middle(band) {', '		// [H, V, mid] of the call zone (attack_zones.gd:86-89).', '');
once('PitchRoles, PitchingPlans, Pitcher, PitchMiss, PitchSpot, PitcherRatings,\n', 'PitchRoles, PitchingPlans, PitchSpots, Pitcher, PitchMiss, PitchSpot,\n		PitcherRatings,\n');
once("pitcher picks the kind and the aim (tl-pitching's PitchingPlans.choose)", "pitcher picks the kind and his spot (tl-pitching's PitchingPlans.choose)");
once('scripts/game/: pitching_plans.gd, pitch_roles.gd, attack_zones.gd, pitch.gd (the zone mapping, the aim cells, the\n// call zone)', 'scripts/game/: pitching_plans.gd (not its aim: see PitchSpots), pitch_roles.gd, attack_zones.gd, pitch.gd (the zone\n// mapping, the call zone)');
once('situation: plan.situation, intent: plan.intent, role: plan.role', 'situation: plan.situation, band: plan.band, role: plan.role');
// the block's exports
if (!/PitchingPlans: PitchingPlans|PitchingPlans,/.test(s)) throw new Error('no export line');
writeFileSync(F, crlf ? s.replaceAll('\n', '\r\n') : s);
