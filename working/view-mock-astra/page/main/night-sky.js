// Show the city's sky on its own until a city stands around the park.
const nightSky = makeNightSky(tile);
scene.add(nightSky);
// The far ground is centered on the back point of home plate.
sky.position.z=PLATE_DEPTH;
