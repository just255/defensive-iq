// ---- The shadows people stand on ----
// For men anywhere on the field, as the turf has them for the batter at the plate (`falloff`, ground.js): soft spots, darkest under the feet, with no
// shadow map. Each man has one spot under him and a short, faint one away from every light tower, the nearer tower's the darker. All of them are flat
// patches just over the ground in one drawing call. It knows no play and no camera: who stands where comes from outside, for every picture anew.
const peopleShadows = (() => {
  const MOST = 400;   // patches
  const UP = .03;   // m over the ground: over the turf, a park's track and the chalk of the coach's boxes
  // In shares of a man's height. `foot`: the spot under him. `cast`: one away from a tower, as long as `share` of what the lamps would throw, and how wide. How dark: that of `cast` is for all the towers together.
  const FOOT = { wide: .26, dark: .76 }, CAST = { share: .3, wide: .13, dark: 1.5, most: .5 };
  const EDGE = 1.9;   // how many times as far as its size a patch goes, where no more of it is seen
  const lies = new THREE.InstancedBufferAttribute(new Float32Array(4 * MOST), 4), form = new THREE.InstancedBufferAttribute(new Float32Array(3 * MOST), 3);
  const patches = new THREE.InstancedBufferGeometry();
  patches.setIndex([0, 2, 1, 0, 3, 2]);
  patches.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  for (const [name, list] of Object.entries({ lies, form })) patches.setAttribute(name, list.setUsage(THREE.DynamicDrawUsage));
  const body = new THREE.Mesh(patches, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 lies;   // its middle, x and z, and the way it points
      attribute vec3 form;   // half its length and half its width in meters, how dark
      varying vec2 at;
      varying float dark;
      void main() {
        at = position.xz * ${EDGE.toFixed(2)};
        dark = form.z;
        vec2 far = at * form.xy, spot = lies.xy + far.x * lies.zw + far.y * vec2(-lies.w, lies.z);
        gl_Position = projectionMatrix * viewMatrix * vec4(spot.x, ${UP.toFixed(3)}, spot.y, 1.0);
      }`,
    fragmentShader: `
      varying vec2 at;
      varying float dark;
      void main() { gl_FragColor = vec4(0.012, 0.035, 0.04, dark * exp(-dot(at, at))); }`
  }));
  body.frustumCulled = false;
  body.renderOrder = -1;   // the first of all that is seen through

  let count = 0;
  function patch(x, z, along, across, long, wide, dark) {
    if (count === MOST) return;
    lies.setXYZW(count, x, z, along, across);
    form.setXYZ(count++, long, wide, dark);
  }
  function under({ x, z, tall }) {
    patch(x, z, 1, 0, FOOT.wide * tall, FOOT.wide * tall, FOOT.dark);
    const ways = towerLamps.all.map(([lx, ly, lz]) => ({ dx: x - lx, dz: z - lz, high: ly, far: Math.hypot(x - lx, z - lz) })), all = ways.reduce((sum, { far }) => sum + far ** -2, 0);
    for (const { dx, dz, high, far } of ways) {
      const half = CAST.share * tall * far / (high - tall) / 2, [along, across] = [dx / far, dz / far];
      patch(x + along * half, z + across * half, along, across, half, CAST.wide * tall, Math.min(CAST.most, CAST.dark * far ** -2 / all));
    }
  }
  return {
    body,
    // `people`: [{ x, z, tall: m }] of this picture.
    show(people) {
      count = 0;
      people.forEach(under);
      patches.instanceCount = count;
      lies.needsUpdate = form.needsUpdate = true;
    }
  };
})();
