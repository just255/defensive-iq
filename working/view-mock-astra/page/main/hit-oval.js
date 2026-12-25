// Debug view of swing geometry or the hit oval (Camera Adjust, or ?oval=1), at true size on the plate plane. A swing is shown
// the way it was judged; before one, the hitting in force decides.
// Both wait at the middle of the zone before a tap. The geometric rings, his reach and the sweet spot in it, are then around
// the swing's own aim, his tap or the page's. The oval's rings show the sweet core, barrel, and weak contact. In
// review, the dashed ring shows the scaled tap and the solid rings show where timing slid it. In both views green is
// the best part and yellow the part around it.
const OVAL_COLORS={core:'#7dffb2',barrel:'#ffe27a',ends:'#ff9d7a'};
const OVAL_TEXT_TOP=64;   // px from the canvas top, under the count
const ovalSwitch=$('show-oval');
function nameOvalSwitch() {
  ovalSwitch.previousSibling.textContent=hittingChoice.isNew ? 'Swing geometry ' : 'Hit oval ';
}
nameOvalSwitch();
ovalSwitch.checked=query.get('oval')==='1';
ovalSwitch.onchange=()=>drawOverlay();
function ovalRing(at,rx,ry,tilt,color,width) {
  trail(Array.from({length:73},(_,i)=>{
    const rim=new TL.Vec2(rx*cos(i*PI/36),ry*sin(i*PI/36)).rotated(tilt);
    return v(at.x+rim.x,at.y+rim.y,0);
  }),color,width);
}
function drawHitOval({phase,swing}) {
  if(!ovalSwitch.checked || preset==='L' || phase==='play') return;
  if(swing ? !swing.contact.oval : hittingChoice.isNew) {
    const at=swing?.point ?? {x:0,y:(ZONE.bottom+ZONE.top)/2};
    const reach=swing ? swing.reach : swingReachOval(at);
    const geometry=swing?.contact.geometry, labels=[];
    if(geometry) {
      const {leanDeg,attackDeg}=geometry;
      labels.push(['#fff3d8',`${swing.contact.contact ? 'First touch' : 'Planned pose'} · Bat lean ${Math.abs(leanDeg).toFixed(1)}°, upswing ${attackDeg.toFixed(1)}°`]);
    }
    if(reach) {
      ovalRing(at,reach.rx,reach.ry,reach.tilt,OVAL_COLORS.barrel,2);
      labels.push([OVAL_COLORS.barrel,`Reach ${(reach.rx/IN).toFixed(1)} in`]);
      const sweet=sweetSpotOf(reach);
      ovalRing(at,sweet.rx,sweet.ry,sweet.tilt,OVAL_COLORS.core,2);
      labels.push([OVAL_COLORS.core,`Sweet spot ${(sweet.rx/IN).toFixed(1)} in`]);
    }
    drawSwingReadout(labels);
    return;
  }
  const read=swing?.contact.oval, review=phase==='review';
  if(review && !read) return;
  const attack=swing?.contact.attack_deg ?? TL.Swing.attack_deg(TL.Swing.NORMAL);
  const size=read?.shape ?? TL.HitOval.tilted(TL.HitOval.of_hitter(TL.HitOval.hitter_of(BATTER)),TL.Launch.VBA_LEAGUE);
  const lean=size.tilt*180/PI;
  const at=read ? review ? read.centre : read.aimed : {x:0,y:(ZONE.bottom+ZONE.top)/2};
  const rings=[['ends','Weak, off the ends',size.rx*TL.HitOval.TAPER_X,size.ry],['barrel','Barrel',size.rx,size.ry],
    ['core','Sweet core',size.core_rx,size.core_ry]];
  ctx.save();
  if(read && review) {
    ctx.setLineDash([4,4]);
    ctx.globalAlpha=.6;
    ovalRing(read.aimed,size.rx,size.ry,size.tilt,OVAL_COLORS.barrel,1.25);
    ctx.setLineDash([]);
    ctx.globalAlpha=1;
  }
  for(const [key,,rx,ry] of rings) ovalRing(at,rx,ry,size.tilt,OVAL_COLORS[key],2);
  const labels=rings.toReversed().map(([key,name,rx,ry])=>
    [OVAL_COLORS[key],`${name} ${(2*rx/IN).toFixed(1)} x ${(2*ry/IN).toFixed(1)} in`]);
  ctx.restore();
  drawSwingReadout([...labels,['#fff3d8',`Bat lean ${Math.abs(lean).toFixed(1)}°, upswing ${attack.toFixed(1)}°`]]);
}

function drawSwingReadout(labels) {
  ctx.save();
  const top = mode === 'slow' ? OVAL_TEXT_TOP :
    Math.max(OVAL_TEXT_TOP, $('field-spot').getBoundingClientRect().bottom - canvas.getBoundingClientRect().top + 14);
  ctx.font='600 11px system-ui,sans-serif';
  ctx.textAlign='left';
  labels.forEach(([color,text],i)=>{
    ctx.lineWidth=3;
    ctx.strokeStyle='#08191d';
    ctx.strokeText(text,10,top+15*i);
    ctx.fillStyle=color;
    ctx.fillText(text,10,top+15*i);
  });
  ctx.restore();
}
