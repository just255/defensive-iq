ui.action.onclick=advance;
canvas.addEventListener('pointerdown',handlePointer);
ui.slow.onclick=()=>{
  slow=!slow;
  $('slow').setAttribute('aria-pressed',slow);
  updateUI();
};
$('level').onchange=selectLevel;
$('camera-toggle').onclick=()=>{
  const panel=$('adjustments');
  panel.hidden=!panel.hidden;
  $('camera-toggle').setAttribute('aria-expanded',!panel.hidden);
};
document.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>selectCamera(b.dataset.cam));
function openCameraMenu(open) {
  $('camera-menu').hidden=!open;
  $('camera-pill').setAttribute('aria-expanded',open);
}
$('camera-pill').onclick=()=>openCameraMenu($('camera-menu').hidden);
// A choice, or a tap anywhere else, closes it.
$('camera-menu').addEventListener('click',()=>openCameraMenu(false));
document.addEventListener('pointerdown',e=>{ if(!e.target.closest('.camera')) openCameraMenu(false); });
controls.forEach(el=>el.oninput=cameraSettings);
document.addEventListener('keydown',e=>{
  if(menu.open || playerCards.open || derbyMode.board.open || e.code!=='Space' || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input,button:not(#action,.chip)')) return;
  e.preventDefault();
  if(!e.repeat) advance();
});
