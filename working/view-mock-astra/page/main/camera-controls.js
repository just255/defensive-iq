// Exact pinhole fit. Project the two edges into the tilted camera's tangent
// plane, then solve for the FOV giving the selected fraction of screen height.
const controls = ['height','tilt','fill'].map($);
const readouts = ['dimensions','ratio','pitcher','horizon'].map($);
