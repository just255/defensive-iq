// Sky sits at the plate's back point.
const home = parkHome({THREE, steelwork, crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP,
  BACKSTOP});
home.position.z=BACKSTOP.distanceFt*FT;
sky.add(home);
