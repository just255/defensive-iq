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
  const crowdRows=crowd(randomStream(561));
  // Who sits on one block; the block itself is built in park/original.mjs from the same numbers.
  function bleachers(angle,radius,width,rows,base,curved,offset=0) {
    const local=(x,y,d)=>[(x+offset)*cos(angle)+(radius+d)*sin(angle),y,(x+offset)*sin(angle)-(radius+d)*cos(angle)];
    const step=STAND_STEP.rise, run=STAND_STEP.run;
    for(let i=0;i<rows;i++) {
      const d=i*run, w=width*(curved?1+d/radius:1);
      crowdRows.row(local,-w/2+.97,w/2-.18,base+i*step,d);
    }
  }
  for(const s of [-1,1]) {
    // Straight, level sections stop squarely at the open center-field gap.
    for(let n=0;n<6;n++) bleachers(s*(.167+n*.112),102,11.43,8,.25,true);
    for(let i=0;i<6;i++) {
      const side=s*PI*3/4, offset=-s*(13+i*15);
      bleachers(side,11,15,14,-1.55,false,offset);
      bleachers(side,22,15,8,5.6,false,offset);
    }
  }
  crowdRows.finish(terraces);
}
