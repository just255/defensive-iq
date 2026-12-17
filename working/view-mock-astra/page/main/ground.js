// A repeatable noise tile supplies everything from clay grains to tufts of grass.
// The surface pattern is evaluated in field coordinates, including the chalk.
const tile = new THREE.DataTexture(new Uint8Array(256*256*4),256,256);
{
  const rand=randomStream(724);
  for (let i=0;i<tile.image.data.length;i++) tile.image.data[i]=rand()*256;
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.magFilter=THREE.LinearFilter;
  tile.minFilter=THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps=tile.needsUpdate=true;
}
const turf = new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  uniforms: {noiseMap:{value:tile}, moundZ:{value:0}, basePath:{value:0}, ridge:{value:0}, fenceD:{value:0},
             leadFoot:{value:new THREE.Vector4()}, rearFoot:{value:new THREE.Vector4()}, batterScale:{value:1}},
  vertexShader:`
    varying vec3 p;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`
    uniform sampler2D noiseMap;
    uniform float moundZ,basePath,ridge,fenceD;
    uniform vec4 leadFoot,rearFoot;
    uniform float batterScale;
    varying vec3 p;
    float edge(float d) {
      float a=max(.0006,fwidth(d)*.56);
      return 1.-smoothstep(-a,a,d);
    }
    float falloff(vec2 delta,vec2 size) {
      vec2 v=delta/size;
      return exp(-dot(v,v));
    }
    // A ground point in a batter's foot frame: x along the foot's heading (foot.zw), at the batter's scale.
    vec2 footFrame(vec2 u,vec4 foot){vec2 d=(u-foot.xy)/batterScale;
      return vec2(dot(d,foot.zw),dot(d,vec2(-foot.w,foot.z)));}
    void main(){
      float x=abs(p.x),z=-p.z;
      vec2 u=vec2(p.x,z);
      vec4 fleck=texture2D(noiseMap,u*.74)-.5;
      vec4 tuft=texture2D(noiseMap,u*vec2(.172,.097))-.5;
      vec4 grit=texture2D(noiseMap,u*vec2(.038,.058))-.5;
      vec4 cloud=texture2D(noiseMap,u*vec2(.006,.009))-.5;
      float grain=dot(fleck,vec4(.68,.36,.56,.41))+dot(tuft,vec4(.37,.23,.12,.15));
      float mottling=dot(grit.rgb,vec3(.28,.25,.35))+dot(cloud.rgb,vec3(.4,.35,.35));
      float home=length(u+vec2(0.,.2159));
      float baseZ=z+.4318;
      float foul=(baseZ-x)*.707107;
      float diag=basePath*.707107;
      float arc=length(vec2(x,baseZ-basePath*.68));
      float bag=max(abs(baseZ-diag)+x,0.)*.707107;
      float wornEdge=grit.x*.036+tuft.x*.017+fleck.x*.008;
      float paths=max(max(-foul-1.03,arc-basePath*1.015),diag*.707107-1.32-bag);
      float infield=edge(min(home-3.9624,paths)+wornEdge);
      float mound=length(vec2(x,z-moundZ-.43));
      float d=max(0.,z-4.);
      float cut=sin(2.18*u.x+.015*u.y);
      float stripes=smoothstep(-.16,.16,cut+.075*grain);
      float crossCut=smoothstep(-.22,.22,sin(2.08*(u.y+.65*u.x)));
      vec3 grass=mix(vec3(.125,.334,.235),vec3(.195,.422,.279),stripes);
      grass+=vec3(.033,.038,.012)*crossCut;
      grass*=.83+.24*smoothstep(3.6,8.,z)+.08*sin(d*.5);
      grass+=vec3(.115,.139,.072)*(grain*.78+mottling*.47);
      grass+=vec3(.035,.044,.014)*falloff(vec2(x,z-8.),vec2(2.7,4.5));
      grass=mix(grass,vec3(.25,.42,.347),smoothstep(23.,fenceD,z)*.8);
      grass*=1.-.17*exp(-abs(home-3.9624)*16.);
      grass*=1.-.31*exp(-abs(mound-2.65)*3.);
      // Scuffed paths in the boxes, fine curved rake marks on the home circle.
      float wear=falloff(vec2(x-.72,z-.06),vec2(.48,.75));
      float rake=sin(255.*home+grit.g*1.8+cloud.g*6.)*(.5+tuft.y);
      float marks=sin(114.*(u.x*.29+u.y)+grit.r*3.)*wear;
      float dirtNoise=grain*.084+mottling*.076+cloud.g*.054+rake*.011+marks*.026;
      vec3 soil=mix(vec3(.415,.237,.174),vec3(.723,.449,.275),smoothstep(-.95,3.65,z));
      soil=mix(soil,vec3(.635,.374,.221),smoothstep(3.6,6.,z));
      soil+=vec3(.072,.061,.034)*falloff(vec2(x,z-1.55),vec2(1.,1.25));
      soil+=vec3(1.,.87,.69)*dirtNoise-vec3(.111,.075,.046)*wear;
      soil+=.06*exp(-abs(home-3.88)*14.);
      soil*=1.-.14*exp(-abs(home-3.96)*54.);
      vec3 col=mix(grass,soil,infield);
      // Pitcher's mound, including the landing area and contact shadows.
      vec3 clay=mix(vec3(.52,.302,.18),vec3(.794,.54,.327),smoothstep(0.,ridge,p.y));
      clay+=vec3(.9,.83,.64)*dirtNoise+vec3(.034,.026,.015)*sin(mound*14.);
      clay*=1.-.18*falloff(vec2(x,z-moundZ+.85),vec2(.38,1.2));
      clay*=1.-.4*falloff(vec2(p.x-.3,z-moundZ+.18),vec2(.83,.57));
      clay*=1.-.32*falloff(vec2(x-.22,z-moundZ+.11),vec2(.19,.22));
      col=mix(col,clay,edge(mound-2.7432));
      // Box center follows the midpoint of the plate's straight sides.
      vec2 box=abs(vec2(x-.9779,z+.10795))-vec2(.6096,.9144);
      float chalk=min(abs(max(box.x,box.y))-.028,max(abs(foul)-.037,.807-z));
      float dust=edge(chalk+fleck.g*.008+tuft.y*.012+grit.r*.006);
      col=mix(col,vec3(.98,.909,.746)+grain*.093,dust*(.87+.13*grit.g-.15*wear));
      col+=vec3(.07,.067,.047)*exp(-42.*abs(chalk));
      col*=1.-.38*falloff((u-.5*(leadFoot.xy+rearFoot.xy))/batterScale,vec2(.54,.85));
      vec2 front=footFrame(u,leadFoot), rear=footFrame(u,rearFoot);
      col*=1.-.84*falloff(front,vec2(.176,.092))-.84*falloff(rear,vec2(.18,.097));
      col*=1.-.33*falloff(front-vec2(.075,.016),vec2(.265,.126));
      col*=1.-.33*falloff(rear-vec2(.06,.011),vec2(.245,.126));
      // White rubber plate, 17 inches across, with a narrow dark bevel.
      float plate=max(max(x-.2159,z),-z+x-.4318);
      col*=1.-.6*exp(-abs(plate)*92.);
      vec3 rubber=mix(vec3(.73,.665,.54),vec3(.982,.951,.834),smoothstep(0.,.014,-plate));
      col=mix(col,rubber+vec3(dirtNoise*.5),edge(plate));
      gl_FragColor=vec4(col,1.);
    }`
});
const ground = mesh(diamond,new THREE.PlaneGeometry(350,215),turf,0,0,-85);
// Past the turf's far edge, dark ground out to the city: from high over the field there was a gap.
mesh(sky,new THREE.CircleGeometry(230,64).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x2c5148}),0,-.12,0);
ground.rotation.x=-PI/2;
const moundShape = [[.001,1],[.98,1],[1.28,.94],[1.83,.66],[2.44,.16],[2.7432,0]].map(([r,y])=>new THREE.Vector2(r,y));
const hill = mesh(diamond,new THREE.LatheGeometry(moundShape,64),turf);
const rubberSlab = block(diamond,plain(0xffedc8),24*IN,.019,6*IN);
const bags = Array.from({length:3},()=>block(diamond,plain(0xf8edc9),.38,.084,.38));
for (const bag of bags) bag.rotation.y=PI/4;
