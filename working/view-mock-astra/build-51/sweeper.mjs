// The sweeper's physics row, missing since v50: every one Brannigan threw stopped the game. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
const once = (text, a, b) => { if (text.split(a).length !== 2) throw Error('not once: ' + a); return text.replace(a, () => b); };
let p = readFileSync('index.html', 'utf8'), c = readFileSync('staff-check.mjs', 'utf8');
p = once(p, `tilt: 204.0, efficiency: 0.78 },
`, `tilt: 204.0, efficiency: 0.78 },
			// COUNT EXTENSION (v51): Tin League's newer sweeper, its real rate (pitch.gd:104) and solved tilt (movement_cases.gd:47).
			{ name: "sweeper", mph: 83.2, rpm: 2650.0, tilt: 273.0, efficiency: 0.65 },
`);
c = once(c, `// ---- Their plans ----
`, `// Every pitch he can throw must fly: v50 shipped a sweeper with no physics, and each one stopped the game.
for (const kind of Object.keys(KINDS)) {
	let seen;
	try {
		const row = TL.PitchPath.kind_row(kind), mph = 95 * KINDS[kind].ratio;
		const path = TL.PitchPath.make("R", row, mph, 1, new TL.Vec2(0, 0.75)), still = TL.PitchPath.make("R", { ...row, efficiency: 0 }, mph, 1, new TL.Vec2(0, 0.75));
		const plain = TL.PitchTrajectory.crossing(path.samples[0][0], path.samples[0][1], TL.Vec3.ZERO, TL.Field.FRONT_Z).position;
		seen = { ms: Math.round(1000 * path.time_at_z(TL.Field.FRONT_Z)), ride_in: +((0.75 - plain.y) * 39.37).toFixed(1), run_in: +((0 - plain.x) * 39.37).toFixed(1) };
	} catch (e) {
		seen = { error: String(e.message) };
	}
	row(\`a \${kind} flies\`, seen.ms > 350 && seen.ms < 650, JSON.stringify(seen));
}

// ---- Their plans ----
`);
c = c.replace(`, still = TL.PitchPath.make("R", { ...row, efficiency: 0 }, mph, 1, new TL.Vec2(0, 0.75))`, '');
writeFileSync('index.html', p); writeFileSync('staff-check.mjs', c);
