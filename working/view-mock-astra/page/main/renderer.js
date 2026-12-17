const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const PRESET_NEAR = .035;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, PRESET_NEAR, 400);
scene.background = new THREE.Color(0x081425);
