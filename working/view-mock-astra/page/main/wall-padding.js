const padding=group(sky), terraces=group(sky,0,3), lights=group(sky);
{
  const wallParts=steelwork(padding,.73), {bay,box}=wallParts;
  for(let i=-40;i<=40;i++) {
    bay(i*.02,PARK_PLAN_RADIUS);
    box(0,1.47,-.21,2.01,2.94,.32,0x123038);
    box(0,1.47,-.13,1.958,2.94,.26,i%3?0x285659:0x275355);
    box(-.955,1.5,.008,.04,2.78,.018,0x497072);
    box(0,2.93,-.14,2.012,.14,.42,0xffc062);
  }
  wallParts.finish();
  bendStands(padding);

  // A pair of painted wordmarks on the padding, out past the zone corners.
  const lettering=paint(1024,256,(g,w,h)=>{
    g.font='italic 900 176px system-ui, sans-serif';
    const label='THE COUNT', m=g.measureText(label);
    g.translate(w*.49,h*.86);g.scale(w*.96/m.width,h*.72/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent));
    g.fillStyle='#eabc79';g.fillText('THE',-m.width/2,0);
    g.fillStyle='#c6dad1';g.fillText('COUNT',m.width/2-g.measureText('COUNT').width,0);
  });
  const sign=new THREE.MeshBasicMaterial({map:lettering,transparent:true,depthWrite:false,opacity:.82});
  const board=new THREE.PlaneGeometry(8.35,1.92);
  for(const side of [-1,1]) {
    const angle=side*.216, {share}=fenceAtAngle(angle);
    const radius=PARK_PLAN_RADIUS*share-.18;
    const x=sin(angle), z=-cos(angle);
    const face=COUNT_PARK.wall_normal(new TL.Vec2(x,z));
    const wordmark=mesh(padding,board,sign,radius*x,1.46,radius*z);
    wordmark.rotation.y=Math.atan2(face.x,face.z);
    wordmark.scale.y=1.12;
  }
}
