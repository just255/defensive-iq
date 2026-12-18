function render() {
  const shake=!menu.open && mode==='derby' && preset!=='L' ? derbyMode.shake(performance.now()) : null;
  if(shake) {
    camera.position.x+=shake[0]; camera.position.y+=shake[1];
    camera.updateMatrixWorld();
  }
  derbyMode.warm();
  if(menu.open) return;
  renderer.render(scene,camera);
  drawOverlay();
  if(shake) {
    camera.position.x-=shake[0]; camera.position.y-=shake[1];
    camera.updateMatrixWorld();
  }
}
// The graphics memory came back after a phone dropped it: three has rebuilt its side, and a still picture needs drawing.
canvas.addEventListener('webglcontextrestored', () => menu.open ? menuCamera(performance.now()) : render());
function resize() {
  const {width,height}=canvas.getBoundingClientRect();
  renderer.setSize(width,height,false);
  viewWidth=width; viewHeight=height;
  overlay.width=canvas.width; overlay.height=canvas.height;
  ctx.setTransform(overlay.width/width,0,0,overlay.height/height,0,0);
  camera.aspect=width/height;
  cameraSettings();
}
