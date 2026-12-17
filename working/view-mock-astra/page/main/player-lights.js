// Player lighting is independent of the baked light and falloff on the park.
// No shadow maps or post-processing passes are used.
scene.add(new THREE.HemisphereLight(0xdcecff,0xd6ae92,1.54));
put(scene,new THREE.DirectionalLight(0xffecc9,2.04),-5,8,5);
put(scene,new THREE.DirectionalLight(0xc0edff,2.38),6,5,-4);
put(scene,new THREE.DirectionalLight(0xffefc6,1.08),-5,3,-7);
