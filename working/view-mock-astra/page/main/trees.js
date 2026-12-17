// Clumps of trees beyond the concourse break up the roofline. Leave a
// sightline to the city directly over the batter's eye.
{
  const rand=randomStream(716), crown=new THREE.IcosahedronGeometry(1);
  crown.setAttribute('normal',crown.attributes.position.clone());
  const trunks=steelwork(terraces);
  const trees=new THREE.InstancedMesh(crown,new THREE.MeshLambertMaterial({emissive:0x0b1c25}),2*42*9);
  const sprig=new THREE.Object3D();
  let k=0;
  for(const side of [-1,1]) for(let i=0;i<42;i++) {
    const a=side*(.09+i*.018+rand()*.015), r=124+rand()*15;
    const top=3.3+rand()*1.9+.77*sin(i*.86+side)+Math.min(1.35,i*.51);
    trunks.bay(a,r);
    trunks.box(0,(top-4)/2,0,.39,top+4,.4,0x122a32);
    trunks.beam(0,.3,side*.9,top-.6,.05,.19,0x162d36);
    for(let j=0;j<9;j++) {
      const size=.57+rand()*.99;
      sprig.position.set(sin(a)*r+rand()*3.5-1.75,top-rand()*2.75,-cos(a)*r+rand()*3);
      sprig.scale.set(size,1.36*size,size);
      sprig.rotation.set(0,rand()*PI,rand()-.5);
      sprig.updateMatrix();
      trees.setMatrixAt(k,sprig.matrix);
      trees.setColorAt(k++,new THREE.Color(rand()>.5?0x133539:0x152d35));
    }
  }
  trunks.finish();
  terraces.add(trees);
}
bendStands(terraces);
