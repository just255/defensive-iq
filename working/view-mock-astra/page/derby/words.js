// What a Home Run Derby pitch came to, for the result card. `feet` is a homer's distance, 0 for every other pitch.
function derbyText({ pitch, swing, play }, feet) {
  if (!swing) return pitch.inZone ? 'Let it go' : 'Good take, outside the zone';
  if (feet) return `Gone! ${feet} feet`;
  if (!swing.contact.contact) return 'Swung through it';
  if (!play || play.ruling === 'foul') return 'Foul ball';
  const kind = BALL_TYPE_NAMES[play.ball_type];
  if (play.ball_type === TL.BallType.GROUND_BALL) return kind;
  // Where the ball came down or was caught: what the player just saw (`struck` cut the play there).
  return `${kind}, ${Math.round(TL.Field.ground_distance(play.sample(play.t_end).ball) * Derby.FEET_PER_M)} feet`;
}
