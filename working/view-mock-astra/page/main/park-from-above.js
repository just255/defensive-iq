// ---- The park from above ----
// A picture of the park that stands in the scene now, seen from high over it, and where a point of the field lies on it. The game's own camera has
// no part in it. Points are PlayTimeline's, [x, y] in meters. "Picture px" are those of the whole picture this camera could take, WIDTH by HEIGHT;
// only the part a box can show is taken. playView draws the plays on it.
const parkFromAbove = (() => {
  const WIDTH = 3000, HEIGHT = 1900;
  // What has to be seen, [left, top, right, bottom] in picture px: the whole field, and the infield alone. ROOM is what stays free round it, CSS px:
  // the words stand at the bottom. FOOT is what a man at the plate has under him before they begin, for the ring he stands in.
  const FRAMES = { far: [745, 300, 2255, 1640], near: [1160, 1010, 1840, 1660] }, ROOM = { top: 6, bottom: 66, side: 4 }, FOOT = 14;
  // The picture is taken in TILES by TILES pieces, each as large as the field's canvas, so the near frame is sharp too.
  const TILES = 2;
  const above = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, 1, 900);
  above.position.set(0, 250, 8);
  above.lookAt(0, 0, -60);
  above.updateMatrixWorld();
  const picture = document.createElement('canvas');
  let part = null;   // the part that was taken, { x, y, width, height } in picture px; null: none

  // The crop that shows frame `which` in a box of `width` by `height` CSS px: { x, y } its corner in picture px, `k` CSS px to a picture px.
  function frameOf(which, width, height) {
    const [left, top, right, bottom] = FRAMES[which], wide = width - 2 * ROOM.side, tall = height - ROOM.top - ROOM.bottom;
    const k = Math.max(Math.min(wide / (right - left), tall / (bottom - top)), width / WIDTH, height / HEIGHT);
    // The frame's near edge stands on the free room; what is left over shows more of the park beyond the wall. In a low box the plate's ring stands
    // on it instead, and the crop ends below HEIGHT, which this camera can show as well.
    const [, plate] = toImage(PlayTimeline.BASES[0]), free = (height - ROOM.bottom) / k;
    return { k, x: clamp((left + right) / 2 - width / 2 / k, 0, WIDTH - width / k), y: Math.max(clamp(bottom - free, 0, HEIGHT - height / k), plate + FOOT / k - free) };
  }

  // Where the field point `p`, `h` m up, lies: [x, y] in picture px.
  function toImage([x, y], h = 0) {
    const at = fromTL({ x, y: h, z: -y }).project(above);
    return [(at.x + 1) / 2 * WIDTH, (1 - at.y) / 2 * HEIGHT];
  }

  // Runs `work` with the men, the ball and the zone out of the scene, and puts each back as it was.
  function onEmptyField(work) {
    const things = [zone, baseball, landingRing, delivery.body, hitter.body, ...fielders, ...runners, parkPeople.body], seen = things.map(({ visible }) => visible);
    try {
      for (const thing of things) thing.visible = false;
      batterShadow();
      work();
    } finally {
      things.forEach((thing, i) => { thing.visible = seen[i]; });
      batterShadow();
    }
  }

  // Takes the park for a box of `width` by `height` CSS px, on the game's own canvas, which has its own picture back before the browser shows
  // anything. With the graphics memory gone there is nothing to take it from: the last one stays, and webglcontextrestored is when to ask again.
  function take(width, height) {
    if (renderer.getContext().isContextLost()) {
      console.warn('The park from above was not taken: the graphics memory is gone');
      return;
    }
    const crops = ['far', 'near'].map((which) => frameOf(which, width, height)), x = Math.min(...crops.map((crop) => crop.x)), y = Math.min(...crops.map((crop) => crop.y));
    part = { x, y, width: Math.max(...crops.map((crop) => crop.x + width / crop.k)) - x, height: Math.max(...crops.map((crop) => crop.y + height / crop.k)) - y };
    picture.width = TILES * canvas.width;
    picture.height = TILES * canvas.height;
    const brush = picture.getContext('2d'), wide = part.width / TILES, tall = part.height / TILES;
    try {
      onEmptyField(() => {
        for (let column = 0; column < TILES; column++) for (let row = 0; row < TILES; row++) {
          above.setViewOffset(WIDTH, HEIGHT, x + column * wide, y + row * tall, wide, tall);
          renderer.render(scene, above);
          brush.drawImage(canvas, column * canvas.width, row * canvas.height);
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

  return { take, drop, paintOn, frameOf, toImage };
})();
