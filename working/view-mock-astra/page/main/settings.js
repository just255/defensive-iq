const controlSelect = $('batting-controls');
const BATTING_CONTROLS_KEY = 'count.batting-controls';
try {
  if (deviceStore.getItem(BATTING_CONTROLS_KEY) === 'hold') controlSelect.value = 'hold';
} catch (error) {
  console.warn(`Controls could not be read (${error.message})`);
}
const holdControls = () => controlSelect.value === 'hold';
controlSelect.onchange = () => {
  try {
    deviceStore.setItem(BATTING_CONTROLS_KEY, controlSelect.value);
  } catch (error) {
    console.warn(`Controls were not saved (${error.message})`);
  }
  if (mode !== 'slow') updateUI();
};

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

  function paint() {
    slider.value = percent(ringSize.size);
    const value = slider.value + '%';
    $('power-ring-percent').textContent = value;
    slider.setAttribute('aria-valuetext', value);
    track.style.setProperty('--ring-fill', share(slider.valueAsNumber / 100));
    drawOverlay();
  }
  function clearAddressSize(state = history.state) {
    const address = new URL(location.href);
    if (!address.searchParams.has('ring')) return false;
    address.searchParams.delete('ring');
    history.replaceState(state, '', address);
    return true;
  }
  let closing = false, backdropPress = false, editedOverride = false;
  function show() {
    editedOverride = !!history.state?.editedRingOverride;
    dropHold();
    sheet.showModal();
    document.body.setAttribute('data-settings', '');
    syncPitchPause();
    paint();
  }
  function leave() {
    if (closing) return;
    closing = true;
    history.back();
  }
  function onHistory(state) {
    if (state?.settings) {
      if (!sheet.open) show();
      return true;
    }
    if (!sheet.open) return false;
    sheet.close();
    document.body.removeAttribute('data-settings');
    if (editedOverride) clearAddressSize();
    closing = backdropPress = editedOverride = false;
    syncPitchPause();
    if (!menu.open) drawOverlay();
    return true;
  }
  function changed() {
    if (clearAddressSize({ ...history.state, editedRingOverride: true })) editedOverride = true;
    paint();
  }
  $('open-settings').onclick = () => {
    if (sheet.open) return;
    history.pushState({ ...history.state, settings: true }, '');
    show();
  };
  $('settings-done').onclick = leave;
  $('settings-reset').onclick = () => { ringSize.reset(); changed(); };
  slider.oninput = () => { ringSize.save(slider.valueAsNumber / 100); changed(); };
  sheet.addEventListener('cancel', event => { event.preventDefault(); leave(); });
  function outside(event) {
    const { left, top, right, bottom } = sheet.getBoundingClientRect();
    return event.target === sheet && (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom);
  }
  sheet.addEventListener('pointerdown', event => { backdropPress = outside(event); });
  sheet.addEventListener('click', event => { if (backdropPress && outside(event)) leave(); });
  return { get open() { return sheet.open; }, onHistory };
})();

function drawSettingsRing() {
  const field = canvas.getBoundingClientRect(), sheet = $('settings-sheet').getBoundingClientRect();
  const top = Math.max(0, -field.top), bottom = Math.min(viewHeight, sheet.top - field.top);
  if (bottom <= top) return;
  const room = bottom - top;
  const edge = Math.min(room / 2, (RING.radius + RING.rays.to + RING.rays.width) * ringSize.size);
  const y = clamp(top + .65 * room, top + edge, bottom - edge);
  drawPowerRing(viewWidth / 2, y, 1, RING_LOOKS.power, 1);
}
