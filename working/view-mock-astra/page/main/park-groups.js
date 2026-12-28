// The Original park's groups, in the frame that sits at the plate's back point: its wall, its stands, which are laid out 3 above the ground, and its lights.
// They are laid out on a plan with the fence at PARK_PLAN_RADIUS, so each is as large as the field asks. The wall's heights are meters already.
sky.position.z=PLATE_DEPTH;
const PARK_SCALE=wall/PARK_PLAN_RADIUS;
const padding=group(sky), terraces=group(sky,0,3), lights=group(sky);
padding.scale.set(PARK_SCALE,1,PARK_SCALE);
terraces.scale.setScalar(PARK_SCALE);
lights.scale.setScalar(PARK_SCALE);
