// The field a bearing (deg) falls in, from where the play decided it: the three outfielders' thirds of the fair
// fan, which runs from -FOUL_LINE_DEG to +FOUL_LINE_DEG, so center is the middle third either side of 0 (its edges
// included).
const fieldOfBearing = (bearing) => {
  const third = TL.Field.FOUL_LINE_DEG / 3;
  return bearing < -third ? "left" : bearing > third ? "right" : "center";
};
// The field the play decided the ball went to (the result text's field).
function fieldOf(play) {
  return fieldOfBearing(TL.Field.bearing_of(play.sample(play.t_ball).ball));
}
const HIT_NAMES = ["", "Single", "Double", "Triple"];
const POSITION_NAMES = { P: "pitcher", C: "catcher", "1B": "first base", "2B": "second base", "3B": "third base",
  SS: "shortstop", LF: "left field", CF: "center field", RF: "right field" };
const CATCH_NAMES = { popup: "Popped", line_drive: "Lined", fly_ball: "Flied", ground_ball: "Lined" };
// A home run's name by the runs it brings in, and what a play with more than one out is called.
const HOMER_NAMES = ["", "Home run", "Two-run home run", "Three-run home run", "Grand slam"];
const MULTI_OUTS = { 2: "double play", 3: "triple play" };
function playText(play) {
  if (play.ruling === "error") return "Play not decided";
  if (play.scoring === "home_run") return `${HOMER_NAMES[play.runs]} to ${fieldOf(play)} field`;
  return playCall(play) + runsText(play.runs);
}
function playCall(play) {
  if (play.hit) {
    const name = play.scoring === "ground_rule_double" ? "Ground-rule double" : HIT_NAMES[play.bases];
    const out = play.out_how ? `, ${play.out_how}` : play.runner_out ? `, runner out at ${play.runner_out}` : "";
    return `${name} to ${fieldOf(play)} field${out}`;
  }
  if (play.outs > 1) return `${play.out_how === "caught" ? CATCH_NAMES[play.ball_type] : "Grounded"} into a ${MULTI_OUTS[play.outs]}`;
  if (play.scoring === "fielders_choice") return `Fielder's choice, runner out at ${play.runner_out}`;
  const position = code => Object.hasOwn(POSITION_NAMES, code) ? POSITION_NAMES[code] : "a fielder";
  if (play.scoring === "sacrifice_fly") return `Sacrifice fly to ${position(play.fielder)}`;
  if (play.out_how === "caught") return `${CATCH_NAMES[play.ball_type]} out to ${position(play.fielder)}`;
  const unassisted = play.out_how === "out unassisted at first";
  if (unassisted || play.out_how === "thrown out at first") {
    let fielder = play.fielder;
    if (!fielder && !unassisted) fielder = play.throws?.findLast(th => th.to_base === 1)?.by;
    return `Grounded out to ${position(fielder)}${unassisted ? ", unassisted" : ""}`;
  }
  // The batter put out past first with no hit credited.
  return play.out_how ? `Out: ${play.out_how}` : play.scoring || "Out";
}
