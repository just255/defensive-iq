// One soft flare in front of each bank of lamps; the towers themselves are built in park/original.mjs.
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
for(const s of [-1,1]) for(const [angle,r,y] of [[.195,112,20.1],[.416,111,24.8],[.764,106,25.3]]) {
  const a=s*angle, radius=r*fenceAtAngle(a).share;
  mesh(lights,lampFlare,lampGlow,(radius-.9)*sin(a),y,-(radius-.9)*cos(a)).rotation.y=-a;
}
