// Fielders' reach and reaction, and the pitcher drawn where the play has him: node apply-fielders.mjs <folder>
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [
[`		// Infield, P and C: the orchestrator's values (body.gd:47-50).
		REACT_IF_MEAN: 0.25,`,
`		// Infield, P and C: the orchestrator's values (body.gd:47-50). COUNT EXTENSION: the mean was 0.25, with no source;
		// at 0.35 ground balls get through about as often as real ones do (the owner's report, 2026-12-16).
		REACT_IF_MEAN: 0.35,`],
[`		REACH_HIGH_M: 2.4,
`, `		REACH_HIGH_M: 2.4,
		// COUNT EXTENSION: his shoulder, m. Above it the arm swings in an arc, so the higher the ball the less he reaches
		// to the side: REACH_M at the shoulder, nothing at REACH_HIGH_M.
		SHOULDER_M: 1.5,
`],
[`		_reachable(over, gap, run) {
			return over <= Body.REACH_M && gap - (Body.REACH_M - over) <= run;`,
`		// How far to the side (m) he reaches a ball \`y\` m up.
		side_reach(y) {
			const up = clampf((y - Body.SHOULDER_M) / (Body.REACH_HIGH_M - Body.SHOULDER_M), 0.0, 1.0);
			return Body.REACH_M * Math.sqrt(1.0 - up * up);
		},
		_reachable(over, gap, run, y) {
			const reach = Read.side_reach(y);
			return over <= reach && gap - (reach - over) <= run;`],
[`b.y <= Body.REACH_HIGH_M && Read._reachable(over, gap, run)`, `b.y <= Body.REACH_HIGH_M && Read._reachable(over, gap, run, b.y)`],
[`b.y <= Body.LOW_M && Read._reachable(over, gap, run)`, `b.y <= Body.LOW_M && Read._reachable(over, gap, run, b.y)`],
[`  function inHand(t) {
    // Roll out`, `  // The ground's height (m) at x, z: the mound's drawn shape, then the grass.
  function groundAt(x,z) {
    const r=Math.hypot(x-hill.position.x,z-hill.position.z), i=moundShape.findIndex(p=>r<p.x);
    if(i<=0) return i===0 ? L.moundH : 0;
    const a=moundShape[i-1], b=moundShape[i];
    return L.moundH*mix(a.y,b.y,(r-a.x)/(b.x-a.x));
  }
  // During a play: \`moved\` (m, x and z) from where his delivery leaves him, turned \`turn\` rad about his hips from home.
  const hips=()=>bones.Hips.getWorldPosition(v());
  function move(moved,turn) {
    body.position.set(0,L.moundH,-rubber);
    body.rotation.y=0;
    body.updateMatrixWorld(true);
    const from=hips();
    body.rotation.y=turn;
    body.updateMatrixWorld(true);
    const now=hips();
    body.position.x+=from.x-now.x+moved.x;
    body.position.z+=from.z-now.z+moved.z;
    body.position.y=mix(L.moundH,groundAt(from.x+moved.x,from.z+moved.z),THREE.MathUtils.smoothstep(Math.hypot(moved.x,moved.z),0,1));
    body.updateMatrixWorld(true);
  }
  function inHand(t) {
    // Roll out`],
[`  return {pose,place,inHand,scale,duration};`, `  return {pose,place,move,hips,inHand,scale,duration};`],
[`    body.position.set(0,L.moundH,-rubber);
  }
  // The ground's`, `    move({x:0,z:0},0);
  }
  // The ground's`],
[`  fielders.forEach((player, i) => standAt(player, fromTL(spots[DRAWN[i]]), v(0, 0, PLATE_DEPTH)));
}`, `  fielders.forEach((player, i) => standAt(player, fromTL(spots[DRAWN[i]]), v(0, 0, PLATE_DEPTH)));
  delivery.move({ x: 0, z: 0 }, pitcherTurn = 0);
}
// The pitcher in a play: the delivery's clip goes on while he turns to watch the ball, at most PITCHER_TURN_RATE, and
// goes where the simulation has him.
const PITCHER_TURN_RATE = 5;  // rad/s
let pitcherTurn = 0;
function showPitcher(play, now, dt) {
  const at = s => fromTL(s.fielders.find(f => f.position === "P").pos);
  const from = at(play.sample(play.t_contact)), to = at(now), moved = { x: to.x - from.x, z: to.z - from.z };
  delivery.move(moved, pitcherTurn);
  const ball = baseball.position.clone().sub(delivery.hips());
  const off = Math.atan2(ball.x, ball.z) - pitcherTurn, shortest = Math.atan2(sin(off), cos(off));
  const most = PITCHER_TURN_RATE * Math.max(0, dt);
  pitcherTurn += THREE.MathUtils.clamp(shortest, -most, most);
  delivery.move(moved, pitcherTurn);
}`],
[`  const s = play.sample(t);
  play.now = t;`, `  const s = play.sample(t), dt = t - (play.now ?? play.t_contact);
  play.now = t;`],
[`.pos), baseball.position);
  }
  return s;`, `.pos), baseball.position);
  }
  showPitcher(play, s, dt);
  return s;`],
],
"play-check.mjs": [
[`// Every fielder's reaction at its league mean, in position order (play_kit.gd:100-104).`, `// Every fielder's reaction at Tin's mean, in position order (play_kit.gd:100-104). The infield's is the value the recorded
// plays were made with, not the Count's own.
const RECORDED_REACT_IF_S = 0.25;`],
[`(Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : Body.REACT_IF_MEAN));`, `(Defense.is_outfielder(p) ? Body.REACT_OF_MEAN : RECORDED_REACT_IF_S));`],
[`const SHEET_REACT_IF_MEAN = 0.25;`, `const SHEET_REACT_IF_MEAN = 0.35;`],
[`	const SEEDS = 60;
	const field`, `	const near = (a, b) => Math.abs(a - b) < 1e-9;
	check("P2 he reaches 0.9 m to the side at his shoulder and below, less above it, nothing at 2.4 m",
		near(Read.side_reach(0.3), 0.9) && near(Read.side_reach(1.5), 0.9) && near(Read.side_reach(2.04), 0.72)
			&& near(Read.side_reach(2.4), 0.0), \`\${[0.3, 1.5, 2.04, 2.4].map((y) => Read.side_reach(y).toFixed(3))}\`);
	const SEEDS = 60;
	const field`],
],
};
for (const [file, edits] of Object.entries(EDITS)) {
	const path = `${dir}/${file}`;
	let text = readFileSync(path, "utf8");
	for (const [from, to] of edits) {
		const n = text.split(from).length - 1;
		if (n !== 1) throw new Error(`${path}: ${n} matches for ${from.slice(0, 90)}`);
		text = text.replace(from, () => to);
	}
	writeFileSync(path, text);
	console.log(path, edits.length);
}
