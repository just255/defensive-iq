// The derby's camera watches the ball, not the grass under it. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
let p = readFileSync('index.html', 'utf8');
const swap = (a, b) => { if (p.split(a).length !== 2) throw Error('not once: ' + a); p = p.replace(a, () => b); };
swap(`  const look = new TL.Vec3(s.ball.x, 0, s.ball.z);
  camera.position.lerp(fromTL(followWant(look, follow.dir)), TL.Builtins.clampf(FOLLOW_EASE * dt, 0, 1));
  camera.lookAt(fromTL(look));`,
`  const ground = new TL.Vec3(s.ball.x, 0, s.ball.z), up = mode === 'derby' ? s.ball.y : 0;
  camera.position.lerp(fromTL(followWant(ground, follow.dir).add(TL.Vec3.UP.mul(DERBY_RISE * up))), TL.Builtins.clampf(FOLLOW_EASE * dt, 0, 1));
  camera.lookAt(fromTL(ground.add(TL.Vec3.UP.mul(DERBY_LOOK * up))));`);
swap(`const FOLLOW_PAST_WALL = 8.0;    // at_bat_camera.gd:252, m past the outfield wall
`, `const FOLLOW_PAST_WALL = 8.0;    // at_bat_camera.gd:252, m past the outfield wall
// The derby is about the ball, not where it can be caught: there the camera climbs with it and looks near it.
const DERBY_RISE = .55, DERBY_LOOK = .85;   // share of the ball's height
`);
writeFileSync('index.html', p);
let s = readFileSync('shoot.mjs', 'utf8');
const line = s.split('\n').find(l => l.startsWith('  if(process.env.SWEEP)'));
s = s.replace(line, () => `  if(process.env.FRAMES) { await open('&streak=10'); for(const f of [.05,.15,.3,.45,.6,.7,.8,.9,.97]) { await pitch({dx:0,dy:-1.5,ms:0},f); await sleep(250); await evaluate('(()=>{const g=proof.game,p=g.pitch,y=g.play;kit.step(kit.playStamp(p,y.t_contact,(y.t_end-y.t_contact)*'+f+'))})()'); await shot('derby-frame-'+Math.round(f*100)); await evaluate('proof.newGame();proof.nextAtBat(true)'); } return; }`);
writeFileSync('shoot.mjs', s);
