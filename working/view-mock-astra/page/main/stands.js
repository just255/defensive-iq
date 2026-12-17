// The stands' row step (rise, run), shared by bleachers() and the stand behind home (parkHome).
const STAND_STEP = Object.freeze({rise:.34, run:.81});
// Seated spectators on stepped rows: one quad per row cut from the `spectators` atlas, all rows in one mesh.
// Shared by bleachers() and the stand behind home (parkHome); `rand` is the caller's stream.
function crowd(rand) {
  const points=[],uv=[],indices=[];
  // One row seated on a step at height y, d back in the frame `local(x,y,d)`, from x1 to x2.
  function row(local,x1,x2,y,d) {
    const a=points.length/3;
    points.push(...local(x1,y,d+.26),...local(x2,y,d+.26),...local(x2,y+.97,d+.26),...local(x1,y+.97,d+.26));
    const v0=Math.floor(rand()*8)/8,u0=rand()*.33, u1=u0+(x2-x1)/21;
    uv.push(u0,v0,u1,v0,u1,v0+.124,u0,v0+.124);
    indices.push(a,a+1,a+2,a,a+2,a+3);
  }
  function finish(parent) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    return mesh(parent,geo,new THREE.MeshBasicMaterial({color:0xabb6bf,map:spectators,alphaTest:.43}));
  }
  return {row,finish};
}

// Each stepped row carries its own cutout of seated spectators. Reuse the
// same atlas on the straight foul-line tiers and the outfield bleachers.
const spectators=paint(1024,512,(g,w,h)=>{
  const rand=randomStream(4412);
  const shirts=['#b4cdd1','#648eac','#e8b772','#e08968','#91abbc','#fff0cd','#529590','#516e8e'];
  const oval=(x,y,rx,ry,c)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,0,0,2*PI);g.fill();
  };
  for(let row=0;row<8;row++) {
    const bottom=64*(row+1);
    g.fillStyle='#172f40';g.fillRect(0,bottom-24,w,24);
    for(let i=0;i<40;i++) {
      const x=13+i*25.6,y=bottom-36-rand()*10;
      oval(x,bottom-17,11,13,'#35586a');
      if(rand()<.22) continue;
      g.globalAlpha=.36+.55*rand();
      const shirt=shirts[Math.floor(rand()*shirts.length)];
      oval(x,y+19,11,13,shirt);
      oval(x+1,y+3,6,8,rand()<.55?'#f4bb87':'#a46950');
      oval(x,y-2,7,4,rand()<.34?shirt:'#203143');
      g.globalAlpha=1;
    }
  }
});
{
  const seats=steelwork(terraces), {bay,box,beam}=seats;
  const rand=randomStream(561), crowdRows=crowd(rand);
  // Each bay has a solid front and ends, raked concrete steps, an aisle
  // and a guardrail on both landings. The canopy only covers some sections.
  function bleachers(angle,radius,width,rows,base,canopy,curved,offset=0) {
    bay(angle,radius,offset);
    const local=(x,y,d)=>[(x+offset)*cos(angle)+(radius+d)*sin(angle),y,(x+offset)*sin(angle)-(radius+d)*cos(angle)];
    const step=STAND_STEP.rise, run=STAND_STEP.run, top=base+step*rows, depth=run*rows;
    box(0,base-1.46,-depth/2,width,3,depth,0x112b38);
    for(let i=0;i<rows;i++) {
      const d=i*run, y=base+i*step, w=width*(curved?1+d/radius:1);
      box(0,(y+base)/2-.09,-d-run/2,w,y-base+.18,run+.012,0x243e50);
      box(-w/2+.48,y+.026,-d-run/2,.96,.07,run,0x92a19f);
      box(-w/2+.48,y-.11,-d,.96,.22,.09,0x485c64);
      crowdRows.row(local,-w/2+.97,w/2-.18,y,d);
    }
    for(const [y,d] of [[base,0],[top,depth]]) {
      const w=width*(curved?1+d/radius:1);
      for(let i=0;i<6;i++) box(w*(i/6-.5),y+.48,-d,.068,1.05,.077,0x819397);
      box(0,y+.97,-d,w,.083,.098,0x9baeb0);
      box(0,y+.48,-d,w,.05,.06,0x536c75);
    }
    for(const edge of [-1,1]) box(edge*(width/2-.1),base+.18,-depth/2,.14,1,depth,0x55717a);
    box(0,base-.05,.06,width,.54,.28,0x213f4c);
    box(0,base+.22,.09,width,.071,.31,0xa5c1be);
    if(!canopy) return;
    const w=width*(curved?1+depth/radius:1), roof=top+2.44;
    box(0,top-.59,-depth-1,w,3.6,2,0x132a39);
    for(let k=0;k<10;k++) {
      const x=w*(k/10-.45);
      box(x,top+1.49,-depth-.7,w*.083,1.36,.3,rand()<.3?0x35525b:0x87644a);
      box(x,top+1.94,-depth-.48,w*.078,.24,.16,0xffde99);
    }
    for(const x of [-w*.45,w*.45]) {
      box(x,top+1.13,-depth+.12,.19,2.52,.24,0x203944);
      beam(x,top+1.47,x*.82,roof,-depth+.12,.14,0x324852);
    }
    box(0,roof,-depth+.5,w,.32,6,0x182f41);
    box(0,roof+.23,-depth+.5,w,.15,6.1,0x75949c);
    box(0,roof-.2,-depth+3.44,w*.93,.085,.12,0xfcd28a);
  }
  for(const s of [-1,1]) {
    // Straight, level sections stop squarely at the open center-field gap.
    for(let n=0;n<6;n++) {
      const a=s*(.167+n*.112);
      bleachers(a,102,11.43,8,.25,n===1||n===(s>0?3:2)||n===5,true);
    }
    // Small folded pennants over the aisle ends, blowing toward right field.
    for(const a of [.128,.249,.465,.66]) {
      bay(a*s,110);
      const y=a===.249?8.36:7.82;
      box(0,y/2,0,.085,y,.09,0xadc4c3);
      const amber=a===.128||a===.465;
      beam(.03,y-.4,.72,y-.29,0,.71,amber?0xf1be78:0xd97856);
      beam(.69,y-.29,1.38,y-.43,-.04,.56,amber?0xd3965b:0xb8624c);
      beam(1.34,y-.43,1.77,y-.41,.02,.37,amber?0xf3c77d:0xdc8965);
    }
    bay(s*PI/4,PARK_PLAN_RADIUS);
    box(0,4.16,0,.16,14.32,.19,0xf1b558);
    box(-s*.38,7.86,0,.63,6.76,.09,0xc99541);
    // Concrete return from the corner of the bleachers to foul territory.
    bay(s*PI/4,99);
    box(s*6,-1.44,0,12,5.1,.42,0x173a42);
    seats.finish();
    // Keep the foul-line tiers in separate batches so the frustum can
    // cull them on the phone. They enter at the edges of wider views.
    for(let i=0;i<6;i++) {
      const side=s*PI*3/4, offset=-s*(13+i*15);
      bleachers(side,11,15,14,-1.55,false,false,offset);
      bleachers(side,22,15,8,5.6,true,false,offset);
      if(i%2===1) seats.finish();
    }
  }
  // Unlit, low batter's eye. No seating or signage behind the mound.
  bay(0,101);
  box(0,-.3,0,15,6.2,.46,0x102b33);
  box(0,2.8,0,15.3,.13,.53,0x3d5c62);
  for(let x=-7.5;x<=7.5;x+=3) box(x,1.34,.26,.09,2.79,.11,0x203b42);
  seats.finish();
  crowdRows.finish(terraces);
}
