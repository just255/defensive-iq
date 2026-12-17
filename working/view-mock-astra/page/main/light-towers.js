// Lamps are solid, with a single soft flare in front of each bank.
// Neither the lighting of the players nor the grass shader depends on them.
const bloom=paint(512,512,(g,w,h)=>{
  g.translate(w/2,h/2);
  function pool(radius,aspect,color) {
    g.save();g.scale(1,aspect);
    const gr=g.createRadialGradient(0,0,0,0,0,radius);
    gr.addColorStop(0,color);gr.addColorStop(.43,color.slice(0,7)+'42');gr.addColorStop(1,'#caf4ff00');
    g.fillStyle=gr;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
  }
  pool(256,1,'#edf4d97b');
  pool(159,.7,'#fff6d380');
  pool(104,.43,'#fffde6b0');
  pool(243,.038,'#fffde4ca');
});
// One soft flare plane in front of each lamp bank: the light towers and the stand behind home.
const lampGlow=new THREE.MeshBasicMaterial({map:bloom,transparent:true,depthWrite:false});
const lampFlare=new THREE.PlaneGeometry(28,28);
{
  const truss=steelwork(lights), {box,beam,bay}=truss;
  const rand=randomStream(613);
  for(const s of [-1,1]) {
    for(const [angle,r,y] of [[.195,112,20.1],[.416,111,24.8],[.764,106,25.3]]) {
      const a=s*angle, radius=r*fenceAtAngle(a).share;
      bay(a,radius);
      for(const side of [-1,1]) {
        box(side*.36,y/2,0,.13,y,.26,0x70868e);
        beam(side*.32,y-4.15,side*2.98,y-1,0,.21,0x506872);
      }
      for(let j=0;j<y-1.7;j+=1.14) {
        beam(-.34,j,.34,j+1.14,.02,.087,0x788d93);
        beam(.34,j,-.34,j+1.14,-.03,.086,0x3e5864);
      }
      box(0,y,0,8.15,3.19,.56,0x203444);
      box(0,y-1.62,0,8.53,.19,1.16,0x617880);
      box(0,y+1.62,0,8.44,.15,.84,0xacc0c0);
      for(let i=0;i<10;i++) for(let j=-1;j<=1;j++) {
        const x=(i-4.5)*.79;
        box(x,y+j*.98,.36,.68,.84,.24,rand()<.24?0xffeac2:0xfffde4);
      }
      mesh(lights,lampFlare,lampGlow,(radius-.9)*sin(a),y,-(radius-.9)*cos(a)).rotation.y=-a;
    }
  }
  truss.finish();
}

// ---- Behind home plate (SHEET-9): Astra's park-home.js (round 1), verbatim; backstop-check's K8 keeps it equal. ----
