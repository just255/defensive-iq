// ---- The men of a homer's trot ----
// Puts everybody of a play's timeline on the real field at a moment: the fielders, and all who trot as figures that run, in the home team's red. The
// figure is the one that runs the bases in a game (player-figures.js), so the legs go with the ground they cover.
const trotMen = (() => {
  // As near to the red of the plays from above as the player's own clothes come.
  const WEARS = { jersey: 'maroon', trim: 'white', pants: 'white', socks: 'navy', cap: 'navy', belt: 'navy' }, SKINS = ['tan', 'deep', 'light', 'brown'];
  // All the men of the trot are this much larger than life against the field, as the small men of the plays from above are, and more: those are some three
  // times as tall as the field has them. So he can be read from as far off as the whole way round needs.
  const LARGER = 1.6, TALL = 1.75 * LARGER;   // m: about how tall each of them is then
  const PAINT = .125;   // how wide the canvases of their gear are, as a share of each map's full width: they are seen from afar
  const WALKS_ON = 1300;   // ms from home to where a man who has scored stands
  const WAITS = [[-1.5, -2.2], [0, -2.8], [1.5, -2.1]].map(place => place.map(far => far * LARGER));   // m: how far from the end of the batter's own way the men ahead of him wait for him, [x, z]
  const figures = [];
  let sizes = null;
  // The man who began on base `from`, 0 for the batter: made once, when one is first wanted.
  function figureOf(from) {
    if (!figures[from]) {
      const look = onBases({ ...DEFAULT_LOOK, ...WEARS, skin: SKINS[from] });
      const figure = makeRunnerFigure({ look, paint: { width: PAINT, makeCanvas: keptCanvas } });
      figure.finishPaint();
      figure.group.visible = false;
      figure.group.scale.setScalar(LARGER);
      figures[from] = figure;
    }
    return figures[from];
  }
  const onField = ([x, y]) => new TL.Vec3(x, 0, -y), inScene = p => fromTL(onField(p)).setY(0);
  const placeOf = (man, t) => inScene(PlayMoment.manAt(man.keys, t).p);
  // Where he is, with the men who are home before the batter beside the end of his way: there they wait for him, and look at him.
  function spotOf(man, t) {
    const at = placeOf(man, t), home = clamp((t - man.there) / WALKS_ON);
    if (!man.from || home <= 0) return at;
    const [x, z] = WAITS[man.from - 1];
    return at.add(v(x * home, 0, z * home));
  }
  // The fielders, runners and pitcher each have their own scale outside this view.
  function enlarge() {
    sizes = [...fielders, ...runners, delivery.body].map(({ scale }) => [scale, scale.clone()]);
    for (const man of [...fielders, ...runners]) man.scale.setScalar(LARGER);
    delivery.body.scale.setScalar(delivery.scale() * LARGER);
    for (const man of runners) man.visible = false;
  }
  function put({ runners: all, fielders: stands }, t) {
    const { BASE, base_pos } = TL.Field, bats = all.find(({ from }) => !from);
    for (const man of all) {
      const { run, group: body } = figureOf(man.from), { p } = PlayMoment.manAt(man.keys, t), at = spotOf(man, t), ahead = spotOf(man, t + 60), goes = ahead.distanceTo(at) > .01;
      // Who waits at home stands still, and the figure that runs has no such pose: there he is the stiff man of his base.
      const waits = man.from && !goes && t > man.there;
      body.visible = !waits;
      if (man.from) runners[man.from].visible = waits;   // the field shows them on and on, on their bases
      if (waits) standAt(runners[man.from], at, placeOf(bats, t));
      else if (goes) standAt(body, at, ahead);
      else body.position.copy(at);
      // With longer legs he takes as many fewer steps, so his feet still stay where he puts them.
      run((t < man.there ? distanceRun(onField(p)) : goes ? 4 * BASE + at.distanceTo(fromTL(base_pos(0)).setY(0)) : 0) / LARGER, BASE / LARGER);
    }
    const watched = v(0, 0, -TL.Field.BASE);
    // The pitcher too is where the play has him, which is before the mound, on his feet as he was.
    delivery.move({ x: 0, z: 0 }, 0);
    const at = delivery.hips(), { x, z } = inScene(PlayMoment.manAt(stands.P, t).p);
    delivery.move({ x: x - at.x, z: z - at.z }, 0);
    DRAWN.forEach((who, i) => standAt(fielders[i], inScene(PlayMoment.manAt(stands[who], t).p), watched));
  }
  const seen = ({ visible }) => visible;
  return {
    // Where everybody stands that put() has put, as people-shadows.js takes them.
    get spots() {
      const at = delivery.hips();
      return [...figures.filter(Boolean).map(({ group }) => group).filter(seen), ...runners.slice(1).filter(seen), ...fielders.filter(seen)].map(({ position }) => position).concat(at).map(({ x, z }) => ({ x, z, tall: TALL }));
    },
    // Makes the figures `play` needs, which takes a moment the first time.
    ready(play, extras) {
      for (const { from } of play.runners) {
        const { group } = figureOf(from);
        if (!group.parent) extras.add(group);
        renderer.compile(group, camera, scene);
      }
    },
    enlarge, put, placeOf, LARGER, TALL,
    // Give every man his own size back before the game places him.
    clear() {
      for (const figure of figures) if (figure) figure.group.visible = false;
      if (sizes) for (const [scale, before] of sizes) scale.copy(before);
      sizes = null;
    }
  };
})();
