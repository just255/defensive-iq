// ---- The park from above ----
// A picture of the park that stands in the scene now, seen from high behind the plate, and where a point of the field lies on it. The game's own
// camera has no part in it. Points are PlayTimeline's, [x, y] in meters. "Picture px" are those of the whole picture this camera could take, WIDTH
// by HEIGHT; only the part a box can show is taken, which may begin below 0 and end past them (Follow.limits). playView draws the plays on it.
const parkFromAbove = (() => {
  const WIDTH = 3000, HEIGHT = 3000;
  const LOOK = [0, 0, -42], FOV = 60;   // where the camera looks and how wide; it stands at PlayPlaces.EYE
  const SHARP = 1.05;   // real px to a picture px of the picture that is taken
  const MOST_PX = 12e6;   // the canvas of the picture holds at most: some phones give a blank one above 16.7 million
  const above = new THREE.PerspectiveCamera(FOV, WIDTH / HEIGHT, 1, 900);
  above.position.set(...PlayPlaces.EYE);
  above.lookAt(...LOOK);
  above.updateMatrixWorld();
  // What a park's drawing is made of, in its order; which of it can hang between this camera and the play; and the glow of the lamps up there.
  const LEVELS = ['field', 'seats', 'concourse', 'club', 'upper', 'roof', 'towers', 'glow'], OVERHEAD = ['upper', 'roof'], GLOW = 'glow';
  // m: a level covers the play when it hides ground this near fair ground. Not looked at farther from the plate than FAR: the fences begin there.
  const NEAR = 5, FAR = 75;
  const picture = document.createElement('canvas');
  let judged = null, cut = [];   // the park that was looked at last, and the names of what is cut away of it
  let part = null;   // the part that was taken, { x, y, width, height } in picture px; null: none

  // Where the field point `p`, `h` m up, lies: [x, y] in picture px.
  function toImage([x, y], h = 0) {
    const at = fromTL({ x, y: h, z: -y }).project(above);
    return [(at.x + 1) / 2 * WIDTH, (1 - at.y) / 2 * HEIGHT];
  }

  // Whether a corner of `level` hides ground of the play.
  function covers(level) {
    const eye = above.position, plate = fromTL({ x: 0, y: 0, z: 0 }), at = new THREE.Vector3();
    let found = false;
    level.updateWorldMatrix(true, true);
    level.traverse(({ isMesh, isInstancedMesh, geometry, matrixWorld }) => {
      if (!isMesh || isInstancedMesh) return;
      const { position } = geometry.attributes;
      for (let i = 0; i < position.count && !found; i++) {
        at.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
        if (at.y >= eye.y) continue;
        // On the line from the eye through the corner, down to the grass: x to the right of the plate, y toward center field.
        const k = eye.y / (eye.y - at.y), x = eye.x + (at.x - eye.x) * k - plate.x, y = plate.z - eye.z - (at.z - eye.z) * k;
        found = Math.hypot(x, y) < FAR && (Math.abs(x) - y) / Math.SQRT2 < NEAR;
      }
    });
    return found;
  }

  // The levels of the park that is on that are cut away. None in today's park: nothing hangs over its field.
  function overhead() {
    const { on, shown } = parkScene, level = name => on.object.children[LEVELS.indexOf(name)];
    if (!on) return [];
    if (shown !== judged) {
      cut = OVERHEAD.filter(name => covers(level(name)));
      if (cut.length) cut.push(GLOW);
      judged = shown;
    }
    return cut.map(level);
  }

  // Runs `work` with the men, the ball, the zone, what hangs over the field and the land of a park that stands in a city out of the scene, for the
  // city is not in this picture either, and puts each back as it was.
  function onEmptyField(work) {
    const things = [zone, baseball, landingRing, delivery.body, hitter.body, ...fielders, ...runners, parkPeople.body, ...overhead()], seen = things.map(({ visible }) => visible);
    const { on } = parkScene;
    // The park takes its land out or back with the light that goes with it; the game's own grass keeps the map it was given, so it is told each time.
    const land = (...isShown) => {
      if (!on) return;
      on.showLand(...isShown);
      fieldLight.use(on.groundLight);
    };
    try {
      for (const thing of things) thing.visible = false;
      batterShadow();
      land(false);
      work();
    } finally {
      things.forEach((thing, i) => { thing.visible = seen[i]; });
      batterShadow();
      land();
    }
  }

  // The size of the canvas that holds `wide` by `tall` picture px: SHARP real px to each, or less when that would be more than MOST_PX.
  function sizeFor(wide, tall) {
    if (Math.ceil(wide * SHARP) * Math.ceil(tall * SHARP) <= MOST_PX) return [Math.ceil(wide * SHARP), Math.ceil(tall * SHARP)];
    const sharp = Math.sqrt(MOST_PX / (wide * tall));
    return [Math.floor(wide * sharp), Math.floor(tall * sharp)];
  }

  // Takes the park for a box of `width` by `height` CSS px, on the game's own canvas, which has its own picture back before the browser shows
  // anything. In as many pieces as that canvas needs for the picture's sharpness. With the graphics memory gone there is nothing to take it from:
  // the last one stays, and webglcontextrestored is when to ask again.
  function take(width, height) {
    if (renderer.getContext().isContextLost()) {
      console.warn('The park from above was not taken: the graphics memory is gone');
      return;
    }
    const { x, y, k } = Follow.limits(toImage, width, height), wide = width / k, tall = height / k;
    part = { x, y, width: wide, height: tall };
    [picture.width, picture.height] = sizeFor(wide, tall);
    const brush = picture.getContext('2d'), across = Math.ceil(picture.width / canvas.width), down = Math.ceil(picture.height / canvas.height);
    // The edges of the pieces are whole px of the picture, so no seam shows.
    const edges = (size, pieces) => Array.from({ length: pieces + 1 }, (_, i) => Math.round(i * size / pieces)), lefts = edges(picture.width, across), tops = edges(picture.height, down);
    brush.imageSmoothingQuality = 'high';
    try {
      onEmptyField(() => {
        for (let column = 0; column < across; column++) for (let row = 0; row < down; row++) {
          const left = lefts[column], top = tops[row], w = lefts[column + 1] - left, h = tops[row + 1] - top;
          above.setViewOffset(WIDTH, HEIGHT, x + left / picture.width * wide, y + top / picture.height * tall, w / picture.width * wide, h / picture.height * tall);
          renderer.render(scene, above);
          brush.drawImage(canvas, left, top, w, h);
        }
      });
    } finally {
      above.clearViewOffset();
      render();
    }
  }

  // Forgets the picture and frees its memory.
  function drop() {
    part = null;
    picture.width = picture.height = 0;
  }

  // Paints the crop { x, y, k } of the picture over the whole box of `g`, `width` by `height` CSS px. Without a picture it stays clear.
  function paintOn(g, { x, y, k }, width, height) {
    g.clearRect(0, 0, width, height);
    if (!part) return;
    const across = picture.width / part.width, down = picture.height / part.height;
    g.imageSmoothingQuality = 'high';
    g.drawImage(picture, (x - part.x) * across, (y - part.y) * down, width / k * across, height / k * down, 0, 0, width, height);
  }

  return { take, drop, paintOn, toImage };
})();
