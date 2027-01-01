function render() {
  const shake=!menu.open && mode==='derby' && preset!=='L' ? derbyMode.shake(performance.now()) : null;
  if(shake) {
    camera.position.x+=shake[0]; camera.position.y+=shake[1];
    camera.updateMatrixWorld();
  }
  derbyMode.warm();
  if(menu.open) return;
  if(playsFromAbove.redrawTrot()) return;
  renderer.render(scene,camera);
  frameSteps.mark('park');
  drawOverlay();
  frameSteps.mark('lines');
  if(shake) {
    camera.position.x-=shake[0]; camera.position.y-=shake[1];
    camera.updateMatrixWorld();
  }
}
// Draws the menu or the game as it is, after a change that no frame follows.
function drawNow() {
  if (menu.open) menuCamera(performance.now());
  else render();
}
// The graphics memory came back after a phone dropped it: three has rebuilt its side, and a still picture needs drawing.
canvas.addEventListener('webglcontextrestored', drawNow);
function resize() {
  const {width,height}=canvas.getBoundingClientRect();
  renderer.setSize(width,height,false);
  viewWidth=width; viewHeight=height;
  overlay.width=canvas.width; overlay.height=canvas.height;
  ctx.setTransform(overlay.width/width,0,0,overlay.height/height,0,0);
  camera.aspect=width/height;
  cameraSettings();
}
