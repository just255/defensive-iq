// What each hit asks of the bat. Standard gives a swing the page aims its `launch`, degrees. The New bat is sent `aimUpIn` inches over the ball, and
// its whole swing comes `meetMs` later, so it meets the ball deeper. Which way each goes is no part of the hit (bat-turn.js).
const HIT_TYPES = {
  ground: { label: 'Ground ball', launch: 0, aimUpIn: 1.25, meetMs: 6 },
  line: { label: 'Line drive', launch: 17, aimUpIn: .35, meetMs: 0 },
  fly: { label: 'Fly ball', launch: 28, aimUpIn: -.35, meetMs: 0 }
};

// Work the Count uses the same swing choices as Swing Away.
function battingChips(group, options, selected) {
  return Object.entries(options).map(([key, { label }]) =>
    `<button type="button" class="chip" data-pick="${group}" data-value="${key}" aria-pressed="${key === selected}">${label}</button>`).join('');
}

const battingOptions = (() => {
  const picker = $('approach-picker'), pill = $('approach-pill');
  const label = $('approach-label'), grid = $('approach-grid'), dropdown = fieldDropdown(pill);
  const swings = Object.entries(Hold.SWINGS).map(([key, { label }]) => [key, label]);
  const hits = ['fly', 'line', 'ground'].map(key => [key, HIT_TYPES[key].label]);
  // `offer` is what he picks here: the 'hit' on a hold, whose length is the swing; the 'swing' on a Standard tap
  // that he aims, which has no hit type; 'both' on a New tap and on any tap the page aims.
  let swing = 'normal', hit = 'line', offer;
  const offered = () => holdControls() ? 'hit' : hittingChoice.isNew || aimChoice.isAutomatic ? 'both' : 'swing';
  const selectedSwing = () => mode === 'derby' ? 'power' : swing;
  const selectedHit = () => HIT_TYPES[mode === 'derby' ? 'fly' : hit];

  function paintPick() {
    const { label: hitLabel } = selectedHit();
    const { label: swingLabel } = Hold.SWINGS[selectedSwing()];
    label.textContent = offer === 'swing' ? swingLabel : offer === 'hit' ? hitLabel : `${swingLabel} · ${hitLabel}`;
    pill.setAttribute('aria-label', `Approach: ${label.textContent}`);
    grid.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', (offer === 'swing' || button.dataset.hit === hit) && (offer === 'hit' || button.dataset.swing === swing));
    });
  }
  const oneRow = (group, names) =>
    names.map(([key, name]) => `<button type="button" class="chip" data-${group}="${key}">${name}</button>`).join('');
  const swingsByHits = () => '<span></span>' + swings.map(([, name]) => `<span class="head">${name}</span>`).join('') +
    hits.map(([key, name]) => `<span class="row-head">${name}</span>` + swings.map(([choice, swingLabel]) =>
      `<button type="button" class="chip" data-hit="${key}" data-swing="${choice}">${swingLabel}<small>${name}</small></button>`).join('')).join('');

  grid.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || pill.disabled) return;
    // What this menu does not offer stays as it was picked.
    hit = button.dataset.hit ?? hit;
    swing = button.dataset.swing ?? swing;
    paintPick();
  });

  return {
    get swing() { return selectedSwing(); },
    get hit() { return selectedHit(); },
    paint(underway) {
      picker.hidden = mode === 'slow';
      pill.disabled = underway || mode === 'derby';
      if (picker.hidden || pill.disabled) dropdown.close();
      const next = offered();
      if (offer !== next) {
        offer = next;
        // `hit-only` lays one row of three out in equal columns.
        grid.classList.toggle('hit-only', offer !== 'both');
        grid.innerHTML = offer === 'both' ? swingsByHits() : oneRow(offer, offer === 'hit' ? hits : swings);
      }
      paintPick();
    }
  };
})();
