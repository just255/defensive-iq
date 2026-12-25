// A clip's skeleton in numbers, as figure-motion.mjs takes them: { bone: { at: [x,y,z], turn: [x,y,z,w] } }, in meters in
// the frame of `body`, the object the skeleton stands in, times its scale.
import { Quaternion, Vector3 } from 'three';

const PREFIX = /^mixamorig:?/;

export function clipReader(body) {
  const bones = [];
  body.traverse(node => { if (PREFIX.test(node.name)) bones.push([node.name.replace(PREFIX, ''), node]); });
  const place = new Vector3(), turn = new Quaternion(), from = new Vector3(), unturn = new Quaternion(), scale = new Vector3();
  return () => {
    // Every matrix once; three's own getWorldPosition would work out all the parents again for each bone.
    body.updateWorldMatrix(true, true);
    body.matrixWorld.decompose(from, unturn, scale);
    unturn.invert();
    return Object.fromEntries(bones.map(([name, bone]) => {
      bone.matrixWorld.decompose(place, turn, scale);
      return [name, { at: place.sub(from).applyQuaternion(unturn).toArray(), turn: turn.premultiply(unturn).toArray() }];
    }));
  };
}
