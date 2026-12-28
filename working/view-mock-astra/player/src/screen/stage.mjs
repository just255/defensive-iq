// The player in 3D: a mesh for each of his pieces, hung on his joints. A mesh is made again only when its piece was.
import { CircleGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { MUSCLES, NO_MUSCLE, WHITE, colorsOf, makeSkins, shapeOf, zonesOf } from '../index.mjs';
import { ARMS_OUT } from './arms-out.mjs';
import { makeCanvas } from './el.mjs';
import { makeMuscleView } from './muscle-view.mjs';
import { FIELD, connectTouch, makeViewAngle } from './view-angle.mjs';

// The middle of what a view of one part shows, in meters: over the head's joint, under the wrist's, and over the ground.
const HEAD_MIDDLE = .13, HAND_MIDDLE = .08, FEET_MIDDLE = .09;
const PAINT_WIDTH = 1;   // his canvases are as wide as their maps: he is seen from near

function shade() {
  const circle = new CircleGeometry(.62, 40), count = circle.attributes.position.count;
  circle.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => [.01, .03, .05, i ? 0 : .75]).flat()), 4));
  const mesh = new Mesh(circle, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// Colors a geometry: one color for each run of corners, or one for each muscle.
function colorRuns({ geometry, runs }, colors) {
  const { array } = geometry.attributes.color, color = new Color();
  runs.forEach(({ start, corners }, i) => { color.setHex(colors[i]); for (let n = start; n < start + corners; n++) color.toArray(array, n * 3); });
  geometry.attributes.color.needsUpdate = true;
}
const MUSCLE_COLORS = [NO_MUSCLE, ...MUSCLES.map(({ color }) => color)].map(color => new Color(color));
function colorMuscles({ geometry }) {
  const { color: { array, count }, muscle } = geometry.attributes;
  for (let n = 0; n < count; n++) MUSCLE_COLORS[muscle ? muscle.array[n] : 0].toArray(array, n * 3);
  geometry.attributes.color.needsUpdate = true;
}

// Asks the graphics card for the programs of the first picture. It makes them while he is being built, which takes longer, so that his first picture
// need not wait for them. The program for colored corners depends on how many numbers a color has: three, as in all of his pieces.
function askPrograms(renderer, scene, camera, plain) {
  const corner = new BufferGeometry().setAttribute('color', new BufferAttribute(new Float32Array(3), 3)), his = new Mesh(corner, plain);
  scene.add(his);
  renderer.compile(scene, camera);
  his.removeFromParent();
  renderer.getContext().flush();
}

// `overlay` holds the muscles' names, which stay under the `corners`. `viewChanged(view)` hears of every turn, `tapped(slider)` of a tap on a muscle.
export function makeStage(canvas, overlay, corners, viewChanged, tapped) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true }), scene = new Scene(), camera = new PerspectiveCamera(FIELD, 1, .3, 20), ground = shade();
  // The lights turn with the viewer, so every side of him can be judged alike.
  const lights = new Group(), light = (color, strength, ...at) => { const one = new DirectionalLight(color, strength); one.position.set(...at); lights.add(one); };
  light(0xffecc9, 2.3, -4, 6, 5);
  light(0xc0edff, .9, 6, 3, 2);
  scene.add(lights, new HemisphereLight(0xdcecff, 0x9a8272, 1.25), ground);
  const plain = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), muscles = makeMuscleView(renderer, scene, camera, overlay, corners, ground);
  askPrograms(renderer, scene, camera, plain);
  const joints = new Map(), meshes = new Map();   // name -> Group; id -> { mesh, piece, surfaces, runs, skins, dressed }
  let shown, waiting = 0, sized = false, removed = false, first;
  // Resolves when he has been drawn once at the size of the canvas; rejects when drawing that picture throws.
  const firstPicture = new Promise((drawn, failed) => { first = { drawn, failed }; });

  function drawNow(time) {
    const turning = angle.moving, moving = angle.place(camera, time);
    lights.rotation.y = angle.yaw;
    renderer.render(scene, camera);
    if (turning) muscles.changed(true);   // up to the last step of a turn, so the names wait for where he comes to rest
    if (moving) ask();
  }
  function draw(time) {
    try { drawNow(time); } catch (error) { first.failed(error); throw error; }
    first.drawn();
  }
  // Before the canvas has its size nothing is drawn: the observer below does it as soon as it has.
  const ask = () => { if (!waiting && !removed) waiting = requestAnimationFrame(time => { waiting = 0; if (sized) draw(time); }); };
  const angle = makeViewAngle(() => { viewChanged(angle.view); muscles.changed(true); ask(); });
  connectTouch(canvas, angle, (x, y) => { const muscle = muscles.on && muscles.muscleAt(x, y); if (muscle) tapped(muscle.slider); });
  const skins = makeSkins({ width: PAINT_WIDTH, makeCanvas, painted() { dress(); ask(); } });
  const observer = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    sized = true;
    draw(performance.now());
    muscles.changed(true);
  });
  observer.observe(canvas);
  // The browser may take the graphics from a page and give them back: what was on them is gone, so he is drawn again, and the muscle picture made again.
  const restored = () => { ask(); muscles.changed(true); };
  canvas.addEventListener('webglcontextrestored', restored);

  function placeJoints({ at, parent }) {
    const jointOf = name => {
      if (!joints.has(name)) {
        const group = new Group();
        joints.set(name, group);
        (parent[name] ? jointOf(parent[name]) : scene).add(group);
      }
      return joints.get(name);
    };
    for (const [name, place] of Object.entries(at)) jointOf(name).position.set(...place.map((v, k) => v - (at[parent[name]]?.[k] ?? 0)));
    jointOf('shoulder.L').rotation.z = ARMS_OUT;
    jointOf('shoulder.R').rotation.z = -ARMS_OUT;
  }

  // Gives every mesh its colors and painted canvases. What is not painted yet shows the plain color of its zone.
  function dress() {
    const colorOf = colorsOf(shown);
    for (const own of meshes.values()) {
      const materials = own.skins.map(skin => !muscles.on && skins.materialOf(skin) || plain);
      const colors = muscles.on ? 'muscles' : own.runs.map(({ color, skin }) => skins.materialOf(skin) ? WHITE : colorOf(own.piece, color));
      own.mesh.material = materials.length > 1 ? materials : materials[0];
      if (own.dressed === String(colors)) continue;
      if (muscles.on) colorMuscles(own); else colorRuns(own, colors);
      own.dressed = String(colors);
    }
  }

  return {
    angle, firstPicture,
    // `muscleValue`, given in the Muscles view alone, is the number of a slider.
    show(player, assembled, muscleValue) {
      shown = player;
      placeJoints(assembled);
      const worn = new Set(assembled.pieces.map(({ id }) => id));
      for (const [id, { mesh }] of meshes) if (!worn.has(id)) { mesh.removeFromParent(); mesh.geometry.dispose(); meshes.delete(id); }
      for (const piece of assembled.pieces) {
        let own = meshes.get(piece.id);
        if (own?.surfaces === piece.surfaces) continue;
        const { geometry, runs, skins } = shapeOf(piece.surfaces, assembled.at[piece.joint]);
        if (own) { own.mesh.geometry.dispose(); own.mesh.geometry = geometry; } else own = { mesh: new Mesh(geometry, plain) };
        Object.assign(own, { piece, surfaces: piece.surfaces, geometry, runs, skins, dressed: '' });
        joints.get(piece.joint).add(own.mesh);
        meshes.set(piece.id, own);
      }
      muscles.show(Boolean(muscleValue), muscleValue);
      if (!muscles.on) skins.show(player, new Set([...meshes.values()].flatMap(({ skins }) => skins.filter(Boolean))), zonesOf(assembled.pieces));
      dress();
      angle.follow({ face: assembled.at.head[1] + HEAD_MIDDLE, hands: assembled.at['wrist.L'][1] - HAND_MIDDLE, feet: FEET_MIDDLE });
      muscles.changed(false);
      ask();
    },
    // Gives back all that the graphics card holds for him, and its context. A second call does nothing, and no picture is asked for any more.
    remove() {
      if (removed) return;
      removed = true;
      observer.disconnect();
      canvas.removeEventListener('webglcontextrestored', restored);
      cancelAnimationFrame(waiting);
      muscles.remove();
      skins.remove();
      for (const { geometry } of [...meshes.values(), ground]) geometry.dispose();
      for (const material of [plain, ground.material]) material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
