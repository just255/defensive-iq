// The painted canvases of the player's gear, each as a material. A canvas is painted again only when a choice it was painted with has
// changed, one at a time, after the picture that shows the tap, and never while a slider moves.
import { CanvasTexture, DoubleSide, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { padsBegin } from './gear/knuckle-pads.mjs';
import { MAPS } from './gear/maps.mjs';
import { paint } from './gear/paint.mjs';
import { midsoleEdges } from './gear/shoe-edges.mjs';
import { unchanged, watched } from './watched.mjs';

const SETTLED = 200;   // milliseconds without a new body

// What the models themselves give for the paint maps: where the midsole's edges run on these shoes, and where
// the knuckle pads begin on these batting gloves.
export function zonesOf(pieces) {
  const [rear, toe] = pieces.filter(({ slot }) => slot === 'shoes').map(({ surfaces }) => surfaces);
  return { shoe: midsoleEdges(rear, toe), batting_back: padsBegin(pieces) };
}

// `width` is how wide a canvas is, as a share of its map's full width; makeCanvas(width, height) gives an empty one. painted() hears of
// every canvas that is done.
export function makeSkins({ width, makeCanvas, painted }) {
  if (!(width > 0 && width <= 1)) throw new Error(`The width of the paint is a share of the full width, more than 0 and at most 1, not ${width}`);
  const skins = new Map(), woods = new Map();   // name -> { map, mirror, material, reads, edges }; the woods painted so far
  let player, waiting = [], edges = {}, timer;
  const stale = ({ reads, edges: old, map }) => !reads || !unchanged(reads, player) || old !== JSON.stringify(edges[map]);

  function paintOne(skin) {
    const { map, mirror } = skin, reads = new Map();
    const texture = new CanvasTexture(paint(map, watched(player, reads), makeCanvas, { mirror, width: Math.round(MAPS[map].canvas[0] * width), zones: edges[map], woods }));
    Object.assign(texture, { colorSpace: SRGBColorSpace, anisotropy: 4 });
    skin.material ??= new MeshLambertMaterial({ side: DoubleSide });
    skin.material.map?.dispose();
    skin.material.map = texture;
    Object.assign(skin, { reads, edges: JSON.stringify(edges[map]) });
    painted();
  }
  // One canvas a turn. The next turn is set first, so a canvas that throws does not keep the others from being painted.
  const paintIn = wait => { timer = waiting.length ? setTimeout(() => { const skin = waiting.shift(); paintIn(0); paintOne(skin); }, wait) : undefined; };

  return {
    // What the player shows now: `names` are the skins on his meshes, `zones` what the models give for a map. It is painted from the next turn on.
    show(next, names, zones) {
      const chose = !player || [...skins.values()].some(({ reads }) => reads && !unchanged(reads, next));
      player = next;
      edges = zones;
      for (const name of names) if (!skins.has(name)) { const [map, mirrored] = name.split(' '); skins.set(name, { map, mirror: Boolean(mirrored) }); }
      waiting = [...names].map(name => skins.get(name)).filter(stale);
      clearTimeout(timer);
      paintIn(chose || waiting.some(({ reads }) => !reads) ? 0 : SETTLED);
    },
    materialOf: name => skins.get(name)?.material,
    get busy() { return waiting.length > 0; },
    // Paints now all that waits, and says how many canvases that was.
    finish() {
      const count = waiting.length;
      clearTimeout(timer);
      try { while (waiting.length) paintOne(waiting.shift()); } finally { paintIn(0); }   // after one that throws, the rest still gets its turns
      return count;
    },
    // Every canvas is freed, and what waits is not painted any more.
    remove() {
      clearTimeout(timer);
      waiting = [];
      for (const { material } of skins.values()) { material?.map.dispose(); material?.dispose(); }
      skins.clear();
      woods.clear();
    },
  };
}
