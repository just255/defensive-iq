const ballMap=paint(512,256,(g,w,h)=>{
  g.fillStyle='#fff9e4';g.fillRect(0,0,w,h);
  for(let i=0;i<w;i++) {
    const a=i*4*PI/w, y=h/2+65*sin(a);
    g.fillStyle='#a83926';g.fillRect(i,y-1.7,1.2,3.4);
    if(i%7===0) {
      g.save();g.translate(i,y);g.rotate(.55+Math.atan(1.6*cos(a)));
      g.fillRect(-1.5,-8,3,16);g.restore();
    }
  }
});
const baseball = mesh(scene,new THREE.SphereGeometry(BALL_R,32,18),new THREE.MeshLambertMaterial({
  map:ballMap,emissive:0x656158,transparent:true
}));
baseball.renderOrder=4;
baseball.visible=false;
