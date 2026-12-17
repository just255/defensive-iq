// ---- The embers a burning derby ball leaves behind it (bb-1679) ----
// A few small glowing bits that come off the fire, slow down, drift, sink a little, cool from orange to a dull red and go out.
// They are placed by the ball's path and its clock, never by frames, so a slow phone and a replay show the same ones.
const derbyCinders = (() => {
  const EVERY_S = .03, LIFE_S = [.45, .9];       // one leaves the ball about this often, and lasts this long
  const CARRY_S = .05, CARRIED = .3;             // the ball's speed it starts with, as a share, and how soon it has lost that
  const DRIFT_M_S = .55, SINK_M_S2 = .9;
  const SIZE_M = [.008, .022], SMALLEST_PX = [1.2, 2.5];   // its radius, and the least it is drawn with, CSS px
  const MOST = 2 * Math.ceil(LIFE_S[1] / EVERY_S) + 2;     // two flights' worth: the pitch's and the hit's
  const bits = softCloud('embers', MOST, { radius: 1, least: 1, cooled: 1 }, {
    varying: 'varying float cold;',
    // Three times as wide as the bit itself: the rest is its soft light.
    vertex: 'cold = cooled; gl_PointSize = 6. * max(least * dpr, radius * pxPerM) * (1. - .45 * cold);',
    fragment: `
      float core = 1. - smoothstep(.1, .45, off), light = pow(max(0., 1. - off), 2.);
      vec3 ink = mix(mix(vec3(1., .74, .3), vec3(1., .42, .07), smoothstep(0., .3, cold)), vec3(.5, .09, .04), smoothstep(.3, .9, cold));
      gl_FragColor = vec4(ink, max(core, .6 * light) * (1. - smoothstep(.7, 1., cold)));`
  });

  // The embers of each flight, { name, path, from, until, now }: the ball is at path(s) at s on its clock, and burned from `from` to `until`.
  function draw(flights) {
    const { position, radius, least, cooled } = bits.attributes, still = menuMotion.matches;
    let shown = 0;
    for (const { name, path, from, until, now } of flights) {
      for (let k = Math.max(1, Math.ceil((now - LIFE_S[1] - from) / EVERY_S)); from + k * EVERY_S <= Math.min(now, until) && shown < MOST; k++) {
        if (still && k % 2) continue;   // reduced motion: half as many, and they only sink
        const random = seededRandom(`ember|${name}|${k}`), born = from + (k - random() * .9) * EVERY_S, age = now - born;
        const life = mix(...LIFE_S, random()), size = random() ** 2;
        const push = [0, 0, 0].map(() => still ? 0 : (2 * random() - 1) * DRIFT_M_S);
        if (age >= life) continue;
        const at = path(born), gone = path(Math.min(born + .004, until)).sub(at).multiplyScalar(CARRIED * CARRY_S * (1 - Math.exp(-age / CARRY_S)) / .004);
        position.setXYZ(shown, at.x + gone.x + push[0] * age, at.y + gone.y + push[1] * age - SINK_M_S2 * age * age / 2, at.z + gone.z + push[2] * age);
        radius.setX(shown, mix(...SIZE_M, size));
        least.setX(shown, mix(...SMALLEST_PX, size));
        cooled.setX(shown, age / life);
        shown++;
      }
    }
    bits.show(shown);
  }
  return { draw };
})();
