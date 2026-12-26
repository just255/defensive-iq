// The level being played: the picker's, or the full game's one level. The picker itself is never changed.
function levelInForce() {
  return fullGame.on ? fullGame.level : $('level').value;
}
function selectLevel() {
  nextAtBat(true);
}
function placeField() {
  const base=TL.Field.BASE_FT*FT, diag=base/Math.SQRT2;
  const u=turf.uniforms;
  u.basePath.value=base;u.moundZ.value=rubber;u.ridge.value=MOUND_H;u.fenceD.value=wall;
  hill.position.z=-rubber-.43; hill.scale.y=MOUND_H;
  rubberSlab.position.set(0,MOUND_H+.0095,-rubber-3*IN);
  bags[0].position.set(diag,.042,PLATE_DEPTH-diag);
  bags[1].position.set(-diag,.042,PLATE_DEPTH-diag);
  bags[2].position.set(0,.042,PLATE_DEPTH-diag*2);
  sky.position.z=PLATE_DEPTH;
  const parkScale=wall/PARK_PLAN_RADIUS;
  padding.scale.set(parkScale,1,parkScale);
  terraces.scale.setScalar(parkScale);
  lights.scale.setScalar(parkScale);
  delivery.place();
  // The batter on the bases is as large as he is made; the small players are made to the fielders' scale.
  [...fielders,...runners.slice(1)].forEach(player=>player.scale.setScalar(FIELDER_SCALE));
  // The batter stands in to the practice arm's fastball down the middle.
  const middle=middleFastball(PRACTICE_ARM);
  hitter.place(middle.crossing,delivery.scale());
  frame.scale.set(PLATE_W*1.12,(ZONE.top-ZONE.bottom)*1.12,1);
  frame.position.y=(ZONE.bottom+ZONE.top)*.5;
  return middle.flightMs;
}
