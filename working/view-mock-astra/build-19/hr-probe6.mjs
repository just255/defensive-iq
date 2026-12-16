// Run from build-19: node hr-probe6.mjs ../index.html
import { argPage, loadTL, pageDecl } from '../tl-blocks.mjs';

const page = argPage();
const TL = loadTL(['tl-physics', 'tl-play', 'tl-pitching'], page);
const { Field, Play, PlayCount } = TL;
const decl = (name, scope) => pageDecl(page, name, scope);
const IN = decl('IN'), ZONE_WIDTH_IN = decl('ZONE_WIDTH_IN');
const PLATE_W = decl('PLATE_W', { ZONE_WIDTH_IN, IN });
const PLATE_DEPTH = decl('PLATE_DEPTH', { ZONE_WIDTH_IN, IN });
const ZONE = decl('ZONE', { PLATE_W });
const [fastball] = decl('PITCH_TYPES');
const speed = decl('FASTBALL_MPH'), scales = decl('START_SCALES');
const CONTACT_POSE_MS = decl('CONTACT_POSE_MS');
const seeded = decl('seededRandom');

// Read the game's pitch and swing, with a vector in place of the renderer's THREE.Vector3.
const v = (x, y, z) => Object.assign(new TL.Vec3(x, y, z), { distanceTo(o) { return this.distance_to(o); } });
const fromTL = decl('fromTL', { v, PLATE_DEPTH });
const throwPitch = decl('throwPitch', {
	TL, plateTarget: decl('plateTarget', { TL, cellOf: decl('cellOf'), ZONE }),
	toTL: decl('toTL', { TL, PLATE_DEPTH }), fromTL, CATCH_DEPTH: decl('CATCH_DEPTH', { IN }), PLATE_DEPTH,
});
const swingAt = decl('swingAt', {
	TL, ZONE, IN, CONTACT_POSE_MS, BATTER: decl('BATTER'), TIMING_STRICTNESS: decl('TIMING_STRICTNESS'),
});
const release = fromTL(Field.release_point(Field.RIGHT));

function run(name, n, swing) {
	const rng = seeded('sweepmlb');
	const tally = { 'over wall': 0, 'inside-park HR': 0, '3B': 0, '2B': 0, '1B': 0, out: 0 };
	let bip = 0, duration = 0;
	for (let k = 0; k < n; k++) {
		const { x, y, tap: [dt, dx, dy] } = swing(rng);
		const pitch = throwPitch({ type: fastball, speed, x, y }, release);
		const c = pitch.crossing, point = v(c.x + dx * IN, c.y + dy * IN, c.z);
		const { contact } = swingAt(pitch, point, pitch.flightMs + dt - CONTACT_POSE_MS, scales);
		if (contact.kind !== 'in_play') continue;
		const p = PlayCount.simulate({ launch: contact.state, t_contact: contact.t_contact, rng: seeded('s|play|' + k) });
		if (p.ruling === Play.ERROR) throw Error(`${name} swing ${k}: ${p.error}`);
		if (p.ruling === Play.FOUL) continue;
		const end = p.sample(p.t_end).ball, bearing = Field.bearing_of(end);
		const depth = PlayCount.COUNT_PARK.solve(bearing);
		if (p.fair && p.ruling !== Play.HOME_RUN && depth > 0 && Field.ground_distance(end) > depth + 1e-6) {
			throw Error(`${name} swing ${k}: fair ball ended outside the wall (${p.ruling}, ${bearing.toFixed(2)} deg)`);
		}
		bip++;
		duration += p.t_end - contact.t_contact;
		const outcome = p.ruling === Play.HOME_RUN ? 'over wall' : p.hit ? ['', '1B', '2B', '3B', 'inside-park HR'][p.bases] : 'out';
		tally[outcome]++;
	}
	const share = Object.entries(tally).map(([outcome, count]) => `${outcome} ${(100 * count / bip).toFixed(1)}% (${count})`);
	console.log(`${name}: ${share.join(', ')} | ${bip} fair balls from ${n} swings, play ${(duration / bip).toFixed(1)} s`);
}

console.log(`Page ${page}`);
run("owner's swing", 300, (r) => ({ x: .3 + r() * .15, y: -.45 + r() * .2, tap: [4, .8, -3.6] }));
run('MLB', 1200, (r) => ({ x: r() * 1.6 - .8, y: r() * 1.6 - .8, tap: [r() * 80 - 40, r() * 8 - 4, r() * 10 - 6] }));
