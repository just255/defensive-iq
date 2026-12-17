function selectCamera(key) {
  preset=key;
  const look=key==='L';
  syncOrbit();
  $('park').dataset.look=String(look);
  controls.forEach(el=>el.disabled=look);
  document.querySelectorAll('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.cam));
  updateUI();
  if(look) return lookAround();
  const close=key==='A';
  back=close?1.3:1.34;
  $('height').value=close ? ZONE.top-.095 : ZONE.top+.10;
  $('tilt').value=close?-4.7:-14.5;
  $('fill').value=close ? 54 : 24;
  cameraSettings();
}
