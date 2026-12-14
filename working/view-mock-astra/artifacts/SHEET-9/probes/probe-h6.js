// HARNESS STUB by the lead (SHEET-9 phase 1), only to prove park-shoot.mjs works. Astra replaces this whole file.
function parkHome(kit) {
  const {THREE, steelwork, mesh, BACKSTOP} = kit;
  const group = new THREE.Group();
  const backstop = new THREE.Group();
  backstop.name = 'backstop';
  group.add(backstop);
  const parts = steelwork(backstop, .5), {bay, box} = parts;
  bay(Math.PI, 0);
  box(0, BACKSTOP.wallH / 2, -.15, BACKSTOP.halfWidth * 2, BACKSTOP.wallH, .3, 0x1d4a52);
  parts.finish();
  const net = mesh(backstop, new THREE.PlaneGeometry(BACKSTOP.halfWidth * 2, BACKSTOP.netH - BACKSTOP.wallH),
    new THREE.MeshBasicMaterial({color: 0x8fa3a8, side: THREE.DoubleSide}), 0, (BACKSTOP.netH + BACKSTOP.wallH) / 2, .1);
  for (let i = 0; i < 20; i++) mesh(backstop, new THREE.BoxGeometry(.2, .2, .2), new THREE.MeshBasicMaterial({color: 0xff0000}), -11 + 1.1 * i, 6, .2); // PROBE H6: 20 separate meshes
  net.name = 'backstop-net';
  return group;
}
