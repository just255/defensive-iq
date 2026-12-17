// ---- Soft round points in the scene: the smoke and the embers of a hot derby ball ----
// Drawn in the scene with the depth test on, before the zone's lines and the ball, so they hide behind a man and can cover
// neither of those two. `sizes` is how many numbers a point has of each attribute, besides its position. `vertex` sets the point's
// size (`pxPerM` and `dpr` turn m and CSS px into the canvas's), and `fragment` its color, `off` being 0 at its middle and 1 at its edge.
function softCloud(name, most, sizes, { varying, vertex, fragment }) {
  const attributes = Object.entries(sizes).map(([key, size]) => `attribute ${size > 1 ? 'vec' + size : 'float'} ${key};`).join('\n');
  const cloud = put(scene, new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { halfHeight: { value: 0 }, dpr: { value: 1 } },
    vertexShader: `
      ${attributes}
      uniform float halfHeight, dpr;
      ${varying}
      void main() {
        vec4 seen = modelViewMatrix * vec4(position, 1.);
        float pxPerM = halfHeight * projectionMatrix[1][1] / -seen.z;
        gl_Position = projectionMatrix * seen;
        ${vertex}
      }`,
    fragmentShader: `
      ${varying}
      void main() {
        float off = 2. * length(gl_PointCoord - .5);
        ${fragment}
      }`
  })));
  for (const [key, size] of Object.entries({ position: 3, ...sizes })) cloud.geometry.setAttribute(key, new THREE.BufferAttribute(new Float32Array(most * size), size));
  Object.assign(cloud, { name, frustumCulled: false, renderOrder: 1, visible: false });
  cloud.onBeforeRender = () => {
    const { halfHeight, dpr } = cloud.material.uniforms;
    halfHeight.value = canvas.height / 2;
    dpr.value = renderer.getPixelRatio();
  };
  return {
    attributes: cloud.geometry.attributes,
    // Shows the first `count` points as the attributes now have them.
    show(count) {
      cloud.visible = count > 0;
      cloud.geometry.setDrawRange(0, count);
      for (const attribute of Object.values(cloud.geometry.attributes)) attribute.needsUpdate = true;
    }
  };
}
