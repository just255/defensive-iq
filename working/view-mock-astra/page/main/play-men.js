// ---- The small men ----
// The people of the plays from above, drawn small: a cap, a shirt in the team's color, light trousers.
const playMen = (() => {
  // By side, as GameRules.AWAY and HOME.
  const KITS = [{ shirt: '#fff2d5', cap: '#2b9488', sock: '#0c4547' }, { shirt: '#b2384a', cap: '#1b3358', sock: '#1b3358' }];
  const INK = '#0a1620', TROUSERS = '#f3e7cb', SHOE = '#101d27', SKIN = '#e59a65', BAT = '#d99a52', GLOVE = '#a05428';
  const HIP = .43, NECK = .74;   // every length here is a share of the man's height

  // His limbs as thick lines, in the order they are drawn: [{ color, width, points }], from his feet, x to the right and y up.
  function limbsOf({ team, pose, side, phase, swing, glove }) {
    const kit = KITS[team], limbs = [], run = pose === 'run', stride = sin(phase * PI), lean = run ? .07 * side : 0;
    const limb = (color, width, ...points) => limbs.push({ color, width, points });
    const leg = (out, reach, lift) => {
      const knee = [out * .5 + reach * .55, .23 + lift * .5], foot = [out + reach, .035 + lift], ankle = [foot[0], foot[1] + .1];
      limb(TROUSERS, .135, [out * .4, HIP], knee, ankle);
      limb(kit.sock, .115, [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2], [foot[0], foot[1] + .05]);
      limb(SHOE, .1, [foot[0] - .01, foot[1]], [foot[0] + .07 * side, foot[1]]);
    };
    const arm = (shoulder, elbow, hand) => {
      limb(kit.shirt, .11, shoulder, elbow);
      limb(SKIN, .085, elbow, hand);
    };
    if (run) {
      leg(-.03, -stride * .2 * side, Math.max(0, stride) * .13);
      leg(.03, stride * .2 * side, Math.max(0, -stride) * .13);
    } else for (const out of pose === 'ready' ? [-.17, .17] : [-.12, .12]) leg(out, 0, 0);
    limb(kit.shirt, .3, [lean * .4, HIP + .08], [lean * .9, NECK - .1]);
    if (run) for (const out of [-1, 1]) {
      const reach = stride * -out;
      arm([lean + out * .13, NECK - .05], [lean + out * .16 + reach * .06, .54], [lean + out * .1 + reach * .17 * side, .52]);
    } else if (pose === 'bat' || pose === 'swing') {
      const turn = pose === 'swing' ? swing : 0, angle = 2 - turn * 2.3, hands = [.13 * side + turn * .1, .66 - turn * .1];
      arm([-.1, NECK - .06], [.02 * side, .6], hands);
      arm([.12, NECK - .06], [.2 * side, .58], hands);
      limb(BAT, .055, hands, [hands[0] + cos(angle) * .46 * side, hands[1] + sin(angle) * .46]);
    } else {
      for (const out of [-1, 1]) arm([out * .14, NECK - .05], [out * .22, .56], [out * .13, .43]);
      if (glove) limb(GLOVE, .15, [.13, .42], [.14, .4]);
    }
    return { limbs, lean };
  }

  // Draws a man of `team` on `g`, his feet at (x, y), `size` tall. `pose`: "run", "ready" (a fielder), "bat", "swing" (`swing` 0 to 1) or "stand".
  // `side`: -1 faces left, 1 right. `phase`: strides so far.
  function draw(g, x, y, size, { team, pose, side = 1, phase = 0, swing = 0, glove = false, alpha = 1 }) {
    const { limbs, lean } = limbsOf({ team, pose, side, phase, swing, glove }), head = [x + lean * 1.5 * size, y - .86 * size], r = .115 * size;
    const edge = Math.max(1.6, .07 * size), brim = r * 1.75;
    const line = ({ points, width }, color, more) => shape(g, points.map(([px, py]) => [x + px * size, y - py * size]), null, color, width * size + more);
    g.save();
    g.globalAlpha = alpha;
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
    g.fillRect(Math.min(head[0], head[0] + side * brim), head[1] - r * .28, brim, r * .36);
    g.restore();
  }

  return { draw, INK };
})();
