// The joints of a small man's pose: a hip, a chest, two feet and two hands; knees and elbows follow where he is drawn. A man's own frame: x to
// his right, y ahead, z up, in shares of his size. Pure numbers, no canvas. Uses play-hands and play-acts.
//
// PlayPoses.posed(man): { hip, chest, feet, hands, yaw, look, knee, elbow, up, out, bat: { grip, way } or null } of a man as Acts has him at a
// moment, on the way from the pose before to this one. `man.stride`, when given, is how far a foot goes from its place as he moves.
globalThis.PlayPoses = (() => {
	"use strict";

	const { cos, sin, PI, max, min, abs } = Math, { ease } = Acts;
	const mix = (a, b, u) => a + (b - a) * u, blend = ([x, y, z], [a, b, c], u) => [mix(x, a, u), mix(y, b, u), mix(z, c, u)], add = ([x, y, z], [a, b, c], k = 1) => [x + a * k, y + b * k, z + c * k];
	const norm = ([x, y, z]) => { const d = Math.sqrt(x * x + y * y + z * z) || 1; return [x / d, y / d, z / d]; };

	// `k` of the way from one set of joints to another.
	function between(was, now, k) {
		const some = (a, b) => typeof a === "number" ? mix(a, b, k) : typeof a?.[0] === "number" ? blend(a, b, k) : a.map((v, i) => blend(v, b[i], k));
		return Object.fromEntries(Object.keys(now).filter((n) => n !== "bat").map((n) => [n, some(was[n], now[n])]));
	}

	function poseOf({ pose, u, steps = 0, speed = 0 }) {
		const P = { hip: [0, -.03, .45], chest: [0, .03, .8], yaw: 0, look: 0, feet: [[-.12, 0, .03], [.12, 0, .03]], hands: [[-.22, .06, .46], [.22, .06, .46]], knee: [0, 1, 0], elbow: [0, -1, -.3] };
		const ready = { ...P, hip: [0, -.1, .37], chest: [0, .08, .69], feet: [[-.19, 0, .03], [.19, 0, .03]], hands: [[-.13, .25, .42], [.15, .23, .42]], knee: [0, 1, .1] };
		if (pose === "stand") return { ...P, hands: [[-.21, .04, .43], [.21, .04, .43]] };
		if (pose === "ready") return ready;
		if (pose === "run") {
			const a = steps * PI, arms = .24 * min(1, .35 + speed / 9), rise = min(1, speed / 7);   // his legs come from `stepped`
			return { ...P, hip: [0, 0, .44 + .02 * abs(cos(a))], chest: [0, .04 + .08 * rise, .78], yaw: -arms * sin(a), feet: [[-.07, 0, .04], [.07, 0, .04]], hands: [[-.2, .06 - arms * sin(a), .6 - .1 * sin(a)], [.2, .06 + arms * sin(a), .6 + .1 * sin(a)]], elbow: [0, -1, -.9] };
		}
		if (pose === "target") return { ...P, hip: [0, -.05, .42], chest: [0, .05, .76], feet: [[-.13, .06, .03], [.13, -.04, .03]], hands: [[-.09, .4, .74], [.13, .24, .56]], elbow: [0, -.3, -1] };
		if (pose === "reach") return { ...P, hip: blend(ready.hip, [0, .04, .31], u), chest: blend(ready.chest, [0, .2, .63], u), yaw: .5 * u, feet: [blend(ready.feet[0], [-.05, .42, .03], u), blend(ready.feet[1], [.09, -.26, .03], u)], hands: [blend(ready.hands[0], [-.04, .6, .68], u), blend(ready.hands[1], [.27, .02, .5], u)] };
		if (pose === "scoop") return { ...P, hip: blend(ready.hip, [0, -.14, .29], u), chest: blend(ready.chest, [0, .14, .54], u), feet: [[-.22, 0, .03], [.2, -.05, .03]], hands: [blend(ready.hands[0], [-.05, .36, .1], u), blend(ready.hands[1], [.1, .34, .16], u)], knee: [0, 1, .3] };
		if (pose === "up") return { ...P, chest: [0, 0, .81], feet: [[-.14, .1, .03], [.14, -.08, .03]], hands: [blend(ready.hands[0], [-.1, .14, 1.2], u), blend(ready.hands[1], [.13, .15, 1.08], u)], elbow: [0, .4, -1], up: u };
		if (pose === "hold") return { ...P, hip: [0, -.05, .43], chest: [0, .02, .77], feet: [[-.14, .05, .03], [.14, -.03, .03]], hands: [[-.03, .23, .66], [.09, .2, .62]], elbow: [0, -.3, -1] };
		if (pose === "throw" || pose === "pitch") {
			const free = pose === "pitch" ? .5 : .34, tall = pose === "pitch";
			const set = { ...P, feet: [[-.09, .02, .03], [.1, 0, .03]], hands: [[-.03, .2, .68], [.07, .18, .66]], elbow: [0, -.3, -1] };
			const load = (w) => {
				const lift = tall ? sin(w * PI) * .3 : .05 * sin(w * PI);
				return { ...P, hip: [0, .05 * w, .42], chest: [0, .0, .77], yaw: -1.1 * w, look: 1.1 * w, feet: [[-.08, .36 * w, .03 + lift], [.1, -.14, .03]], hands: [blend([-.03, .2, .68], [-.1, .42, .8], w), blend([.07, .18, .66], [.2, -.36, .94], min(1, w * 1.5))], elbow: [.3, -.6, -.4] };
			};
			if (u < free) return tall && u < .15 ? between(set, load(u / free), ease(u / .15)) : load(u / free);
			const f = min(1, (u - free) / .32), e = min(1, f * 1.7);
			const strike = { ...P, hip: [0, .15, .38], chest: [0, .15 + .13 * f, mix(.73, .66, f)], yaw: mix(-.6, .75, f), look: mix(.6, -.75, f), feet: [[-.08, .42, .03], [.12, mix(-.16, -.08, f), .03 + .09 * f]], hands: [blend([-.12, .42, .76], [-.24, .06, .56], f), e < 1 ? blend([.22, -.12, 1.02], [.12, .58, .84], e) : blend([.12, .58, .84], [-.06, .54, .42], (f - .588) / .412)], elbow: [.6, -.5, .2] };
			return between(load(1), strike, ease(min(1, (u - free) / .12)));   // out of the one into the other
		}
		if (pose === "crouch") return { ...P, hip: [0, -.12, .2], chest: [0, .02, .5], feet: [[-.18, 0, .03], [.18, 0, .03]], hands: [[-.03, .36, .42], [.22, .0, .26]], knee: [0, 1, .5], out: 1.1 };
		if (pose === "slide") return { ...P, hip: [0, -.12, .12], chest: [.04, -.36, .32], yaw: .1, feet: [[-.06, .4, .06], [.12, .2, .05]], hands: [[-.3, -.36, .42], [.3, -.46, .14]], knee: [0, .2, 1], elbow: [0, -1, -.2] };
		if (pose === "bat") {
			const w = mix(.55, -2.3, u), low = sin(min(1, u) * PI), grip = u < .5 ? blend([.2, .1, .8], [.0, .34, .62], u * 2) : blend([.0, .34, .62], [-.24, .14, .84], u * 2 - 1);
			const bat = norm(blend([.15, -.62, .78], [sin(w + PI / 2) * .9, cos(w + PI / 2) * .9 + .1, .25 - .3 * low], min(1, u * 3)));
			return { ...P, hip: [0, -.04, .41], chest: [0, .03, .75], yaw: mix(-.3, 1.0, u), look: mix(1.35, .1, u), feet: [[-.2, mix(0, .04, u), .03], [.19, 0, .03]], hands: [add(grip, bat, .0), add(grip, bat, .07)], bat: { grip, way: bat }, knee: [0, 1, .1], elbow: [0, .2, -1] };
		}
		throw new Error(`no joints for the pose "${pose}"`);
	}

	// Feet that step while he moves, the way he goes: up and forward through the air, down and back as fast as the ground goes by under him.
	const STANDS = ["bat", "slide", "pitch", "crouch"], NONE = { up: 0, out: .12, bat: null };
	function stepped(P, man) {
		const { pose, face, way, steps, stride = 0 } = man;
		if (!(stride > .005) || !way || STANDS.includes(pose)) return P;
		// `x`, how much of his way is to his side, in his frame, which is drawn mirrored when he is left-handed.
		const lift = pose === "run" ? .2 * min(1, .3 + stride * 3) : .06, x = (way[0] * face[1] - way[1] * face[0]) * PlayHands.sign(PlayHands.left(man)), y = way[0] * face[0] + way[1] * face[1];
		return { ...P, feet: P.feet.map((foot, i) => { const b = (steps + i) * PI, far = sin(b) * stride; return [foot[0] + x * far, foot[1] + y * far, foot[2] + lift * max(0, cos(b)) ** 1.3]; }) };
	}
	// His joints now: on the way from the pose before to this one.
	function posed(man) {
		const now = { ...NONE, ...stepped(poseOf(man), man) };
		if (!man.was) return now;
		return { ...between({ ...NONE, ...stepped(poseOf({ ...man, pose: man.was, u: man.wasU }), { ...man, pose: man.was }) }, now, man.k), bat: now.bat };
	}

	return { posed, STANDS, mix, blend, add, norm };
})();
