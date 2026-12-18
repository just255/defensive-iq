// ---- The ring around a press in Hold and release (bb-1682) ----
// It fills from the bottom as the press loads, and fades in its last look once he lets go. What the press is worth is
// Hold's, the press itself is taps.js's `hold`, and the size is the player's own.
const ringSize = RingSize.open(deviceStore, query.get('ring'));
// The sizes of the picked picture (look 3 of 2026-12-17-power-meter), CSS px. `ballGap` is left clear round the ball, which
// counts as `leastBall` px in radius when it is smaller.
const RING = { radius: 75, edge: 3, fadeMs: 150, ballGap: 4, leastBall: 6, dark: '#0b141e', track: '#f5f5eb',
  rays: { count: 12, from: 10, to: 18, width: 4, color: '#ffc56e' } };
// A level's arc: its color, width, and glow (how far it reaches from the arc's middle, px, and how strong it is). Full power
// also has a hot middle and the rays.
const RING_LOOKS = {
  contact: { color: '#a7c8f8', width: 4.5, glow: { reach: 9, alpha: .55 } },
  normal: { color: '#ffc56e', width: 6.5, glow: { reach: 10, alpha: .55 } },
  power: { color: '#e2572b', width: 10, glow: { reach: 28, alpha: .95 }, core: '#fff3d8', rays: true }
};
// Strokes the part `fill` (0 to 1) of the ring, spread evenly from its bottom.
function ringArc(fill, color, width, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, RING.radius, PI * (.5 - fill), PI * (.5 + fill));
  ctx.stroke();
  ctx.restore();
}
// A soft light along the arc, strongest at its middle.
function ringGlow(fill, color, { reach, alpha }) {
  const light = ctx.createRadialGradient(0, 0, RING.radius - reach, 0, 0, RING.radius + reach);
  for (const [at, strength] of [[0, '00'], [.25, '4d'], [.5, 'ff'], [.75, '4d'], [1, '00']]) light.addColorStop(at, color + strength);
  ringArc(fill, light, 2 * reach, alpha);
}
function ringRays({ count, from, to, width, color }) {
  for (const [stroke, wide] of [[RING.dark, width + RING.edge], [color, width]]) for (let i = 0; i < count; i++) {
    const x = cos(2 * PI * i / count), y = sin(2 * PI * i / count);
    shape(ctx, [from, to].map(out => [x * (RING.radius + out), y * (RING.radius + out)]), null, stroke, wide);
  }
}
// Keeps what is drawn next off the ball, with a gap round it.
function clearOfBall() {
  if (!baseball.visible || !ahead(baseball.position)) return;
  const { x, y } = screen(baseball.position), r = Math.max(screenRadius(baseball.position, BALL_R), RING.leastBall) + RING.ballGap;
  ctx.beginPath();
  ctx.rect(0, 0, viewWidth, viewHeight);
  ctx.ellipse(x, y, r, r, 0, 0, 2 * PI);
  ctx.clip('evenodd');
}
// The press's ring at the frame on the screen. A press still held when no swing can count any more is over then.
function drawHoldRing({ pitch }) {
  if (!hold || hold.pitch !== pitch) return;
  const over = Math.min(hold.until ?? Infinity, lastSwingAt(pitch)), now = pitch.frameAt, faded = Math.max(0, now - over) / RING.fadeMs;
  if (faded >= 1 || faded > 0 && menuMotion.matches) return;
  const ms = Math.min(now, over) - hold.from;
  drawPowerRing(hold.x, hold.y, Hold.fill(ms), RING_LOOKS[Hold.level(ms)], 1 - faded);
}
function drawPowerRing(x, y, fill, look, alpha) {
  ctx.save();
  clearOfBall();
  ctx.translate(x, y);
  ctx.scale(ringSize.size, ringSize.size);
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ringArc(1, RING.dark, 4, .55);
  ringArc(1, RING.track, 1.5, .75);
  if (fill > 0) {
    ringGlow(fill, look.color, look.glow);
    ringArc(fill, RING.dark, look.width + RING.edge, .9);
    ringArc(fill, look.color, look.width);
    if (look.core) ringArc(fill, look.core, look.width / 2);
    if (look.rays) ringRays(RING.rays);
  }
  ctx.restore();
}
