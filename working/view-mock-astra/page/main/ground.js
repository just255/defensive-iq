// The playing surface, park and city share this noise map.
const tile = new THREE.DataTexture(new Uint8Array(256*256*4),256,256);
{
  const rand=randomStream(724);
  for (let i=0;i<tile.image.data.length;i++) tile.image.data[i]=rand()*256;
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.magFilter=THREE.LinearFilter;
  tile.minFilter=THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps=tile.needsUpdate=true;
}
// One drawing of angular bends for the grass lip and the cut rims.
const TURF_DOTS = 256;
const turfTile = new THREE.DataTexture(bakeTurf(TURF_DOTS),TURF_DOTS,TURF_DOTS);
turfTile.wrapS=turfTile.wrapT=THREE.RepeatWrapping;
turfTile.magFilter=THREE.LinearFilter;
turfTile.minFilter=THREE.LinearMipmapLinearFilter;
turfTile.anisotropy=4;
turfTile.generateMipmaps=turfTile.needsUpdate=true;
const turf = new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  uniforms: {turfMap:{value:turfTile}, noiseMap:{value:tile}, poles:{value:new THREE.Vector2(COUNT_PARK.radius_at(-45),COUNT_PARK.radius_at(45))},
             moundZ:{value:0}, basePath:{value:0}, fenceD:{value:0},
             plateExtra:{value:0}, boxExtra:{value:0},
             leadFoot:{value:new THREE.Vector4()}, rearFoot:{value:new THREE.Vector4()}, batterScale:{value:1}, ...fieldLight.uniforms},
  vertexShader:`
    varying vec3 p;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:LIGHT_TEXT+`
    uniform sampler2D turfMap,noiseMap;
    uniform vec2 poles;
    uniform float moundZ,basePath,fenceD;
    uniform float plateExtra,boxExtra;
    uniform vec4 leadFoot,rearFoot;
    uniform float batterScale;
    varying vec3 p;
    // The kit loader uses these markers to share the clay and chalk with the track.
    // dragged dirt
    // Coverage of a painted edge in metres. Take derivatives before choosing a surface.
    float paint(float d,float width) {
      return 1.-smoothstep(-width,width,d);
    }
    // Four reads for both surfaces. Reuse independent channels for dirt on the chalk.
    float fineDirt(vec2 u,vec2 hand,float dotM,out float specks) {
      vec4 fines=texture2D(noiseMap,mat2(.6,.8,-.8,.6)*u/1.39);
      float grain=.075*(fines.r-.5)*(1.-smoothstep(.003,.008,dotM));

      // Shift the same peaks half a texel for a lit face and its tiny shadow.
      // Vary the spacing and number of loose crumbs, leaving the clay color alone.
      vec2 loose=mat2(.91,-.41,.41,.91)*u/2.73+.008*hand;
      vec4 crumbs=texture2D(noiseMap,loose);
      float shade=texture2D(noiseMap,loose+vec2(.0018,.0009)).b;
      float threshold=.745-.14*hand.x+.09*(fines.g-.5);
      float relief=.15*smoothstep(threshold,.97,crumbs.b)-.17*smoothstep(threshold,.97,shade);
      specks=.72*fines.a+.28*crumbs.r;

      // Keep the rake straight. Only its strength varies across the clay.
      vec2 drag=mat2(.97,.24,-.24,.97)*u/vec2(67.,2.4);
      float marks=.10*(texture2D(noiseMap,drag).g-.5)*(.7+.45*hand.y);
      return grain+(relief+marks)*(1.-smoothstep(.005,.013,dotM));
    }
    float falloff(vec2 delta,vec2 size) {
      vec2 v=delta/size;
      return exp(-dot(v,v));
    }
    vec3 chalked(vec3 col,vec2 u,float dotM,float specks,float scale) {
      float x=abs(u.x),z=u.y,baseZ=z+.4318;
      float foul=(baseZ-x)*.707107;
      float wear=falloff(vec2(x-.72*scale,z),vec2(.48,.5));
      // ---- Chalk. Box center follows the midpoint of the plate's straight sides.
      vec2 box=abs(vec2(x-.9779*scale,z+.10795))-vec2(.6096,.9144)*scale;
      float boxes=abs(max(box.x,box.y))-.028;
      float stripe=max(abs(foul)-.037,.807+.9144*(scale-1.)-z);
      float chalk=min(boxes,stripe);
      float chalkAA=max(.0015,.56*fwidth(chalk));
      // The paint stays straight. Dirt breaks up the last 9 mm and the runs by the feet.
      float fringe=smoothstep(-.009,0.,chalk);
      float over=smoothstep(.635,.79,specks+.26*fringe+.075*wear);
      float dirt=.82*over*(1.-smoothstep(.004,.010,dotM));
      col=mix(col,vec3(.93,.85,.70),.18*exp(-60.*max(chalk,0.)));
      col=mix(col,vec3(.97,.90,.745),paint(chalk,chalkAA)*.95*(1.-dirt));
      return col;
    }
    // The track shares this part alone and always takes the true field dimensions.
    vec3 chalked(vec3 col,vec2 u,float dotM,float specks) {
      return chalked(col,u,dotM,specks,1.);
    }
    // end of dragged dirt
    float edge(float d) {
      float a=max(.0006,fwidth(d)*.56);
      return paint(d,a);
    }
    // Mown bands, -1 or 1, and 0 where they would be too fine to see. The first one lies in the middle of the field.
    float bands(float at){
      const float WIDE=2.35;
      float turn=at*3.14159/WIDE, w=fwidth(turn);
      return (smoothstep(-.09-w,.09+w,cos(turn))*2.-1.)*(1.-smoothstep(.7,1.9,w));
    }
    // A ground point in a batter's foot frame: x along the foot's heading (foot.zw), at the batter's scale.
    vec2 footFrame(vec2 u,vec4 foot){vec2 d=(u-foot.xy)/batterScale;
      return vec2(dot(d,foot.zw),dot(d,vec2(-foot.w,foot.z)));}
    void main(){
      float x=abs(p.x),z=-p.z;
      vec2 u=vec2(p.x,z);
      // Keep derivatives outside the grass branch, but skip its bed sample on clay.
      vec2 bedUV=mat2(.96,.28,-.28,.96)*u/vec2(19.,12.);
      vec2 bedDx=dFdx(bedUV), bedDy=dFdy(bedUV);
      vec2 hand=texture2D(turfMap,u/vec2(4.3,3.1)+vec2(.21,.47)).rb*2.-1.;
      float home=length(u+vec2(0.,.2159));
      float baseZ=z+.4318;
      float foul=(baseZ-x)*.707107;
      float diag=basePath*.707107;
      float arc=length(vec2(x,baseZ-basePath*.68));
      float bag=max(abs(baseZ-diag)+x,0.)*.707107;
      float paths=max(max(-foul-1.03,arc-basePath*1.015),diag*.707107-1.32-bag);
      float cutEdge=min(home-3.9624,paths);
      float mound=length(vec2(x,z-moundZ-.43));
      // Move only the boundary between paints. The lip, shade and clay keep
      // their original distances. Turn the small facets across the cut.
      vec2 span=fwidth(u);
      float dotM=max(span.x,span.y);
      vec2 rim=texture2D(turfMap,mat2(.93,.37,-.37,.93)*u/.63+.18*hand).rb*2.-1.;
      // Fade when a pixel spans the full swing across a rim, or the turns along it.
      float cutSpan=fwidth(cutEdge), moundSpan=fwidth(mound);
      float turns=1.-smoothstep(.012,.032,dotM);
      float cut=.006*turns*(1.-smoothstep(.004,.012,cutSpan));
      float hill=.004*turns*(1.-smoothstep(.003,.008,moundSpan));
      float infield=paint(cutEdge+cut*rim.x,max(.0006,.56*cutSpan));
      float onMound=paint(mound-2.7432+hill*rim.y,max(.0006,.56*moundSpan));
      float along=bands(u.x), across=bands(u.y-1.1);
      float pixel=max(.0006,.56*length(span));
      vec3 grass=vec3(0.), soil=vec3(0.);

      // Grass. Let the mower passes run uninterrupted across the open field.
      if(infield<1.){
        vec3 look=p-cameraPosition;
        vec2 way=vec2(look.x,-look.z)/length(vec3(look.x,look.z,look.y*.6));
        float lay=-along*(.24+.66*way.y)+across*(.17+.5*abs(way.x));
        float light=clamp(.5+.5*lay,0.,1.);
        grass=mix(vec3(30,80,45),vec3(52,110,57),light);

        // A short strip of pressed grass tapers away from the front of the mound.
        float forward=moundZ-z;
        float tread=max(x+.09*forward-.97,max(1.-forward,forward+.32*x-4.8));
        grass+=vec3(3,2,-1)*paint(tread,pixel);

        // The taller uncut lip runs only on the grass side. Shade under it stays narrow.
        float lip=min(cutEdge,mound-2.7432);
        float bed=textureGrad(turfMap,bedUV,bedDx,bedDy).b*2.-1.;
        float thick=paint(lip-.32-.09*bed-.035*hand.x,pixel);
        grass-=vec3(5,8,3)*thick;
        grass*=1.+.2*exp(-abs(cutEdge-.05)*22.)-.13*exp(-abs(cutEdge-.2)*9.);
        grass*=1.-.31*exp(-abs(mound-2.7432)*14.);

        // Follow the park's rounded fence from each pole to center (cosine of twice the bearing).
        float pole=u.x<0.?poles.x:poles.y;
        float radius2=x*x+baseZ*baseZ;
        float fence=pole+(fenceD-pole)*max(0.,baseZ*baseZ-x*x)/max(1.,radius2);
        float shade=paint(fence-sqrt(radius2)-12.,pixel*1.5);
        grass-=vec3(4,6,1)*shade;
        grass*=.86+.18*smoothstep(3.6,8.,z);
        grass/=255.;
      }

      // One raked clay throughout. Wear fades across both boxes together.
      float specks;
      float grain=fineDirt(u,hand,dotM,specks);
      vec3 clay=vec3(159,90,54)/255.*(1.+grain);
      if(infield>0.){
        float worn=falloff(u+vec2(0.,.35),vec2(2.4,2.25));
        soil=mix(clay,vec3(103,55,39)/255.*(1.+grain),worn);
        soil*=1.-.34*exp(min(cutEdge,0.)*30.);
      }
      vec3 col=mix(grass,soil,infield);

      if(onMound>0.){
        float dz=z-moundZ;
        float push=falloff(vec2(p.x-.05,dz+.2),vec2(1.1,1.05));
        float land=falloff(vec2(p.x+.12,dz+1.85),vec2(1.1,1.05));
        col=mix(col,clay*(1.-.04*push-.03*land),onMound);
      }

      col=chalked(col,u,dotM,specks,1.+boxExtra);
      col*=1.-.38*falloff((u-.5*(leadFoot.xy+rearFoot.xy))/batterScale,vec2(.54,.85));
      vec2 front=footFrame(u,leadFoot), rear=footFrame(u,rearFoot);
      col*=1.-.84*falloff(front,vec2(.176,.092))-.84*falloff(rear,vec2(.18,.097));
      col*=1.-.33*falloff(front-vec2(.075,.016),vec2(.265,.126));
      col*=1.-.33*falloff(rear-vec2(.06,.011),vec2(.245,.126));
      // White rubber plate, 17 inches across, with a narrow dark bevel.
      // Measure in plate coordinates about (0, -.2159), including the bevel and outline.
      float plateX=x/(1.+plateExtra),plateZ=(z-.2159*plateExtra)/(1.+plateExtra);
      float plate=max(max(plateX-.2159,plateZ),-plateZ+plateX-.4318);
      col*=1.-.6*exp(-abs(plate)*92.);
      vec3 rubber=mix(vec3(.73,.665,.54),vec3(.982,.951,.834),smoothstep(0.,.014,-plate));
      col=mix(col,rubber,edge(plate));
      col=groundLit(col,p);
      gl_FragColor=vec4(col,1.);
    }`
});
const ground = mesh(diamond,new THREE.PlaneGeometry(350,215),turf,0,0,-85);
// Past the turf's far edge, dark ground out to the city: from high over the field there was a gap.
const farGround = mesh(sky,new THREE.CircleGeometry(230,64).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x2c5148}),0,-.12,0);
ground.rotation.x=-PI/2;
const moundShape = [[.001,1],[.98,1],[1.28,.94],[1.83,.66],[2.44,.16],[2.7432,0]].map(([r,y])=>new THREE.Vector2(r,y));
const hill = mesh(diamond,new THREE.LatheGeometry(moundShape,64),turf);
const rubberSlab = block(diamond,plain(0xffedc8),24*IN,.019,6*IN);
const bags = Array.from({length:3},()=>block(diamond,plain(0xf8edc9),.38,.084,.38));
for (const bag of bags) bag.rotation.y=PI/4;
