// ---- The people who are not in play ----
// Both teams in the dugouts of a park that has them, two base coaches, four umpires: all one mesh.
const parkPeople = (() => {
  const hexOf = ({ color }) => `#${color.getHexString()}`, legs = hexOf(kit.cloth);
  const HOME = { shirt: hexOf(kit.oxblood), legs, cap: hexOf(kit.navy), sock: hexOf(kit.navy), trim: hexOf(kit.navy), number: legs, helmet: '#2b4a72' };
  const AWAY = { shirt: hexOf(kit.cloth), legs, cap: hexOf(kit.green), sock: hexOf(kit.trim), trim: hexOf(kit.trim), helmet: '#2f9a8c' };
  const PRACTICE = { shirt: '#7d8a92', legs: '#c9c6b8', helmet: '#2b4a72', cap: hexOf(kit.navy), sock: hexOf(kit.navy), trim: hexOf(kit.navy) };
  const CREW = { shirt: '#1d262c', legs: '#4d545a', cap: '#161e24', sock: '#161e24', trim: '#0e1418' };
  const CHALK = '#e9e2d0', CHALK_UP = .024;                                       // over the turf and a park's track
  // The home team sits by first base. Whoever bats here bats for it: the visitors' at-bats are told from above, without these people.
  const HOME_DUGOUT = 'first', BATTING = HOME;
  const NEAREST = 1.6;                                                            // m: no camera looks at the plate umpire from nearer
  const WHO = {
    coachFirst: { who: { pose: 'set', head: 'helmet', number: 5, size: 1.8 }, wear: BATTING },
    coachThird: { who: { pose: 'hips', head: 'helmet', number: 8, size: 1.86, skin: 2 }, wear: BATTING },
    first: { who: { pose: 'set', size: 1.85, skin: 1 }, wear: CREW }, third: { who: { pose: 'set', size: 1.8 }, wear: CREW },
    second: { who: { pose: 'set', size: 1.83, skin: 2 }, wear: CREW }, plate: { who: { pose: 'slot', head: 'mask', size: 1.86, skin: 3 }, wear: CREW }
  };
  const body = mesh(scene, new THREE.BufferGeometry(), fabric), plateAt = v(0, 0, 0), toned = new THREE.Color();
  // seated: the benches as they were last made, { teams, park, group }; they stay when only the bases change.
  let drawn = null, park = null, seated = null, all = 0, withoutPlate = 0, standing = [];

  // The camera of a followed ball begins in front of the plate umpire and flies back through his place: he comes last in the mesh, and is left out.
  body.onBeforeRender = (_, __, { position }) => {
    const isAway = follow.on || Math.hypot(position.x - plateAt.x, position.z - plateAt.z) < NEAREST;
    body.geometry.setDrawRange(0, isAway ? withoutPlate : all);
  };
  const hasTeams = () => mode === 'live' || fullGame.on;
  function benches(teams) {
    const men = parkScene.on?.men(teams ? HOME_DUGOUT : null) ?? {};
    return Object.entries(men).flatMap(([base, list]) => list.map(({ who, ...place }) => ({ ...place, faces: figure(who, !teams ? PRACTICE : base === HOME_DUGOUT ? HOME : AWAY) })));
  }
  const toneOf = hex => toned.set(hex).toArray();
  function benchGroup(teams) {
    if (seated?.teams !== teams || seated.park !== parkScene.shown) seated = { teams, park: parkScene.shown, group: groupOf(benches(teams), toneOf) };
    return seated.group;
  }
  function crew(situation, larger) {
    const flat = { at: [0, CHALK_UP, PLATE_DEPTH], faces: crewPlaces.chalk().map(strip => ({ hex: CHALK, points: facingUp(strip).map(([x, z]) => [x, 0, z]) })) };
    const men = Object.entries(crewPlaces.places(situation)).map(([name, { x, z, faces }]) => {
      const { who, wear } = WHO[name], tall = who.size * larger;
      return { at: [x, 0, z + PLATE_DEPTH], tall, turn: Math.atan2(faces.x - x, faces.z - z), faces: figure({ ...who, size: tall }, wear) };
    });
    return [flat, ...men];
  }
  // against the clock as seen from above
  function facingUp(corners) {
    const [[ax, az], [bx, bz], [cx, cz]] = corners;
    return (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0 ? corners : corners.toReversed();
  }
  // Puts everyone where the mode, the park and the bases want them. At the start of every pitch, and when the park changes; the same again costs nothing.
  // A pitch must not fail for people who only stand there: after an error nobody is shown until they are wanted otherwise, and the console says why.
  function place() {
    try { make(); } catch (error) {
      drawn = null;
      body.visible = false;
      console.warn(`The coaches, umpires and benches could not be shown (${error.message})`);
    }
  }
  function make(bases = game.bases, larger = 1) {
    const teams = hasTeams(), situation = TL.PlayCount.situation(bases, game.outs);
    const wanted = JSON.stringify([teams, larger, teams && [situation.bases.map(base => base !== TL.Regulation.EMPTY), situation.bats]]);
    if (wanted === drawn && park === parkScene.shown) return;
    const others = teams ? crew(situation, larger) : [], first = benchGroup(teams), last = groupOf(others, toneOf), geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'color']) {
      const list = new Float32Array(first[name].length + last[name].length);
      list.set(first[name]);
      list.set(last[name], first[name].length);
      geometry.setAttribute(name, new THREE.BufferAttribute(list, 3));
    }
    body.geometry.dispose();
    body.geometry = geometry;
    const seats = first.position.length / 3;
    all = seats + (last.ends.at(-1) ?? 0);
    withoutPlate = seats + (last.ends.at(-2) ?? 0);
    if (teams) plateAt.fromArray(others.at(-1).at);
    standing = others.slice(1).map(({ at: [x, , z], tall }) => ({ x, z, tall }));
    body.visible = all > 0;
    [drawn, park] = [wanted, parkScene.shown];
  }
  parkScene.onChange(place);
  // Everyone comes home on a homer. With nobody on, the umpire of second stands behind the bag, clear of the batter's way.
  const forTrot = larger => make(TL.Regulation.EMPTY_BASES, larger);
  return { place, forTrot, body, get spots() { return standing; }, get triangles() { return all / 3; } };
})();
