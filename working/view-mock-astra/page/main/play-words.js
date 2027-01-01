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
const CATCH_NAMES = { popup: "Pop out", line_drive: "Lineout", fly_ball: "Flyout", ground_ball: "Lineout" };
// A home run's name by the runs it brings in, and what a play with more than one out is called.
const HOMER_NAMES = ["", "Home run", "2-run homer", "3-run homer", "Grand slam"];
const MULTI_OUTS = { 2: "Double play", 3: "Triple play" };
// Where a ball goes, said by the fielder who plays it.
const FIELDER_PLACES = { P: "the pitcher", C: "the catcher", "1B": "first", "2B": "second", "3B": "third",
  SS: "short", LF: "left", CF: "center", RF: "right" };
// Short enough for one line of the result card beside the widest numbers.
function playText(play) {
  if (play.ruling === "error") return "Play not decided";
  if (play.scoring === "home_run") return HOMER_NAMES[play.runs];
  if (play.scoring === "ground_rule_double") return "Ground-rule double";
  if (play.hit) return `${HIT_NAMES[play.bases]} to ${fieldOf(play)}`;
  if (play.outs > 1) return MULTI_OUTS[play.outs];
  if (play.scoring === "fielders_choice") return "Fielder's choice";
  const to = code => Object.hasOwn(FIELDER_PLACES, code) ? ` to ${FIELDER_PLACES[code]}` : "";
  if (play.scoring === "sacrifice_fly") return "Sac fly" + to(play.fielder);
  if (play.out_how === "caught") {
    const { ball_type, fielder } = play;
    const pop = ball_type === "fly_ball" && fielder && !TL.Defense.is_outfielder(fielder);
    return CATCH_NAMES[pop ? "popup" : ball_type] + to(fielder);
  }
  if (["thrown out at first", "out unassisted at first"].includes(play.out_how)) {
    return "Groundout" + to(play.fielder || play.throws?.findLast(th => th.to_base === 1)?.by);
  }
  // The batter put out past first with no hit credited.
  return "Out";
}
