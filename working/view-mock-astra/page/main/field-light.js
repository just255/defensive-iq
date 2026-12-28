// ---- The light on the Original park ----
// The made parks say themselves where their lamps are and what throws shade; the Original park is placed by hand, so its lights and shades are listed here.
// The towers have a flare of their own already (light-towers.js), so no haze is added to them. Each stands where light-towers.js, stands.js or park-home.js puts the thing itself. `fieldLight.uniforms` are the values of whichever park is on.
const fieldLight = (() => {
  const own = makeParkLight(), {mood} = own.uniforms;
  // [angle from center, radius on the plan, height] of the towers on each side, as in light-towers.js; the angles of the roofed bleachers, as in stands.js.
  const TOWERS = [[.195,112,20.1],[.416,111,24.8],[.764,106,25.3]], ROOFED = {'-1':[.279,.391,.727], '1':[.279,.503,.727]};
  const ROOF_Y = 8.4, BLEACHERS = {radius:102, deep:6.48, wide:11.43}, SCALE = wall/PARK_PLAN_RADIUS;
  const TOWER_AIM = .82, MIDDLE = [0,-30];                          // where the banks point: this share of the way to the middle of the field
  const lights = [], shades = [];
  // A place `radius` out at `angle` on the bent plan, in the park's meters.
  const at = (angle,radius,y) => {
    const r = radius*fenceAtAngle(angle).share*SCALE;
    return [sin(angle)*r,y,PLATE_DEPTH-cos(angle)*r];
  };
  for (const side of [-1,1]) {
    for (const [angle,radius,y] of TOWERS) {
      const lamp = at(side*angle,radius,y*SCALE);
      lights.push({at:lamp, reach:125, color:[1,.96,.85], strength:3, haze:0, toward:[lamp[0]*(1-TOWER_AIM)+MIDDLE[0]*TOWER_AIM,0,lamp[2]*(1-TOWER_AIM)+MIDDLE[1]*TOWER_AIM]});
    }
    // The strip of lamps under the front edge of each roof, and the roof over the last rows.
    for (const angle of ROOFED[side]) {
      const a = side*angle, back = BLEACHERS.radius+BLEACHERS.deep;
      for (const off of [-.034,0,.034]) lights.push({at:at(a+off,back-3.4,ROOF_Y), reach:6.5, color:[.99,.82,.54], strength:1.4, toward:null});
      shades.push({at:at(a,back-.5,ROOF_Y), way:[cos(a),-sin(a)], wide:BLEACHERS.wide*SCALE*1.05, deep:6*SCALE, soft:1.5, strength:.8});
    }
  }
  // Behind home: the lit suites and the gallery under them.
  const homeZ = PLATE_DEPTH+BACKSTOP.distanceFt*FT;
  for (const x of [-8.6,-4.3,0,4.3,8.6]) lights.push({at:[x,7.4,homeZ+18.6], reach:12, color:[.9,.74,.5], strength:1.1, toward:[x,0,homeZ+10]});
  shades.push({at:[0,6.3,homeZ+20.2], way:[1,0], wide:23.4, deep:7.2, soft:1.2, strength:.8});
  own.paint([{lights,shades}]);
  own.haze.frustumCulled = false;
  scene.add(own.haze);

  const uniforms = {lightMap:{value:own.uniforms.lightMap.value}, lightArea:{value:own.uniforms.lightArea.value}, mood};
  return {
    uniforms, mood,
    // The light of the park that is on: a made one's `groundLight`, or none for the Original park's own.
    use(park) {
      uniforms.lightMap.value = (park ?? own.uniforms).lightMap.value;
      own.haze.visible = !park;
    },
    // Everything solid under `root` that three draws with a program of its own lies in this light too. Steelwork sees to itself.
    layOn(root) {
      root.traverse(({material}) => {
        if (!material || material.transparent || material.isShaderMaterial || material.side===THREE.BackSide || material.userData.isLit) return;
        material.userData.isLit = true;
        material.onBeforeCompile = shader => lightBuiltIn(shader,uniforms);
        material.customProgramCacheKey = () => 'lit';
      });
    }
  };
})();
