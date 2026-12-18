// ---- How a hot derby ball looks (bb-1645, bb-1658, bb-1664, bb-1666, bb-1677) ----
// The smoke and the glowing stitches of the pitch that can light the ball, and the flame, tail, flash and sparks of a lit ball.
const derbyFire = (() => {
  const SPARK_MS = 1100, FLASH_MS = 260;
  const GLOW = .95, PULSE = .05, PULSE_S = .4;   // the stitches' glow, how far it swings either way, and how long a swing takes
  const SMOKE = .5, RISE_M_S = 1.2, PUFF_S = 1 / 240, PUFF_LIFE_S = .6, PUFFS = Math.ceil(PUFF_LIFE_S / PUFF_S) + 1;
  const PUFF_M = [.12, .38];   // a puff's radius as it leaves the ball, and how much it has grown by its end
  const smoke = softCloud('smoke', PUFFS, { radius: 1, strength: 1 }, {
    varying: 'varying float shade;',
    vertex: 'shade = strength; gl_PointSize = 2. * radius * pxPerM;',
    fragment: 'float edge = max(0., 1. - off * off); gl_FragColor = vec4(.335, .338, .348, shade * edge * edge);'
  });
  const OUT_M_S = .55, OUT_RISE = 1.9;   // out of the mitt it also comes forward, in front of him, and rises faster, to clear the dark wall
  let puffs = [];   // { n, at, out }: puff n left the ball at n * PUFF_S on the pitch's clock, where the ball was then, `out` (0 to 1) of the mitt

  // Where the heat comes from before the release: the mitt's pocket while the ball is in it, and the ball as the hand takes it out.
  function source() {
    const { at, share } = delivery.gloved(baseball.position);
    return { at: at.lerp(baseball.position, 1 - share), share };
  }
  // `pitch` on its way, smoking, on its own clock; null for the plain ball, with no smoke.
  function smolder(pitch) {
    if (!pitch) {
      puffs = [];
      smoke.show(0);
      return glowStitches(0);
    }
    const { clock } = pitch;
    glowStitches(GLOW + (menuMotion.matches ? 0 : PULSE * sin(2 * PI * clock / PULSE_S)));
    if (puffs.length && puffs.at(-1).n * PUFF_S > clock) puffs = [];   // another pitch, or this one stepped back
    const oldest = Math.max(0, Math.ceil((clock - PUFF_LIFE_S) / PUFF_S));
    puffs = puffs.filter(({ n }) => n >= oldest);
    const held = pitch.release ? { at: pitch.release, share: 0 } : source();
    for (let n = puffs.length ? puffs.at(-1).n + 1 : oldest; n * PUFF_S <= clock; n++) {
      const flown = n * PUFF_S - RELEASE;
      puffs.push(flown > 0 ? { n, at: pitchAt(pitch, 1000 * flown), out: 0 } : { n, at: held.at.clone(), out: held.share });
    }
    const { position, radius, strength } = smoke.attributes;
    puffs.forEach(({ n, at, out }, i) => {
      const age = clock - n * PUFF_S, share = age / PUFF_LIFE_S;
      position.setXYZ(i, at.x + .22 * share * sin(n * 2.4) - OUT_M_S * out * age, at.y + RISE_M_S * mix(1, OUT_RISE, out) * age, at.z);
      radius.setX(i, (PUFF_M[0] + PUFF_M[1] * share) * (1 + .25 * sin(n * 1.7)));
      strength.setX(i, SMOKE * (.6 + .4 * sin(n * 5.1)) * Math.min(1, age / .01) * (1 - share) ** 2.4);
    });
    smoke.show(puffs.length);
  }
  // One soft glow: a spark.
  function glowAt(x, y, r, a) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(255,226,140,${a})`);
    glow.addColorStop(.4, `rgba(255,132,40,${a * .8})`);
    glow.addColorStop(1, 'rgba(190,30,10,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * PI); ctx.fill();
  }
  // Before each frame: the fire on a ball that is lit and the glow on the way it has just come.
  function burn(lit) {
    if (!lit) {
      derbyFlame.hide();
      derbyTail.hide();
      return;
    }
    const { phase, pitch, play } = game, hit = phase === 'play', clock = hit ? play.now : pitch.clock;
    camera.updateMatrixWorld();
    if (phase === 'windup') {
      derbyTail.hide();
      if (ahead(baseball.position)) {
        const held = source();
        derbyFlame.draw(held.at, Math.max(screenRadius(baseball.position, BALL_R) + 1, 3), clock, held.share);
      } else derbyFlame.hide();
      return;
    }
    derbyFlame.hide();
    const start = hit ? play.t_contact : 0;
    const path = hit ? s => fromTL(play.sample(s).ball)
      : s => s < RELEASE ? delivery.releaseHandAt(s) : pitchAt(pitch, 1000 * (s - RELEASE));
    const velocity = hit ? play.sample(clock).vel : pitch.path.velocity_at(pitch.haste * (clock - RELEASE));
    derbyTail.draw(path, start, clock, hit, baseball.position, velocity);
  }
  function sparks(number) {
    const random = seededRandom('sparks|' + number);
    return Array.from({ length: 26 }, () => {
      const a = random() * 2 * PI, speed = 14 + 92 * random();
      return { x: cos(a) * speed, y: sin(a) * speed, r: 8 + 21 * random() ** 2, life: .45 + .55 * random() };
    });
  }
  // The flash and the sparks where the bat met the ball, on the play's own clock.
  function burst(play) {
    const s = play.now - play.t_contact, t = s * 1000, from = fromTL(play.sample(play.t_contact).ball);
    if (t > SPARK_MS) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (t < FLASH_MS && !menuMotion.matches) {
      ctx.fillStyle = `rgba(255,214,140,${.24 * (1 - t / FLASH_MS)})`;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    if (ahead(from)) {
      const at = screen(from), reach = 1 - Math.exp(-9 * s);
      for (const spark of play.sparks) {
        const life = t / (SPARK_MS * spark.life);
        if (life >= 1) continue;
        const r = spark.r * (.55 + 1.1 * reach) * (1 - life * .6);
        glowAt(at.x + spark.x * reach, at.y + spark.y * reach - 46 * s * s, r, (1 - life) ** 1.5 * .7);
      }
    }
    ctx.restore();
  }
  return { smolder, burn, sparks, burst };
})();
