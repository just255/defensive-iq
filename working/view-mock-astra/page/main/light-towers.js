// The soft glow of a lamp bank, for the splash's board: a flare in front of each of its lamps (splash-board.js).
// Neither the lighting of the players nor the grass shader depends on it.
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
const lampGlow=new THREE.MeshBasicMaterial({map:bloom,transparent:true,depthWrite:false});
