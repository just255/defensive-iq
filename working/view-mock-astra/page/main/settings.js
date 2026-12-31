const controlSelect = $('batting-controls');
const keptControls = keptChoice({ key: 'count.batting-controls', name: 'Controls', was: 'were', values: ['tap', 'hold'] });
controlSelect.value = keptControls.value;
const holdControls = () => controlSelect.value === 'hold';
controlSelect.onchange = () => {
  keptControls.choose(controlSelect.value);
  repaintPill();
};
// After a setting that changes what the approach pill offers, the words for a swing or the Aim row. Work the Count has none of them, and
// updateUI would rebuild its panel. In the menu nobody plays, whatever he played last.
function repaintPill() {
  if (!hittingChoice.locked) updateUI();
}

const settings = (() => {
  const sheet = $('settings-sheet'), slider = $('power-ring-size'), track = $('ring-slider');
  const { min, max } = RingSize.LIMITS;
  const percent = size => Math.round(size * 100);
  const share = size => (size - min) / (max - min) * 100 + '%';
  slider.min = percent(min);
  slider.max = percent(max);
  slider.step = 1;
  track.style.setProperty('--ring-default', share(RingSize.START));
  $('power-ring-start').textContent = percent(RingSize.START) + '%';

  // What does nothing in Work the Count is not offered there: Controls, and the power ring with its slider and its reset. In the menu they
  // stand again, whatever he played last. The Aim row goes by the same rule and one more (aim-setting.js).
  const gameRows = [controlSelect.parentElement, $('power-ring-percent').parentElement, track, $('settings-reset')];
  function paintGameRows() {
    for (const row of gameRows) row.hidden = hittingChoice.locked;
    ui.level.parentElement.hidden = ui.slow.parentElement.hidden = game.counted;
  }
  function paint() {
    slider.value = percent(ringSize.size);
    const value = slider.value + '%';
    $('power-ring-percent').textContent = value;
    slider.setAttribute('aria-valuetext', value);
    track.style.setProperty('--ring-fill', share(slider.valueAsNumber / 100));
    drawOverlay();
  }
  function clearAddressValue(name, state = history.state) {
    const address = new URL(location.href);
    if (!address.searchParams.has(name)) return false;
    address.searchParams.delete(name);
    history.replaceState(state, '', address);
    return true;
  }
  // The address values that a setting has replaced. The sheet is a step of its own in the history, so the address of the step
  // under it still has them: they are cleared there on leaving.
  // `closing`: the step back is asked for and has not come yet. `afterwards` is what to do once it has.
  let closing = false, afterwards = null, backdropPress = false, editedAddress = [];
  function addressEdited(name) {
    const edited = [...editedAddress, name];
    if (clearAddressValue(name, { ...history.state, editedAddress: edited })) editedAddress = edited;
  }
  function show() {
    editedAddress = history.state?.editedAddress ?? [];
    dropHold();
    sheet.showModal();
    document.body.setAttribute('data-settings', '');
    paintParkRow();
    paintGameRows();
    syncPitchPause();
    paint();
  }
  function leave(then = null) {
    if (closing) return;
    closing = true;
    afterwards = then;
    // If What's New is leaving too, wait for its step back before taking ours.
    if (!history.state?.news) history.back();
  }
  function onHistory(state) {
    // Over with this step in every case: the browser may have closed the sheet by itself before it came.
    const left = closing || !sheet.open && document.body.getAttribute('data-settings') === '', then = afterwards;
    closing = false;
    afterwards = null;
    if (state?.settings) {
      if (left) leave(then);
      else if (!sheet.open) show();
      return true;
    }
    if (!sheet.open && !left) return false;
    sheet.close();
    document.body.removeAttribute('data-settings');
    for (const name of editedAddress) clearAddressValue(name);
    backdropPress = false;
    editedAddress = [];
    syncPitchPause();
    if (!menu.open) drawOverlay();
    then?.();
    return true;
  }
  function changed() {
    addressEdited('ring');
    paint();
  }
  function enter() {
    if (sheet.open || closing) return;
    // Closed by the browser a moment ago, its step is still there.
    if (!history.state?.settings) menuStep({ ...history.state, settings: true });
    show();
  }
  $('open-settings').onclick = enter;
  $('settings-done').onclick = () => leave();
  $('settings-reset').onclick = () => { ringSize.reset(); changed(); };
  slider.oninput = () => { ringSize.save(slider.valueAsNumber / 100); changed(); };
  // While a finger is on the slider the sheet shows that row alone, so that the ring is seen whole.
  function sizing(on) {
    document.body.toggleAttribute('data-sizing', on);
    drawOverlay();
  }
  slider.onpointerdown = event => { slider.setPointerCapture(event.pointerId); sizing(true); };
  slider.onlostpointercapture = () => sizing(false);
  sheet.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  // A browser may close a dialog without asking first: that is the same way out.
  // The event comes a moment after: a sheet that is open again by then stays.
  sheet.addEventListener('close', () => { if (!sheet.open && history.state?.settings) leave(); });
  function outside(event) {
    const { left, top, right, bottom } = sheet.getBoundingClientRect();
    return event.target === sheet && (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom);
  }
  sheet.addEventListener('pointerdown', event => { backdropPress = outside(event); });
  sheet.addEventListener('click', event => { if (backdropPress && outside(event)) leave(); });
  return { get open() { return sheet.open; }, enter, onHistory, addressEdited, leave };
})();

function drawSettingsRing() {
  if (hittingChoice.locked) return;   // Work the Count has no ring to size
  // What the sheet shows: while the ring is sized its row alone. On a phone held sideways that row stands in the right half, and the ring goes beside it.
  // Where the field has less height over that row than the largest ring needs, the ring's foot stands between the row's two words.
  // At rest it is drawn only where it fits whole over the sheet.
  const sizing = document.body.hasAttribute('data-sizing');
  const field = canvas.getBoundingClientRect(), shown = $(sizing ? 'ring-label' : 'settings-sheet').getBoundingClientRect();
  const beside = sizing && shown.left > field.left + viewWidth / 2, right = beside ? shown.left - field.left : viewWidth;
  const top = Math.max(0, -field.top), bottom = beside ? viewHeight : Math.min(viewHeight, shown.top - field.top);
  if (bottom <= top) return;
  const room = bottom - top;
  const whole = (RING.radius + RING.rays.to + RING.rays.width) * ringSize.size;
  if (!sizing && room < 2 * whole) return;
  const y = Math.max(top + whole, Math.min(top + .65 * room, bottom - whole));
  drawPowerRing(right / 2, y, 1, RING_LOOKS.power, 1);
}
