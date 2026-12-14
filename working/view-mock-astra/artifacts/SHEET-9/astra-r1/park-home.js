// Home-plate grandstand with a padded backstop, net, stepped bowl and lit pavilion.
// INFERRED lower bowl: 12 rows. INFERRED suite: floor 6.60 m, enclosure 22.8 × 5.0 × 3.25 m (W × D × H).
// INFERRED press box: floor 10.20 m, centered enclosure 11.4 × 4.6 × 3.20 m, below a gabled canopy.
function parkHome(kit) {
  const {THREE, steelwork, crowd, mesh, lampGlow, lampFlare, paint, randomStream, STAND_STEP, BACKSTOP} = kit;
  const {halfWidth, wallH, netH} = BACKSTOP;
  const {rise, run} = STAND_STEP;
  const width = 2 * halfWidth;
  const home = new THREE.Group();
  const backstop = new THREE.Group();
  backstop.name = 'backstop';
  home.add(backstop);

  // Positive z runs from the face of the padding toward the street entrance.
  const barrier = steelwork(backstop, .27);
  barrier.bay(0, 0);
  const padCount = 16, pitch = width / padCount;
  barrier.box(0, wallH / 2, .156, width, wallH, .30, 0x173c42);
  for (let i = 0; i < padCount; i++) {
    const x = -halfWidth + (i + .5) * pitch;
    barrier.box(x, (wallH - .052) / 2, .088, pitch - .009, wallH - .052, .176, i % 3 ? 0x295657 : 0x2c595a);
    barrier.box(x, wallH - .026, .14, pitch - .012, .052, .28, 0x426c6a);
  }

  const posts = [-halfWidth + .07, -halfWidth * .48, halfWidth * .48, halfWidth - .07];
  for (const x of posts) {
    barrier.box(x, netH / 2, .218, .105, netH, .12, 0x486068);
    barrier.box(x, wallH + .21, .218, .14, .42, .15, 0x29444c);
    barrier.box(x, netH - .038, .218, .14, .076, .15, 0x94a6a3);
  }

  // Continuous UVs keep the knots the same size across all three cable spans.
  const twine = paint(128, 128, (g, w, h) => {
    g.strokeStyle = '#81948b';
    g.lineWidth = 3.4;
    g.beginPath();
    for (let shift = -w; shift <= w; shift += w) {
      g.moveTo(shift, 0); g.lineTo(shift + w, h);
      g.moveTo(shift, 0); g.lineTo(shift - w, h);
    }
    g.stroke();
    g.fillStyle = '#576d68';
    g.beginPath(); g.arc(w / 2, h / 2, 2.7, 0, Math.PI * 2); g.fill();
  });
  twine.wrapS = twine.wrapT = THREE.RepeatWrapping;
  const netPoints = [], netUV = [], netIndices = [];
  for (let span = 0; span < posts.length - 1; span++) {
    let prevX = posts[span], prevY = netH - .026;
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, x = posts[span] + t * (posts[span + 1] - posts[span]);
      const y = netH - .026 - .52 * t * (1 - t);
      const k = netPoints.length / 3;
      netPoints.push(x, wallH, .19, x, y, .19);
      netUV.push((x + halfWidth) / .235, 0, (x + halfWidth) / .235, (y - wallH) / .235);
      if (j) {
        netIndices.push(k - 2, k - 1, k, k - 1, k + 1, k);
        barrier.beam(prevX, prevY, x, y, .19, .025, 0x8b9b96);
      }
      prevX = x; prevY = y;
    }
  }
  barrier.finish();
  const netGeo = new THREE.BufferGeometry();
  netGeo.setAttribute('position', new THREE.Float32BufferAttribute(netPoints, 3));
  netGeo.setAttribute('uv', new THREE.Float32BufferAttribute(netUV, 2));
  netGeo.setIndex(netIndices);
  const netMat = new THREE.MeshBasicMaterial({map: twine, transparent: true, opacity: .68,
    side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true});
  mesh(backstop, netGeo, netMat).name = 'backstop-net';

  const bowl = steelwork(home, .13), rows = crowd(randomStream(2251));
  bowl.bay(0, 0);
  const rowCount = 12, rowBase = .84, front = 1.72;
  const landing = rowBase + (rowCount - 1) * rise, bowlEnd = front + rowCount * run;
  const rearWall = 23.8, suiteFront = rearWall - 5, suiteY = 6.60, suiteW = 22.8, suiteH = 3.25;
  const pressFront = 19.95, pressY = 10.20, pressW = 11.4, pressH = 3.20, pressD = 4.6;
  const aisle = 5.6, aisleW = 1.08, passageW = 2.16, passageRow = 6;
  const passageY = rowBase + passageRow * rise;
  const sections = [[-halfWidth + .23, -aisle - aisleW / 2],
    [-aisle + aisleW / 2, -passageW / 2 - .09], [passageW / 2 + .09, aisle - aisleW / 2],
    [aisle + aisleW / 2, halfWidth - .23]];
  // Reverse x so the atlas quads face the field.
  const seatFrame = (x, y, d) => [-x, y, d];
  // The middle aisle rises to a concourse entry halfway up the bowl. Its returns
  // are the solid end faces of the seating blocks, all the way to the back wall.
  function splitSlab(topY, centerY, z, depth, w, color, centerColor) {
    const wingW = (w - passageW) / 2;
    for (const s of [-1, 1]) bowl.box(s * (w - wingW) / 2, topY / 2, z, wingW, topY, depth, color);
    bowl.box(0, centerY / 2, z, passageW, centerY, depth, centerColor);
  }
  bowl.box(0, .26, (front + .30) / 2, width - .05, .52, front - .30, 0x405459);
  for (let i = 0; i < rowCount; i++) {
    const d = front + i * run, y = rowBase + i * rise;
    splitSlab(y, Math.min(y, passageY), d + run / 2, run, width - .04, 0x243f4b, 0x6e8082);
    if (i < passageRow) {
      bowl.box(0, y + rise / 4, d + .75 * run, passageW, rise / 2, run / 2, 0x829091);
      bowl.box(0, y + rise / 2 + .009, d + run / 2 + .035, passageW, .018, .07, 0xc0baa1);
    }
    if (i > passageRow) {
      for (const s of [-1, 1]) {
        const x = s * (passageW / 2 + .07);
        bowl.box(x, y + .36, d + run / 2, .060, .72, .060, 0x667f84);
        bowl.box(x, y + .72, d + run / 2, .070, .065, run, 0x9caeae);
      }
    }
    for (const x of [-aisle, aisle]) {
      bowl.box(x, y + .018, d + run / 2, aisleW, .036, run, 0x8e9995);
      bowl.box(x, y + rise / 4, d + .75 * run, aisleW, rise / 2, run / 2, 0x788989);
      bowl.box(x, y + rise / 2 + .008, d + run / 2 + .035, aisleW, .016, .07, 0xd1c8a2);
      if (i % 4 === 1) {
        for (const end of [-1, 1]) {
          bowl.box(x, y + .46, d + run / 2 + end * .26, .043, .91, .046, 0x899b9a);
        }
        bowl.box(x, y + .92, d + run / 2, .054, .058, .57, 0xb5c1b9);
      }
    }
    for (const [x1, x2] of sections) {
      rows.row(seatFrame, x1, x2, y, d);
      const x = (x1 + x2) / 2, w = x2 - x1;
      bowl.box(x, y + .26, d + .44, w, .10, .32, 0x365965);
      bowl.box(x, y + .43, d + .57, w, .28, .065, 0x426975);
    }
    for (const side of [-1, 1]) {
      bowl.box(side * (halfWidth - .095), y + .12, d + run / 2, .16, .24, run, 0x708385);
    }
  }
  // Close the rake and its underside, and carry its highest tread back as a concourse.
  const entryZ = rearWall + 1.8;
  bowl.box(0, -.18, (front + entryZ) / 2, width - .04, .36, entryZ - front, 0x273d43);
  // The turf ends partway under this building. Carry a solid, shadowed
  // foundation and a paved threshold under the entrance and side returns.
  const courtEnd = entryZ + 1.30, foundationFront = .32;
  const foundationZ = (foundationFront + courtEnd) / 2, foundationD = courtEnd - foundationFront;
  bowl.box(0, -.30, foundationZ, width - .03, .50, foundationD, 0x415357);
  bowl.box(0, -2.62, foundationZ, width - .09, 4.20, foundationD - .06, 0x1a2b34);
  bowl.box(0, -1.02, foundationZ, width - .055, .085, foundationD - .025, 0x30434a);
  bowl.box(0, -.025, (rearWall + courtEnd) / 2, width - .035, .068, courtEnd - rearWall, 0x586a6b);
  splitSlab(landing, passageY, (bowlEnd + rearWall) / 2, rearWall - bowlEnd, width - .10, 0x536b70, 0x64777b);
  const passageStart = front + passageRow * run;
  for (let z = passageStart + .4; z < suiteFront; z += 2.15) {
    bowl.box(0, passageY + .004, z, passageW - .03, .008, .023, 0x4d6062);
    for (const s of [-1, 1]) {
      bowl.box(s * (passageW / 2 - .11), passageY + .009, z + .67, .047, .018, 1.22, 0xb8ab8f);
      if (z > passageStart + 2) {
        bowl.box(s * (passageW / 2 - .014), passageY + .26, z, .035, .11, .26, 0x334c55);
        bowl.box(s * (passageW / 2 - .036), passageY + .258, z, .01, .046, .16, 0xf4d5a0);
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (passageW / 2 + .08);
    bowl.box(x, landing + .78, (bowlEnd + suiteFront) / 2, .065, .07, suiteFront - bowlEnd, 0x93a6a7);
    for (let j = 0; j < 4; j++) {
      bowl.box(x, landing + .39, bowlEnd + j * (suiteFront - bowlEnd) / 3, .065, .78, .065, 0x647a80);
    }
  }
  for (const s of [-1, 1]) {
    const x = s * (halfWidth - .12);
    for (let i = 0; i <= rowCount; i += 3) {
      const y = rowBase + Math.min(i, rowCount - 1) * rise, d = front + i * run;
      bowl.box(x, y + .50, d, .08, 1, .08, 0x7b9192);
      if (i === rowCount) continue;
      // A side elevation lets the same beam builder follow the rake in y/z.
      bowl.bay(Math.PI / 2, x);
      const nextY = rowBase + Math.min(i + 3, rowCount - 1) * rise;
      for (const h of [.55, 1.0]) bowl.beam(d, y + h, d + 3 * run, nextY + h, 0, .068, 0xa2b2ae);
      bowl.bay(0, 0);
    }
    const sideDepth = suiteFront - bowlEnd;
    bowl.box(x, landing + 1, bowlEnd + sideDepth / 2, .075, .075, sideDepth, 0xa2b2ae);
    for (let j = 1; j <= 3; j++) bowl.box(x, landing + .5, bowlEnd + j * sideDepth / 3, .075, 1, .075, 0x7b9192);
  }
  bowl.finish();
  rows.finish(home);

  const frame = steelwork(home, .19);
  frame.bay(0, 0);
  const {box, beam} = frame;
  const iron = 0x203b47, steel = 0x576e75, cap = 0x91a8a9, trim = 0xc29a65;
  const suiteZ = suiteFront + 2.5, pressZ = pressFront + pressD / 2;
  const suiteTop = suiteY + suiteH, pressTop = pressY + pressH;
  box(0, (landing + suiteY) / 2, suiteZ, suiteW, suiteY - landing, 5, 0x374c51);
  box(0, (landing + passageY) / 2, suiteZ, passageW + .02, landing - passageY, 5, 0x384e55);
  box(0, suiteY + suiteH / 2, suiteZ, suiteW, suiteH, 5, 0x455c61);
  box(0, pressY - .10, pressZ, pressW + .23, .24, pressD + .24, iron);
  box(0, pressY + pressH / 2, pressZ, pressW, pressH, pressD, 0x36515b);

  // Glass, enamel signs and their painted interiors share one opaque atlas.
  const cw = 512, ch = 224;
  const atlas = paint(4 * cw, 2 * ch, (g) => {
    const rand = randomStream(14739);
    for (let cell = 0; cell < 8; cell++) {
      g.save();
      g.translate((cell % 4) * cw, Math.floor(cell / 4) * ch);
      g.beginPath(); g.rect(0, 0, cw, ch); g.clip();
      const rect = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      if (cell >= 6) {
        rect(0, 0, cw, ch, '#284450');
        rect(8, 10, cw - 16, 4, '#ba9669'); rect(8, ch - 14, cw - 16, 4, '#ba9669');
        g.font = '700 88px system-ui, sans-serif';
        g.fillStyle = '#eee1bd'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(cell === 6 ? 'PRESS BOX' : 'HOME PLATE', cw / 2, ch / 2, cw - 42);
      } else {
        const booth = cell >= 3;
        const glow = g.createLinearGradient(0, 0, 0, ch);
        glow.addColorStop(0, booth ? '#78949a' : '#aa855e');
        glow.addColorStop(.25, booth ? '#c9c4a6' : ['#e5bd80', '#ceac7f', '#efc993'][cell]);
        glow.addColorStop(.78, booth ? '#667d7c' : '#987a5a');
        glow.addColorStop(1, '#344a4e');
        rect(0, 0, cw, ch, glow);
        rect(0, 0, cw, 15, booth ? '#506971' : '#8b7158');
        rect(77, 18, 138, 5, '#fff0cc'); rect(305, 18, 105, 5, '#f9e4b7');
        rect(30, 35, 8, 130, '#52636a66'); rect(328, 32, 9, 130, '#52636a55');
        if (!booth) {
          g.fillStyle = '#574e421f';
          g.beginPath(); g.moveTo(0, 0); g.lineTo(53, 32); g.lineTo(53, 171); g.lineTo(0, ch); g.fill();
          if (cell !== 2) {
            rect(220, 54, 68, 37, '#635f54'); rect(223, 57, 62, 31, cell ? '#7d9190' : '#87988b');
            rect(235, 77, 38, 2, '#bec6ae');
          } else {
            for (let k = 0; k < 4; k++) rect(335, 41 + k * 8, 135, 3, '#846d55');
          }
        }
        const n = booth ? 3 : 2;
        for (let j = 0; j < n; j++) {
          const x = (j + .38 + rand() * .30) * cw / n, y = (booth ? 102 : 92) + rand() * 26;
          g.fillStyle = booth ? '#475c62' : '#756450';
          g.beginPath(); g.ellipse(x, y, 10, 13, -.1, 0, 2 * Math.PI); g.fill();
          g.beginPath(); g.ellipse(x - 2, y + 31, 20, 25, -.12, 0, 2 * Math.PI); g.fill();
          if (booth) {
            rect(x + 13, 125, 42, 29, '#3f5158'); rect(x + 16, 128, 36, 21, '#a3c8c6');
            rect(x + 31, 154, 5, 9, '#34474c');
          } else {
            rect(x + 18, 146, 60, 5, '#5c5b4f'); rect(x + 48, 150, 4, 36, '#5c5b4f');
          }
        }
        rect(0, booth ? 164 : 186, cw, 60, booth ? '#4c666b' : '#695f52');
        g.fillStyle = '#d2e1d512';
        g.beginPath(); g.moveTo(40, 0); g.lineTo(114, 0); g.lineTo(233, ch); g.lineTo(191, ch); g.fill();
      }
      g.restore();
    }
  });
  const panePos = [], paneUV = [], paneIndices = [];
  // Start at the viewer's bottom left. The horizontal vector winds the quad toward the viewer.
  function pane(cell, x, y, z, dx, dz, h) {
    const k = panePos.length / 3;
    panePos.push(x, y, z, x + dx, y, z + dz, x + dx, y + h, z + dz, x, y + h, z);
    const u = (cell % 4) / 4, v = (1 - Math.floor(cell / 4)) / 2;
    paneUV.push(u + .001, v + .003, u + .249, v + .003, u + .249, v + .497, u + .001, v + .497);
    paneIndices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }

  // Ticket doors close the ends of the two promenades. Small vents and
  // transoms break up the spandrel under the suites on both elevations.
  box(0, passageY + 1.19, suiteFront - .035, 2.03, 2.38, .11, iron);
  for (const s of [-1, 1]) {
    box(s * .49, passageY + 1.15, suiteFront - .11, .92, 2.30, .09, 0x3e5962);
    pane(4, s * .49 + .37, passageY + 1.18, suiteFront - .16, -.74, 0, .90);
  }
  for (const s of [-1, 1]) {
    const z = s === 1 ? rearWall + .026 : suiteFront - .026;
    for (let j = 0; j < 6; j++) {
      const x = (j - 2.5) * 3.64, h = suiteY - landing;
      box(x, landing + h / 2, z, .19, h, .15, steel);
      if (j === 5 || (j === 2 && s === -1)) continue;
      const mid = x + 1.82, wy = landing + h * .62;
      box(mid, wy, z + s * .08, 2.78, .66, .12, iron);
      for (let k = 0; k < 6; k++) {
        box(mid + (k - 2.5) * .43, wy, z + s * .16, .37, .39, .04, k % 3 ? 0x617c7d : 0x83928a);
      }
    }
  }

  // Recessed gallery behind the last row, with paired stairs up to the suite balcony.
  const balcony = 16.65, stairCount = 10;
  box(0, suiteY - .165, (balcony + rearWall) / 2, suiteW + .65, .33, rearWall - balcony, 0x364e59);
  box(0, suiteY - .04, balcony + .07, suiteW + .69, .10, .15, cap);
  for (const s of [-1, 1]) {
    const x = s * 9.6, tread = .30;
    for (let i = 0; i < stairCount; i++) {
      const h = (i + 1) * (suiteY - landing) / stairCount, z = balcony - (stairCount - i - .5) * tread;
      box(x, landing + h / 2, z, 1.62, h, tread, 0x697d80);
      box(x, landing + h + .009, z - tread / 2 + .032, 1.62, .018, .064, 0xb1b2a0);
    }
    for (const xx of [x - .77, x + .77]) {
      frame.bay(Math.PI / 2, xx);
      beam(balcony - stairCount * tread, landing + .94, balcony, suiteY + .94, 0, .066, cap);
      frame.bay(0, 0);
      for (let j = 0; j <= 2; j++) {
        box(xx, landing + .47 + j * (suiteY - landing) / 2, balcony - (1 - j / 2) * stairCount * tread, .059, .94, .06, steel);
      }
    }
  }
  for (const [a, b] of [[-suiteW / 2, -10.46], [-8.74, 8.74], [10.46, suiteW / 2]]) {
    for (const h of [.51, .97]) box((a + b) / 2, suiteY + h, balcony + .06, b - a, .066, .075, cap);
    const n = Math.ceil((b - a) / 1.9);
    for (let i = 0; i <= n; i++) box(a + (b - a) * i / n, suiteY + .47, balcony + .06, .068, .94, .074, steel);
  }

  // Aluminum window frames stand proud of the painted rooms. The corner glazing turns with the wall.
  function windows(w, d, y, z, h, n, firstCell) {
    const sill = y + .73, glassH = h - 1.07, bayW = (w - .60) / n;
    for (const s of [-1, 1]) {
      const face = z + (s === 1 ? d + .018 : -.018);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * bayW, gw = bayW - .13;
        pane(firstCell + (i + (s === 1 ? 1 : 0)) % 3, x - s * gw / 2, sill, face, s * gw, 0, glassH);
        box(x, sill + glassH / 2, face + s * .02, .054, glassH, .052, iron);
      }
      box(0, sill - .055, face, w + .07, .11, .21, cap);
      box(0, sill + glassH - .32, face + s * .035, w - .55, .047, .07, steel);
      const sideX = s * (w / 2 + .018);
      for (let j = 0; j < 2; j++) {
        const depth = (d - .85) / 2, mid = z + d / 2 + (j - .5) * depth;
        pane(firstCell + j, sideX, sill, mid + s * (depth - .14) / 2, 0, -s * (depth - .14), glassH);
      }
      box(sideX, sill - .055, z + d / 2, .18, .11, d, cap);
    }
  }
  windows(suiteW, 5, suiteY, suiteFront, suiteH, 8, 0);
  windows(pressW, pressD, pressY, pressFront, pressH, 4, 3);

  // A deep eave shades the gallery. Open steel webs are visible between the wing columns.
  const eave = 15.86, roofBack = rearWall + .54;
  box(0, suiteTop + .11, (eave + roofBack) / 2, width - .20, .22, roofBack - eave, 0x42616c);
  box(0, suiteTop + .255, (eave + roofBack) / 2, width - .13, .09, roofBack - eave + .08, cap);
  for (let j = 0; j <= 8; j++) {
    const x = (j / 8 - .5) * (suiteW - .36);
    box(x, (suiteY + suiteTop) / 2, balcony + .18, .14, suiteH, .19, iron);
    if (j !== 4) box(x, (landing + suiteY) / 2, balcony + .18, .16, suiteY - landing, .21, steel);
    if (j === 8) break;
    const next = x + (suiteW - .36) / 8;
    beam(x, suiteTop - .04, (x + next) / 2, suiteTop - .47, eave + .18, .082, steel);
    beam((x + next) / 2, suiteTop - .47, next, suiteTop - .04, eave + .18, .082, steel);
  }
  box(0, suiteTop - .48, eave + .18, suiteW, .10, .15, steel);
  box(0, suiteTop + .05, eave - .013, width - .49, .073, .05, trim);

  // A shallow standing-seam gable and a narrower booth give the press roof a distinct silhouette from center field.
  const roofHalf = pressW / 2 + .82, roofDepth = pressD + 2.05;
  const fascia = pressTop + .25, peak = fascia + .76, slope = Math.atan2(peak - fascia, roofHalf);
  const roofZ = pressZ - .38, frontEave = roofZ - roofDepth / 2;
  for (const s of [-1, 1]) {
    const roll = -s * slope;
    box(s * roofHalf / 2, (peak + fascia) / 2, roofZ, roofHalf / Math.cos(slope), .16, roofDepth, 0x527581, roll);
    box(s * roofHalf, fascia - .06, roofZ, .12, .21, roofDepth, cap);
    for (let i = 1; i < 7; i++) {
      const t = i / 7;
      box(s * roofHalf * t, peak - (peak - fascia) * t + .098, roofZ, .043, .042, roofDepth, 0x79979c, roll);
    }
    for (const z of [frontEave, roofZ + roofDepth / 2]) {
      beam(0, peak, s * roofHalf, fascia, z, .14, cap);
      for (let i = 0; i < 3; i++) {
        const t = i / 3;
        beam(s * roofHalf * t, peak - (peak - fascia) * t - .08,
          s * roofHalf * (i + .5) / 3, fascia - .16, z + .018, .071, steel);
      }
    }
  }
  box(0, peak + .093, roofZ, .15, .075, roofDepth + .04, cap);
  for (const z of [frontEave, roofZ + roofDepth / 2]) {
    box(0, fascia - .17, z, roofHalf * 2, .12, .14, steel);
    for (const x of [-pressW / 2, 0, pressW / 2]) box(x, pressTop + .13, z + .08, .12, .39, .16, iron);
  }
  box(0, pressY + .17, pressFront - .07, pressW + .25, .35, .22, iron);
  box(0, pressY + .22, pressFront - .20, 4.37, .75, .10, iron);
  pane(6, 2.12, pressY - .12, pressFront - .26, -4.24, 0, .68);

  // The street elevation has a continuous plinth, masonry piers and double doors under an entry canopy.
  const street = rearWall + .06, pierColor = 0x785c50;
  box(0, 2.41, rearWall - .05, width - .22, 4.82, .25, 0x624d45);
  box(0, .12, rearWall + .82, width - .14, .24, 1.85, 0x758184);
  for (let j = -3; j <= 3; j++) {
    const x = j * 3.64;
    box(x, 2.31, street + .09, .40, 4.62, .24, pierColor);
    if (j === 3) continue;
    const mid = x + 1.82;
    if (j === -3 || j === 2) {
      box(mid, 2.47, street + .09, 2.26, 1.54, .10, iron);
      for (let k = 0; k < 7; k++) box(mid, 1.84 + k * .20, street + .16, 2.10, .065, .10, steel);
    } else {
      box(mid, 1.56, street + .10, 2.56, 2.70, .15, iron);
      for (const s of [-1, 1]) {
        const xx = mid + s * .60;
        box(xx, 1.57, street + .19, 1.14, 2.62, .07, 0x49636a);
        pane(1, xx - .48, 1.45, street + .24, .96, 0, 1.24);
        box(xx - s * .38, 1.22, street + .26, .045, .35, .07, cap);
      }
    }
  }
  box(0, 3.64, street + .63, 15.95, .19, 1.51, iron);
  box(0, 3.76, street + .63, 16.06, .07, 1.58, cap);
  box(0, 4.32, street + .12, 4.20, .82, .16, iron);
  pane(7, -2.03, 3.95, street + .21, 4.06, 0, .73);
  for (const s of [-1, 1]) {
    const sideX = s * (halfWidth - .046);
    for (let j = 0; j < 5; j++) {
      const z = bowlEnd + .6 + j * 2.64;
      box(sideX, landing / 2, z, .06, landing, .22, steel);
      box(sideX, landing - .49, z + .94, .08, .52, 1.48, 0x273e47);
    }
  }

  // Two small roof-mounted flood banks, each on a steel yoke with its own field-facing flare.
  for (const s of [-1, 1]) {
    const x = s * 8.95, y = suiteTop + 2.15, z = eave + 1.22;
    for (const t of [-1, 1]) {
      box(x + t * .42, suiteTop + 1.12, z, .10, 1.85, .17, steel);
      beam(x + t * .39, y - 1.12, x + t * 1.00, y - .35, z, .10, cap);
    }
    box(x, y, z, 2.47, 1.00, .31, iron);
    box(x, y + .53, z, 2.57, .075, .41, cap);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      box(x + (i - 2) * .465, y + (j - .5) * .46, z - .19, .38, .37, .13, (i + j) % 3 ? 0xfff4d8 : 0xffe3ae);
    }
    const flare = mesh(home, lampFlare, lampGlow, x, y, z - .32);
    flare.rotation.y = Math.PI;
    flare.scale.set(.22, .19, 1);
  }
  frame.finish();
  const panels = new THREE.BufferGeometry();
  panels.setAttribute('position', new THREE.Float32BufferAttribute(panePos, 3));
  panels.setAttribute('uv', new THREE.Float32BufferAttribute(paneUV, 2));
  panels.setIndex(paneIndices);
  mesh(home, panels, new THREE.MeshBasicMaterial({map: atlas}));
  return home;
}
