// ---- The lamps of the park's light towers ----
// Where the lamps of the park that is on hang: read once for each park from the glow the park draws round them, for it names no tower itself.
const towerLamps = (() => {
  const GLOW = 10;   // m: the glow round a tower's lamps is wider than that, and no other light's is
  let park = null, lamps = [];
  return {
    // The middle of the lamps of each tower, [x, y, z]; none while no park stands.
    get all() {
      if (park === parkScene.shown) return lamps;
      const found = new Map();
      parkScene.on?.object.traverse(({ geometry, material }) => {
        if (material?.name !== 'haze') return;
        const { position, corner } = geometry.attributes;
        for (let i = 0; i < position.count; i++) if (corner.getZ(i) > GLOW) {
          const at = [position.getX(i), position.getY(i), position.getZ(i)];
          found.set(at.join(), at);
        }
      });
      lamps = [...found.values()];
      park = parkScene.shown;
      if (park && !lamps.length) console.warn(`${park.name} shows no light tower`);
      return lamps;
    }
  };
})();
