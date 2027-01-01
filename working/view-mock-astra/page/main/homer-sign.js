// Off: the field stays clear, and the result card alone says the distance.
const HOMER_SIGN_ENABLED = false;

// One announcement as the ball clears the fence. Leave it up through the review.
const homerSign = (() => {
  const sign = $('homer-sign');
  sign.hidden = !HOMER_SIGN_ENABLED;
  let distance = '';
  function show(play, t) {
    if (distance || mode === 'derby' || play.ruling !== 'home_run' || t < play.t_ball) return;
    distance = `${derbyMode.feetOf(play, game.swing.contact)} ft`;
    if (HOMER_SIGN_ENABLED) sign.innerHTML = `<h2>${HOMER_NAMES[play.runs]}!</h2><p>${distance}</p>`;
  }
  function clear() {
    if (distance) sign.innerHTML = distance = '';
  }
  return { show, clear, get distance() { return distance; } };
})();
