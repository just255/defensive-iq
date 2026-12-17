// Left glove viewed from its back. Work in mm around the existing hand
// joint. The pocket cups away from the catcher around the throwing hand.
function mitt(parent) {
  const glove=group(parent);
  glove.scale.setScalar(.001);
  const hide=matte(0xc26b32), saddle=matte(0x884122), binding=matte(0x692e1b);
  const welt=matte(0xf1b76d), lace=matte(0x48221b), lining=matte(0x351d1a);

  // Sew padded sections along a curved centerline. Each ring gives the
  // center, half width and thickness. The fingertips curl into the pocket.
  function pad(mat,rings) {
    const points=[],faces=[],n=12;
    const round=x=>Math.sign(x)*Math.pow(abs(x),.75);
    for(const [i,[x,y,z,w,d]] of rings.entries()) {
      const prev=rings[Math.max(i-1,0)], next=rings[Math.min(i+1,rings.length-1)];
      const angle=Math.atan2(next[0]-prev[0],next[1]-prev[1]);
      for(let j=0;j<n;j++) {
        const a=j*2*PI/n, u=w*round(sin(a));
        points.push(x+u*cos(angle),y-u*sin(angle),z+d*round(cos(a)));
        const k=i*n+j,l=i*n+(j+1)%n;
        if(i) faces.push(k-n,l-n,k,l-n,l,k);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setIndex(faces);geo.computeVertexNormals();
    mesh(glove,geo,mat);
  }
  const seam=(mat,size,...p)=>cord(glove,mat,size,...p);
  // Heel, folded little-finger edge and the lining behind the open wrist.
  pad(saddle,[[28,-122,-8,1,1],[25,-109,2,56,30],[14,-77,7,87,47],
    [-6,-31,10,102,51],[-36,2,12,82,45],[-58,37,10,64,31],[-65,54,5,1,1]]);
  pad(binding,[[15,-109,2,4,2],[-56,-74,9,24,24],[-107,-22,1,24,32],
    [-140,37,-12,17,28],[-144,78,-21,3,6]]);
  // Little finger to index, fanning out from the wrist. Contrasting welts
  // follow the stalls all the way to the rounded, cross-laced tips.
  const fingers=[
    [[-33,-73,29],[-82,-15,31],[-117,37,15],[-144,90,0],25],
    [[-22,-49,40],[-61,3,49],[-87,63,39],[-109,121,21],26],
    [[-4,-43,43],[-30,13,58],[-45,83,56],[-62,143,35],27],
    [[27,-38,40],[14,21,54],[2,90,55],[-10,152,36],27]
  ];
  for(const [i,[root,knuckle,bend,tip,w]] of fingers.entries()) {
    const [x,y,z]=tip, curl=(3-i)*1.8;
    pad(i===0?kit.leather:hide,[[...root,w*.75,10],[...knuckle,w+6,24],[...bend,w+1,25],
      [x+curl,y-10,z+5,w,21],[x,y,z,w*.91,18],[x-curl*.6,y+12,z-6,w*.61,12],
      [x-curl*.7,y+17,z-10,1,1]]);
    const [a,b,c]=bend, [u,t,k]=knuckle;
    seam(welt,2.55,[u-w*.73,t+6,k+22],[a-w*.85,b,c+18],[x-w*.74,y-5,z+18],
      [x-w*.61,y+10,z+5],[x-2,y+15,z-6],[x+w*.65,y+9,z+1]);
    if(i) {
      const [p,q,r]=fingers[i-1][3];
      seam(lace,3.4,[p+10,q-24,r+22],[p+12,q-19,r+37],[x-18,y-10,z+33],[x-9,y-8,z+21]);
      seam(lace,3.4,[p+6,q-3,r+16],[p+15,q-6,r+37],[x-18,y-27,z+44],[x-6,y-33,z+31]);
    }
  }
  // Thumb roll and the H web. The open spaces are holes through the glove.
  pad(hide,[[66,-105,-5,6,6],[82,-65,17,35,33],[107,-13,19,34,38],
            [129,42,11,28,35],[139,81,1,25,25],[137,97,-3,14,13],[132,101,-4,1,1]]);
  seam(welt,2.8,[96,-68,46],[129,-10,52],[149,41,38],[159,76,21],[150,95,8],[134,99,0]);
  seam(lace,3.6,[114,-4,54],[122,8,58],[141,8,40],[144,12,19]);
  seam(lace,3.6,[124,16,47],[130,25,51],[150,26,35],[151,29,16]);
  function strap(start,end,width,mat) {
    const a=v(...start),b=v(...end);
    const at=t=>a.clone().lerp(b,t).toArray();
    pad(mat,[[...start,width,1],[...at(.05),width,6],[...at(.5),width+1,7],[...at(.95),width,6],[...end,width,1]]);
  }
  strap([14,2,29],[101,-17,24],17,saddle);
  strap([12,65,28],[121,30,22],11,binding);
  strap([43,0,41],[37,137,32],12,hide);
  strap([78,-14,36],[97,112,25],12,hide);
  seam(welt,1.4,[39,9,48],[37,64,44],[34,118,39]);
  seam(welt,1.4,[74,1,42],[83,52,38],[89,97,32]);
  strap([3,144,38],[137,81,23],16,hide);
  seam(welt,1.6,[13,126,46],[73,98,38],[131,71,28]);
  for(let i=0;i<8;i++) {
    const x=19+i*14,y=151-i*6.6,z=38-i*1.55;
    seam(lace,3.4,[x-4,y,z-6],[x,y+1,z+6],[x+7,y-12,z+10],[x+5,y-18,z+4]);
  }
  // Bound wrist cutout, cuff with team patch and rawhide ties.
  oval(glove,lining,67,39,17,14,-58,52).rotation.z=.16;
  oval(glove,kit.shadow,51,27,11,19,-63,61).rotation.z=.16;
  seam(kit.rawhide,5.4,[-61,-68,46],[-42,-46,64],[-19,-31,72],[13,-26,72],[48,-29,65],[75,-54,50]);
  pad(hide,[[-60,-94,21,8,6],[-48,-94,44,24,10],[-12,-95,61,26,12],[33,-89,67,26,12],
    [72,-78,56,25,12],[95,-67,38,20,8],[102,-61,20,4,3]]);
  seam(binding,4.3,[-57,-75,41],[-15,-70,71],[32,-63,76],[72,-53,65],[94,-47,38]);
  seam(welt,2.2,[-41,-111,54],[-12,-115,71],[33,-108,78],[73,-97,63],[99,-84,36]);
  strap([-3,-93,74],[57,-82,74],16,kit.trim);
  oval(glove,kit.gold,9,12,4,28,-87,82).rotation.z=.17;
  oval(glove,kit.trim,5,8,3,28,-87,84).rotation.z=.17;
  for(let i=0;i<3;i++) {
    const x=-102-i*14,y=-27+i*23;
    seam(lace,3.7,[x-16,y-1,-4],[x-10,y+4,41-i*5],[x+12,y+8,63-i*6],[x+20,y+15,43-i*5]);
  }
  batchUniform(glove);
  return glove;
}
function cleat(shoe) {
  const {navy,ivory,shoe:dark,red}=kit;
  form(shoe,dark,[[-.078,.061,.132,.047],[-.061,.073,.155,.047],[-.046,.074,.155,.047]],24);
  form(shoe,ivory,[[-.048,.074,.156,.047],[-.035,.076,.156,.047]],24);
  form(shoe,navy,[[-.036,.075,.154,.046],[-.014,.075,.152,.046],[.005,.07,.142,.042],
    [.022,.065,.098,.001],[.058,.058,.066,-.008],[.061,.041,.042,0]],24);
  for (let j=0;j<4;j++) {
    const y=.049-j*.009,z=.056+j*.014;
    cord(shoe,ivory,.0035,[-.033,y-.012,z],[0,y+.008,z+.005],[.033,y-.012,z]);
  }
  for(const s of [-1,1]) {
    cord(shoe,red,.006,[s*.058,.012,-.036],[s*.074,-.008,.032],[s*.054,.004,.118]);
  }
}
function battingGlove(parent,side) {
  const hand=group(parent);
  oval(hand,kit.ivory,.057,.056,.049,0,0,-.005);
  oval(hand,kit.navy,.045,.041,.018,0,.002,-.043);
  oval(hand,kit.red,.032,.028,.01,0,.003,-.056);
  for(let i=0;i<4;i++){
    const y=.03-i*.021;
    oval(hand,kit.ivory,.041,.012,.022,side*.008,y,.032);
    oval(hand,kit.navy,.017,.009,.012,side*.034,y,.019);
  }
  oval(hand,kit.ivory,.025,.04,.025,-side*.04,.014,.016).rotation.z=side*.51;
  return hand;
}
