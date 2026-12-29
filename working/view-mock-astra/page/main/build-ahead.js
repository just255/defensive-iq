// ---- Ready to draw, before it is seen ----
// The first picture with a new material makes the browser build its program and the graphics chip take it in, and the page stands still for both.
// Here that is done ahead, for one mesh after the other and never while `mayNow` says no: the program is built in the background where the
// browser can (three's `compileAsync`), then the mesh is drawn once, tiny, and the game over it in the same task, so nobody sees it.
// One at a time: some drivers build in the way of the page, and one short stop is less than all of them in one piece. No pitch may meet that stop,
// so there the next pitch waits for the program under way (`coming`, asked by startPitch). Whether this browser is one of those, the last long
// program told; before the first, it is taken for one.
// A mesh whose program is there is only taken in: as many as fit in a slice of time, then the game's picture, then the next slice.
// Without KHR_parallel_shader_compile three does not wait for a program, and `build` does: a stop as long as that one program takes.
// It holds for a material without `lights` that is not drawn as an InstancedMesh; three builds any other again for its first real picture.
const buildAhead = (() => {
  // A build this long, ms, tells whether the page stood still for it: for more than this share of it in one piece.
  const TELLING_MS = 100, STOOD_STILL = .2;
  const SLICE_MS = 8;
  // A mesh with more numbers than this, in bytes, is handed over one of its lists at a time.
  const LARGE = 2e6;
  const TINY = 4, dot = new Uint8Array(4), gl = renderer.getContext(), lens = new THREE.PerspectiveCamera(50, 1, .1, 1e5), size = new THREE.Vector4(), middle = new THREE.Vector3();
  let isInTheWay = true, underway = null;
  async function turn(mayNow) {
    do await new Promise(requestAnimationFrame); while (!mayNow());
  }
  // Goes through `steps`, each a small piece of work, as many as fit in a slice of time for each picture.
  async function inSlices(steps, mayNow) {
    for (let isDone = false; !isDone;) {
      await turn(mayNow);
      const from = performance.now();
      while (!isDone && performance.now() - from < SLICE_MS) isDone = steps.next().done;
    }
  }
  async function build(mesh, lost) {
    const from = performance.now();
    let last = from, longest = 0, isDone = false;
    const look = () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
    };
    const watch = () => {
      if (isDone) return;
      // Its answer comes from the browser's graphics side, so it is late when that stands still. Nothing here reads the errors.
      gl.getError();
      look();
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
    try {
      await Promise.race([renderer.compileAsync(mesh, lens), lost]);
      // Ends when the program is really there. Where three has waited for it, that is at once.
      gl.getProgramParameter(renderer.properties.get(mesh.material).currentProgram.program, gl.LINK_STATUS);
    } finally {
      isDone = true;
    }
    look();
    if (last - from >= TELLING_MS) isInTheWay = longest > STOOD_STILL * (last - from);
  }
  // Waits until the chip has done all it was given. A picture that is read in the background meanwhile (day-portrait.js) keeps its place for the answer.
  function untilDrawn() {
    const place = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, place);
  }
  function drawTiny(mesh) {
    const { geometry, material, frustumCulled } = mesh;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    mesh.updateWorldMatrix(true, false);
    middle.copy(geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
    lens.position.copy(middle).z += 2.5 * geometry.boundingSphere.radius;
    lens.lookAt(middle);
    mesh.frustumCulled = false;
    try {
      renderer.render(mesh, lens);
      // The first picture with a program can take the chip long, and a pitch could start meanwhile.
      untilDrawn();
      const isDrawn = renderer.info.render.calls > 0, { diagnostics } = renderer.properties.get(material).currentProgram;
      if (!isDrawn) throw new Error(`nothing was drawn of ${mesh.name || material.name}`);
      // Three keeps `diagnostics` for a mere warning too.
      if (diagnostics?.runnable === false) throw new Error(`the program of ${material.name} cannot be built`);
    } finally {
      mesh.frustumCulled = frustumCulled;
    }
  }
  // For each list of a large mesh a mesh of its own, that has only this list and draws three corners of it: three hands a list over once, whoever
  // draws it first. The mesh itself comes after them.
  function parted(mesh) {
    const { geometry, material, name } = mesh, lists = Object.values(geometry.attributes);
    if (geometry.isInstancedBufferGeometry || lists.reduce((sum, { array }) => sum + array.byteLength, 0) < LARGE) return [mesh];
    return [...lists.map(list => {
      const one = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', list), material);
      one.geometry.setDrawRange(0, 3);
      one.geometry.boundingSphere = geometry.boundingSphere;
      return Object.assign(one, { name: `${name}, a list`, isPart: true });
    }), mesh];
  }
  // Draws tiny from the front of `queue` until the slice is over or a program is missing, then the game over it.
  function takeIn(queue) {
    const from = performance.now();
    renderer.getViewport(size);
    try {
      // On the canvas itself: a target of its own could have another kind of color, and that is another program.
      renderer.setViewport(0, 0, TINY, TINY);
      do {
        const mesh = queue.shift();
        drawTiny(mesh);
        // With the list still in it, three would take that back from the chip too.
        if (mesh.isPart) mesh.geometry.deleteAttribute('position').dispose();
      } while (queue.length && isBuilt(queue[0].material) && performance.now() - from < SLICE_MS);
    } finally {
      renderer.setViewport(size);
      drawNow();
    }
  }
  const isBuilt = material => !!renderer.properties.get(material).currentProgram;
  // The pictures a material needs and the chip has not, each in a turn of its own: a large one takes as long as many meshes.
  async function takeInPictures({ uniforms = {} }, mayNow) {
    for (const { value } of Object.values(uniforms)) {
      if (!value?.isTexture || !value.version || renderer.properties.get(value).__version === value.version) continue;
      await turn(mayNow);
      renderer.initTexture(value);
      untilDrawn();
    }
  }
  async function run(meshes, mayNow) {
    const listening = new AbortController();
    // Three's promise never ends once the graphics memory is gone.
    const lost = new Promise((_, fail) => canvas.addEventListener('webglcontextlost', () => fail(new Error('the graphics memory was lost')), { signal: listening.signal }));
    lost.catch(() => {});
    try {
      for (const queue = meshes.flatMap(parted); queue.length;) {
        const [mesh] = queue;
        if (!isBuilt(mesh.material)) {
          await takeInPictures(mesh.material, mayNow);
          await turn(mayNow);
          const work = build(mesh, lost), ended = () => { underway = null; };
          underway = work.then(ended, ended);
          await work;
        }
        await turn(mayNow);
        takeIn(queue);
      }
    } finally {
      listening.abort();
    }
  }
  return {
    run, turn, inSlices,
    // Null when a pitch can be thrown now. Else a promise that ends when the program under way is built or has failed.
    coming: () => isInTheWay ? underway : null
  };
})();

