// ---- The splash's scoreboard ----
// It stands alone beyond center field while the splash is open, built of steelwork and lamps. `show({ version, title })` puts
// it up, `frame(spot)` aims the camera so that it fills the screen rectangle `spot`, and `hide()` takes all of it down again.
const splashBoard = (() => {
  const WIDTH = 32, HEIGHT = 14, LOW = 9.2, BEHIND = 7;   // m; BEHIND the wall
  const MIDDLE = LOW + HEIGHT / 2, TOP = LOW + HEIGHT;
  const LAMPS = [-13.5, -9, -4.5, 0, 4.5, 9, 13.5];   // m from its middle
  const ROOM = [WIDTH + 2.4, HEIGHT + 5];   // what the camera fits in, lamps included
  const EYE = [0, 1.7, 9];
  let node = null;

  function build() {
    const parts = steelwork(node, .3), { bay, box, beam } = parts;
    bay(0, wall + BEHIND);
    for (const x of [-11, 11]) {
      for (const side of [-.7, .7]) box(x + side, LOW / 2, -.6, .34, LOW, .4, 0x506872);
      for (let y = 0; y < LOW - 1; y += 1.5) {
        beam(x - .7, y, x + .7, y + 1.5, -.5, .14, 0x788d93);
        beam(x + .7, y, x - .7, y + 1.5, -.55, .14, 0x3e5864);
      }
    }
    box(0, MIDDLE, -.5, WIDTH + 1.5, HEIGHT + 1.5, .8, 0x123038);
    box(0, MIDDLE, -.2, WIDTH + .9, HEIGHT + .9, .5, 0xffc062);
    box(0, MIDDLE, -.05, WIDTH + .3, HEIGHT + .3, .4, 0x0c2226);
    box(0, LOW - 1.3, .5, WIDTH + 2, .22, 1.8, 0x617880);
    for (let x = -WIDTH / 2; x <= WIDTH / 2; x += 2) box(x, LOW - .7, 1.3, .08, 1, .08, 0x788d93);
    box(0, LOW - .2, 1.3, WIDTH + 2, .1, .08, 0xacc0c0);
    for (const x of LAMPS) {
      beam(x, TOP + .6, x, TOP + 1.9, .1, .16, 0x506872);
      box(x, TOP + 2, .7, 2.1, .7, .7, 0x203444);
      box(x, TOP + 1.95, 1.1, 1.85, .5, .12, 0xfffde4);
    }
    parts.finish();
    for (const x of LAMPS) mesh(node, new THREE.PlaneGeometry(9, 9), lampGlow, x, TOP + 1.9, -(wall + BEHIND) + 1.6);
  }
  const face = ({ version, title }) => paint(2048, 2048 * HEIGHT / WIDTH, (g, w, h) => {
    const enamel = g.createLinearGradient(0, 0, 0, h);
    enamel.addColorStop(0, '#1f4039');
    enamel.addColorStop(1, '#0f2424');
    g.fillStyle = enamel;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c99a58';
    g.lineWidth = 6;
    g.strokeRect(34, 34, w - 68, h - 68);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#afc1c7';
    g.font = '800 78px system-ui, sans-serif';
    g.letterSpacing = '22px';
    g.fillText('UPDATED TO', w / 2 + 11, h * .16);
    g.fillStyle = '#ffd694';
    g.shadowColor = '#ff9a2c';
    g.shadowBlur = 46;
    eachBlockDigit(g, version, w / 2, h * .47, h * .38, path => g.fill(path, 'evenodd'));
    g.shadowBlur = 0;
    g.letterSpacing = '0px';
    g.fillStyle = '#f5f5eb';
    let size = 150;
    do g.font = `850 ${size -= 4}px system-ui, sans-serif`; while (g.measureText(title).width > w - 200);
    g.fillText(title, w / 2, h * .82);
  });

  return {
    show(release) {
      node = group(sky);
      build();
      mesh(node, new THREE.PlaneGeometry(WIDTH, HEIGHT), new THREE.MeshBasicMaterial({ map: face(release) }), 0, MIDDLE, -(wall + BEHIND) + .22);
    },
    frame(spot) {
      const eye = v(...EYE), at = v(0, MIDDLE + .7, -(wall + BEHIND)), far = eye.distanceTo(at);
      const focal = Math.min(spot.width * far / ROOM[0], spot.height * far / ROOM[1]);
      camera.position.copy(eye);
      camera.near = .1;
      camera.fov = 360 / PI * Math.atan(viewHeight / 2 / focal);
      camera.lookAt(at);
      camera.setViewOffset(viewWidth, viewHeight, viewWidth / 2 - (spot.left + spot.width / 2), viewHeight / 2 - (spot.top + spot.height / 2), viewWidth, viewHeight);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    },
    hide() {
      node.removeFromParent();
      for (const part of node.children) {
        part.geometry.dispose();
        if (part.isInstancedMesh) part.dispose();
        if (part.material === lampGlow) continue;   // made once (light-towers.js), for each time the board goes up
        part.material.map?.dispose();
        part.material.dispose();
      }
      node = null;
      camera.clearViewOffset();
    },
  };
})();
