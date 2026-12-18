const HIT_TYPES = {
  ground: { label: 'Ground ball', launch: 0 },
  line: { label: 'Line drive', launch: 17 },
  fly: { label: 'Fly ball', launch: 28 }
};

// Work the Count and Swing Away use the same swing choices and chips.
function battingChips(group, options, selected) {
  return Object.entries(options).map(([key, { label }]) =>
    `<button type="button" class="chip" data-pick="${group}" data-value="${key}" aria-pressed="${key === selected}">${label}</button>`).join('');
}

const battingOptions = (() => {
  const makePicker = (id, group, options, initial) => {
    const picker = $(id);
    let selected = initial;
    picker.querySelector('.row').innerHTML = battingChips(group, options, selected);
    picker.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || picker.disabled) return;
      selected = button.dataset.value;
      picker.querySelectorAll('button').forEach(chip => chip.setAttribute('aria-pressed', chip === button));
    });
    return { picker, get selected() { return selected; } };
  };
  const swings = makePicker('tap-swing-picker', 'swing', Hold.SWINGS, 'normal');
  const hits = makePicker('auto-hit-picker', 'hit', HIT_TYPES, 'line');
  return {
    get swing() { return swings.selected; },
    get launch() { return HIT_TYPES[mode === 'derby' ? 'fly' : hits.selected].launch; },
    paint(underway) {
      swings.picker.hidden = mode !== 'live' || holdControls();
      hits.picker.hidden = mode !== 'live' || !holdControls();
      swings.picker.disabled = hits.picker.disabled = underway;
    }
  };
})();
