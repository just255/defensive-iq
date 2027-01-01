// ---- The trot of a homer, in the real park ----
// Once the ball is over the wall the plays from above fade over to this, and back once the batter is home. A camera of its own glides slowly on first
// base's side of the plate, and turns evenly from right field to left field, one way alone, while he rounds the bases: he has the outfield, its stands,
// the city and the rockets behind him all the way. The crowd cheers.
// It decides nothing of the play: who is where comes from the play's timeline. Times are ms of that timeline; places are three's.
const homerTrot = (() => {
  const FROM_GONE = 100, FADES = 450, AFTER_HOME = 1750;   // after the ball is gone; the fade of one picture into the other; how long it goes on once he is home
  // From how far off it is seen. `tall`: how tall he is in the picture all the way, as a share of it: small enough for the park to be what is looked at.
  // `feet`: how far down the picture his feet are.
  // `glides`: the camera's way, m, with the plate at 0, 0. It is as far back as a lens of at most LENS needs to have him no larger at home than at
  // second, before the net behind the plate or over it, and clear of the decks. `turns`: degrees to the left of center field; from and to when, in shares
  // of the trot; and the share of that in which it gets under way, and comes to rest. He is right of the middle first, and left of it at third.
  const VIEW = { tall: .084, feet: .79, glides: { from: [6, 12.8, 16.5], to: [4.3, 14, 19] }, turns: { from: -13, to: 33, starts: -.1, stops: .86, soft: .25 } };
  const STEP = 50, SOFT = 1500;   // the lens is worked out for every STEP of the trot, as the mean of what it would be up to SOFT before and after, twice over
  const LENS = [14, 68];   // degrees from top to foot, at least and at most
  const NEAR = .5;
  const SIGN_SHARE = 1 / 3;   // of the trot: then its sign goes up again
  const CHEERS_BEFORE = .6;   // s: the crowd is up already when the view comes
  const CALM = { from: playRunner.STILL_MS, lasts: 4200, fades: 300, at: 5200 };   // with less motion asked for: one still picture, `at` after the trot began
  const COLORS = ['#ffc14d', '#ff4a3d', '#57e08f', '#ffd98a'];
  const BIG = { first: 7, along: 5, last: 17, sparks: 110, wide: 15 };   // how many go up as it begins, in each half of the way and at its end
  const WIDE_FOR = 54;   // degrees of lens that `wide` is for: through a longer one they are as large in the picture, so smaller over the wall
  // Rockets: m behind the wall; degrees to each side of center field at most; m up, at least and at most; the smallest, as a share of `wide`.
  const BEHIND_WALL = 26, SPREAD = 44, TOPS = [17, 62], SMALLEST = .6;
  const IN_VIEW = .95, BEHIND_SIGN = 14, AFTER = [0, .5, 1, 1.4];   // each is whole in the picture, 1 to the very edge, at these s after it opens; px: while the sign is there, its top is no more behind that
  const CLEAR_OF_LAMPS = .7, LEAST_FAR = .7;   // no lamps are nearer to its middle than this share of it, unless that puts it this much of half the picture off its place
  const lens = new THREE.PerspectiveCamera(), { degToRad, radToDeg } = THREE.MathUtils;
  const BEHIND = [0, -30], FARTHEST = 42, CLEAR = 5;   // with less motion, m: the camera stands behind home as seen from there, clear of the nearest stand
  const LEVELS_FROM = 4, BEARINGS = 48;   // m: what is lower does not stand in its way
  // The extra figures and effects belong only to this camera, even while the view from above retakes the park.
  const extras = new THREE.Group();
  extras.add(fireworks.points, peopleShadows.body);
  extras.visible = false;
  scene.add(extras);
  let park = null, room = 0, on = null, warm = null;

  // ---- The way of the camera ----
  // `list`, one for every STEP, with each as the mean of those round it, the nearest counting most. Before its first and after its last it stays as there.
  function softly(list) {
    const reach = SOFT / STEP, weights = Array.from({ length: 2 * reach + 1 }, (_, i) => cos((i / reach - 1) * PI / 2) ** 2), all = weights.reduce((a, b) => a + b);
    return list.map((_, i) => weights.reduce((sum, weight, j) => sum + weight * list[clamp(i + j - reach, 0, list.length - 1)], 0) / all);
  }
  const eyeAt = ({ begins, ends }, t) => v(...VIEW.glides.from.map((a, i) => mix(a, VIEW.glides.to[i], clamp((t - begins) / (ends - begins)))));
  // What the lens needs, once for the whole trot: `halves`, the tangent of half of it; `downs`, rad he is under the eye.
  function wayOf(made) {
    const { bats, begins, home, ends } = made, { tall, feet } = VIEW, angles = [], downs = [];
    for (let t = begins; t < ends + STEP; t += STEP) {
      const eye = eyeAt(made, t), man = trotMen.placeOf(bats, Math.min(t, home)), far = Math.hypot(man.x - eye.x, man.z - eye.z);
      const down = Math.atan(eye.y / far), him = Math.tan(down - Math.atan((eye.y - trotMen.TALL) / far));
      angles.push(clamp(radToDeg(2 * Math.atan(halfFor(him, tall, feet))), ...LENS));
      downs.push(down);
    }
    return { halves: softly(softly(angles)).map(angle => Math.tan(degToRad(angle / 2))), downs: softly(softly(downs)) };
  }
  // The `half` of a lens that has him `tall`, with his `feet` that far down. `him`: the tangent of the angle he takes, seen from above.
  function halfFor(him, tall, feet) {
    const low = 2 * feet - 1, bent = (2 * tall - low) * low * him;
    return him / (tall + Math.sqrt(tall ** 2 + bent * him));
  }
  // How far something has come, 0 to 1, that goes one even pace but for the share `soft` of its time in which it gets under way, and that in which it stops.
  function evenly(u, soft) {
    const under = x => (x - soft / PI * sin(PI * x / soft)) / 2, far = u < soft ? under(u) : u > 1 - soft ? 1 - soft - under(1 - u) : u - soft / 2;
    return far / (1 - soft);
  }
  function turnAt({ begins, home }, t) {
    const { from, to, starts, stops, soft } = VIEW.turns, share = (t - begins) / (home - begins);
    return degToRad(mix(from, to, evenly(clamp((share - starts) / (stops - starts)), soft)));
  }
  // Puts the lens where it is at `t`. In a picture taller than wide the lens keeps what it has from side to side.
  function aim(made, t) {
    const { width, height } = canvas.getBoundingClientRect(), { way, begins } = made, at = clamp((t - begins) / STEP, 0, way.halves.length - 1), i = Math.floor(at);
    const now = list => mix(list[i], list[i + 1] ?? list[i], at - i), half = now(way.halves);
    lens.position.copy(eyeAt(made, t));
    lens.rotation.set(Math.atan((2 * VIEW.feet - 1) * half) - now(way.downs), turnAt(made, t), 0, 'YXZ');
    takeIn(half / Math.min(1, width / height), width / height);
  }
  // What the lens takes in: `half` of its height 1 m ahead of it, and how wide it is for that.
  function takeIn(half, wide) {
    lens.fov = radToDeg(2 * Math.atan(half));
    lens.aspect = wide;
    lens.near = NEAR;
    lens.far = parkCity.reach ?? camera.far;
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
  }
  // With less motion: one wide view from high behind home.
  function aimStill() {
    const { width, height } = canvas.getBoundingClientRect();
    lens.position.set(0, 12.5, BEHIND[1] + room + 2);
    lens.rotation.set(-.1, 0, 0);
    takeIn(Math.tan(degToRad(29)), width / height);
  }
  // How far behind home that camera can stand, m from BEHIND: clear of the nearest thing of the park at each bearing there, rounded off.
  function measureRoom() {
    if (park === parkScene.shown) return;
    const near = new Array(BEARINGS).fill(FARTHEST), at = new THREE.Vector3(), place = new THREE.Matrix4();
    parkScene.on.object.updateWorldMatrix(true, true);
    parkScene.on.object.traverse(part => {
      const spots = part.isMesh && part.geometry.attributes.position;
      if (!spots) return;
      for (let k = 0; k < (part.isInstancedMesh ? part.count : 1); k++) {
        if (part.isInstancedMesh) part.getMatrixAt(k, place), place.premultiply(part.matrixWorld);
        else place.copy(part.matrixWorld);
        for (let i = 0; i < spots.count; i++) {
          at.fromBufferAttribute(spots, i).applyMatrix4(place);
          if (!(at.y > LEVELS_FROM)) continue;
          const x = at.x - BEHIND[0], z = at.z - BEHIND[1], step = Math.round((Math.atan2(x, z) / (2 * PI) + 1) * BEARINGS) % BEARINGS;
          near[step] = Math.min(near[step], Math.hypot(x, z));
        }
      }
    });
    const least = i => Math.min(...[-2, -1, 0, 1, 2].map(j => near.at(i + j)));
    room = [-3, -2, -1, 0, 1, 2, 3].reduce((sum, i) => sum + least(i) / 7, 0) - CLEAR;
    park = parkScene.shown;
  }

  // ---- The rockets ----
  // From behind the wall, where the seats end: some as the ball is over it, a few along the way, and the most as he comes home. Each opens where the view
  // has it whole at that moment.
  function launch(made) {
    const { begins, home, still } = made, how = BIG, luck = seededRandom('homer'), rockets = [];
    // `count` of them open between `from` and `to`, ms. Two in a row are never in one place.
    const spell = (count, from, to) => {
      for (let i = 0; i < count; i++) {
        const opens = mix(from, to, count > 1 ? i / (count - 1) : 0), full = how.wide * lensAt(made, opens), wide = full * (.75 + .5 * luck());
        const spot = spotFor(made, opens, mix(-.82, .82, (i * .618 + .2) % 1), wide, .25 + .75 * luck());
        if (spot) rockets.push({ ...spot, at: opens / 1000 - fireworks.CLIMB_S, color: COLORS[i % COLORS.length], sparks: Math.round(how.sparks * spot.wide / full) });
      }
    };
    if (still) spell(how.first + 2, begins + CALM.at - 900, begins + CALM.at - 300);
    else {
      const LAST = home - 4300, MIDWAY = (begins + 2900 + LAST) / 2;
      spell(how.first, begins + 1100, begins + 2900);
      spell(how.along, begins + 3500, MIDWAY - 300);
      spell(how.along, MIDWAY + 300, LAST - 500);
      spell(how.last, LAST, home + 100);
    }
    fireworks.load(rockets, luck);
  }
  // How much of what the lens of WIDE_FOR takes in the lens at `t` does.
  function lensAt(made, t) {
    view(made, t);
    return Math.tan(degToRad(lens.fov / 2)) / Math.tan(degToRad(WIDE_FOR / 2));
  }
  // Where a rocket that opens at `opens` goes: as near to `across` in the picture, -1 to 1, as it is whole in it, and `up`, 0 to 1, of as high as it can. Null: nowhere.
  function spotFor(made, opens, across, wide, up) {
    const seen = new THREE.Vector3(), behind = bearing => {
      const far = COUNT_PARK.radius_at(bearing) + BEHIND_WALL, a = degToRad(bearing);
      return fromTL(new TL.Vec3(far * sin(a), 0, -far * cos(a)));
    };
    // Where a point `right` and `up` of a place is in the picture.
    const at = (place, y, right, up) => {
      seen.set(place.x, y, place.z).applyMatrix4(lens.matrixWorldInverse);
      const isAhead = seen.z < -1;
      seen.x += right; seen.y += up;
      seen.applyMatrix4(lens.projectionMatrix);
      return isAhead ? seen : seen.set(9, 9, 0);
    };
    view(made, opens + 1000 * AFTER[1]);
    // The towers stand before them: between two of them it is best, if that is not too far off.
    const lamps = towerLamps.all.map(([lx, y, z]) => at({ x: lx, z }, y, 0, 0).x);
    let best = null, off = 9;
    for (let bearing = -SPREAD; bearing <= SPREAD; bearing += 2) {
      const place = behind(bearing), { x } = at(place, TOPS[0], 0, 0), half = Math.abs(at(place, TOPS[0], wide, 0).x - x);
      const now = Math.abs(x - across) + (lamps.some(lamp => Math.abs(lamp - x) < CLEAR_OF_LAMPS * half) ? LEAST_FAR : 0);
      if (now < off && Math.abs(x) + half < IN_VIEW) [best, off] = [place, now];
    }
    if (!best) return null;
    // As high as its top is still in the picture, all the time it is bright, and not behind the sign.
    const isUnder = opens < made.sign.to, top = isUnder ? 1 - 2 * (made.sign.height - BEHIND_SIGN) / canvas.getBoundingClientRect().height : IN_VIEW;
    for (let size = 1; size >= SMALLEST; size -= .1) {
      let y = TOPS[1];
      for (const after of AFTER) {
        view(made, opens + 1000 * after);
        while (y >= TOPS[0] && at(best, y, 0, wide * size).y > top) y--;
      }
      if (y >= TOPS[0]) return { from: [best.x, 0, best.z], top: [best.x, mix(TOPS[0], y, up), best.z], wide: wide * size };
    }
    return null;
  }

  // ---- From one picture to the other ----
  // Times on the play's own clock. Only the step showing it changes length.
  function plan(play, still, sign) {
    if (renderer.getContext().isContextLost()) throw new Error('the graphics memory was lost');
    const gone = play.events.find(({ what }) => what === 'gone'), bats = play.runners.find(({ from }) => !from);
    const begins = gone.t + FROM_GONE, home = bats.there, ends = home + AFTER_HOME;
    const shown = still ? { from: CALM.from, to: CALM.from + CALM.lasts } : { from: begins, to: ends };
    const made = { play, still, bats, begins, home, ends, shown, cheer: null,
      sign: { ...sign, from: still ? shown.from : gone.t, to: still ? shown.to : mix(begins, home, SIGN_SHARE) } };
    made.way = wayOf(made);
    measureRoom();
    trotMen.ready(play, extras);
    launch(made);
    // Ready the graphics once per park, out of sight.
    if (warm !== park) {
      for (const t of still ? [CALM.from + CALM.fades] : [begins + FADES, home]) show(made, t);
      leave();
      warm = park;
    }
    parkPeople.forTrot(trotMen.LARGER);
    return made;
  }
  function enter(made) {
    on = [zone, baseball, landingRing, hitter.body].map(thing => [thing, thing.visible]);
    for (const [thing] of on) thing.visible = false;
    batterShadow();
    trotMen.enlarge();
    made.cheer = parkCrowd.cheerFor((made.ends - made.begins) / 1000 + 2 * CHEERS_BEFORE);
    made.cheer(0);
    parkBoard.paint(true);
  }
  const view = (made, t) => made.still ? aimStill() : aim(made, t);
  // Draws the trot at `t` ms of its step, and gives how much of the picture from above it covers, 0 to 1.
  function show(made, t, boardChanged) {
    const { shown, still, begins } = made, covers = clamp(Math.min(t - shown.from, shown.to - t) / (still ? CALM.fades : FADES));
    if (covers <= 0) return 0;
    if (!on) enter(made);
    else if (boardChanged) parkBoard.paint(true);
    const now = still ? begins + CALM.at : t;
    zone.visible = false;   // each new score on the board shows it again (panels.js)
    trotMen.put(made.play, now);
    peopleShadows.show([...trotMen.spots, ...parkPeople.spots]);
    view(made, now);
    made.cheer((now - begins) / 1000 + CHEERS_BEFORE);
    fireworks.show(now / 1000);
    extras.visible = true;
    try {
      renderer.render(scene, lens);
    } finally {
      extras.visible = false;
    }
    return covers;
  }
  // The crew moves before the first fade, even if the picture never gets that far.
  function leave() {
    try {
      if (on) {
        for (const [thing, visible] of on) thing.visible = visible;
        on = null;
        trotMen.clear();
        parkCrowd.quiet();
      }
    } finally {
      placeFielders();
    }
  }

  // ---- The jolt of the bat ----
  const JOLT = { lasts: 360, turns: 3.5, px: 8 };
  // How far the picture from above is off its place at `t`, [x, y] in CSS px; null: not at all.
  function joltAt({ play, still }, t) {
    const u = (t - play.contact) / JOLT.lasts;
    if (still || u < 0 || u >= 1) return null;
    const far = JOLT.px * (1 - u) ** 2, turn = 2 * PI * JOLT.turns * u;
    return [far * .6 * sin(turn * 1.3), far * cos(turn)];
  }
  return { plan, show, leave, joltAt };
})();
