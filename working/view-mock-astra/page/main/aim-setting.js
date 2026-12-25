// The settings sheet's Aim row (bb-1952): it shows the aim in force, and a change takes over from the next swing.
const aimSelect = $('aim');
aimSelect.value = aimChoice.value;
aimSelect.onchange = () => {
  aimChoice.choose(aimSelect.value);
  settings.addressEdited('aim');
  repaintPill();
};
// A hold always aims itself, and guessing the spot is Work the Count's game, so neither has the row. It waits out a pitch under way.
function paintAimRow(underway) {
  aimSelect.parentElement.hidden = holdControls() || mode === 'slow';
  aimSelect.disabled = underway;
}
