function cameraSettings() {
  if(menu.open) return menuCamera(performance.now());
  if(preset==='L') {
    // The orbit owns the camera; the preset readout does not apply.
    camera.updateProjectionMatrix();
    readouts.forEach(el=>el.textContent='–');
    render();
    return;
  }
  const [height,tilt,fill]=controls.map(el=>el.valueAsNumber);
  const rad=tilt*PI/180;
  const slope = y=>Math.tan(Math.atan2(y-height,back)-rad);
  camera.fov = 360/PI*Math.atan((slope(ZONE.top)-slope(ZONE.bottom))*50/fill);
  camera.near = PRESET_NEAR;
  camera.position.set(0,height,back);
  camera.rotation.set(rad,0,0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const pct=value=>(value*100).toFixed(1)+'%';
  const project=(x,y,z)=>v(x,y,z).project(camera);
  const [low,high]=[ZONE.bottom,ZONE.top].map(y=>project(PLATE_W/2,y,0));
  // Use mean width across the tapered frame, and the grass/wall seam at center field.
  const zw=(high.x+low.x)/2, zh=(high.y-low.y)/2;
  const feet=project(0,MOUND_H,-rubber),top=project(0,MOUND_H+PITCHER_HEIGHT,-rubber);
  const grass=project(0,0,PLATE_DEPTH-wall);
  $('dimensions').textContent=pct(zw)+' × '+pct(zh);
  $('ratio').textContent=(zw*camera.aspect/zh).toFixed(2);
  $('pitcher').textContent=pct((top.y-feet.y)*.5);
  $('horizon').textContent=pct(.5-.5*grass.y);
  const settings=[height.toFixed(3)+' m',tilt.toFixed(1)+'°',fill+'%'];
  controls.forEach((el,i)=>{
    el.nextElementSibling.textContent=settings[i];
    el.setAttribute('aria-valuetext',settings[i]);
  });
  render();
}
