// ---- Fireworks ----
// Rockets that climb from given spots and open high up: one cloud of points in the scene and one drawing call, however many there are. They run on a
// clock given from outside, in seconds, and every point is placed by the graphics chip from that time alone: the same time always gives the same
// picture. No lights, and no word here of a play or a camera.
//
// A rocket: { at: when it leaves the ground, s, from: [x, y, z], top: where it opens, [x, y, z], color, wide: how far its sparks get, m, sparks }.
const fireworks = (() => {
  const CLIMB_S = 1.15, LIFE_S = 1.9;
  const TAIL = [0, .05, .11, .18], FADES = [1, .5, .28, .14];   // each spark is drawn again this much later, s, and this bright: a short streak
  const CLIMBERS = 9, CLIMBER_LAG = .035;   // the points of a rocket on its way up
  const FLASH_S = .28, SIZES = { spark: 1.15, climber: .8, flash: 18.75 }, SIZED_FOR = 15;   // m: of a rocket as wide as this; those of a smaller one are smaller
  const WHITE = new THREE.Color('#fff3cf');
  const { CLIMB, SPARK, FLASH } = { CLIMB: 0, SPARK: 1, FLASH: 2 };
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, pixels: { value: 1 } },
    vertexShader: `
      attribute vec3 top, way, tone;
      attribute vec4 clock;   // when it leaves, how much later this point is, how bright, its luck
      attribute vec2 form;    // which kind, its size in meters
      uniform float time, pixels;
      varying vec4 glow;
      varying float soft;
      void main() {
        float t = time - clock.x - clock.y, s = t - ${CLIMB_S.toFixed(2)}, shine = 0.0;
        vec3 at = top;
        soft = 0.0;
        if (form.x < 0.5) {
          float u = clamp(t / ${CLIMB_S.toFixed(2)}, 0.0, 1.0);
          at = mix(position, top, 1.0 - (1.0 - u) * (1.0 - u));
          shine = step(0.0, t) * step(s + clock.y, 0.0) * (1.0 - 0.5 * u);
        } else if (form.x < 1.5) {
          float life = ${LIFE_S.toFixed(2)} * (0.72 + 0.28 * clock.w), u = clamp(s / life, 0.0, 1.0);
          at = top + way * (0.22 + 0.78 * (1.0 - exp(-3.2 * s))) + vec3(0.0, -2.6 * s * s, 0.0);
          float glitter = mix(1.0, 0.55 + 0.45 * sin(40.0 * s + 60.0 * clock.w), smoothstep(0.55, 0.8, u));
          shine = step(0.0, s) * (1.0 - u * u) * step(s, life) * glitter * mix(0.05, 1.0, smoothstep(0.0, 0.32, s));   // packed close at first: dim, or they are one white disc
        } else {
          shine = step(0.0, s) * clamp(1.0 - s / ${FLASH_S.toFixed(2)}, 0.0, 1.0) * 0.3;
          soft = 1.0;
        }
        vec4 seen = modelViewMatrix * vec4(at, 1.0);
        gl_Position = shine > 0.004 ? projectionMatrix * seen : vec4(0.0, 0.0, 2.0, 1.0);
        gl_PointSize = max(1.5, form.y * pixels * projectionMatrix[1][1] / max(1.0, -seen.z));
        // White as it opens, then its own color.
        glow = vec4(mix(vec3(1.0, 0.93, 0.76), tone, form.x > 0.5 ? smoothstep(-0.15, 0.25, s) : 0.35), shine * clock.z);
      }`,
    fragmentShader: `
      varying vec4 glow;
      varying float soft;
      void main() {
        float far = length(gl_PointCoord - 0.5) * 2.0;
        if (far > 1.0) discard;
        float body = mix(exp(-5.0 * far * far) + smoothstep(0.45, 0.1, far), (1.0 - far) * (1.0 - far), soft);
        gl_FragColor = vec4(glow.rgb * body * glow.a, 1.0);
        #include <colorspace_fragment>
      }`
  });
  const points = new THREE.Points(new THREE.BufferGeometry(), material);
  points.frustumCulled = false;
  points.renderOrder = 6;
  points.onBeforeRender = () => { material.uniforms.pixels.value = canvas.height / 2; };

  // Loads `rockets` in the place of those before; `luck` gives numbers from 0 to 1.
  function load(rockets, luck) {
    const lists = { position: [], top: [], way: [], tone: [], clock: [], form: [] };
    const add = ({ from, top, at }, tone, way, lag, bright, kind, size) => {
      lists.position.push(...from); lists.top.push(...top); lists.way.push(...way); lists.tone.push(tone.r, tone.g, tone.b);
      lists.clock.push(at, lag, bright, luck()); lists.form.push(kind, size);
    };
    for (const rocket of rockets) {
      const tone = new THREE.Color(rocket.color), { wide, sparks } = rocket, size = wide / SIZED_FOR;
      for (let i = 0; i < CLIMBERS; i++) add(rocket, WHITE, [0, 0, 0], i * CLIMBER_LAG, .8 * (1 - i / CLIMBERS), CLIMB, SIZES.climber * size);
      add(rocket, tone, [0, 0, 0], 0, 1, FLASH, SIZES.flash * size);
      for (let i = 0; i < sparks; i++) {
        // Evenly over a ball, none quite as far as the next.
        const y = 1 - 2 * (i + .5) / sparks, round = Math.sqrt(1 - y * y), turn = i * 2.39996 + rocket.at, far = wide * (.82 + .18 * luck());
        const way = [far * round * cos(turn), far * y, far * round * sin(turn)];
        TAIL.forEach((lag, j) => add(rocket, tone, way, lag, FADES[j], SPARK, SIZES.spark * size * (1 - .12 * j)));
      }
    }
    points.geometry.dispose();
    points.geometry = new THREE.BufferGeometry();
    for (const [name, list] of Object.entries(lists)) points.geometry.setAttribute(name, new THREE.Float32BufferAttribute(list, list.length / lists.form.length * 2));
  }
  return {
    CLIMB_S, load, points,
    // The sky at `s` seconds on the rockets' clock.
    show(s) { material.uniforms.time.value = s; }
  };
})();
