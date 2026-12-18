// ---- The fire in the glove and hand before release (bb-1673, bb-1677) ----
const derbyFlame = (() => {
  const REACH = [1.7, 3.9];       // how far the fire reaches from the ball's middle, in ball radii
  const BOX = 5;                  // half the square it is painted on, in ball radii
  const GLOVE_M = .14;            // in the mitt, what stands for the ball's radius, m
  const GLOVE_LEAN = .7;          // and how far the fire leans out in front of him, against straight up: he stands with his chest to the left
  const LIGHT = .7, LIGHT_M = .9; // how strong its light is, and how wide, m
  const time = { value: 0 };
  const noise = `
    float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(mix(chance(i), chance(i + vec2(1., 0.)), f.x), mix(chance(i + vec2(0., 1.)), chance(i + 1.), f.x), f.y);
    }`;
  const flame = mesh(scene, new THREE.PlaneGeometry(2 * BOX, 2 * BOX), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { time, reach: { value: REACH[0] }, stir: { value: 1 } },
    vertexShader: `
      varying vec2 at;
      void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform float time, reach, stir;
      varying vec2 at;
      const float BACK = .62, ROUND = 1.75;
      ${noise}
      void main() {
        // The flame's tongues climb away from the ball, and sway more the further out they are.
        vec2 climb = vec2(0., -time * 9.);
        float far = clamp(at.y / reach, 0., 1.);
        vec2 p = at;
        p.x += stir * far * 1.1 * (noise(vec2(3., at.y * .55) + climb * .55) - .5);
        float lick = noise(p * vec2(1.15, .6) + climb * .6) * .65 + noise(p * vec2(2.3, 1.2) + climb) * .35;
        // A drop, ROUND ball radii wide, its round end set BACK on the ball so that hardly any shows ahead of it, its tip about "reach" behind.
        float bulb = ROUND * (.84 + .32 * lick), back = BACK;
        float tip = reach * (.72 + .5 * lick);
        float along = clamp((p.y - back) / (tip - back), 0., 1.);
        float wide = bulb * pow(1. - along, .72);
        float off = p.y < back ? length(p - vec2(0., back)) / bulb : abs(p.x) / max(wide, .001);
        if (off >= 1. || p.y >= tip) discard;
        float heat = (1. - off * off) * (1. - .55 * along);
        vec3 ink = mix(vec3(.93, .2, .03), vec3(1., .5, .1), smoothstep(.04, .38, heat));
        ink = mix(ink, vec3(1., .8, .34), smoothstep(.38, .72, heat));
        ink = mix(ink, vec3(1., .96, .78), smoothstep(.7, 1., heat));
        float thick = smoothstep(0., .62, heat);
        gl_FragColor = vec4(ink * thick, thick * .8);
      }`
  }));
  // Its light on the mitt and the hands it burns in: a soft glow behind them, drawn only where something stands in front of it.
  const light = mesh(scene, new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { strength: { value: 0 } },
    vertexShader: `
      varying vec2 at;
      void main() { at = 2. * position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform float strength;
      varying vec2 at;
      void main() { gl_FragColor = vec4(vec3(1., .42, .08) * strength * pow(max(0., 1. - length(at)), 1.5), 0.); }`
  }));
  Object.assign(light, { name: 'firelight', frustumCulled: false, renderOrder: 1, visible: false });
  Object.assign(flame, { name: 'fire', frustumCulled: false, renderOrder: 1, visible: false });

  // `gloved` is how far in the mitt the ball is, from 0 to 1: there the fire is as big as the mitt, so that it licks out of it.
  function draw(ball, seen, clock, gloved) {
    const lean = GLOVE_LEAN * gloved;
    flame.position.copy(ball);
    flame.quaternion.copy(camera.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), Math.atan2(lean, 1)));
    flame.scale.setScalar(mix(seen / screenRadius(ball, 1), GLOVE_M, gloved));
    const { reach, stir } = flame.material.uniforms;
    reach.value = mix(...REACH, Math.hypot(lean, 1));
    stir.value = menuMotion.matches ? 0 : 1;
    time.value = menuMotion.matches ? 0 : clock;
    flame.visible = true;
    light.position.copy(ball);
    light.quaternion.copy(camera.quaternion);
    light.scale.setScalar(LIGHT_M);
    light.material.uniforms.strength.value = LIGHT * gloved * (1 + .2 * sin(time.value * 23));
    light.visible = gloved > 0;
  }
  return { draw, hide() { flame.visible = light.visible = false; } };
})();
