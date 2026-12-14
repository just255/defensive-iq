// HARNESS STUB by the lead (SHEET-9 phase 1), only to prove park-shoot.mjs works. Astra replaces this whole file.
function parkHome(kit) {
  const {THREE, steelwork, BACKSTOP} = kit;
  const group = new THREE.Group();
  const parts = steelwork(group, .5), {bay, box} = parts;
  bay(Math.PI, 0);
  box(0, BACKSTOP.wallH / 2, -.15, BACKSTOP.halfWidth * 2, BACKSTOP.wallH, .3, 0x1d4a52);
  box(0, BACKSTOP.netH / 2, -.05, BACKSTOP.halfWidth * 2, BACKSTOP.netH, .02, 0x8fa3a8);
  parts.finish();
  return group;
}
