// The rest pose of a clip's skeleton: every bone's place and turn as its file stands before the clip plays. Meters, at scale 1.
import { Object3D } from 'three';

export function clipRest(base64) {
  const bytes = Uint8Array.from(atob(base64.trim()), c => c.charCodeAt(0)), view = new DataView(bytes.buffer);
  const { nodes, scenes: [{ nodes: roots }] } = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + view.getUint32(12, true))));
  const objects = nodes.map(({ name, translation, rotation, scale }) => {
    const object = new Object3D();
    object.name = name;
    if (translation) object.position.fromArray(translation);
    if (rotation) object.quaternion.fromArray(rotation);
    if (scale) object.scale.fromArray(scale);
    return object;
  });
  nodes.forEach(({ children = [] }, i) => children.forEach(child => objects[i].add(objects[child])));
  const top = new Object3D();
  top.add(...roots.map(i => objects[i]));
  return top;
}
