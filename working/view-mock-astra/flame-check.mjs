// Node rows for the built page's flame and tail. The renderer and canvas stand-ins record what is drawn without opening a browser.
import assert from 'node:assert/strict';
import { plannedDepthM } from './geom/swing-geom.mjs';
import { argPage, checker, loadTL, mulberry32, pageDecl, pageNumber } from './tl-blocks.mjs';

const page = argPage(), TL = loadTL(['tl-physics', 'tl-play'], page), { Vec2, Vec3 } = TL;
const RELEASE = pageNumber(page, 'RELEASE'), PLATE_DEPTH = 17 * .0254, BALL_R = 1.45 * .0254;
const viewWidth = 412, viewHeight = 600, pixels = viewHeight / (2 * Math.tan(22 * Math.PI / 180));

class Vector extends Vec3 {
  set(x, y, z) { return this.copy({ x, y, z }); }
  copy({ x, y, z }) { Object.assign(this, { x, y, z }); return this; }
  clone() { return new Vector(this.x, this.y, this.z); }
  addScaledVector(other, scale) { return this.copy(this.add(other.mul(scale))); }
}
class Rotation {
  copy(other) { this.roll = other.roll; return this; }
  multiply(other) { this.roll += other.roll; return this; }
  setFromAxisAngle(axis, angle) { assert.equal(axis.z, 1); this.roll = angle; return this; }
}
const THREE = { PlaneGeometry: class {}, ShaderMaterial: class { constructor(options) { Object.assign(this, options); } }, Quaternion: Rotation };
const meshes = [], mesh = (_scene, geometry, material) => {
  const node = { geometry, material, position: new Vector(), quaternion: new Rotation(), scale: { setScalar() {} } };
  meshes.push(node);
  return node;
};

// A 2D context stand-in: each filled circle with its fill and compositing, and each image laid onto it.
class Context2D {
  constructor(canvas) {
    Object.assign(this, { canvas, shapes: [], blits: [], stack: [], globalCompositeOperation: 'source-over', transform: [1, 0, 0, 1, 0, 0] });
  }
  save() { this.stack.push([this.globalCompositeOperation, this.transform]); }
  restore() { [this.globalCompositeOperation, this.transform] = this.stack.pop(); }
  setTransform(...matrix) { this.transform = matrix.length === 1 ? matrix[0] : matrix; }
  getTransform() { return this.transform; }
  clearRect() { this.shapes = []; }
  gradient(kind, shape) {
    return { kind, ...shape, stops: [], addColorStop(at, color) { this.stops.push([at, color]); } };
  }
  createRadialGradient(_x0, _y0, inner, x, y, r) { assert.equal(inner, 0); return this.gradient('radial', { x, y, r }); }
  createLinearGradient(x0, y0, x1, y1) { return this.gradient('linear', { from: new Vec2(x0, y0), to: new Vec2(x1, y1) }); }
  beginPath() {}
  arc(x, y, r) { this.circle = { x, y, r }; }
  fill() { this.shapes.push({ ...this.circle, fill: this.fillStyle, op: this.globalCompositeOperation }); }
  drawImage(image, x, y) { this.blits.push({ image, x, y, op: this.globalCompositeOperation, transform: this.transform }); }
}
const layers = [], document = {
  createElement(tag) {
    assert.equal(tag, 'canvas');
    const canvas = { width: 0, height: 0 }, context = new Context2D(canvas);
    canvas.getContext = () => context;
    layers.push(context);
    return canvas;
  }
};
const ctx = new Context2D({ width: 2 * viewWidth, height: 2 * viewHeight });

const v = (x, y, z) => new Vector(x, y, z);
const camera = { quaternion: { roll: 0 }, updateMatrixWorld() {} };
function lookFrom(at, target) {
  const back = at.sub(target).normalized(), right = Vec3.UP.cross(back).normalized(), up = back.cross(right);
  const direction = p => v(right.dot(p), up.dot(p), back.dot(p));
  camera.matrixWorldInverse = { point: p => direction(p.sub(at)) };
}
const screen = point => {
  const { x, y, z } = camera.matrixWorldInverse.point(point);
  return { x: -pixels * x / z, y: pixels * y / z };
};
const ahead = point => camera.matrixWorldInverse.point(point).z < 0;
const screenRadius = (point, radius) => -pixels * radius / camera.matrixWorldInverse.point(point).z;
const scope = { THREE, scene: {}, mesh, camera, v, screen, ahead, screenRadius, viewWidth, viewHeight, BALL_R, document, ctx,
  menuMotion: { matches: false }, PI: Math.PI, sin: Math.sin, mix: (a, b, f) => a + (b - a) * f };
const derbyFlame = pageDecl(page, 'derbyFlame', scope), derbyTail = pageDecl(page, 'derbyTail', scope);
const [layer] = layers;
const game = {}, baseball = { position: v(0, 0, 0) };
const fromTL = pageDecl(page, 'fromTL', { v, PLATE_DEPTH }), toTL = pageDecl(page, 'toTL', { TL, PLATE_DEPTH });
const pitchAt = pageDecl(page, 'pitchAt', { fromTL });
const throwPitch = pageDecl(page, 'throwPitch', { TL, CATCH_DEPTH: 24 * .0254, PLATE_DEPTH, fromTL, toTL,
  bestMomentMs: pageDecl(page, 'bestMomentMs', { TL }), geometricBatting: { plannedDepthM }, plateTarget: () => new Vec2(.013, .76) });
const flame = meshes.find(node => node.name === 'fire'), light = meshes.find(node => node.name === 'firelight');

const pitch = throwPitch({ speed: 68, type: { kind: 'four-seam' }, haste: 94.2 / 68 }, v(-.5, 1.68, -12));
const thrown = s => pitchAt(pitch, s * 1000), pitchVelocity = s => pitch.path.velocity_at(pitch.haste * s);
const releaseHandAt = s => pitch.release.add(v(.8, 1.5, 2).mul(s - RELEASE));
const pitchWithHand = s => s < RELEASE ? releaseHandAt(s) : thrown(s - RELEASE);
const fire = pageDecl(page, 'derbyFire', { ...scope, game, baseball, derbyFlame, derbyTail, RELEASE, pitchAt, fromTL,
  delivery: { releaseHandAt, gloved: at => ({ at, share: game.gloved }) }, softCloud: () => ({}) });
const launch = TL.Launch.launch_state(113, 28, 5, { pitch_ms: 30, attack_deg: 16, descent_deg: -8, spin_in: 2000 * TL.Spin.RPM_TO_RAD },
  new Vec2(0, TL.Contact.off_y_for_launch(28, 16)));
launch.contact_at = new Vec3(0, .8, TL.Field.FRONT_Z);
const contact = .32, play = TL.PlayCount.simulate({ launch, t_contact: contact, bases: TL.Regulation.EMPTY_BASES, outs: 0, batter: 0, rng: mulberry32(3) });
assert.equal(play.scoring, 'home_run');
play.t_contact = contact;
const batted = s => fromTL(play.sample(contact + s).ball), hitVelocity = s => play.sample(contact + s).vel;

// One frame `age` s into the flight, as the page draws it: the glove flame before the scene, then the overlay. Returns the
// glows on the layer ({ x, y, r, a, op, stops }), the wipes on it, and what was laid onto the overlay.
function frame(hit, age) {
  Object.assign(game, { phase: hit ? 'play' : 'flight', pitch, play: hit ? play : null });
  pitch.clock = RELEASE + (hit ? contact + age : age);
  play.now = contact + age;
  baseball.position = (hit ? batted : thrown)(age);
  return paint(true);
}
function paint(lit) {
  layer.shapes = [];
  ctx.blits = [];
  fire.burn(lit);
  fire.blaze(lit);
  const alpha = color => +color.match(/,([^,]+)\)$/)[1];
  const glows = layer.shapes.filter(s => s.fill.kind === 'radial')
    .map(({ x, y, r, op, fill: { stops } }) => ({ x, y, r, op, stops, a: alpha(stops[0][1]) }));
  return { glows, wipes: layer.shapes.filter(s => s.fill.kind === 'linear'), blits: ctx.blits, shapes: layer.shapes };
}

// v56's burn() at 22 ms per step, written out again from v56: where each glow is drawn, how big, and how strong, oldest first.
// The glow on the ball keeps its size (bb-1713). The clock is the flight's own, `elapsed` s from release or contact.
function v56Glows(hit, age) {
  const elapsed = hit ? age : RELEASE + age, ms = elapsed * 1000, count = Math.min(22, Math.floor(elapsed / .022) + 1);
  const at = hit ? s => batted(s) : s => pitchWithHand(s);
  return Array.from({ length: count }, (_, i) => {
    const stepsBack = count - 1 - i, shareBack = stepsBack / 22, ball = at(elapsed - stepsBack * .022), p = screen(ball);
    const flicker = stepsBack === 0 ? 1 : 1 + .22 * Math.sin(ms / 31 + i * 2.1);
    const r = Math.min(60, Math.max(hit ? 17 : 7, screenRadius(ball, BALL_R) * 2.9)) * (1 - .78 * shareBack) * flicker;
    return { x: p.x + shareBack * 3 * Math.sin(ms / 47 + i), y: p.y - shareBack * r * .9, r, a: (1 - shareBack) * .62, ahead: ahead(ball) };
  }).filter(glow => glow.ahead);   // as v56, a glow behind the camera is not drawn
}
const close = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));
const PITCH_AGES = [0, 1 / 3, .9].map(share => share * pitch.flightMs / 1000), HOMER_AGES = [.3, .6, 1.2];
const view = (hit, age) => hit ? batted(age).sub(hitVelocity(age).normalized().mul(18)).add(v(.7, -1.6, 0)) : v(0, .98, 1.3);

function v56Row(hit, ages) {
  for (const age of ages) {
    lookFrom(view(hit, age), (hit ? batted : thrown)(age).add(v(.4, -.2, 0)));
    const { glows } = frame(hit, age), reference = v56Glows(hit, age);
    assert.equal(glows.length, reference.length, `glows at ${age.toFixed(3)} s`);
    for (const [i, g] of reference.entries()) for (const key of ['x', 'y', 'r', 'a'])
      assert.ok(close(glows[i][key], g[key]), `glow ${i} at ${age.toFixed(3)} s: ${key} ${glows[i][key]} against v56's ${g[key]}`);
  }
  return [true, `${ages.length} frames match v56's place, size, lift, sway and strength glow for glow`];
}
const check = checker();
check.row('F1 the pitch glows are v56’s along the ball path from the batter’s camera', () => v56Row(false, PITCH_AGES));
check.row('F2 the homer glows are v56’s along the ball path from the follow camera', () => v56Row(true, HOMER_AGES));
function clockRow(hit, at) {
  const ball = (hit ? batted : thrown)(at);
  lookFrom(hit ? ball.add(v(2, 3, 20)) : v(0, 1, 1.3), ball);
  const trail = step => {
    paint(false);
    for (let age = 0; age < at; age += step) frame(hit, age);
    return frame(hit, at).glows;
  };
  const dense = trail(.008), sparse = trail(.053);
  assert.ok(dense.length > 1);
  assert.deepEqual(sparse, dense, 'different frame steps changed the tail');
  return [true, `${dense.length} glows identical at 8 ms and 53 ms steps`];
}
check.row('F3 the pitch’s tail follows its clock', () => clockRow(false, .29));
check.row('F4 the homer’s tail follows its clock', () => {
  const [, early] = clockRow(true, .3), [, late] = clockRow(true, .6);
  return [true, `at 0.3 s: ${early}; at 0.6 s: ${late}`];
});

// How much of the layer the wipes take away at screen point p (0 keeps the fire, 1 clears it).
function wiped(wipes, p) {
  let left = 1;
  for (const { x, y, r, fill: { from, to, stops } } of wipes) {
    if (Math.hypot(p.x - x, p.y - y) > r) continue;
    const axis = to.sub(from), t = Math.min(1, Math.max(0, new Vec2(p.x - from.x, p.y - from.y).dot(axis) / axis.dot(axis)));
    const alpha = stops.map(([, color]) => +color.match(/,([^,]+)\)$/)[1]);
    left *= 1 - (alpha[0] + (alpha[1] - alpha[0]) * t);
  }
  return 1 - left;
}
check.row('F5 a flying lit ball shows the front quarter of its disc, with a soft edge', () => {
  const readings = [];
  const views = (hit, age) => hit ? [view(hit, age), batted(age).add(v(6, 2, 0))] : [view(hit, age), thrown(age).add(v(8, 0, 0))];
  for (const [hit, ages] of [[false, PITCH_AGES.slice(1)], [true, HOMER_AGES]]) for (const age of ages) for (const eye of views(hit, age)) {
    const path = hit ? batted : thrown, ball = path(age);
    lookFrom(eye, ball);
    const { wipes, shapes } = frame(hit, age), at = screen(ball), r = screenRadius(ball, BALL_R);
    // The way on screen, from the path a moment later (not from the velocity the page uses).
    const next = screen(path(age + .002)), way = new Vec2(next.x - at.x, next.y - at.y).normalized();
    const point = share => ({ x: at.x + way.x * r * share, y: at.y + way.y * r * share });
    assert.equal(wipes.length, 1, 'one wipe');
    assert.equal(shapes.at(-1), wipes[0], 'the wipe comes after every glow');
    assert.equal(wipes[0].op, 'destination-out');
    assert.ok(Math.hypot(wipes[0].x - at.x, wipes[0].y - at.y) < 1e-9 && wipes[0].r >= r && wipes[0].r <= r + 1.5, 'the wipe covers the disc');
    const front = wiped(wipes, point(.95)), lead = wiped(wipes, point(.75)), edge = wiped(wipes, point(.5));
    const middle = wiped(wipes, point(0)), back = wiped(wipes, point(-.95)), beyond = wiped(wipes, point(1 + 2 / r));
    assert.ok(front === 1 && lead === 1, `front ${front}, three quarters ahead ${lead}: clear`);
    assert.ok(edge > .2 && edge < .8, `half a radius ahead ${edge.toFixed(2)}: a soft edge`);
    assert.ok(middle === 0 && back === 0 && beyond === 0, 'the middle and the back of the ball, and the halo ahead of it, keep the fire');
    readings.push(edge.toFixed(2));
  }
  return [true, `${readings.length} pitch and homer views: clear from .7 radii ahead, half wiped at .5 (${readings.join(' ')})`];
});
check.row('F6 the glows add up (v56’s lighter) and lie over the field as one layer', () => {
  for (const [hit, age] of [[false, PITCH_AGES[1]], [true, HOMER_AGES[1]]]) {
    lookFrom(view(hit, age), (hit ? batted : thrown)(age));
    const { glows, blits } = frame(hit, age);
    assert.ok(glows.length > 3 && glows.every(g => g.op === 'lighter'), `glows drawn ${[...new Set(glows.map(g => g.op))]}`);
    assert.equal(blits.length, 1, 'the layer is laid once');
    assert.ok(blits[0].op === 'source-over' && blits[0].image === layer.canvas, `the layer laid with ${blits[0].op}`);
    assert.deepEqual(blits[0].transform, [1, 0, 0, 1, 0, 0], 'pixel for pixel');
  }
  assert.ok(!meshes.some(node => /tail|leather/.test(node.name)), 'no fire mesh on the flying ball');
  return [true, 'every glow with lighter, the layer laid once with source-over'];
});
check.row('F7 every glow keeps v56’s gradient: yellow-white center, orange at .4, clear dark red edge', () => {
  let count = 0;
  for (const [hit, ages] of [[false, PITCH_AGES], [true, HOMER_AGES]]) for (const age of ages) {
    lookFrom(view(hit, age), (hit ? batted : thrown)(age));
    const { glows } = frame(hit, age);
    const reference = v56Glows(hit, age);
    assert.equal(glows.length, reference.length);
    for (const [i, { a }] of reference.entries()) {
      assert.deepEqual(glows[i].stops, [[0, `rgba(255,226,140,${a})`], [.4, `rgba(255,132,40,${a * .8})`], [1, 'rgba(190,30,10,0)']]);
      count++;
    }
  }
  return [true, `${count} glows`];
});
check.row('F9 the glow on the ball holds its size; the older glows flicker', () => {
  // Each glow against its size without flicker, where it is in that frame: the head's ratio stays 1, the next one's swings.
  const age = .6, unflickered = (at, steps) => Math.min(60, Math.max(17, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * steps / 22);
  lookFrom(view(true, age), batted(age));
  const next = [];
  for (let ms = 0; ms < 40; ms += 2) {
    const s = age + ms / 1000, { glows } = frame(true, s), head = glows.at(-1).r / unflickered(batted(s), 0);
    assert.ok(Math.abs(head - 1) < 1e-9, `the head at ${ms} ms is ${head} of its size`);
    next.push(glows.at(-2).r / unflickered(batted(s - .022), 1));
  }
  const spread = Math.max(...next) - Math.min(...next);
  assert.ok(spread > .1, `the glow behind the head swings by ${spread.toFixed(3)} of its size`);
  return [true, `head steady over 20 frames; the next glow swings ${spread.toFixed(2)} of its size over 40 ms`];
});

check.row('F8 the drawn flame only appears in the glove or hand', () => {
  lookFrom(v(0, .98, 1.3), pitch.release);
  const held = share => {
    Object.assign(game, { phase: 'windup', pitch, gloved: share });
    pitch.clock = RELEASE - .1;
    baseball.position = releaseHandAt(pitch.clock);
    const { glows, blits } = paint(true);
    assert.ok(flame.visible && !glows.length && !blits.length, 'only the drawn flame shows before release');
    assert.equal(light.visible, share > 0);
  };
  held(1);
  held(0);
  for (const [hit, age] of [[false, 0], [false, .18], [true, 0], [true, .6]]) {
    const { glows } = frame(hit, age);
    assert.ok(!flame.visible && !light.visible, `drawn flame on a flying ${hit ? 'hit' : 'pitch'} at ${age} s`);
    assert.ok(glows.length && glows.at(-1).a > .6, 'a lit ball glows throughout flight, the head even at release or contact');
  }
  const { glows, blits } = paint(false);
  assert.ok(!flame.visible && !light.visible && !glows.length && !blits.length, 'no fire on an unlit ball');
  return [true, 'glove and hand use the drawn flame, release and contact switch to glows'];
});
process.exitCode = check.failures.length ? 1 : 0;
