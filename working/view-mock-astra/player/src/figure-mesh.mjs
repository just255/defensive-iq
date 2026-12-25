// All the pieces of a figure as ONE skinned mesh, with a bone for each joint. It is drawn once for its plain colors and once for each
// painted canvas on it.
import { Bone, BufferAttribute, BufferGeometry, Color, DoubleSide, Matrix4, Mesh, MeshLambertMaterial, Skeleton, SkinnedMesh, Sphere } from 'three';
import { colorsOf } from './choices/colors.mjs';
import { shapeOf } from './mesh-shape.mjs';
import { carriersOf } from './motion/blend.mjs';
import { long, minus } from './motion/turns.mjs';

const CARRIERS = 4;   // three.js wants this many for each corner; a piece has one or two
const NO_TURN = [0, 0, 0, 1];
const cornersIn = runs => runs.reduce((sum, { corners }) => sum + corners, 0);
const added = (geometry, name, numbers, size) => { const attribute = new BufferAttribute(numbers, size); geometry.setAttribute(name, attribute); return attribute; };

// The runs of all pieces with the plain ones first and those of one skin together: what shapeOf() gives for each piece, with its `piece` and `from`, the numbers it lies in.
const runsOf = pieces => pieces.flatMap(piece => {
  const { geometry: { attributes: from }, runs } = shapeOf(piece.surfaces, [0, 0, 0]);
  return runs.map(run => ({ ...run, piece, from }));
}).sort((a, b) => a.skin.localeCompare(b.skin));

// The runs one after the other in one geometry, a group for each skin. Gives the skins too, in the order of the groups.
function joined(runs, colorOf) {
  const count = cornersIn(runs), geometry = new BufferGeometry(), skins = [...new Set(runs.map(({ skin }) => skin))];
  const [position, normal, color, uv] = [['position', 3], ['normal', 3], ['color', 3], ['uv', 2]].map(([name, size]) => added(geometry, name, new Float32Array(size * count), size));
  let at = 0;
  for (const { piece, color: name, from, start, corners } of runs) {
    const own = (attribute, { array, itemSize: size }) => attribute.array.set(array.subarray(size * start, size * (start + corners)), size * at), hex = colorOf(piece, name);
    if (hex === undefined) throw new Error(`The piece ${piece.name} has no color for ${name}`);
    own(position, from.position);
    own(normal, from.normal);
    if (from.uv) own(uv, from.uv);
    const { r, g, b } = new Color(hex);
    for (let n = at; n < at + corners; n++) color.setXYZ(n, r, g, b);
    at += corners;
  }
  let first = 0;
  skins.forEach((skin, i) => { const own = cornersIn(runs.filter(run => run.skin === skin)); geometry.addGroup(first, own, i); first += own; });
  return { geometry, skins };
}

// The pieces of `look` in a mesh of `Kind`, with every color in place. `skins` are the names of the canvases it shows; dress(materialOf) puts on those
// that are painted by now, and what waits shows the plain color of its zone.
function meshOf(Kind, runs, look) {
  const { geometry, skins } = joined(runs, colorsOf(look)), plain = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), mesh = new Kind(geometry);
  const dress = materialOf => { mesh.material = skins.map(skin => skin && materialOf(skin) || plain); };
  dress(() => null);
  return { mesh, skins: skins.filter(Boolean), dress, remove() { mesh.removeFromParent(); geometry.dispose(); plain.dispose(); } };
}
export const stillMesh = (pieces, look) => meshOf(Mesh, runsOf(pieces), look);

// `at` has every joint at rest that a piece hangs on or bends with, the `at` of makeFigureMotion(); `pieces` are the assembler's. The bones of
// the mesh have the joints' names, and it stands at rest until show(pose), { joint: { at: [x,y,z], turn: [x,y,z,w] } } in the figure's own frame.
export function figureMesh({ at, pieces }, look) {
  const runs = runsOf(pieces), { mesh, remove, ...worn } = meshOf(SkinnedMesh, runs, look), { geometry } = mesh;
  const joints = Object.keys(at), numbers = new Map(joints.map((name, i) => [name, i])), bones = joints.map(name => Object.assign(new Bone(), { name }));
  const numbersFor = CARRIERS * cornersIn(runs), index = added(geometry, 'skinIndex', new Uint16Array(numbersFor), CARRIERS), weight = added(geometry, 'skinWeight', new Float32Array(numbersFor), CARRIERS);
  const numberOf = (joint, piece) => { if (!numbers.has(joint)) throw new Error(`There is no joint ${joint} for the piece ${piece.name}`); return numbers.get(joint); };
  let n = 0, reach = 0;   // `reach`: how far a corner is from a joint that carries it, at most
  for (const { piece, color, from: { position }, start, corners } of runs) {
    const carried = carriersOf(piece, color, at);
    for (let k = start; k < start + corners; k++, n++) {
      const place = [position.getX(k), position.getY(k), position.getZ(k)], [one, other, share] = carried(place);
      index.setXY(n, numberOf(one, piece), numberOf(other, piece));
      weight.setXY(n, 1 - share, share);
      reach = Math.max(reach, long(minus(place, at[one])), long(minus(place, at[other])));
    }
  }
  mesh.add(...bones);
  mesh.bind(new Skeleton(bones, joints.map(name => new Matrix4().makeTranslation(...at[name].map(v => -v)))), new Matrix4());
  mesh.frustumCulled = false;   // three.js would measure him in one pose and lose him in another
  // A ball around him in every pose, from his joints alone. A ray is first held against it, and three.js asks for it in every picture: without one it
  // would work out the place of each of his corners there, which took longer than all the rest of drawing him.
  mesh.boundingSphere = new Sphere();
  const show = pose => {
    joints.forEach((name, i) => { bones[i].position.fromArray(pose[name].at); bones[i].quaternion.fromArray(pose[name].turn); });
    const middle = pose.pelvis.at;
    mesh.boundingSphere.center.fromArray(middle);
    mesh.boundingSphere.radius = reach + Math.max(...joints.map(name => long(minus(pose[name].at, middle))));
  };
  show(Object.fromEntries(joints.map(name => [name, { at: at[name], turn: NO_TURN }])));
  return { mesh, ...worn, show, remove() { remove(); mesh.skeleton.dispose(); } };
}
