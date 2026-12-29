// The settings sheet's Park row: the parks he can pick, and from the menu the way to build one. The pick is on as soon as no pitch is on its way.
const parkSelect = $('pick-park');
// Stands in the list while the park he picked is gone, or no park stands for it could not be loaded. A list tells only of a change, so choosing what
// it shows already would do nothing.
const noPick = new Option('Pick a park', '');
noPick.disabled = true;
parkSelect.onchange = () => {
  parkChoice.choose(parkSelect.value);
  parkScene.want(parkSelect.value);
  showPark();
};
// His pick, or why it is not on, or that it is not kept.
function showPark() {
  const says = $('park-says'), isOff = parkChoice.isLost || !!parkScene.failed && !parkScene.shown;
  says.textContent = parkScene.failed ? parkLoading.says()
    : parkChoice.isLost ? `The park you picked can’t be found. ${parkChoice.find(parkChoice.id).name} is on.`
    : parkChoice.isKept ? '' : 'That pick can’t be kept. It stays until the page closes.';
  says.hidden = !says.textContent;
  if (isOff) parkSelect.prepend(noPick);
  else noPick.remove();
  parkSelect.value = isOff ? noPick.value : parkChoice.id;
}
// Settings opens: another tab may have made, changed or deleted a park since. One that would not load is tried again only when he picks it.
function paintParkRow() {
  parkSelect.replaceChildren(...parkChoice.list.map(({ id, name }) => new Option(name, id)));
  if (!parkScene.failed) parkScene.want(parkChoice.id);
  showPark();
}
// From the cover of a park that could not be loaded.
function showParkRow() {
  settings.enter();
  parkSelect.scrollIntoView({ block: 'center' });
  parkSelect.focus();
}
parkScene.onChange(showPark);
$('settings-sheet').addEventListener('close', () => parkScene.settle());
$('build-park').onclick = () => settings.leave(openBuilder);
