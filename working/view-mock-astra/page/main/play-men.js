// ---- The small men ----
// The man of the sides card, and the colors of the small men: a cap, a shirt in the team's color, light trousers. The men of the plays themselves
// are play-figure.js's.
const playMen = (() => {
  // By side, as GameRules.AWAY and HOME. `trim`: the edge of the shirt. `ink`: the letters on a label in the shirt's color.
  const KITS = [{ shirt: '#fff2d5', cap: '#2b9488', sock: '#0c4547', trousers: '#d3cab4', trim: '#2b9488', ink: '#0b3b40' },
    { shirt: '#b2384a', cap: '#1b3358', sock: '#1b3358', trousers: '#f1ebdd', trim: '#fff2d5', ink: '#fff8ea' }];
  const INK = '#0a1620', TROUSERS = '#f3e7cb', SHOE = '#101d27', SKIN = '#e59a65', BAT = '#d99a52', GLOVE = '#a05428';
  const HIP = .43, NECK = .74;   // every length here is a share of the man's height

  // His limbs as thick lines, in the order they are drawn: [{ color, width, points }], from his feet, x to the right and y up.
  function limbsOf({ team, pose, glove }) {
    const kit = KITS[team], limbs = [];
    const limb = (color, width, ...points) => limbs.push({ color, width, points });
    const leg = (out) => {
      const knee = [out * .5, .23], foot = [out, .035], ankle = [foot[0], foot[1] + .1];
      limb(TROUSERS, .135, [out * .4, HIP], knee, ankle);
      limb(kit.sock, .115, [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2], [foot[0], foot[1] + .05]);
      limb(SHOE, .1, [foot[0] - .01, foot[1]], [foot[0] + .07, foot[1]]);
    };
    const arm = (shoulder, elbow, hand) => {
      limb(kit.shirt, .11, shoulder, elbow);
      limb(SKIN, .085, elbow, hand);
    };
    for (const out of pose === 'ready' ? [-.17, .17] : [-.12, .12]) leg(out);
    limb(kit.shirt, .3, [0, HIP + .08], [0, NECK - .1]);
    if (pose === 'bat') {
      const angle = 2, hands = [.13, .66];
      arm([-.1, NECK - .06], [.02, .6], hands);
      arm([.12, NECK - .06], [.2, .58], hands);
      limb(BAT, .055, hands, [hands[0] + cos(angle) * .46, hands[1] + sin(angle) * .46]);
    } else {
      for (const out of [-1, 1]) arm([out * .14, NECK - .05], [out * .22, .56], [out * .13, .43]);
      if (glove) limb(GLOVE, .15, [.13, .42], [.14, .4]);
    }
    return limbs;
  }

  // Draws a man of `team` on `g`, his feet at (x, y), `size` tall. `pose`: "bat" or "ready" (a fielder).
  function draw(g, x, y, size, { team, pose, glove = false }) {
    const limbs = limbsOf({ team, pose, glove }), head = [x, y - .86 * size], r = .115 * size;
    const edge = Math.max(1.6, .07 * size), brim = r * 1.75;
    const line = ({ points, width }, color, more) => shape(g, points.map(([px, py]) => [x + px * size, y - py * size]), null, color, width * size + more);
    g.save();
    g.lineCap = g.lineJoin = 'round';
    // His outline first, whole, then his colors over it.
    for (const limb of limbs) line(limb, INK, edge);
    ellipse(g, ...head, r + edge / 2, r + edge / 2, INK);
    for (const limb of limbs) line(limb, limb.color, 0);
    ellipse(g, ...head, r, r, SKIN);
    g.fillStyle = KITS[team].cap;
    g.beginPath();
    g.arc(head[0], head[1] - r * .1, r * 1.08, PI, 0);
    g.fill();
    g.fillRect(head[0], head[1] - r * .28, brim, r * .36);
    g.restore();
  }

  return { draw, KITS, INK, SKIN, SHOE, BAT, GLOVE };
})();
