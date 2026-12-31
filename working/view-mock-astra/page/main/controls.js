ui.action.onclick=advance;
canvas.addEventListener('pointerdown',handlePointer);
canvas.addEventListener('pointermove',moveHold);
canvas.addEventListener('pointerup',letGo);
canvas.addEventListener('pointercancel',cancelHold);
canvas.addEventListener('lostpointercapture',cancelHold);
addEventListener('blur',dropHold);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) dropHold();
  syncPitchPause();
});
// A long press is a load, never the phone's menu.
canvas.addEventListener('contextmenu',event=>event.preventDefault());
ui.slow.onclick=()=>{
  if(game.counted) return;
  slow=!slow;
  $('slow').setAttribute('aria-pressed',slow);
  updateUI();
};
$('level').onchange=()=>{ if(!game.counted) selectLevel(); };
$('camera-toggle').onclick=()=>{
  const panel=$('adjustments');
  panel.hidden=!panel.hidden;
  $('camera-toggle').setAttribute('aria-expanded',!panel.hidden);
};
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>selectCamera(b.dataset.cam));
function fieldDropdown(pill) {
  const menu = $(pill.getAttribute('aria-controls'));
  const setOpen = open => {
    menu.hidden = !open;
    pill.setAttribute('aria-expanded', open);
  };
  pill.onclick = () => setOpen(menu.hidden);
  menu.addEventListener('click', event => {
    const button = event.target.closest('button:enabled');
    if (menu.hidden || !button) return;
    const focused = document.activeElement === button;
    setOpen(false);
    // Return keyboard focus to the pill. After a pointer pick, Space is available to pitch.
    if (focused && event.detail === 0) pill.focus();
    else if (focused) button.blur();
  });
  const closeOutside = event => {
    if (!menu.hidden && !pill.parentElement.contains(event.target)) setOpen(false);
  };
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
  pill.parentElement.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || menu.hidden) return;
    setOpen(false);
    pill.focus();
  });
  return { close: () => setOpen(false) };
}
fieldDropdown($('camera-pill'));
controls.forEach(el=>el.oninput=cameraSettings);
document.addEventListener('keydown',e=>{
  if(pitchWaiting() || !$('swing-end').hidden || menu.open || playerCards.open || derbyMode.board.open || e.code!=='Space' || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input,button:not(#action,.chip)')) return;
  e.preventDefault();
  if(!e.repeat) advance();
});
