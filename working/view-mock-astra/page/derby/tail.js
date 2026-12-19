// The v56 soft glows on a flying ball and its trail. Quads keep their CSS-pixel size on high-DPR phones.
const derbyTail = (() => {
  const TRAIL = 22, STEP_S = .022, STRENGTH = .62;
  const glowBlend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  // v56's additive color is confined to the ball's halo. The older glows can
  // contribute heat there when they overlap it, but stay orange along the path.
  const glowFragment = `
    vec4 radialGlow(float off, float strength, float heat) {
      vec3 hot = vec3(255., 226., 140.);
      vec3 middle = vec3(255., 159., 48.), orange = vec3(255., 132., 40.), edge = vec3(190., 30., 10.);
      float fade = off < .4 ? mix(1., .8, off / .4) : .8 * (1. - off) / .6;
      vec3 ink = off < .4 ? mix(middle, orange, off / .4) : mix(orange, edge, (off - .4) / .6);
      ink = mix(ink * vec3(.86, .57, .42), ink, strength / ${STRENGTH});
      vec3 lighter = off < .4 ? mix(hot, orange * .8, off / .4) : orange * fade;
      return vec4(mix(ink * fade, lighter, heat) * (strength / 255.), strength * fade);
    }`;
  const quad = new THREE.PlaneGeometry(2, 2), geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(quad.index);
  geometry.setAttribute('position', quad.attributes.position);
  const centers = new THREE.InstancedBufferAttribute(new Float32Array(3 * TRAIL), 3);
  const glows = new THREE.InstancedBufferAttribute(new Float32Array(4 * TRAIL), 4);
  geometry.setAttribute('center', centers);
  geometry.setAttribute('glow', glows);
  const viewport = new THREE.Vector2(), coreCenter = v(0, 0, 0), coreRadius = { value: 0 };
  const tail = mesh(scene, geometry, new THREE.ShaderMaterial({
    ...glowBlend,
    uniforms: { viewport: { value: viewport }, coreCenter: { value: coreCenter }, coreRadius },
    vertexShader: `
      attribute vec3 center;
      attribute vec4 glow;
      uniform vec2 viewport;
      uniform vec3 coreCenter;
      uniform float coreRadius;
      varying vec2 at, fromBall;
      varying float strength;
      void main() {
        at = position.xy;
        strength = glow.w;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(center, 1.);
        vec2 offset = position.xy * glow.z + glow.xy;
        fromBall = vec2(1.);
        if (coreRadius > 0.) {
          vec4 head = projectionMatrix * modelViewMatrix * vec4(coreCenter, 1.);
          vec2 separation = (gl_Position.xy / gl_Position.w - head.xy / head.w) * (.5 * viewport);
          fromBall = (separation + offset) / coreRadius;
        }
        gl_Position.xy += 2. * offset / viewport * gl_Position.w;
      }`,
    fragmentShader: `
      varying vec2 at, fromBall;
      varying float strength;
      ${glowFragment}
      void main() {
        float off = length(at);
        if (off >= 1.) discard;
        float heat = 1. - smoothstep(.5, .9, length(fromBall));
        vec4 glow = radialGlow(off, strength, heat);
        // Keep the destination in the core (additive), cooling to source-over.
        gl_FragColor = vec4(glow.rgb, glow.a * (1. - heat));
      }`
  }));
  Object.assign(tail, { name: 'fire-tail', frustumCulled: false, visible: false });

  // Continue the head glow onto the leather. The surface ends half a radius ahead of center, leaving the front quarter clear.
  const skin = 1.015 * BALL_R, cap = .5, cut = Math.acos(cap * BALL_R / skin), up = v(0, 1, 0);
  const leather = mesh(scene, new THREE.SphereGeometry(skin, 40, 20, 0, 2 * PI, cut, PI - cut), new THREE.ShaderMaterial({
    ...glowBlend,
    uniforms: { strength: { value: STRENGTH } },
    vertexShader: `
      varying float along;
      void main() {
        along = position.y / ${BALL_R};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying float along;
      uniform float strength;
      void main() {
        vec3 hot = vec3(1., .96, .76), amber = vec3(1., .62, .19);
        vec3 ink = mix(hot, amber, smoothstep(-.45, ${cap}, along));
        float alpha = strength * (1. - smoothstep(.22, ${cap}, along)) * (1. - .11 * (along + 1.));
        gl_FragColor = vec4(ink * alpha, alpha);
      }`
  }));
  Object.assign(leather, { name: 'fire-leather', renderOrder: 6, visible: false });

  // Sample the same 22 ages at a given flight time. The newest glow is at the ball and the older ones rise and shrink.
  function draw(path, start, clock, hit, ball, velocity) {
    const elapsed = clock - start, oldest = Math.min(TRAIL - 1, Math.floor(elapsed / STEP_S)), ms = elapsed * 1000;
    let count = 0;
    coreRadius.value = 0;
    for (let k = oldest; k >= 0; k--) {
      const at = k === 0 ? ball : path(Math.max(start, clock - k * STEP_S));
      if (!ahead(at)) continue;
      // The glow on the ball holds its size (bb-1713); only the older glows behind it flicker.
      const i = oldest - k, age = k / TRAIL, flicker = k === 0 ? 1 : 1 + .22 * sin(ms / 31 + i * 2.1);
      const r = Math.min(60, Math.max(hit ? 17 : 7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;
      const tip = k === 0 ? 1 : Math.min(1, i / 3);
      if (k === 0) coreRadius.value = r;
      centers.setXYZ(count, at.x, at.y, at.z);
      glows.setXYZW(count, age * 3 * sin(ms / 47 + i), age * r * .9, r, (1 - age) * STRENGTH * tip);
      count++;
    }
    viewport.set(viewWidth, viewHeight);
    // The v56 pitch glow drew over the pitcher. The zone and the white leather still draw over the trail.
    tail.material.depthTest = hit;
    geometry.instanceCount = count;
    tail.visible = count > 0;
    centers.needsUpdate = glows.needsUpdate = true;
    leather.visible = ahead(ball);
    if (leather.visible) {
      coreCenter.copy(ball);
      leather.position.copy(ball);
      leather.quaternion.setFromUnitVectors(up, v(velocity.x, velocity.y, velocity.z).normalize());
    }
  }
  return { draw, hide() { tail.visible = leather.visible = false; } };
})();
