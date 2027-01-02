// ---- The marks of the plays from above ----
// Everything on the picture but the park and the men themselves: the bags, the ball, its shadow and its ways, the runners' tails, the rings, the
// labels, the OUT and +N tags and the burst of a homer. It decides nothing: the men are Tell's after PlayPlaces.put, the names PlayLabels'. `lens`:
// PlayPlaces.lensOf's.
//
// playMarks.measure(g): (text, px) => a label's width, for PlayLabels. bags(g, lens, bases). flights(told, lens): the ball's flights with where
//   the ball is on each, at(t) => { x, y, ground, h }. ways(g, flights, t, dur, still). tail(g, man, lens). rings(g, man).
//   air(told, flights, lens): the ball in the air, or null; shadow(g, air); ball(g, air, t). held(g, man): the ball in his hand or glove.
//   labels(g, men, names, t, you, width, height): `you`, a runner who gets no name. burst(g, at, age). tags(g, scene, width, height). you(g, man, width, height).
const playMarks = (() => {
  const { HOME } = GameRules, { EMPTY } = TL.Regulation, { BASES } = PlayTimeline, { gap } = Motion, { ease } = Acts;
  const { KITS, INK } = playMen, { AMBER } = playFigure, { max, min, hypot } = Math;
  const MINT = getComputedStyle(document.documentElement).getPropertyValue('--mint').trim();
  const CORAL = '#ff8f7d', CREAM = '#fff6dc', WHITE = '#ffffff';
  const inTrot = () => document.body?.dataset.trot !== undefined;
  const BURST_MS = 900;
  const OUT_HALF = 27;   // px: half the width of an OUT sign at its widest, as it pops in
  const CONTACT_SHADOW = [[1.5, '#06140c1e'], [1.22, '#06140c3c']];   // how much wider than a bag, how dark: the wider and lighter one makes its edge soft
  const BAG_EDGE = .6;   // px: the ink round a bag's sides and an occupied base's square, thin enough that the smallest bag stays white

  const font = (px) => `850 ${px}px system-ui, "Segoe UI", sans-serif`;
  const measure = (g) => (text, px) => {
    g.font = font(px);
    return g.measureText(text).width;
  };
  function line(g, pts, color, width, dash) {
    g.save();
    g.lineCap = dash ? 'butt' : 'round';
    g.lineJoin = 'round';
    if (dash) g.setLineDash(dash);
    shape(g, pts, null, color, width);
    g.restore();
  }

  // A bag lies on the grass: its corners are field points, so it is as large as the ground there and turns with the view. Under it its soft shadow
  // where it touches, then its low sides and its top. A base with a man on it has its amber glow and square on the ground under that.
  function bags(g, lens, bases) {
    const { BAG, bagCorners } = PlayLabels;
    BASES.slice(1, 4).forEach((p, i) => {
      const square = (grow, h = 0) => bagCorners(p, grow).map((corner) => { const { x, y } = lens.place(corner, h); return [x, y]; });
      if (bases[i] !== EMPTY) {
        const { x, y } = lens.place(p), rx = lens.meter(p) * BAG.side * 2.2;
        ellipse(g, x, y, rx, rx * lens.flat(p), `${AMBER}3c`);
        shape(g, square(1.75), AMBER, INK, BAG_EDGE);
      }
      for (const [grow, shade] of CONTACT_SHADOW) shape(g, square(grow), shade);
      const [left, , right, near] = square(1), top = square(1, BAG.high), [topLeft, , topRight, topNear] = top;
      shape(g, [topLeft, left, near, right, topRight, topNear], '#b6a98d', INK, BAG_EDGE);
      shape(g, top, '#fffaf0');
    });
  }

  // ---- The ball ----
  // From the hand as it lets go to the glove as it closes, wherever the two men are by now.
  function flightOf(told, leg, lens) {
    const off = (id, p, h, t, what) => {
      const now = told.list.find((man) => man.id === id);
      if (!now) return [0, 0];
      const near = lens.place(now.p), foot = lens.place(p), k = ease(1 - gap(now.p, p) / 4), then = { ...Tell.poseOf(told, now, t), at: { x: foot.x + (now.at.x - near.x) * k, y: foot.y + (now.at.y - near.y) * k } };
      const a = playFigure.hand(then, what), b = lens.place(p, h);
      return [a.x - b.x, a.y - b.y];
    };
    const a = off(leg.sender, leg.from, leg.h0, leg.t0, 'throw'), b = off(leg.taker, leg.to, leg.h1, leg.t1, 'take');
    return (t) => {
      const now = PlayMoment.ballAt([leg], t), u = min(1, max(0, (t - leg.t0) / (leg.t1 - leg.t0))), at = lens.place(now.p, now.h), ground = lens.place(now.p), aside = a[0] * (1 - u) + b[0] * u;
      return { x: at.x + aside, y: at.y + a[1] * (1 - u) + b[1] * u, ground: { x: ground.x + aside, y: ground.y }, h: now.h };
    };
  }
  const flights = (told, lens) => told.legs.map((leg) => ({ leg, at: flightOf(told, leg, lens) }));

  function way(g, { leg, at }, t, old) {
    const until = min(t, leg.t1), STEPS = 36, live = t < leg.t1, span = (a, b) => Array.from({ length: STEPS + 1 }, (_, i) => at(a + (b - a) * i / STEPS));
    const done = span(leg.t0, until), pts = done.map(({ x, y, ground }) => leg.kind === 'ground' ? [ground.x, ground.y] : [x, y]);
    g.save();
    if (old) {
      g.globalAlpha = .5;
      line(g, pts, `${INK}80`, 3);
      line(g, pts, CREAM, 1.4);
    } else {
      if (leg.kind === 'fly') line(g, done.map(({ ground }) => [ground.x, ground.y]), '#03101470', 4);
      if (live && leg.kind === 'throw') {
        const rest = span(until, leg.t1).map(({ x, y }) => [x, y]);
        line(g, rest, `${INK}a0`, 4.2, [5, 4]);
        line(g, rest, WHITE, 2, [5, 4]);
      }
      line(g, pts, `${INK}c8`, 6.6);
      line(g, pts, WHITE, 3.8);
    }
    g.restore();
  }
  // The ways of the hit and the throws. The newest is bright; near the play's end it alone is left. A pitch, a carried ball and a ball that lies
  // on the grass have none. `still`: every way in full.
  function ways(g, all, t, dur, still) {
    const begun = all.filter(({ leg }) => (still || leg.t0 <= t) && !['carry', 'pitch', 'rest'].includes(leg.kind)), newest = begun.at(-1);
    for (const flight of begun) {
      if (still) way(g, flight, Infinity, false);
      else if (t < dur - 500 || flight === newest) way(g, flight, t, flight !== newest || t > flight.leg.t1 + 700);
    }
  }

  // Cache two transparent layers so the stitches can turn without moving the highlight.
  let smallBall;
  function makeSmallBall() {
    const { colors } = BallSeam, { base, patches, runs, legs, style, rimRadius, rimOpacity } = BallSeam.drawing(true);
    const layer = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const g = canvas.getContext('2d');
      g.setTransform(32, 0, 0, -32, 32, 32);
      g.beginPath();
      g.arc(0, 0, 1, 0, 2 * PI);
      g.clip();
      return { canvas, g };
    };
    const skin = layer(), thread = layer();
    skin.g.fillStyle = base;
    skin.g.fillRect(-1, -1, 2, 2);
    for (const { points, color } of patches) shape(skin.g, points, color);
    thread.g.lineJoin = thread.g.lineCap = 'round';
    for (const run of runs) shape(thread.g, run, null, colors.seam, style.line);
    for (const leg of legs) shape(thread.g, leg, null, colors.thread, style.thick);
    thread.g.globalAlpha = rimOpacity;
    ellipse(thread.g, 0, 0, rimRadius, rimRadius, null, colors.rim, style.rim);
    return { skin: skin.canvas, thread: thread.canvas };
  }

  function seams(g, x, y, r, turn) {
    smallBall ??= makeSmallBall();
    ellipse(g, x, y, r + 1.2, r + 1.2, INK);
    g.drawImage(smallBall.skin, x - r, y - r, 2 * r, 2 * r);
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.drawImage(smallBall.thread, -r, -r, 2 * r, 2 * r);
    g.restore();
  }
  function air(told, all, lens) {
    if (!told.flying) return null;
    const at = all[told.play.ball.indexOf(told.live)].at(told.t);
    const { kind, to } = told.live;
    let landing;
    if (kind === 'fly' && told.play.entry.play.kind !== 'homer') {
      const rx = lens.meter(to) * landingRadius(at.h);
      landing = { ...lens.place(to), rx, ry: rx * lens.flat(to) };
    }
    return { ...at, landing, r: 4.2 * (lens.meter(BASES[0]) / 9) ** .2 + min(1.6, at.h * .05) };
  }
  function shadow(g, { landing, ground, r }) {
    if (landing) ellipse(g, landing.x, landing.y, landing.rx, landing.ry, null, WHITE);
    ellipse(g, ground.x, ground.y, r * 1.05, r * .65, '#02090cb0');
  }
  function ball(g, { x, y, r }, t) {
    ellipse(g, x, y, r + 4, r + 4, '#fff3d14a');
    seams(g, x, y, r, t / 60);
  }
  function held(g, man) {
    const { x, y } = playFigure.held(man);
    g.save();
    g.globalAlpha = man.alpha;
    seams(g, x, y, max(3.4, man.size * .082), .4);
    g.restore();
  }

  // ---- About the men ----
  // Where a runner has just come from: gold, thin and gone after some meters.
  function tail(g, man, lens) {
    if (man.out || man.pose !== 'run' || man.speed < 3) return;
    const LONG = 420, PARTS = 10, pts = Array.from({ length: PARTS + 1 }, (_, i) => { const { x, y } = lens.place(PlayMoment.manAt(man.path, man.now - LONG * i / PARTS).p); return [x, y]; }), [a, b] = [pts[0], pts.at(-1)];
    if (hypot(a[0] - b[0], a[1] - b[1]) < 3) return;
    const fade = g.createLinearGradient(...a, ...b);
    fade.addColorStop(0, AMBER);
    fade.addColorStop(1, `${AMBER}00`);
    g.save();
    g.globalAlpha = man.alpha * min(1, (man.speed - 3) / 2);
    line(g, pts, fade, 4);
    g.restore();
  }

  // Round who has the ball.
  function rings(g, man) {
    if (!man.ball) return;
    const { x, y, rx, ry, line: edge } = PlayLabels.ringOf(man), ring = (color, width) => ellipse(g, x, y, rx, ry, null, color, width);
    g.save();
    g.globalAlpha = man.alpha;
    ring(INK, edge);
    ring(WHITE, 2.2);
    g.restore();
  }

  function label(g, { x, y, w, h }, { text, px }, { team, alpha }) {
    const { shirt, ink } = KITS[team];
    g.save();
    g.globalAlpha = alpha;
    g.beginPath();
    g.roundRect(x, y, w, h, 3);
    g.strokeStyle = INK;
    g.lineWidth = 2.4;
    g.stroke();
    g.fillStyle = shirt;
    g.fill();
    g.font = font(px);
    g.fillStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    g.fillText(text, x + w / 2, y + h / 2 + px * .36);
    g.restore();
  }
  // The runners' and the batter's labels, then the label of the fielder who has the ball, so that it is on top. A label stays whole in
  // the picture of `width` by `height`.
  function labels(g, men, names, t, you, width, height) {
    if (inTrot()) return;
    const holder = names.holder(t), put = (box, name, man) => label(g, PlayLabels.inside(box, width, height, names.corners), name, man);
    for (const man of men) {
      const side = man.runs && man !== you ? names.side(man.slot, t) : null;
      if (side) put(PlayLabels.beside(man, names.runners[man.slot].width, side), names.runners[man.slot], man);
    }
    const named = men.find((man) => !man.runs && man.who === holder);
    if (named) put(PlayLabels.under(named, names.fielders[holder].width), names.fielders[holder], named);
  }

  // ---- Signs ----
  // Sparks where a homer came down, `age` ms ago.
  function burst(g, { x, y }, age) {
    const u = age / BURST_MS, SPARKS = 18, WIDE = 3.4;
    if (u > 1) return;
    g.save();
    g.globalAlpha = 1 - u;
    for (let i = 0; i < SPARKS; i++) {
      const angle = i / SPARKS * 2 * PI + (i % 3) * .2, off = (14 + (i % 4) * 9) * (1 - (1 - u) ** 3);
      g.fillStyle = i % 2 ? '#fff3d1' : AMBER;
      g.fillRect(x + cos(angle) * off - WIDE / 2, y + sin(angle) * off * .8 + 14 * u * u - WIDE / 2, WIDE, WIDE);
    }
    g.restore();
  }

  // A small sign with its foot at (x, y), kept in the picture of `width` by `height`. It pops in during its first ms, by its `age`.
  function drawTag(g, text, { x, y }, color, width, height, age = Infinity) {
    const size = 15 * (age < 160 ? .6 + .55 * ease(age / 160) : 1.15 - .15 * ease((age - 160) / 140)), CUT = 4;
    g.save();
    g.font = font(size);
    const w = g.measureText(text).width + size * 1.1, h = size * 1.55, left = clamp(x - w / 2, 5, width - w - 5), top = clamp(y - h, 6, height - h - 6), right = left + w, foot = top + h;
    const corners = [[left + CUT, top], [right - CUT, top], [right, top + CUT], [right, foot - CUT], [right - CUT, foot], [left + CUT, foot], [left, foot - CUT], [left, top + CUT], [left + CUT, top]];
    shape(g, corners, '#0b1823f2', color, 1.6);
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, left + w / 2, top + h / 2 + .5);
    g.restore();
  }

  // The OUT and +N tags of a play at `t`: an out is good when the rival makes it, a run when his team does. An OUT stands under its man and goes
  // with him; on a fly, or when he is out of the picture, it stands beside who took the ball. `still`: an out whose man has left stands where it
  // was made. A homer has no +N: its runs are given while the men still trot, and the sign says them.
  function tags(g, { told, lens, play, t, batting, still, names, result }, width, height) {
    if (inTrot()) return;
    const his = batting === HOME, COLORS = { out: his ? CORAL : MINT, run: his ? MINT : CREAM };
    const all = PlayMoment.tagsAt(play, t), homer = all.some(({ what }) => what === 'gone');
    for (const tag of all) {
      if (result && tag.what === 'out' || tag.what === 'gone' || homer && tag.what === 'run') continue;
      const age = t - tag.t, show = (at) => drawTag(g, tag.text, at, COLORS[tag.what], width, height, still ? undefined : age);
      if (tag.what === 'run') {
        const { x, y } = lens.place(BASES[0]);
        show({ x: x - 42, y: y + 10 });
        continue;
      }
      const dead = told.list.find((man) => man.runs && man.out && Math.abs(man.outAge - age) < 1);
      if (!dead) {
        if (still) {
          const { x, y } = lens.place(tag.p);
          show({ x, y: y + 25 });
        }
        continue;
      }
      const seen = dead.at.x > 8 && dead.at.x < width - 8 && dead.at.y > 8 && dead.at.y < height - 50, taken = told.legs.find((leg) => leg.taker && leg.kind !== 'carry' && Math.abs(leg.t1 - tag.t) < 1);
      const by = (!seen || taken?.kind === 'fly') && told.list.find((man) => man.id === taken?.taker);
      if (by) show({ x: by.at.x + by.size * .5 + 38, y: by.at.y + 26 });
      else {
        g.save();
        g.globalAlpha = dead.alpha;
        // At first he runs out close by the man with the ball, whose name stands there: the tag keeps to the right of the name. Who has the ball at
        // the out is the play's to say, so the tag stands there from its first frame, before the name does.
        const who = gap(tag.p, BASES[1]) < 1 && Tell.ballWith(play, tag.t).holder, holder = who && told.list.find((man) => !man.runs && man.who === who);
        const name = holder && PlayLabels.under(holder, names.fielders[who].width);
        show({ x: max(dead.at.x, name ? name.x + name.w + OUT_HALF : 0), y: dead.at.y + dead.size * .5 + 25 });
        g.restore();
      }
    }
  }

  const you = (g, man, width, height) => drawTag(g, 'YOU', { x: man.at.x, y: man.at.y - man.size - 6 }, AMBER, width, height);

  return { measure, bags, flights, ways, tail, rings, air, shadow, ball, held, labels, burst, tags, you };
})();
