// What the Original park is built of: wall, dark screen, poles, stands, light towers and flags, from the same pieces as the made parks (park/original.mjs).
// The shapes come in the scene's own meters; each group takes its own with its place and size undone.
{
  const made=originalPark({shareAt:angle=>fenceAtAngle(angle).share, scale:PARK_SCALE, plateBack:PLATE_DEPTH, lift:terraces.position.y, step:STAND_STEP});
  const material=builtMaterial(holdValues(),fieldLight,PARK_SKINS);
  for(const [parent,shapes] of [[padding,made.wall],[terraces,made.stands],[lights,made.lights]]) {
    parent.updateWorldMatrix(true,false);
    for(const shape of shapes) {
      const part=mesh(parent,shape,material);
      part.matrixAutoUpdate=false;
      part.matrix.copy(parent.matrixWorld).invert();
    }
  }
}
