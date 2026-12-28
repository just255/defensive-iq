// Sky sits at the plate's back point.
// park-home.js stays as it is: what its boxes are made of is told to the steelwork it is given.
const PAD_COLORS = new Set([0x173c42,0x295657,0x2c595a]);
const homeSkin = (width,height,depth,color) => PAD_COLORS.has(color) ? 'vinyl' : standSkin(width,height,depth);
const home = parkHome({THREE, steelwork: (parent,shade) => steelwork(parent,shade,homeSkin), crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP,
  BACKSTOP});
home.position.z=BACKSTOP.distanceFt*FT;
sky.add(home);
