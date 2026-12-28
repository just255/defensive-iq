// The settings sheet's Hitting row (bb-1891): it shows the hitting in force, and a change takes over from the next swing judged.
const hittingSelect = $('hitting');
const newOption = $('hitting-new'), newLabel = newOption.textContent;
function paintHitting() {
  const { locked, value } = hittingChoice;
  hittingSelect.disabled = locked;
  newOption.textContent = locked ? 'New' : newLabel;
  hittingSelect.value = value;
  $('hitting-note').textContent = locked ? 'Work the Count always uses New' : 'For Swing Away and Derby';
  nameOvalSwitch();
  showReachSlider();
}
paintHitting();
hittingSelect.onchange = () => {
  if (!hittingChoice.choose(hittingSelect.value)) return paintHitting();
  settings.addressEdited('contact');
  paintHitting();
  repaintPill();
};
