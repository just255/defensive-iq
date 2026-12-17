// The derby's homer shot (the owner, 2026-12-17): the camera drops low behind the plate, looking up at the ball, then races
// after it to the follow. And embers of the same fire in place of the dotted sparks. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
let p = readFileSync('index.html', 'utf8'), m = readFileSync('build-51/mode.js', 'utf8');
const once = (text, a, b) => { if (text.split(a).length !== 2) throw Error('not once: ' + a); return text.replace(a, () => b); };
p = once(p, `const DERBY_RISE = .55, DERBY_LOOK = .85;   // share of the ball's height
`, `const DERBY_RISE = .55, DERBY_LOOK = .85;   // share of the ball's height
// A derby homer's first shot: down by the dirt behind the plate, looking up at the ball, then a race to the follow.
const LOW_SHOT = { back: 3.1, height: .3, drop: .28, hold: 1.15, chase: 1.05 };   // m, m; s after contact, s after contact, s
`);
p = once(p, `  Object.assign(follow, { on: true, dir: flat.normalized(), t: play.t_contact });`,
`  const low = mode === 'derby' && play.scoring === 'home_run' && !menuMotion.matches ? { at: play.t_contact, from: camera.position.clone() } : null;
  Object.assign(follow, { on: true, dir: flat.normalized(), t: play.t_contact, low });`);
p = once(p, `const follow = { on: false, dir: null, t: 0 };`, `const follow = { on: false, dir: null, t: 0, low: null };`);
p = once(p, `  camera.position.lerp(fromTL(followWant(ground, follow.dir).add(TL.Vec3.UP.mul(DERBY_RISE * up))), TL.Builtins.clampf(FOLLOW_EASE * dt, 0, 1));
  camera.lookAt(fromTL(ground.add(TL.Vec3.UP.mul(DERBY_LOOK * up))));`,
`  const want = fromTL(followWant(ground, follow.dir).add(TL.Vec3.UP.mul(DERBY_RISE * up)));
  const raced = follow.low ? lowShot(want, t - follow.low.at) : 1;
  if (raced === 1) camera.position.lerp(want, TL.Builtins.clampf(FOLLOW_EASE * dt, 0, 1));
  camera.lookAt(fromTL(ground.add(TL.Vec3.UP.mul(mix(1, DERBY_LOOK, raced) * up))));`);
p = once(p, `// The ring while the ball is in the air before its first landing; hidden otherwise.`,
`// The low shot \`s\` seconds after contact: how far the race to \`want\` has come, 1 once the follow has the camera.
function lowShot(want, s) {
  const { back, height, drop, hold, chase } = LOW_SHOT, ease = k => k * k * (3 - 2 * k);
  const spot = fromTL(follow.dir.mul(-back)).setY(height), raced = ease(clamp((s - hold) / chase));
  if (raced < 1) camera.position.lerpVectors(follow.low.from, spot, ease(clamp(s / drop))).lerp(want, raced);
  return raced;
}
// The ring while the ball is in the air before its first landing; hidden otherwise.`);
// Embers: soft glows torn off the fireball, drifting up and dying, drawn like the fire itself.
const from = m.indexOf(`    for (const spark of burst.sparks) {`), to = m.indexOf(`    ctx.restore();`, from);
if (from < 0 || to < 0) throw Error('no sparks');
m = m.slice(0, from) + `    for (const ember of burst.embers) {
      const life = t / (SPARK_MS * ember.life);
      if (life >= 1) continue;
      const reach = 1 - Math.exp(-3.2 * s), r = ember.r * burst.strong * (.55 + 1.1 * reach) * (1 - life * .6);
      glowAt(at.x + ember.x * reach * burst.strong, at.y + ember.y * reach * burst.strong - 46 * s * s, r, (1 - life) ** 1.5 * .7);
    }
` + m.slice(to);
m = once(m, `        const strong = Math.min(1, .4 + round.streak / 15), n = Math.round(26 + 60 * strong);
        burst = { at: now, from: baseball.position.clone(), strong, sparks: Array.from({ length: n }, (_, i) => {
          const a = random() * 2 * PI, speed = 40 + 230 * Math.sqrt(random());
          return { x: cos(a) * speed, y: sin(a) * speed - 70, r: 1.6 + 2.8 * random(), color: ['#fff3c0', '#ffc56e', '#ff8b3d', '#e2572b'][i % 4] };
        }) };`, `        const strong = Math.min(1, .5 + round.streak / 20);
        burst = { at: now, from: baseball.position.clone(), strong, embers: Array.from({ length: 26 }, () => {
          const a = random() * 2 * PI, speed = 12 + 78 * random();
          return { x: cos(a) * speed, y: sin(a) * speed, r: 12 + 30 * random() ** 2, life: .45 + .55 * random() };
        }) };`);
m = once(m, `      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = (1 - age) * .62;
      glow.addColorStop(0, \`rgba(255,226,140,\${a})\`);
      glow.addColorStop(.4, \`rgba(255,132,40,\${a * .8})\`);
      glow.addColorStop(1, 'rgba(190,30,10,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
`, `      glowAt(x, y, r, (1 - age) * .62);
`);
m = once(m, `  function drawFire(points, now) {`, `  // One soft lick of fire.
  function glowAt(x, y, r, a) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, \`rgba(255,226,140,\${a})\`);
    glow.addColorStop(.4, \`rgba(255,132,40,\${a * .8})\`);
    glow.addColorStop(1, 'rgba(190,30,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
  }
  function drawFire(points, now) {`);
writeFileSync('index.html', p); writeFileSync('build-51/mode.js', m);
