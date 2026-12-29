// Only the sky and distant city are painted on the horizon. The cylinder is
// outside even the deepest grandstand, and fades into the scene color above.
function skyline(g,w,h) {
  const rand=randomStream(3212);
  g.translate(w/2,h);
  g.scale(-1,-1);
  const rect=(x,y,dx,dy,c)=>{g.fillStyle=c;g.fillRect(x,y,dx,dy);};
  function haze(x,y,r,stretch,color) {
    g.save();g.translate(x,y);g.scale(1,stretch);
    const gr=g.createRadialGradient(0,0,0,0,0,r);
    gr.addColorStop(0,color);gr.addColorStop(1,'#b1d4dc00');
    rect(-r,-r,r*2,r*2,gr);g.restore();
  }
  const dusk=g.createLinearGradient(0,0,0,550);
  for(const [p,c] of [[0,'#abb59d'],[.125,'#66838a'],[.31,'#2a4c63'],[.68,'#11273d'],[1,'#081425']])
    dusk.addColorStop(p,c);
  rect(-w/2,0,w,h,dusk);
  for(let i=0;i<1050;i++) {
    const x=(rand()-.5)*w,y=97+rand()*740,r=.45+rand()*1.5;
    g.globalAlpha=.07+rand()*.4;
    rect(x,y,r,r,'#fff7dc');
    if(rand()<.1) haze(x,y,5,1,'#c0e9ff98');
  }
  g.globalAlpha=1;
  for(let i=0;i<185;i++) haze((rand()-.5)*w,90+rand()*178,24+rand()*182,.02+rand()*.085,
    i%2?'#b9c4bd0f':'#07172c11');
  for(let k=0;k<2;k++) {
    let y=85;
    for(let x=-w/2;x<w/2;x+=2) {
      const target=82-k*21+12*cos(x*.013+2*k)+7*sin(.029*x+k)+15*sin(.006*x);
      y+=.13*(target-y)+rand()*2-1;
      rect(x,0,2.1,y,k?'#345363':'#4b6873');
    }
  }
  function building(x,b,a) {
    rect(x,0,a,b,'#253f50');rect(x,0,a*.26,b,'#2c4857');
    if(rand()>.35) rect(x+2,b,a/2,4,'#253f50');
    for(let i=2;i<a-2;i+=4) for(let j=45;j<b-2;j+=5)
      if(rand()>.76) rect(x+i,j,1.8,1.7,rand()>.28?'#ffd59499':'#b4dbf38c');
  }
  for(let x=-w/2;x<w/2;x+=15+rand()*24) building(x,41+26*rand()+8*cos(.018*x),9+16*rand());
  for(const [x,b,a] of [[-155,76,15],[-121,80,20],[-91,88,17],[-69,75,12],
                         [32,78,15],[51,92,20],[77,77,14],[111,84,24]]) {
    building(x,b,a);
    if(b>85) {
      rect(x+3,b,a-6,5,'#263f4d');rect(x+6,b+5,1,9,'#344e5e');
      rect(x+5.5,b+14,2,1.7,'#ffa583');
    }
  }
}
const backdrop = mesh(sky,new THREE.CylinderGeometry(230,230,181,128,1,true,PI/2,PI),
  new THREE.MeshBasicMaterial({map:paint(4096,1024,skyline),side:THREE.BackSide}),0,90.5,0);
// The sky, the far city and the far ground stand around the plate's back point.
sky.position.z=PLATE_DEPTH;
