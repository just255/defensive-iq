// Keep one card from the dressed batter. Switching days only moves the canvas.
const dayPortrait = (() => {
  const width = 640, height = 1280;
  let card;
  // Give the menu a paint between jobs even where idle callbacks are unavailable.
  const idle = () => new Promise(resolve => {
    if (window.requestIdleCallback) window.requestIdleCallback(resolve, { timeout: 250 });
    else requestAnimationFrame(() => setTimeout(resolve, 0));
  });

  function portraitLens() {
    const focus = hitter.drawn.group.getObjectByName('head').getWorldPosition(v());
    focus.y -= .21;
    // Keep the helmet and hands in the same place. Taller frames show more below the belt.
    const half = .34, top = .51;
    const lens = new THREE.OrthographicCamera(-half, half, top, top - 2 * half * height / width, .1, 5);
    lens.position.copy(focus).add(v(1.65, .12, -2.25));
    lens.lookAt(focus);
    return lens;
  }

  // Restore the shared scene and target before yielding to the menu, even while the GPU is busy.
  function renderPortrait(target) {
    const { body } = hitter, lens = portraitLens();
    const previous = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    const visible = body.visible, background = scene.background;
    const park = scene.children.filter(child => child.visible && !child.isLight && child !== body);
    try {
      for (const child of park) child.visible = false;
      body.visible = true;
      scene.background = null;
      renderer.setClearAlpha(0);
      renderer.setRenderTarget(target);
      renderer.render(scene, lens);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setClearAlpha(alpha);
      scene.background = background;
      body.visible = visible;
      for (const child of park) child.visible = true;
    }
  }

  async function photograph(image) {
    // The figure already paints one map per turn. Never drain that queue on a menu press.
    do {
      await idle();
      if (image !== card || !menu.open) return;
    } while (!hitter.drawn.painted);
    for (const map of figureTextures(hitter.drawn.group)) {
      renderer.initTexture(map);
      await idle();
      if (image !== card || !menu.open) return;
    }
    const target = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace, samples: 4 });
    try {
      renderPortrait(target);
      const pixels = await renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height, new Uint8Array(width * height * 4));
      if (image !== card) return;
      // WebGL starts at the bottom. Flip in CSS so the pixels need no second copy.
      image.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height), 0, 0);
      image.hidden = false;
    } finally {
      target.dispose();
    }
  }

  function reset() {
    card?.remove();
    card = null;
  }

  function prepare() {
    if (card) return card;
    const image = card = keptCanvas(width, height);
    image.hidden = true;
    photograph(image).then(() => {
      // Leaving during preparation cancels this attempt. Try again on the next menu visit.
      if (image === card && image.hidden) reset();
    }, error => {
      // Keep the plain card until reset without holding pixels or retrying on every move.
      image.width = image.height = 0;
      console.error('Day portrait failed', error);
    });
    return image;
  }
  return {
    reset,
    mount(root) { root.querySelector('.shot').append(prepare()); }
  };
})();
