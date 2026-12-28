// Debug view of swing geometry or the hit oval (Camera Adjust, or ?oval=1), at true size on the plate plane. A swing is shown
// the way it was judged; before one, the hitting in force decides.
// Before a swing the rings wait at zone center or follow the Work the Count picks. The geometric rings, his reach and the sweet spot in it, are then around
// the swing's own aim, his tap or the page's. The oval's rings show the sweet core, barrel, and weak contact. In
// review, the dashed ring shows the scaled tap and the solid rings show where timing slid it. In both views green is
// the best part and yellow the part around it.
// A ring stays where it is and is cut where his reach off the plate ends (plate-reach.js): its outer part at the end of the reach, what is inside that where
// contact stops being normal. The part a ball crosses in does not settle the result alone: on New, a ball off the inside edge is already weaker in the green, and the
// bat can pass under a high one in the yellow.
const OVAL_COLORS={core:'#7dffb2',barrel:'#ffe27a',ends:'#ff9d7a'};
const OVAL_TEXT_TOP=64;   // px from the canvas top, under the count
const LEAST_GREEN_IN=.5;   // New's green ring is left out when what the cut leaves of it is narrower than this, in: a leaf, no part of an oval to the eye
const ovalSwitch=$('show-oval');
function nameOvalSwitch() {
  ovalSwitch.previousSibling.textContent=hittingChoice.isNew ? 'Swing geometry ' : 'Hit oval ';
}
ovalSwitch.checked=query.get('oval')==='1';
ovalSwitch.onchange=()=>drawOverlay();
// Every place at most `endIn` in off the box, as offBoxIn measures it: the box that much bigger, with round corners. Its rim, counterclockwise.
function reachRim(endIn) {
  const {half_width,bottom,top}=ZONE;
  return [[half_width,top],[-half_width,top],[-half_width,bottom],[half_width,bottom]].flatMap(([x,y],corner)=>
    Array.from({length:19},(_,i)=>{
      const angle=(corner*18+i)*PI/36;
      return {x:x+endIn*IN*cos(angle),y:y+endIn*IN*sin(angle)};
    }));
}
// How far `p` is to the left of the line from `a` to `b`, times that line's length.
const leftOf=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
// The part of the outline `rim` within the outline `fence`: each side of the fence takes off what is beyond it. Neither outline has a dent, and the fence
// runs counterclockwise. Empty when they do not meet.
const cutTo=(rim,fence)=>fence.reduce((kept,a,i)=>{
  const b=fence[(i+1)%fence.length], within=p=>leftOf(a,b,p);
  if(kept.every(p=>within(p)>=0)) return kept;
  return kept.flatMap((p,j)=>{
    const q=kept[(j+1)%kept.length], here=within(p), next=within(q), share=here/(here-next);
    return [...(here>=0 ? [p] : []),...(here*next<0 ? [{x:mix(p.x,q.x,share),y:mix(p.y,q.y,share)}] : [])];
  });
},rim);
// Whether the outline `rim`, which has no dent, is less than `least` m wide, measured from one of its sides.
const isNarrower=(rim,least)=>rim.some((a,i)=>{
  const b=rim[(i+1)%rim.length];
  return rim.every(p=>leftOf(a,b,p)<least*Math.hypot(b.x-a.x,b.y-a.y));
});
// The oval's ring, as much of it as is at most `endIn` in off the box, or nothing when that is narrower than `leastIn` in.
function ovalRing(at,rx,ry,tilt,color,width,endIn,leastIn=0) {
  const rim=Array.from({length:72},(_,i)=>{
    const {x,y}=new TL.Vec2(rx*cos(i*PI/36),ry*sin(i*PI/36)).rotated(tilt);
    return {x:at.x+x,y:at.y+y};
  });
  const ring=cutTo(rim,reachRim(endIn));
  const shown=isNarrower(ring,leastIn*IN) ? [] : ring;
  trail([...shown,...shown.slice(0,1)].map(({x,y})=>v(x,y,0)),color,width);
}
function drawHitOval({phase,swing}) {
  const {normalIn,endIn}=PLATE_REACH;
  if(!ovalSwitch.checked || preset==='L' || phase==='play') return;
  if(swing ? !swing.contact.oval : hittingChoice.isNew) {
    const plan=swing ?? (mode==='slow' ? slowMode.pickGeometry() : null);
    const at=plan?.point ?? {x:0,y:(ZONE.bottom+ZONE.top)/2};
    const reach=plan?.reach ?? swingReachOval(at);
    const geometry=swing?.contact.geometry, labels=[];
    if(geometry) {
      const {leanDeg,attackDeg}=geometry;
      labels.push(['#fff3d8',`${swing.contact.contact ? 'First touch' : 'Planned pose'} · Bat lean ${Math.abs(leanDeg).toFixed(1)}°, upswing ${attackDeg.toFixed(1)}°`]);
    }
    ovalRing(at,reach.rx,reach.ry,reach.tilt,OVAL_COLORS.barrel,2,endIn);
    labels.push([OVAL_COLORS.barrel,`Contact oval ${(reach.rx/IN).toFixed(1)} in`]);
    const sweet=sweetSpotOf(reach);
    ovalRing(at,sweet.rx,sweet.ry,sweet.tilt,OVAL_COLORS.core,2,normalIn,LEAST_GREEN_IN);
    labels.push([OVAL_COLORS.core,`Sweet spot ${(sweet.rx/IN).toFixed(1)} in`]);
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
    ovalRing(read.aimed,size.rx,size.ry,size.tilt,OVAL_COLORS.barrel,1.25,normalIn);
    ctx.setLineDash([]);
    ctx.globalAlpha=1;
  }
  for(const [key,,rx,ry] of rings) ovalRing(at,rx,ry,size.tilt,OVAL_COLORS[key],2,key==='ends' ? endIn : normalIn);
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
