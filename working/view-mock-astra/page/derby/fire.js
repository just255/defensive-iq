// ---- How a hot derby ball looks (bb-1645, bb-1658, bb-1664, bb-1666) ----
// The smoke and the glowing stitches of the pitch that can light the ball, the fire on a lit one, and the flash and the embers as
// it lights. It draws what the derby's mode asks for and decides nothing.
const derbyFire = (() => {
  const EMBER_MS = 1100, FLASH_MS = 260, TRAIL = 22;
  const GLOW = .8, PULSE = .18, PULSE_S = .4;   // the stitches' glow, how far it swings either way, and how long a swing takes
  const SMOKE = .62, RISE_M_S = 1.2, PUFF_S = 1 / 150, PUFF_LIFE_S = .6, PUFFS = Math.ceil(PUFF_LIFE_S / PUFF_S) + 1;
  // In the scene, not over it: drawn before the zone's lines and the ball, so it can cover neither.
  const smoke = put(scene, new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { halfHeight: { value: 0 } },
    vertexShader: `
      attribute float radius, strength;
      uniform float halfHeight;
      varying float shade;
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        shade = strength;
        gl_Position = projectionMatrix * seen;
        gl_PointSize = 2. * radius * halfHeight * projectionMatrix[1][1] / -seen.z;
      }`,
    fragmentShader: `
      varying float shade;
      void main() {
        float edge = max(0., 1. - 4. * dot(gl_PointCoord - .5, gl_PointCoord - .5));
        gl_FragColor = vec4(.6, .61, .63, shade * edge * edge);
      }`
  })));
  for (const [name, size] of [['position', 3], ['radius', 1], ['strength', 1]]) smoke.geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(PUFFS * size), size));
  smoke.frustumCulled = false;
  smoke.renderOrder = 1;
  smoke.visible = false;
  smoke.onBeforeRender = () => { smoke.material.uniforms.halfHeight.value = canvas.height / 2; };
  let puffs = [];   // { n, at }: puff n left the ball at n * PUFF_S on the pitch's clock, where the ball was then

  // `pitch` on its way, smoking, on its own clock; null for the plain ball, with no smoke.
  function smolder(pitch) {
    smoke.visible = !!pitch;
    if (!pitch) {
      puffs = [];
      return glowStitches(0);
    }
    const { clock } = pitch;
    glowStitches(GLOW + (menuMotion.matches ? 0 : PULSE * sin(2 * PI * clock / PULSE_S)));
    if (puffs.length && puffs.at(-1).n * PUFF_S > clock) puffs = [];   // another pitch, or this one stepped back
    const oldest = Math.max(0, Math.ceil((clock - PUFF_LIFE_S) / PUFF_S));
    puffs = puffs.filter(({ n }) => n >= oldest);
    for (let n = puffs.length ? puffs.at(-1).n + 1 : oldest; n * PUFF_S <= clock; n++) {
      const flown = n * PUFF_S - RELEASE;
      puffs.push({ n, at: flown > 0 ? pitchAt(pitch, 1000 * flown) : (pitch.release ?? baseball.position).clone() });
    }
    const { position, radius, strength } = smoke.geometry.attributes;
    puffs.forEach(({ n, at }, i) => {
      const age = clock - n * PUFF_S, share = age / PUFF_LIFE_S;
      position.setXYZ(i, at.x + .16 * share * sin(n * 2.4), at.y + RISE_M_S * age, at.z);
      radius.setX(i, (.075 + .27 * share) * (1 + .25 * sin(n * 1.7)));
      strength.setX(i, SMOKE * Math.min(1, age / .01) * (1 - share) ** 2.4);
    });
    smoke.geometry.setDrawRange(0, puffs.length);
    for (const attribute of [position, radius, strength]) attribute.needsUpdate = true;
  }
  // One soft lick of fire.
  function glowAt(x, y, r, a) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(255,226,140,${a})`);
    glow.addColorStop(.4, `rgba(255,132,40,${a * .8})`);
    glow.addColorStop(1, 'rgba(190,30,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
  }
  // The fire on a ball and along the way it has just come: `lit` is whether it burns in this frame, and `now` makes it flicker.
  let trail = [];
  function burn(lit, now) {
    if (!lit) {
      trail = [];
      return;
    }
    if (game.phase === 'play') {
      const { play } = game, t = play.now ?? play.t_contact;
      trail = Array.from({ length: TRAIL }, (_, i) => t - (TRAIL - 1 - i) * .022).filter(s => s >= play.t_contact).map(s => fromTL(play.sample(s).ball));
    } else {
      trail.push(baseball.position.clone());
      if (trail.length > TRAIL) trail.shift();
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    trail.forEach((at, i) => {
      if (!ahead(at)) return;
      const age = (trail.length - 1 - i) / TRAIL, p = screen(at), flicker = 1 + .22 * sin(now / 31 + i * 2.1);
      const r = Math.min(60, Math.max(game.phase === 'play' ? 17 : 7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;
      const lift = age * r * .9, x = p.x + age * 3 * sin(now / 47 + i), y = p.y - lift;
      glowAt(x, y, r, (1 - age) * .62);
    });
    ctx.restore();
  }
  function embers(number) {
    const random = seededRandom('embers|' + number);
    return Array.from({ length: 26 }, () => {
      const a = random() * 2 * PI, speed = 14 + 92 * random();
      return { x: cos(a) * speed, y: sin(a) * speed, r: 8 + 21 * random() ** 2, life: .45 + .55 * random() };
    });
  }
  // The flash and the embers where the bat met the ball, on the play's own clock.
  function burst(play) {
    const s = play.now - play.t_contact, t = s * 1000, from = fromTL(play.sample(play.t_contact).ball);
    if (t > EMBER_MS) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (t < FLASH_MS && !menuMotion.matches) {
      ctx.fillStyle = `rgba(255,214,140,${.24 * (1 - t / FLASH_MS)})`;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    if (ahead(from)) {
      const at = screen(from), reach = 1 - Math.exp(-9 * s);
      for (const ember of play.embers) {
        const life = t / (EMBER_MS * ember.life);
        if (life >= 1) continue;
        const r = ember.r * (.55 + 1.1 * reach) * (1 - life * .6);
        glowAt(at.x + ember.x * reach, at.y + ember.y * reach - 46 * s * s, r, (1 - life) ** 1.5 * .7);
      }
    }
    ctx.restore();
  }
  return { smolder, burn, embers, burst };
})();
