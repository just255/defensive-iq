// All dimensions in meters. Front of the plate is the origin, +X is first base,
// -Z is center field. Distances to the rubber, bases and fence start at the rear point.
const rubber = TL.Arsenal.MOUND_FT * FT - PLATE_DEPTH, wall = COUNT_PARK.radius_at(0);
let back;
const diamond = group(scene);
const sky = group(scene);
const zone = group(scene);
