function standAt(player, at, facing) {
  player.position.copy(at).setY(0);
  const rel = at.clone().sub(facing);
  player.rotation.y = -Math.atan2(rel.x, -rel.z);
}
// Each runner at his lead, facing home; the batter at the plate.
function placeRunners() {
  const held = TL.Bases.occupied(game.bases);
  for (const base of [1, 2, 3]) {
    runners[base].visible = held.includes(base);
    standAt(runners[base], fromTL(TL.Runners.pos_of(TL.Runners.lead_path_m(base))), v(0, 0, PLATE_DEPTH));
  }
  standAt(runners[0], fromTL(TL.Field.base_pos(0)), fromTL(TL.Field.base_pos(1)));
  sendBatter(false);
}
// The batter is the animated rig at the plate until he is `away`, then the running figure on the bases. Behind the menu and behind the full
// game's own screen he is not there: someone else bats, or the game is over.
const BATTER_AWAY_M = 2;
function sendBatter(away) {
  runners[0].visible = away;
  hitter.body.visible = !away && !menu.open && !fullGameScreen.open;
  batterShadow();
}
// How far a man who set off from home has run when he is at `pos`, m. He keeps to the lines between the bases and the batter never turns back in a play, so
// his place alone tells it: right for any frame, in any order, and 0 again at home. The two bases he is between are those that he is least off the way of.
function distanceRun(pos) {
  const { Field, Regulation } = TL, from = base => Field.ground_distance(pos.sub(Field.base_pos(base)));
  const detour = base => from(base) + from(base + 1);
  let last = 0;
  for (let base = 1; base <= Regulation.LAST_BASE; base++) if (detour(base) < detour(last)) last = base;
  return last * Field.BASE + from(last);
}
// The runners in a play, each facing the way he runs; one who has scored leaves the field.
function showRunners(s) {
  for (const { who, pos, scored } of s.runners) {
    const player = runners[TL.Regulation.WHO.indexOf(who)], at = fromTL(pos).setY(0), moved = at.clone().sub(player.position);
    if (moved.length() > 1e-4) standAt(player, at, at.clone().add(moved));
    if (who === "batter") {
      sendBatter(TL.Field.ground_distance(pos) > BATTER_AWAY_M);
      onTheBases.run(distanceRun(pos), TL.Field.BASE);
    }
    if (scored) player.visible = false;
  }
}
// At the start of every pitch: Tin League's spots for the bases and the outs, facing home.
function placeFielders() {
  placeRunners();
  const spots = TL.Defense.place(TL.PlayCount.situation(game.bases, game.outs));
  fielders.forEach((player, i) => standAt(player, fromTL(spots[DRAWN[i]]), v(0, 0, PLATE_DEPTH)));
  delivery.move({ x: 0, z: 0 }, pitcherTurn = 0);
  parkPeople.place();
}
// The pitcher in a play: the delivery's clip goes on while he turns to watch the ball, at most PITCHER_TURN_RATE, and
// goes where the simulation has him.
const PITCHER_TURN_RATE = 5;  // rad/s
let pitcherTurn = 0;
function showPitcher(play, now, dt) {
  const at = s => fromTL(s.fielders.find(f => f.position === "P").pos);
  const from = at(play.sample(play.t_contact)), to = at(now), moved = { x: to.x - from.x, z: to.z - from.z };
  delivery.move(moved, pitcherTurn);
  const ball = baseball.position.clone().sub(delivery.hips());
  const off = Math.atan2(ball.x, ball.z) - pitcherTurn, shortest = Math.atan2(sin(off), cos(off));
  const most = PITCHER_TURN_RATE * Math.max(0, dt);
  pitcherTurn += THREE.MathUtils.clamp(shortest, -most, most);
  delivery.move(moved, pitcherTurn);
}
// One frame of the play at `t` (pitch clock, s): the ball, the fielders facing it, and the runners. Returns the sample.
function showPlay(play, t) {
  const s = play.sample(t), dt = t - (play.now ?? play.t_contact);
  play.now = t;
  baseball.position.copy(fromTL(s.ball));
  baseball.visible = true;
  for (const [i, name] of DRAWN.entries()) {
    standAt(fielders[i], fromTL(s.fielders.find(f => f.position === name).pos), baseball.position);
  }
  showPitcher(play, s, dt);
  // In the derby he stays in the box to watch it go.
  if (mode !== 'derby') showRunners(s);
  return s;
}
