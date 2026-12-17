// Lines are drawn on a single translucent 3D plane. Derivatives keep the
// outline a consistent pixel width even when the tilt makes it trapezoidal.
const frame = mesh(zone,new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
  uniforms:{dpr:{value:renderer.getPixelRatio()}},
  vertexShader:`
    varying vec2 coord;
    void main(){
      coord=(uv-.5)*1.12+.5;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec2 coord;
    uniform float dpr;
    void main(){
      vec2 unit=fwidth(coord)*dpr;
      vec2 p=(.5-abs(coord-.5))/unit;
      float corner=1.-smoothstep(7.,8.,max(p.x,p.y));
      float d=min(p.x,p.y);
      float aa=.58/dpr;
      float stroke=.74+.51*corner;
      float outline=1.-smoothstep(stroke-aa,stroke+aa,abs(d));
      vec2 grid=abs(abs(coord-.5)-1./6.)/unit;
      float line=1.-smoothstep(.48-aa,.48+aa,min(grid.x,grid.y));
      float inside=step(0.,d);
      float shadow=.40*(1.-smoothstep(0.,2.25,abs(d)));
      vec4 surface=vec4(.03,.113,.115,.17*inside+shadow);
      surface=mix(surface,vec4(.88,.963,.87,.42),line*inside);
      gl_FragColor=mix(surface,vec4(mix(vec3(.91,.956,.846),vec3(1.,.916,.663),corner),.85+.15*corner),outline);
    }`
}));
frame.renderOrder=2;
