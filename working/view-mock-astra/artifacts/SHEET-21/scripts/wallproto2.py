s=open('build-19/wall.html',encoding='utf-8',newline='').read()
a="function selectLevel() {\n"
assert s.count(a)==1
b="""// prototype: bend what is drawn round the 100 m circle to the wall's shape
{
  const share=b=>TL.Park.radius_at(b*180/PI)/TL.Park.radius_at(0);
  const bearing=(x,z)=>Math.atan2(x,-z);
  const at=(x,z)=>{const k=share(bearing(x,z));return [x*k,z*k];};
  const m=new THREE.Matrix4(), bend=new THREE.Matrix4(), p=new THREE.Vector3(), E=.05;
  const pass=root=>root.traverse(o=>{
    if(signs.includes(o)) return;
    if(o.isInstancedMesh) {
      for(let i=0;i<o.count;i++) {
        o.getMatrixAt(i,m); p.setFromMatrixPosition(m);
        const [x0,z0]=at(p.x,p.z),[xx,zx]=at(p.x+E,p.z),[xz,zz]=at(p.x,p.z+E);
        const a=(xx-x0)/E,b=(xz-x0)/E,c=(zx-z0)/E,d=(zz-z0)/E;
        bend.set(a,0,b,x0-a*p.x-b*p.z, 0,1,0,0, c,0,d,z0-c*p.x-d*p.z, 0,0,0,1);
        o.setMatrixAt(i,m.premultiply(bend));
      }
      o.instanceMatrix.needsUpdate=true; o.computeBoundingBox(); o.computeBoundingSphere();
    } else if(o.isMesh) {
      // into the group's own frame first, so a placed or turned part bends with its neighbors
      o.updateMatrix(); o.geometry=o.geometry.clone().applyMatrix4(o.matrix); o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.set(1,1,1);
      const g=o.geometry.attributes.position;
      for(let i=0;i<g.count;i++) { const [x,z]=at(g.getX(i),g.getZ(i)); g.setX(i,x); g.setZ(i,z); }
      g.needsUpdate=true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
    }
  });
  [padding,terraces,lights].forEach(pass);
}
"""
s=s.replace(a,b+a)
old="    sign.position.set(99.82*sin(angle),1.46,-99.82*cos(angle));\n    sign.rotation.y=-angle;\n"
assert s.count(old)==1
new="""    const R0=TL.Park.radius_at(0), k=d=>(TL.Park.radius_at((angle+d)*180/PI)/R0*100-.18);
    const P=d=>[k(d)*sin(angle+d),-k(d)*cos(angle+d)], [ax,az]=P(-.005),[bx,bz]=P(.005),[cx,cz]=P(0);
    sign.position.set(cx,1.46,cz);
    sign.rotation.y=-Math.atan2(bz-az,bx-ax);
"""
s=s.replace(old,new)
open('build-20/wall-drawn.html','w',encoding='utf-8',newline='').write(s)
t=open('shoot.mjs',encoding='utf-8',newline='').read()
import re
t=re.sub(r"from '\./",r"from '../",t); t=re.sub(r'from "\./',r'from "../',t)
x="    const desktop = spec.startsWith('desktop');\n"
assert t.count(x)==1
t=t.replace(x,"""    if(spec.startsWith('wall')) {
      await changeSize(...DESKTOP);
      for(const lv of ['mlb','youth']) {
        await go(baseUrl+'/proof/?level='+lv);
        const views={air:[[0,75,35],[0,0,-55],60],rf:[[-6,3,8],[58,4,-72],62],lf:[[6,3,8],[-58,4,-72],62],side:[[0,40,-20],[70,0,-60],75]};
        for(const [n,[p,q,f]] of Object.entries(views)) {
          const d=await evaluate('(()=>{const {camera,renderer,scene}=proof;camera.fov='+f+';camera.near=.5;camera.far=900;camera.position.set('+p+');camera.up.set(0,1,0);camera.lookAt('+q+');camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.render(scene,camera);return renderer.domElement.toDataURL("image/png").split(",")[1]})()');
          writeOut('shots/'+spec+'-'+lv+'-'+n+'.png',Buffer.from(d,'base64'));
        }
      }
      continue;
    }
"""+x)
open('build-20/shoot-wall.mjs','w',encoding='utf-8',newline='').write(t)
