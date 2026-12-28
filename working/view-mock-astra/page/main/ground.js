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
// Close up: blades, crumbs, pebbles and cleat prints (turf-tile.js).
const TURF_DOTS = 512;
const turfTile = new THREE.DataTexture(bakeTurf(TURF_DOTS,randomStream(412)),TURF_DOTS,TURF_DOTS);
turfTile.wrapS=turfTile.wrapT=THREE.RepeatWrapping;
turfTile.magFilter=THREE.LinearFilter;
turfTile.minFilter=THREE.LinearMipmapLinearFilter;
turfTile.anisotropy=4;
turfTile.generateMipmaps=turfTile.needsUpdate=true;
const turf = new THREE.ShaderMaterial({
  side:THREE.DoubleSide,
  uniforms: {noiseMap:{value:tile}, turfMap:{value:turfTile}, tileM:{value:TILE_M}, moundZ:{value:0}, basePath:{value:0}, ridge:{value:0}, fenceD:{value:0},
             worn:{value:wornSpots(TL.Defense.SPOTS,FT).map(spot=>new THREE.Vector2(...spot))},
             leadFoot:{value:new THREE.Vector4()}, rearFoot:{value:new THREE.Vector4()}, batterScale:{value:1}, ...fieldLight.uniforms},
  vertexShader:`
    varying vec3 p;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:LIGHT_TEXT+`
    uniform sampler2D noiseMap,turfMap;
    uniform float tileM,moundZ,basePath,ridge,fenceD;
    uniform vec2 worn[4];
    uniform vec4 leadFoot,rearFoot;
    uniform float batterScale;
    varying vec3 p;
    // dragged dirt, for the parks' track too
    // 1 while a pattern that repeats every so many meters is wider than about four dots, 0 before it could flicker. dotM: how much of it a dot spans.
    float seen(float dotM,float every){return 1.-smoothstep(.16,.42,dotM/every);}
    // The lines a drag mat leaves: along is the distance across them, in passes as wide as the mat. drift: 0 to 1, unlike from place to place.
    vec2 dragged(float along,float dotM,float drift){
      float pass=along*3.4+drift*1.5, lines=sin(along*157.+drift*2.)+.6*sin(along*97.+drift*3.);
      return vec2(clamp(lines*1.3,-1.,1.)*seen(dotM,.04)*smoothstep(-.6,.5,sin(pass*1.7+drift*4.)),sin(pass)*seen(dotM,1.85));
    }
    // end of dragged dirt
    float edge(float d) {
      float a=max(.0006,fwidth(d)*.56);
      return 1.-smoothstep(-a,a,d);
    }
    float falloff(vec2 delta,vec2 size) {
      vec2 v=delta/size;
      return exp(-dot(v,v));
    }
    // Mown bands, -1 or 1, and 0 where they would be too fine to see. The first one lies in the middle of the field.
    float bands(float at,float rough){
      const float WIDE=2.35;
      float turn=at*3.14159/WIDE, w=fwidth(turn);
      return (smoothstep(-.09-w,.09+w,cos(turn)+rough)*2.-1.)*(1.-smoothstep(.7,1.9,w));
    }
    // A ground point in a batter's foot frame: x along the foot's heading (foot.zw), at the batter's scale.
    vec2 footFrame(vec2 u,vec4 foot){vec2 d=(u-foot.xy)/batterScale;
      return vec2(dot(d,foot.zw),dot(d,vec2(-foot.w,foot.z)));}
    void main(){
      float x=abs(p.x),z=-p.z;
      vec2 u=vec2(p.x,z);
      vec4 tuft=texture2D(noiseMap,u*vec2(.172,.097))-.5;
      vec4 grit=texture2D(noiseMap,u*vec2(.038,.058))-.5;
      // The blades are drawn out away from home: from the plate and behind a followed ball they then seem to stand.
      vec4 leaf=(texture2D(turfMap,u*vec2(1.,.46)/tileM)-.502)*2.;
      vec4 soilDot=(texture2D(turfMap,u/tileM)-.502)*2.;
      vec4 clump=(texture2D(turfMap,mat2(.957,.29,-.29,.957)*u*vec2(.21,.15)/tileM)-.502)*2.;
      float broad=sin(u.x*.61+1.7*sin(u.y*.37))*sin(u.y*.53+1.5*sin(u.x*.29+2.));
      float mottling=dot(grit.rgb,vec3(.28,.25,.35))+.22*sin(u.x*1.9+2.1*sin(u.y*1.3))*sin(u.y*1.7+1.8*sin(u.x*1.1+1.));
      float home=length(u+vec2(0.,.2159));
      float baseZ=z+.4318;
      float foul=(baseZ-x)*.707107;
      float diag=basePath*.707107;
      float arc=length(vec2(x,baseZ-basePath*.68));
      float bag=max(abs(baseZ-diag)+x,0.)*.707107;
      float paths=max(max(-foul-1.03,arc-basePath*1.015),diag*.707107-1.32-bag);
      // Tips of grass hang over the dirt, and between them the cut runs in.
      float cutEdge=min(home-3.9624,paths);
      float infield=edge(cutEdge+leaf.a*.03+tuft.x*.022);
      float mound=length(vec2(x,z-moundZ-.43));
      float onMound=edge(mound-2.7432+leaf.a*.02);
      // How much a dot spans is asked here, for in a branch it cannot be. Each kind of ground is then worked out only where it lies.
      float rough=.16*tuft.x+.1*clump.r, along=bands(u.x,rough), across=bands(u.y-1.1,rough);
      vec4 spans=vec4(fwidth(arc),fwidth(foul),fwidth(home),fwidth(mound));
      vec3 grass=vec3(0.), soil=vec3(0.);
      float wear=falloff(vec2(x-.72,z-.06),vec2(.48,.75));

      // ---- Grass. A mown band lies away from the mower: seen along it it is light, against it dark, and from the side the bands across show.
      if(infield<1.){
        vec3 look=p-cameraPosition;
        vec2 way=vec2(look.x,-look.z)/length(vec3(look.x,look.z,look.y*.6));
        float lay=-along*(.24+.66*way.y)+across*(.17+.5*abs(way.x));
        grass=mix(vec3(.118,.312,.176),vec3(.205,.43,.222),clamp(.5+.5*lay,0.,1.));
        float tone=leaf.r*.62+clump.r*.34+tuft.y*.16+mottling*.17;
        grass*=1.+tone;
        // Tips are yellower, roots bluer.
        grass+=vec3(.05,.03,-.025)*clamp(leaf.r*1.3+clump.r*.5,-.6,1.)+vec3(.022,.012,-.006)*(broad+mottling);
        grass*=.86+.18*smoothstep(3.6,8.,z);
        grass=mix(grass,vec3(.196,.372,.268),smoothstep(23.,fenceD,z)*.55);
        // Trodden thin where the outfielders wait: straw first, bare soil in the middle.
        float trod=falloff(vec2(x,z)-worn[2],vec2(.95,1.25))+falloff(u-worn[3],vec2(.95,1.25));
        trod*=1.+tuft.x*1.1+clump.g*.8+grit.r*.8;
        grass=mix(grass,vec3(.40,.40,.215)*(1.+tone),smoothstep(.12,.75,trod)*.5);
        grass=mix(grass,vec3(.42,.30,.185)*(1.+soilDot.g*.3),smoothstep(.75,1.15,trod+leaf.a*.12)*.6);
        // The cut edge: the blades there stand free and catch light, and shade their own foot.
        grass*=1.+.2*exp(-abs(cutEdge-.05)*22.)-.13*exp(-abs(cutEdge-.2)*9.);
        grass*=1.-.31*exp(-abs(mound-2.65)*3.);
      }

      // ---- Dirt
      if(infield>0.){
        // The mat goes round home by hand, along the lines on the base paths, and round the outer infield in arcs.
        vec2 onArc=dragged(arc,spans.x,.5+.5*broad), onPath=dragged(foul,spans.y,.5+.5*broad), round=dragged(home,spans.z,.5+.5*broad);
        vec2 drag=mix(mix(onPath,onArc,smoothstep(1.3,2.1,foul)),round,smoothstep(.25,-.25,home-3.9));
        float untouched=1.-wear*.8;
        float dirtNoise=soilDot.g*.21+clump.g*.14+tuft.y*.02+mottling*.035+(drag.x*.046*clamp(.75+tuft.x*1.1+clump.g*1.6+grit.g*.9,0.,1.5)+drag.y*.026)*untouched*smoothstep(.7,1.9,home);
        soil=mix(vec3(.405,.222,.158),vec3(.695,.408,.25),smoothstep(-.95,3.65,z));
        soil=mix(soil,vec3(.625,.352,.21),smoothstep(3.6,6.,z));
        soil+=vec3(.06,.05,.028)*falloff(vec2(x,z-1.55),vec2(1.,1.25));
        soil-=vec3(.111,.075,.046)*wear;
        // Dry crust and damp patches from the hose, which keep longest at the edge of the grass.
        float damp=smoothstep(-.35,1.05,broad*.6+mottling*.8+.45*exp(min(cutEdge,0.)*1.6));
        soil*=mix(vec3(1.045,1.04,1.03),vec3(.87,.85,.84),damp);
        soil+=soil*vec3(1.55,1.5,1.4)*dirtNoise;
        soil=mix(soil,vec3(.67,.55,.47),smoothstep(.4,1.,soilDot.g)*.3);
        // Prints of cleats: in the boxes, behind the plate, where a runner leaves his base and where the infielders wait.
        vec2 side=vec2(x,z);
        float steps=wear*1.2+falloff(u+vec2(0.,1.25),vec2(.5,.42))
          +falloff(side-vec2(diag-1.3,diag+.75),vec2(1.3,1.3))+falloff(vec2(x-1.4,z-diag*2.+1.5),vec2(1.6,1.2))
          +falloff(side-worn[0],vec2(1.2,1.4))+falloff(side-worn[1],vec2(1.5,1.4));
        steps=smoothstep(.18,.7,steps+grit.g*.45+tuft.z*.2);
        soil*=1.+soilDot.b*.75*steps;
        soil*=1.-.34*exp(min(cutEdge,0.)*30.)-.1*exp(min(cutEdge,0.)*7.);
      }
      vec3 col=mix(grass,soil,infield);

      // Pitcher's mound: raked in rings by hand, dug out before the rubber and where his foot lands.
      if(onMound>0.){
        vec3 clay=mix(vec3(.51,.285,.17),vec3(.77,.505,.305),smoothstep(0.,ridge,p.y));
        vec2 rings=dragged(mound,spans.w,.5+.5*broad);
        float landing=falloff(vec2(p.x+.12,z-moundZ+1.85),vec2(.42,.5)), dug=falloff(vec2(p.x-.05,z-moundZ+.2),vec2(.5,.26));
        clay*=1.+1.35*(soilDot.g*.2+clump.g*.08+mottling*.035+(rings.x*.036*clamp(.8+tuft.x+clump.g*1.6,0.,1.5)+rings.y*.012)*(1.-.8*landing));
        clay*=1.+soilDot.b*.6*smoothstep(.12,.5,landing+dug+falloff(vec2(x,z-moundZ+1.),vec2(.45,.9))*.8+grit.g*.3);
        clay*=1.-.15*landing-.18*dug;
        clay*=1.-.18*falloff(vec2(x,z-moundZ+.85),vec2(.38,1.2));
        clay*=1.-.4*falloff(vec2(p.x-.3,z-moundZ+.18),vec2(.83,.57));
        clay*=1.-.32*falloff(vec2(x-.22,z-moundZ+.11),vec2(.19,.22));
        col=mix(col,clay,onMound);
      }

      // ---- Chalk. Box center follows the midpoint of the plate's straight sides.
      vec2 box=abs(vec2(x-.9779,z+.10795))-vec2(.6096,.9144);
      float chalk=min(abs(max(box.x,box.y))-.028,max(abs(foul)-.037,.807-z));
      float crumbs=soilDot.g*.7+clump.g*.75;
      float dust=edge(chalk+crumbs*.022+tuft.y*.012+grit.r*.006);
      // Dust beside the line, and dirt that shows through it.
      col=mix(col,vec3(.93,.85,.70),clamp(.34*exp(-30.*max(chalk,0.))*(.75+crumbs*1.6),0.,.5));
      col=mix(col,vec3(.97,.90,.745)*(1.+soilDot.g*.13),dust*clamp(.9+.16*grit.g-.3*wear+.9*min(crumbs+.1,0.),0.,1.));
      col*=1.-.38*falloff((u-.5*(leadFoot.xy+rearFoot.xy))/batterScale,vec2(.54,.85));
      vec2 front=footFrame(u,leadFoot), rear=footFrame(u,rearFoot);
      col*=1.-.84*falloff(front,vec2(.176,.092))-.84*falloff(rear,vec2(.18,.097));
      col*=1.-.33*falloff(front-vec2(.075,.016),vec2(.265,.126));
      col*=1.-.33*falloff(rear-vec2(.06,.011),vec2(.245,.126));
      // White rubber plate, 17 inches across, with a narrow dark bevel.
      float plate=max(max(x-.2159,z),-z+x-.4318);
      col*=1.-.6*exp(-abs(plate)*92.);
      vec3 rubber=mix(vec3(.73,.665,.54),vec3(.982,.951,.834),smoothstep(0.,.014,-plate));
      col=mix(col,rubber*(1.+soilDot.g*.05+clump.g*.05),edge(plate));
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
