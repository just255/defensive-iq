// v56's fire on a flying lit ball (bb-1714): 22 soft glows summed with 'lighter' on a layer of their own, laid over the field
// as v56's overlay was, with the front quarter of the ball's disc wiped clear so the plain ball shows there.
const derbyTail = (() => {
  const TRAIL = 22, STEP_S = .022, STRENGTH = .62;
  const FRONT = .5, SOFT = .2;   // the clear front starts half a radius ahead of the ball's center, faded over SOFT radii either side
  const EDGE_PX = 1;             // past the ball's drawn edge, so its rim is wiped with it
  const LEAD_S = .001;           // how far along its velocity the ball is carried to find its way on screen, s
  const layer = document.createElement('canvas'), paint = layer.getContext('2d');

  // One soft glow, v56's: yellow-white at its center, orange at .4, dark red and clear at its edge.
  function glow(context, x, y, r, a) {
    const fill = context.createRadialGradient(x, y, 0, x, y, r);
    fill.addColorStop(0, `rgba(255,226,140,${a})`);
    fill.addColorStop(.4, `rgba(255,132,40,${a * .8})`);
    fill.addColorStop(1, 'rgba(190,30,10,0)');
    context.fillStyle = fill;
    context.beginPath(); context.arc(x, y, r, 0, 2 * PI); context.fill();
  }
  // Wipe the leading part of the ball's disc, along its way on screen, off the layer, fading in across the line FRONT radii ahead.
  function clearFront(ball, velocity) {
    const at = screen(ball), lead = screen(ball.clone().addScaledVector(v(velocity.x, velocity.y, velocity.z), LEAD_S));
    const dx = lead.x - at.x, dy = lead.y - at.y, run = Math.hypot(dx, dy);
    if (!run) return;   // flying straight along the line of sight: no edge of the disc leads on screen
    const r = screenRadius(ball, BALL_R), ux = dx / run * r, uy = dy / run * r, from = FRONT - SOFT, to = FRONT + SOFT;
    const wipe = paint.createLinearGradient(at.x + ux * from, at.y + uy * from, at.x + ux * to, at.y + uy * to);
    wipe.addColorStop(0, 'rgba(0,0,0,0)');
    wipe.addColorStop(1, 'rgba(0,0,0,1)');
    paint.globalCompositeOperation = 'destination-out';
    paint.fillStyle = wipe;
    paint.beginPath(); paint.arc(at.x, at.y, r + EDGE_PX, 0, 2 * PI); paint.fill();
  }
  // Onto `context`: the same 22 ages at a given flight time. The newest glow is at the ball and the older ones rise and shrink.
  function draw(context, path, start, clock, hit, ball, velocity) {
    const { width, height } = context.canvas;
    if (layer.width !== width || layer.height !== height) Object.assign(layer, { width, height });
    paint.setTransform(context.getTransform());
    paint.clearRect(0, 0, viewWidth, viewHeight);
    paint.globalCompositeOperation = 'lighter';
    const elapsed = clock - start, oldest = Math.min(TRAIL - 1, Math.floor(elapsed / STEP_S)), ms = elapsed * 1000;
    let count = 0;
    for (let k = oldest; k >= 0; k--) {
      const at = k === 0 ? ball : path(Math.max(start, clock - k * STEP_S));
      if (!ahead(at)) continue;
      // The glow on the ball holds its size (bb-1713); only the older glows behind it flicker.
      const i = oldest - k, age = k / TRAIL, flicker = k === 0 ? 1 : 1 + .22 * sin(ms / 31 + i * 2.1);
      const r = Math.min(60, Math.max(hit ? 17 : 7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;
      const p = screen(at);
      glow(paint, p.x + age * 3 * sin(ms / 47 + i), p.y - age * r * .9, r, (1 - age) * STRENGTH);
      count++;
    }
    if (!count) return;
    if (ahead(ball)) clearFront(ball, velocity);
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-over';
    context.drawImage(layer, 0, 0);
    context.restore();
  }
  return { glow, draw };
})();
