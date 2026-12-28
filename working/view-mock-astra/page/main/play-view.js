// ---- A play seen from above ----
// Draws one moment of a play on the park from above: bases, small men, ball and tags. It decides nothing: the play is a PlayTimeline's, read by
// PlayMoment, and the same moment always gives the same picture.
//
// A moment: { play: a timeline, or null between two plays; t: ms from its start; bases, outs: the board's now; batting: the side at bat;
//   from: how far out the picture was as the play began, 0 the infield, 1 the whole field (zoomAt of the moment before);
//   fresh: 0 to 1, how far a new side has come on, 1 when left out; batter: whose turn it is, his slot or EMPTY, with no play on;
//   him: the player himself bats; still: one picture that stands for the whole play, the ball's way in full, nothing on its way in or out }.
const playView = (() => {
  const { AWAY, HOME } = GameRules, { EMPTY } = TL.Regulation, { BASES, BOX } = PlayTimeline, [PLATE] = BASES, { INK } = playMen;
  const screen = $('plays-from-above'), sheet = screen.querySelector('canvas'), g = sheet.getContext('2d');
  const palette = getComputedStyle(document.documentElement), [AMBER, MINT] = ['--amber', '--mint'].map((name) => palette.getPropertyValue(name).trim());
  const CORAL = '#ff8f7d', CREAM = '#fff6dc', SHADE = '#04101a';
  const ZOOM_OUT_MS = 420, ZOOM_BACK_MS = 600, GONE_MS = 220, BURST_MS = 900;   // GONE_MS: a man who is out or home fades
  const RUNNER = 27, FIELDER = 22, RING = .46, FLAT = .62;   // px tall with the whole field in view; his ring as a share of that; a circle on the grass
  const RISE = .5;   // of a ball's height is added on the picture: from so high up it would hardly show
  const GLOW = 3.2;   // px round the ball
  const DENSEST = 3;   // device px to a CSS px, at most
  const ease = (u) => THREE.MathUtils.smoothstep(u, 0, 1);
  let width = 0, height = 0, last = null;

  // How far out the picture is at `t` of `play`, when it was `from` as the play began: out as a ball leaves the infield, in again for the next man.
  const zoomAt = (play, t, from) => Math.max(play?.wide ? ease((t - play.contact) / ZOOM_OUT_MS) : 0, from * (1 - ease(t / ZOOM_BACK_MS)));

  // The part of the park in view at `zoom`, 0 to 1, and what lies where on it: { crop, grown: how much larger than the whole field, place(p, h) }.
  function lensAt(zoom) {
    const [near, far] = ['near', 'far'].map((which) => parkFromAbove.frameOf(which, width, height)), k = mix(near.k, far.k, zoom);
    // The bottom's middle goes straight from one to the other, so the picture does not swing.
    const crop = { k, x: mix(near.x + width / 2 / near.k, far.x + width / 2 / far.k, zoom) - width / 2 / k, y: mix(near.y + height / near.k, far.y + height / far.k, zoom) - height / k };
    const flat = (p, h) => parkFromAbove.toImage(p, h).map((at, i) => (at - [crop.x, crop.y][i]) * k);
    const perMeter = flat([1, 30])[0] - flat([0, 30])[0];
    const place = (p, h = 0) => { const [x, y] = flat(p, h); return { x, y: y - Math.max(0, h - 1.5) * perMeter * RISE }; };
    return { crop, grown: k / far.k, place };
  }

  // The ball of PlayMoment.ballAt on the picture, larger the higher it is. Its glow never leaves the top edge.
  function ballOn({ place }, { p, h }) {
    const r = 3.4 + Math.min(4.5, Math.max(0, h - 2) * .16), { x, y } = place(p, h);
    return { x, y: Math.max(r + GLOW, y), r };
  }

  function drawBases({ place, grown }, bases) {
    const r = 3.4 * grown ** .6;
    bases.forEach((slot, i) => {
      const { x, y } = place(BASES[i + 1]), on = slot !== EMPTY;
      shape(g, [[x, y - r], [x + r, y], [x, y + r], [x - r, y], [x, y - r]], on ? AMBER : '#fff8e6', `${SHADE}99`);
      if (on) ellipse(g, x, y, 11, 11 * FLAT, `${AMBER}55`);
    });
  }

  // The fielders of the moment, each with `out`: the side of the field he belongs to, -1 left, 1 right.
  function fieldersOf({ play, t, bases, outs, batting }) {
    const men = play ? Object.values(play.fielders) : Object.values(PlayTimeline.spots(bases, outs, COUNT_PARK)).map((p) => [{ t: 0, p }]);
    return men.map((keys) => {
      const { p, moving, toward } = PlayMoment.manAt(keys, t);
      return { p, team: AWAY + HOME - batting, pose: moving ? 'run' : 'ready', side: Math.sign(toward[0] - p[0]) || 1, glove: true, phase: t / 130, alpha: 1,
        out: Math.sign(keys[0].p[0]) || 1, tall: FIELDER };
    });
  }

  // The batter and the men on base, but for those who have been gone for GONE_MS.
  function runnersOf({ play, t, bases, batting, batter = EMPTY, him = false }) {
    const stands = (p, from) => ({ from, keys: [{ t: 0, p }], end: null, out: false, swings: false });
    const men = play ? play.runners : bases.flatMap((slot, i) => slot === EMPTY ? [] : [stands(BASES[i + 1], i + 1)]).concat(batter === EMPTY ? [] : [stands(BOX, 0)]);
    const swing = play && play.entry.play.kind !== 'walk' ? ease((t - play.contact + 70) / 130) : 0;
    return men.filter(({ end }) => end === null || t - end <= GONE_MS).map(({ from, keys, end, out, swings }) => {
      const { p, moving, toward } = PlayMoment.manAt(keys, t), bats = !from && (!play || swings || t < keys[0].t), over = end !== null && t > end;
      return { p, team: batting, pose: bats ? swing ? 'swing' : 'bat' : moving && !(out && over) ? 'run' : 'stand', swing, side: bats ? 1 : Math.sign(toward[0] - p[0]) || -1,
        phase: t / 115, alpha: over ? 1 - ease((t - end) / GONE_MS) : 1, runner: true, you: him && !from, tall: RUNNER };
    });
  }

  // How far to the side a fielder steps for the runners `near` him: closer than half a figure he stands that far outside of the runner. He begins to
  // step at twice that, and steps back as a runner fades, so that he never jumps.
  function stepAside({ at, out }, near) {
    const steps = near.map(({ at: his, size, alpha }) => {
      const gap = size / 2, far = Math.hypot(at.x - his.x, at.y - his.y) / gap;
      return Math.max(0, gap - out * (at.x - his.x)) * ease(2 - far) * alpha;
    });
    return out * Math.max(0, ...steps);
  }

  // Every man of the moment where he is drawn, the ones farther off first.
  function menOn({ place, grown }, moment) {
    const { fresh = 1 } = moment, put = (man) => ({ ...man, at: place(man.p), size: man.tall * grown ** .5 });
    const runners = runnersOf(moment).map(put), fielders = fieldersOf(moment).map(put);
    for (const man of fielders) man.at.x += stepAside(man, runners);
    return [...fielders, ...runners].map((man) => ({ ...man, alpha: man.alpha * fresh })).sort((a, b) => b.p[1] - a.p[1]);
  }

  // The men's shadows, and a ring round every runner, under everything that stands up.
  function drawFeet({ at: { x, y }, size, alpha, runner, you }) {
    g.globalAlpha = alpha;
    ellipse(g, x + size * .06, y, size * .34, size * .34 * FLAT, `${SHADE}70`);
    if (runner) ellipse(g, x, y, size * RING, size * RING * FLAT, null, you ? '#ffe0a6' : AMBER, you ? 3 : 1.8);
    g.globalAlpha = 1;
  }

  // The way of the ball since it was hit, thin at its start, and its shadow's under a fly. Once it is down it fades, but not in a still.
  function drawWay(lens, play, t, still) {
    const hit = play.ball.find(({ t0 }) => t0 >= play.contact);
    if (!hit || t < hit.t0) return;
    const STEPS = 40, until = Math.min(t, hit.t1), fade = still ? 1 : 1 - .75 * ease((t - hit.t1 - 250) / 500);
    const way = Array.from({ length: STEPS + 1 }, (_, i) => PlayMoment.ballAt([hit], mix(hit.t0, until, i / STEPS)));
    g.save();
    g.lineCap = 'round';
    if (hit.kind === 'fly') {
      g.globalAlpha = fade;
      g.setLineDash([1, 5]);
      shape(g, way.map(({ p }) => { const { x, y } = lens.place(p); return [x, y]; }), null, `${SHADE}88`, 2);
      g.setLineDash([]);
    }
    const points = way.map((ball) => { const { x, y } = ballOn(lens, ball); return [x, y]; });
    for (let i = 1; i <= STEPS; i++) {
      g.globalAlpha = fade * (.25 + .75 * i / points.length);
      shape(g, [points[i - 1], points[i]], null, CREAM, 1.4 + 2.6 * i / points.length);
    }
    g.restore();
  }

  function drawBall(lens, play, t) {
    const ball = PlayMoment.ballAt(play.ball, t);
    // In a glove it is not seen, nor is a pitch that has been hit or caught.
    if (!ball || ball.kind === 'carry' || (ball.kind === 'pitch' && t > play.contact + 40)) return;
    const { x, y, r } = ballOn(lens, ball), ground = lens.place(ball.p);
    ellipse(g, ground.x, ground.y, r, r * FLAT, `${SHADE}90`);
    for (const [more, color] of [[GLOW, '#fff3d13d'], [1, INK], [0, '#fffdf2']]) ellipse(g, x, y, r + more, r + more, color);
  }

  // Sparks where a homer came down, `age` ms ago.
  function drawBurst({ x, y }, age) {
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

  // A small sign with its foot at (x, y), kept in the picture. It pops in during its first ms, by its `age`.
  function drawTag(text, { x, y }, color, age = Infinity) {
    const size = 15 * (age < 160 ? .6 + .55 * ease(age / 160) : 1.15 - .15 * ease((age - 160) / 140)), CUT = 4;
    g.save();
    g.font = `850 ${size}px system-ui, "Segoe UI", sans-serif`;
    const w = g.measureText(text).width + size * 1.1, h = size * 1.55, left = clamp(x - w / 2, 5, width - w - 5), top = clamp(y - h, 6, height - h - 6), right = left + w, foot = top + h;
    const corners = [[left + CUT, top], [right - CUT, top], [right, top + CUT], [right, foot - CUT], [right - CUT, foot], [left + CUT, foot], [left, foot - CUT], [left, top + CUT], [left + CUT, top]];
    shape(g, corners, '#0b1823f2', color, 1.6);
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, left + w / 2, top + h / 2 + .5);
    g.restore();
  }

  // The OUT and +N tags: an out is good when the rival makes it, a run when his team does.
  function drawTags({ place, grown }, tags, { t, batting, still }) {
    const his = batting === HOME, COLORS = { out: his ? CORAL : MINT, run: his ? MINT : CREAM };
    for (const { what, text, p, t: since } of tags) {
      const { x, y } = place(p), up = what === 'run' ? 12 : RUNNER * grown ** .5 + 5;
      drawTag(text, { x, y: y - up }, COLORS[what], still ? undefined : t - since);
    }
  }

  function paint(moment) {
    const { play, t, from, still = false } = moment, lens = lensAt(still ? Number(!!play?.wide) : zoomAt(play, t, from)), men = menOn(lens, moment);
    parkFromAbove.paintOn(g, lens.crop, width, height);
    drawBases(lens, moment.bases);
    men.forEach(drawFeet);
    if (play) drawWay(lens, play, t, still);
    for (const man of men) playMen.draw(g, man.at.x, man.at.y, man.size, man);
    if (play) {
      const tags = PlayMoment.tagsAt(play, t), gone = tags.find(({ what }) => what === 'gone');
      if (gone) drawBurst(ballOn(lens, PlayMoment.ballAt(play.ball, gone.t)), t - gone.t);
      else drawBall(lens, play, t);
      drawTags(lens, tags.filter((tag) => tag !== gone), { ...moment, still });
    }
    const you = !play && men.find((man) => man.you);
    if (you) drawTag('YOU', { x: you.at.x, y: you.at.y - you.size - 6 }, AMBER);
  }

  // Draws `moment`, which stays on the screen, at whatever size, until the next one.
  function draw(moment) {
    last = moment;
    if (width) paint(moment);
  }

  // Takes the park that is in the scene now, and draws the last moment on it again. Nothing while the view is closed.
  function retake() {
    if (screen.hidden || !width) return;
    parkFromAbove.take(width, height);
    if (last) paint(last);
  }

  // Fits the drawing to its box. A box that is hidden has no size; the observer tells when it has one again.
  function fit() {
    ({ width, height } = sheet.getBoundingClientRect());
    const dense = Math.min(DENSEST, devicePixelRatio);
    sheet.width = Math.round(width * dense);
    sheet.height = Math.round(height * dense);
    g.setTransform(dense, 0, 0, dense, 0, 0);
    retake();
  }

  // Made when the view first opens, after the page's own observer of the field, so on a turn the field's canvas has its new size before this takes the
  // park on it. It calls at once when it starts to watch: open() has fitted by then.
  let watch = null;
  function onBox() {
    const box = sheet.getBoundingClientRect();
    if (box.width !== width || box.height !== height) fit();
  }

  function open() {
    screen.hidden = false;
    fit();
    watch ??= new ResizeObserver(onBox);
    watch.observe(sheet);
  }

  function close() {
    watch?.disconnect();
    screen.hidden = true;
    last = null;
    parkFromAbove.drop();
  }

  canvas.addEventListener('webglcontextrestored', retake);
  parkScene.onChange(retake);

  return { open, close, retake, draw, zoomAt };
})();
