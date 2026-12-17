// Debug view of the hit oval (the Camera panel's "Hit oval", or ?oval=1), at true size on the plate plane. Three
// rings: the sweet core, the barrel, and the weak contact off its ends (HitOval.read). Before a tap the oval waits at
// the middle of the zone; after it, it sits where the scaled tap put it; in review the dashed one is the scaled tap's
// and the solid one is where timing slid it. The oval shows the bat's lean at the crossing after a tap.
const OVAL_COLORS={core:'#7dffb2',barrel:'#ffe27a',ends:'#ff9d7a'};
const OVAL_TEXT_TOP=64;   // px from the canvas top, under the count
const ovalSwitch=$('show-oval');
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
  const read=swing?.contact.oval, review=phase==='review';
  if(review && !read) return;
  const attack=swing?.contact.attack_deg ?? TL.Swing.attack_deg(TL.Swing.NORMAL);
  const lean=swing?.contact.lean_deg ?? TL.Launch.VBA_LEAGUE;
  const size=read?.shape ?? TL.HitOval.tilted(TL.HitOval.of_hitter(TL.HitOval.hitter_of(BATTER)),lean);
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
  ctx.font='600 11px system-ui,sans-serif';
  ctx.textAlign='left';
  const labels=rings.toReversed().map(([key,name,rx,ry])=>
    [OVAL_COLORS[key],`${name} ${(2*rx/IN).toFixed(1)} x ${(2*ry/IN).toFixed(1)} in`]);
  [...labels,['#fff3d8',`Bat lean ${Math.abs(lean).toFixed(1)}°, upswing ${attack.toFixed(1)}°`]].forEach(([color,text],i)=>{
    ctx.lineWidth=3;
    ctx.strokeStyle='#08191d';
    ctx.strokeText(text,10,OVAL_TEXT_TOP+15*i);
    ctx.fillStyle=color;
    ctx.fillText(text,10,OVAL_TEXT_TOP+15*i);
  });
  ctx.restore();
}
