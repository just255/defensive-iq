// The settings sheet's Hitting row (bb-1891): it shows the hitting in force, and a change takes over from the next swing judged.
const hittingSelect = $('hitting');
hittingSelect.value = hittingChoice.value;
hittingSelect.onchange = () => {
  hittingChoice.choose(hittingSelect.value);
  settings.addressEdited('contact');
  nameOvalSwitch();
  showReachSlider();
  repaintPill();
};
