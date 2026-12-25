// ---- The derby hitter's card: his photo, the three ratings to change, and the nine to pick from ----
// Only the card and the names. Where they are shown, and what a pick or a change means for the round, is step-out.js's.
const hitterCard = (() => {
  const { PLAYERS, POSITIONS, RATINGS, own, changed, lastName } = Lineup;
  // A slider within CATCH points of his own rating stops there, once in each drag, so his own number is easy to find again.
  const CATCH = 2;
  let drag = null;

  const share = value => value / 99;
  const slider = man => ([rating, label]) => `<label class="rating" data-row="${rating}" style="--own:${share(own(man, rating))}"><span>${label}</span>
      <span class="slide"><input type="range" min="0" max="99" data-rating="${rating}" value="${man[rating]}"></span><output><b></b><small></small></output></label>`;
  const card = man => `<section class="hitter-card" style="--kit:${CARD_KITS.bat}">${cardFace({ photo: man.photo, no: man.no, role: POSITIONS[man.pos], name: man.name })}
      <div class="ratings">${Object.entries(RATINGS).map(slider(man)).join('')}<button class="undo" data-do="undo">Put his ratings back</button></div></section>`;
  const names = shown => `<div class="nine">${PLAYERS.map((man, i) => `<button data-n="${i}" aria-pressed="${i === shown}">${lastName(man)}<small></small></button>`).join('')}</div>`;

  // The numbers, in place: writing the card anew would end the drag that changed them.
  function refresh(root, shown) {
    const man = PLAYERS[shown];
    for (const rating of Object.keys(RATINGS)) {
      const row = root.querySelector(`[data-row=${rating}]`), value = man[rating], came = own(man, rating);
      row.style.setProperty('--at', share(value));
      row.querySelector('input').value = value;
      row.querySelector('b').textContent = value;
      row.querySelector('small').textContent = value === came ? '' : `was ${came}`;
    }
    root.querySelector('.undo').disabled = !changed(man);
    PLAYERS.forEach((each, i) => { root.querySelector(`[data-n="${i}"] small`).textContent = `Power ${each.power}`; });
  }

  // Where a drag starts. One that starts at his own rating is not held there.
  function grab(input, man) {
    const { rating } = input.dataset, came = own(man, rating);
    drag = { rating, came, held: false, spent: input.valueAsNumber === came };
  }
  // The rating the slider stands for now. The keyboard has no drag, so each of its steps counts as it is.
  function reading(input) {
    const value = input.valueAsNumber;
    if (!drag || drag.rating !== input.dataset.rating || drag.spent) return value;
    if (Math.abs(value - drag.came) <= CATCH) {
      drag.held = true;
      return drag.came;
    }
    drag.spent = drag.held;
    return value;
  }

  // Sets the ratings of the man in slot `shown()` as his sliders in `root` move, and calls `changedOne` after each.
  function listen(root, shown, changedOne) {
    root.addEventListener('pointerdown', ({ target }) => { if (target.matches('input[data-rating]')) grab(target, PLAYERS[shown()]); });
    for (const end of ['pointerup', 'pointercancel', 'change']) root.addEventListener(end, () => { drag = null; });
    root.addEventListener('input', ({ target }) => {
      rateHitter(shown(), target.dataset.rating, reading(target));
      changedOne();
    });
  }
  function undo(shown) {
    for (const rating of Object.keys(RATINGS)) rateHitter(shown, rating, own(PLAYERS[shown], rating));
  }
  return { html: (shown, between) => card(PLAYERS[shown]) + between + names(shown), refresh, listen, undo };
})();
