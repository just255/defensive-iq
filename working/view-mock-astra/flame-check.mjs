// Node rows for the built page's flame and tail. The renderer stand-ins record the mesh inputs without opening a browser.
import assert from 'node:assert/strict';
import { argPage, checker, loadTL, mulberry32, pageDecl, pageNumber } from './tl-blocks.mjs';

const page = argPage(), TL = loadTL(['tl-physics', 'tl-play'], page), { Vec2, Vec3 } = TL;
const RELEASE = pageNumber(page, 'RELEASE'), PLATE_DEPTH = 17 * .0254, BALL_R = 1.45 * .0254;
const viewWidth = 412, viewHeight = 600, pixels = viewHeight / (2 * Math.tan(22 * Math.PI / 180));

class Vector extends Vec3 {
  set(x, y, z) { return this.copy({ x, y, z }); }
  copy({ x, y, z }) { Object.assign(this, { x, y, z }); return this; }
  clone() { return new Vector(this.x, this.y, this.z); }
  applyMatrix4(matrix) { return this.copy(matrix.point(this)); }
  transformDirection(matrix) { return this.copy(matrix.direction(this).normalized()); }
  normalize() { return this.copy(this.normalized()); }
  negate() { return this.copy(this.mul(-1)); }
}
class Rotation {
  copy(other) { this.roll = other.roll; return this; }
  multiply(other) { this.roll += other.roll; return this; }
  setFromAxisAngle(axis, angle) { assert.equal(axis.z, 1); this.roll = angle; return this; }
  setFromUnitVectors(from, to) { assert.equal(from.dot(Vec3.UP), 1); this.up = to.clone(); return this; }
}
class Geometry {
  attributes = {};
  setIndex() {}
  setAttribute(name, attribute) { this.attributes[name] = attribute; }
}
class SphereGeometry extends Geometry {
  constructor(radius, _width, _height, _phi, _phiLength, thetaStart, thetaLength) {
    super();
    Object.assign(this, { radius, thetaStart, thetaLength });
  }
}
class Attribute {
  constructor(array, size) { Object.assign(this, { array, size }); }
  setXYZ(index, ...values) { this.array.set(values, this.size * index); }
  setXYZW(index, ...values) { this.array.set(values, this.size * index); }
}
const THREE = { PlaneGeometry: Geometry, SphereGeometry, InstancedBufferGeometry: Geometry, InstancedBufferAttribute: Attribute,
  OneFactor: Symbol('one'), OneMinusSrcAlphaFactor: Symbol('one minus source alpha'),
  ShaderMaterial: class { constructor(options) { Object.assign(this, options); } }, Quaternion: Rotation, Vector2: Vector };
const meshes = [], mesh = (_scene, geometry, material) => {
  const node = { geometry, material, position: new Vector(), quaternion: new Rotation(), scale: { setScalar() {} } };
  meshes.push(node);
  return node;
};
const v = (x, y, z) => new Vector(x, y, z);
const camera = { quaternion: { roll: 0 }, updateMatrixWorld() {} };
function lookFrom(at, target) {
  const back = at.sub(target).normalized(), right = Vec3.UP.cross(back).normalized(), up = back.cross(right);
  const direction = p => v(right.dot(p), up.dot(p), back.dot(p));
  camera.matrixWorldInverse = { direction, point: p => direction(p.sub(at)) };
}
const screen = point => {
  const { x, y, z } = camera.matrixWorldInverse.point(point);
  return { x: -pixels * x / z, y: pixels * y / z };
};
const ahead = point => camera.matrixWorldInverse.point(point).z < 0;
const screenRadius = (point, radius) => -pixels * radius / camera.matrixWorldInverse.point(point).z;
const scope = { THREE, scene: {}, mesh, camera, v, screen, ahead, screenRadius, viewWidth, viewHeight, BALL_R,
  menuMotion: { matches: false }, PI: Math.PI, sin: Math.sin, mix: (a, b, f) => a + (b - a) * f };
const derbyFlame = pageDecl(page, 'derbyFlame', scope), derbyTail = pageDecl(page, 'derbyTail', scope);
const game = {}, baseball = { position: v(0, 0, 0) };
const fromTL = pageDecl(page, 'fromTL', { v, PLATE_DEPTH }), toTL = pageDecl(page, 'toTL', { TL, PLATE_DEPTH });
const pitchAt = pageDecl(page, 'pitchAt', { fromTL });
const throwPitch = pageDecl(page, 'throwPitch', { TL, CATCH_DEPTH: 24 * .0254, PLATE_DEPTH, fromTL, toTL,
  plateTarget: () => new Vec2(.013, .76) });
const flame = meshes.find(node => node.name === 'fire'), light = meshes.find(node => node.name === 'firelight');
const tail = meshes.find(node => node.name === 'fire-tail'), leather = meshes.find(node => node.name === 'fire-leather');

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

function frame(hit, age) {
  Object.assign(game, { phase: hit ? 'play' : 'flight', pitch, play: hit ? play : null });
  pitch.clock = RELEASE + (hit ? contact + age : age);
  play.now = contact + age;
  baseball.position = (hit ? batted : thrown)(age);
  fire.burn(true);
}

function directionRow(hit, age, viewpoint) {
  const path = hit ? batted : thrown, ball = path(age), forward = (hit ? hitVelocity : pitchVelocity)(age).normalized();
  const previous = path(age - .022), segment = ball.sub(previous).normalized();
  const lastStep = () => {
    frame(hit, age);
    const { instanceCount, attributes: { center } } = tail.geometry;
    const a = screen(v(...center.array.slice(3 * (instanceCount - 2), 3 * (instanceCount - 1))));
    const b = screen(v(...center.array.slice(3 * (instanceCount - 1), 3 * instanceCount)));
    return new Vec2(a.x - b.x, a.y - b.y);
  };
  lookFrom(viewpoint, ball.add(v(.4, -.2, 0))); // Keep the ball off the camera's center to exercise perspective.
  const projected = lastStep(), a = screen(previous), b = screen(ball);
  const agreement = projected.normalized().dot(new Vec2(a.x - b.x, a.y - b.y).normalized());
  const ray = viewpoint.sub(ball).normalized(), travel = forward.dot(ray);
  assert.ok(hit ? travel < -.95 : travel > .95, `camera points along the wrong flight: ${travel}`);
  assert.ok(tail.visible && agreement > .98, `glow/path dot ${agreement.toFixed(3)}`);

  const distance = viewpoint.sub(ball).length(), side = Vec3.UP.cross(segment).normalized();
  lookFrom(ball.add(side.mul(distance)), ball);
  const share = projected.length() / lastStep().length();
  assert.ok(share > 0 && share < .32, `near-axial extension ${(share * 100).toFixed(1)}% of side-on`);

  // Along the viewing ray the two world-space centers coincide on screen, including off-center.
  lookFrom(ball.add(segment.mul(hit ? -12 : 12)), ball.add(v(.2, .3, 0)));
  const endOn = lastStep().length();
  assert.ok(endOn < .001, `end-on extension ${endOn.toFixed(3)} px`);
  return [true, `path dot ${agreement.toFixed(3)}, ${(share * 100).toFixed(1)}% of side-on, end-on ${endOn.toFixed(3)} px`];
}

const check = checker();
check.row('F1 the pitch glows follow the ball path from the batter’s camera', () =>
  directionRow(false, .18, v(0, .98, 1.3)));
check.row('F2 the homer glows follow the ball path from the follow camera', () => {
  const age = 1.2, ball = batted(age);
  return directionRow(true, age, ball.sub(hitVelocity(age).normalized().mul(18)).add(v(.7, -1.6, 0)));
});
function clockRow(hit, at) {
  const path = hit ? batted : thrown, ball = path(at), sceneView = hit ? ball.add(v(2, 3, 20)) : v(0, 1, 1.3);
  lookFrom(sceneView, ball);
  const trail = step => {
    fire.burn(false);
    for (let age = 0; age < at; age += step) frame(hit, age);
    frame(hit, at);
    const count = tail.geometry.instanceCount, { center, glow } = tail.geometry.attributes;
    assert.ok(tail.visible);
    return { count, centers: [...center.array.slice(0, count * 3)], glows: [...glow.array.slice(0, count * 4)] };
  };
  const dense = trail(.008), sparse = trail(.053);
  assert.deepEqual(sparse, dense, 'different frame steps changed the tail');
  const count = hit ? Math.min(22, Math.floor(at / .022) + 1) : 22;
  assert.equal(dense.count, count);
  const coords = s => { const { x, y, z } = hit ? path(s) : pitchWithHand(RELEASE + s); return [...Float32Array.of(x, y, z)]; };
  assert.deepEqual(dense.centers.slice(0, 3), coords(at - (count - 1) * .022), 'oldest glow');
  assert.deepEqual(dense.centers.slice(-3), coords(at), 'newest glow');
  assert.ok(dense.glows[1] > 0 && dense.glows[3] < dense.glows.at(-1), 'oldest glow lifts and fades');
  assert.equal(dense.glows[3], 0, 'the tip fades to zero');
  return [true, `${count} glows with identical positions, radii, lift and fade at 8 ms and 53 ms steps`];
}
check.row('F3 the pitch’s tail follows its clock', () => clockRow(false, .29));
check.row('F4 the homer’s tail follows its clock', () => {
  const [, early] = clockRow(true, .3), [, late] = clockRow(true, .6);
  return [true, `at 0.3 s: ${early}; at 0.6 s: ${late}`];
});
check.row('F5 a flying lit ball leaves its leading quarter clear', () => {
  const { radius, thetaStart, thetaLength } = leather.geometry;
  const edge = radius * Math.cos(thetaStart) / BALL_R;
  assert.ok(edge <= .5 + 1e-9, `flame enters the front quarter at ${edge.toFixed(2)} ball radii ahead of center`);
  assert.ok(edge >= .45 && Math.abs(thetaStart + thetaLength - Math.PI) < 1e-9, 'wrap reaches from the cap to the rear pole');

  const side = v(1, 0, 0), views = [v(0, .98, 1.3), thrown(.18).add(side.mul(8)), v(-1, 2, -16)];
  function capAt(hit, age, view) {
    const ball = (hit ? batted : thrown)(age), velocity = (hit ? hitVelocity : pitchVelocity)(age);
    lookFrom(view, ball);
    frame(hit, age);
    assert.ok(leather.visible && tail.visible && tail.material.depthTest === hit);
    assert.ok(leather.renderOrder > 5, 'the leather glow is drawn after the ball and seams');
    assert.ok(leather.position.sub(ball).length() < 1e-9, 'the glow stays on the ball');
    assert.ok(leather.quaternion.up.dot(velocity.normalized()) > 1 - 1e-9, 'the clear cap faces the ball’s velocity');
  }
  for (const view of views) for (const share of [0, 1 / 3, .9]) capAt(false, share * pitch.flightMs / 1000, view);
  for (const age of [.3, .6, 1.2]) capAt(true, age, batted(age).sub(hitVelocity(age).normalized().mul(18)));
  return [true, `edge at ${edge.toFixed(2)} ball radii in front, aligned through the pitch and homer`];
});
check.row('F6 the pitch tail keeps v56’s area-weighted glow opacity as it fades to the tip', () => {
  const shares = [0, 1 / 3, .9], ratios = [];
  for (const share of shares) {
    const age = share * pitch.flightMs / 1000, clock = RELEASE + age;
    lookFrom(v(0, .98, 1.3), thrown(age));
    frame(false, age);

    // v56 burn() and glowAt() at 22 ms per step. Each glow contributes its center opacity times its radius squared.
    // The radial gradient's shape is the same for each glow, so its area factor cancels in the comparison.
    const reference = Array.from({ length: 22 }, (_, i) => {
      const stepsBack = 21 - i, shareBack = stepsBack / 22, at = pitchWithHand(clock - stepsBack * .022);
      const flicker = 1 + .22 * Math.sin(clock * 1000 / 31 + i * 2.1);
      const radius = Math.min(60, Math.max(7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * shareBack) * flicker;
      return { radius, opacity: (1 - shareBack) * .62 };
    });
    const { instanceCount, attributes: { glow } } = tail.geometry;
    const opacity = (radius, alpha) => radius ** 2 * alpha;
    const expected = reference.reduce((sum, g) => sum + opacity(g.radius, g.opacity), 0);
    let actual = 0;
    for (let i = 0; i < instanceCount; i++) actual += opacity(glow.array[4 * i + 2], glow.array[4 * i + 3]);
    const ratio = actual / expected;
    ratios.push(`${(100 * ratio).toFixed(1)}%`);
    assert.ok(ratio >= .9, `at ${Math.round(share * 100)}% of the pitch, glow opacity was ${ratios.at(-1)} of v56 (minimum 90%)`);
    assert.equal(instanceCount, reference.length);
    assert.equal(glow.array[3], 0, 'the tip fades to zero');
    for (const [i, g] of reference.entries()) {
      assert.equal(glow.array[4 * i + 2], Math.fround(g.radius), `glow ${i} keeps its v56 radius`);
      if (i > 0) assert.ok(glow.array[4 * i + 3] > glow.array[4 * i - 1], `glow ${i} brightens toward the ball`);
    }
  }
  return [true, `${ratios.join(', ')} of v56 at release, one-third and near the plate, with 22 glows each`];
});

// Evaluate the glow shaders one color channel at a time. at and fromBall are
// radial distances in this check, so GLSL length() is the absolute value.
function glowFragment(material) {
  const source = material.fragmentShader;
  const body = source.slice(source.search(/vec4 radialGlow|void main/))
    .replace(/vec4 radialGlow\(([^)]*)\)/, (_match, args) => `function radialGlow(${args.replaceAll('float ', '')})`)
    .replace(/\b(?:float|vec[34]) /g, 'let ')
    .replace('void main()', 'return (() =>')
    .replace('discard;', 'return vec4(0, 0);')
    .replace('gl_FragColor =', 'return') + ')();';
  const evaluate = new Function('{ at, fromBall, along, strength }', 'vec3', 'vec4', 'mix', 'length', 'smoothstep', body);
  const smoothstep = (low, high, value) => {
    const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };
  return (inputs, channel) =>
    evaluate(inputs, (...rgb) => rgb[channel], (rgb, a) => ({ rgb, a }), scope.mix, Math.abs, smoothstep);
}

// Use the same projected dots for both versions to measure the fire itself.
// Over black, v56's lighter compositing on its transparent canvas is a clamped sum.
function v56Glow(off, strength, channel) {
  const core = [255, 226, 140][channel], mid = [255, 132, 40][channel] * .8;
  const ink = off < .4 ? scope.mix(core, mid, off / .4) : mid * (1 - off) / .6;
  return ink * strength / 255;
}

check.row('F7 pitches and homers keep v56’s bright core and orange tail', () => {
  const sample = glowFragment(tail.material), skinSample = glowFragment(leather.material);
  const luma = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
  const colors = ([r, g, b]) => [g / r, b / r];
  const channels = [0, 1, 2], epsilon = 1e-6;
  // v56's orange gradient stop also limits the tail when its additive glows
  // overlap so much that the reference tail itself turns yellow.
  const orange = colors(channels.map(channel => v56Glow(.4, 1, channel)));
  const readings = [];
  let pass = true;
  const pitches = [0, 1 / 3, .9].map(share => [`pitch ${Math.round(share * 100)}%`, false, share * pitch.flightMs / 1000]);
  const homers = [.3, .6, 1.2].map(age => [`homer ${age} s`, true, age]);
  for (const [label, hit, age] of [...pitches, ...homers]) {
    const ball = (hit ? batted : thrown)(age);
    const view = hit ? ball.sub(hitVelocity(age).normalized().mul(18)).add(v(.7, -1.6, 0)) : v(0, .98, 1.3);
    lookFrom(view, ball);
    frame(hit, age);
    const { instanceCount, attributes: { center, glow } } = tail.geometry;
    const dots = Array.from({ length: instanceCount }, (_, i) => {
      const { x, y } = screen(v(...center.array.slice(3 * i, 3 * i + 3)));
      const [dx, dy, r, strength] = glow.array.slice(4 * i, 4 * i + 4);
      return { x: x + dx, y: y - dy, r, strength, reference: (1 - (instanceCount - 1 - i) / 22) * .62 };
    });
    const head = dots.at(-1), rBall = screenRadius(ball, BALL_R);
    const left = Math.floor(Math.min(...dots.map(d => d.x - d.r))), right = Math.ceil(Math.max(...dots.map(d => d.x + d.r)));
    const top = Math.floor(Math.min(...dots.map(d => d.y - d.r))), bottom = Math.ceil(Math.max(...dots.map(d => d.y + d.r)));
    const region = () => ({ sums: [0, 0, 0], reference: [0, 0, 0], pixels: 0 });
    const core = region(), trail = region();
    const uniforms = tail.material.uniforms;
    const shaderHead = uniforms.coreCenter ? screen(uniforms.coreCenter.value) : head;
    const shaderRadius = uniforms.coreRadius?.value ?? head.r;
    for (let y = top + .25; y < bottom; y += .5) for (let x = left + .25; x < right; x += .5) {
      const distance = Math.hypot(x - head.x, y - head.y);
      if (distance <= rBall * 1.015) continue; // The leather and seams have their own color.
      const part = distance <= .5 * head.r ? core : distance >= .85 * head.r ? trail : null;
      if (!part) continue;
      const layers = dots.map(d => ({ ...d, off: Math.hypot(x - d.x, y - d.y) / d.r })).filter(d => d.off < 1);
      const red = layers.reduce((sum, d) => sum + v56Glow(d.off, d.reference, 0), 0);
      if (red < .15) continue;
      part.pixels++;
      const fromBall = Math.hypot(x - shaderHead.x, y - shaderHead.y) / shaderRadius;
      for (const channel of channels) {
        const old = layers.reduce((sum, d) => sum + v56Glow(d.off, d.reference, channel), 0);
        part.reference[channel] += Math.min(1, old);
        part.sums[channel] += layers.reduce((dest, d) => {
          const { rgb, a } = sample({ at: d.off, fromBall, strength: d.strength }, channel);
          const keep = tail.material.blendDst === THREE.OneFactor ? 1 : 1 - a;
          return Math.min(1, rgb + dest * keep);
        }, 0);
      }
    }
    assert.ok(core.pixels > 10 && trail.pixels > 10, `${label}: ${core.pixels} core and ${trail.pixels} tail samples`);
    const brightness = luma(core.sums) / luma(core.reference);
    const hot = colors(core.sums), hotRef = colors(core.reference);
    const cool = colors(trail.sums), coolRef = colors(trail.reference);
    const brightEnough = brightness >= 1 - epsilon && hot.every((value, i) => value >= hotRef[i] - epsilon);
    const orangeEnough = cool.every((value, i) => value <= Math.min(coolRef[i], orange[i]) + epsilon && value < hot[i]);
    pass = brightEnough && orangeEnough && pass;
    const format = rgb => rgb.map(value => value.toFixed(3)).join('/');
    readings.push(`${label} core ${(100 * brightness).toFixed(1)}% ${brightEnough ? 'PASS' : 'FAIL'}, ` +
      `tail G/R and B/R ${format(cool)} (v56 ${format(coolRef)}) ${orangeEnough ? 'PASS' : 'FAIL'}`);
  }
  // Check the tint on the back of the ball independently of the leather's own color.
  const { strength: { value: strength } } = leather.material.uniforms;
  const rear = channels.map(channel => {
    const { rgb, a } = skinSample({ along: -.5, strength }, channel);
    return rgb / a;
  });
  const coreInk = luma(rear) / luma(channels.map(channel => v56Glow(0, 1, channel)));
  const brightLeather = coreInk >= 1 - epsilon;
  readings.push(`rear leather glow tint ${(100 * coreInk).toFixed(1)}% of v56’s center tint ${brightLeather ? 'PASS' : 'FAIL'}`);
  return [pass && brightLeather, readings.join('; ')];
});

check.row('F8 the drawn flame only appears in the glove or hand', () => {
  lookFrom(v(0, .98, 1.3), pitch.release);
  const held = share => {
    Object.assign(game, { phase: 'windup', pitch, gloved: share });
    pitch.clock = RELEASE - .1;
    baseball.position = releaseHandAt(pitch.clock);
    fire.burn(true);
    assert.ok(flame.visible && !tail.visible && !leather?.visible, 'only the drawn flame shows before release');
    assert.equal(light.visible, share > 0);
  };
  held(1);
  held(0);
  for (const [hit, age] of [[false, 0], [false, .18], [true, 0], [true, .6]]) {
    frame(hit, age);
    assert.ok(!flame.visible && !light.visible, `drawn flame on a flying ${hit ? 'hit' : 'pitch'} at ${age} s`);
    assert.ok(tail.visible && leather.visible, 'a lit ball glows throughout flight');
    assert.ok(tail.geometry.attributes.glow.array[4 * tail.geometry.instanceCount - 1] > .6, 'the head glows even at release or contact');
  }
  fire.burn(false);
  assert.ok(!flame.visible && !light.visible && !tail.visible && !leather.visible, 'no fire on an unlit ball');
  return [true, 'glove and hand use the drawn flame, release and contact switch to glows'];
});
process.exitCode = check.failures.length ? 1 : 0;
