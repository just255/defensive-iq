// The city's picture from the plate. city-picture.mjs takes it from left to right as seen from inside.
const cityPicture = (() => {
  const RADIUS = 230, TOP = 181, BELOW = 2, arc = 216 * Math.PI / 180;
  const wall = new THREE.CylinderGeometry(RADIUS, RADIUS, TOP + BELOW, 192, 1, true, Math.PI - arc / 2, arc);
  // The cylinder's own u runs right to left. Below ground the map clamps to its bottom row.
  const { uv } = wall.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), uv.getY(i) ? 1 : -BELOW / TOP);
  const material = new THREE.MeshBasicMaterial({
    side: THREE.BackSide, toneMapped: false, transparent: true, depthTest: true, depthWrite: false
  });
  const mesh = new THREE.Mesh(wall, material);
  mesh.position.set(0, (TOP - BELOW) / 2, PLATE_DEPTH);
  // After the sky (-20) and opaque geometry, with depth testing, before ordinary transparent objects.
  mesh.renderOrder = -19;
  mesh.visible = false;
  scene.add(mesh);

  // Each choice has its own identity, even on coming straight back to the same park.
  let choice = null, lost = false;
  async function upload(mine) {
    await buildAhead.turn(() => mine !== choice || !lost && !pitchUnderway() && !game.toCome);
    if (mine !== choice) return;
    renderer.initTexture(mine.map);
    material.map = mine.map;
    drawNow();
  }
  function show(id) {
    if ((choice?.id ?? null) === id) return;
    mesh.visible = false;
    material.map = null;
    choice?.map?.dispose();
    choice = id === null ? null : { id };
    if (!choice) return;
    const mine = choice;
    new THREE.TextureLoader().load(`./park/city-${id}.webp?v=${VERSION}`, map => {
      if (mine !== choice) return map.dispose();
      map.colorSpace = THREE.SRGBColorSpace;
      mine.map = map;
      upload(mine);
    }, undefined, () => {
      if (mine === choice) console.warn(`The city's picture for ${id} could not be loaded`);
    });
  }
  canvas.addEventListener('webglcontextlost', () => {
    lost = true;
    mesh.visible = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    // A picture still waiting for its first upload already has a turn coming.
    if (material.map) {
      material.map = null;
      upload(choice);
    }
  });
  return { show, see(on) { mesh.visible = on && !lost && !!material.map; } };
})();
