// Map the sphere to the leather texture. Unwrap each path before copying it across the join at the back.
function texel([x, y, z], w, h) {
  return [(.5 + Math.atan2(x, z) / (2 * PI)) * w, (.5 - Math.asin(clamp(y, -1, 1)) / PI) * h];
}

function seamLine(g, w, h, points) {
  const px = points.map(p => texel(p, w, h));
  for (let i = 1; i < px.length; i++) {
    const gap = px[i][0] - px[i - 1][0];
    if (gap > w / 2) px[i][0] -= w;
    else if (gap < -w / 2) px[i][0] += w;
  }
  for (const shift of [-w, 0, w]) {
    g.beginPath();
    for (const [x, y] of px) g.lineTo(x + shift, y);
    g.stroke();
  }
}

const paintLeather = () => paint(1024, 512, (g, w, h) => {
  const { colors, leather, seam, regular, stitches } = BallSeam;
  g.fillStyle = leather;
  g.fillRect(0, 0, w, h);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = colors.groove;
  g.lineWidth = 44;
  seamLine(g, w, h, seam);
  g.strokeStyle = colors.seam;
  g.lineWidth = 5;
  seamLine(g, w, h, seam);
  g.strokeStyle = colors.thread;
  g.lineWidth = 10;
  for (const leg of stitches(regular, false)) seamLine(g, w, h, leg);
});

// Color, opacity, width and blur in texture pixels, from the scorched leather to the white-hot thread.
const HEAT = [['#571f05', .5, 80, 48], ['#ff4e04', .75, 60, 36], ['#ff7a12', 1, 42, 16], ['#ffc23a', 1, 22, 8], ['#fffbe0', 1, 10, 4]];
const paintHeat = () => paint(1024, 512, (g, w, h) => {
  g.lineJoin = g.lineCap = 'round';
  for (const [color, alpha, width, spread] of HEAT) {
    g.strokeStyle = g.shadowColor = color;
    Object.assign(g, { globalAlpha: alpha, lineWidth: width, shadowBlur: spread });
    seamLine(g, w, h, BallSeam.seam);
  }
  Object.assign(g, { strokeStyle: HEAT.at(-1)[0], shadowColor: '#ff8a1a', shadowBlur: 8, lineWidth: 10 });
  const hot = { ...BallSeam.regular, length: .2, lean: .11 };
  for (const leg of BallSeam.stitches(hot, false)) seamLine(g, w, h, leg);
});

const baseball = mesh(scene,new THREE.SphereGeometry(BALL_R,32,18),new THREE.MeshLambertMaterial({
  map:paintLeather(),emissive:0x656158,transparent:true
}));
baseball.renderOrder=4;
baseball.visible=false;
// Hot stitches: a second skin on the ball, hot where the stitches are and clear over the leather. Hidden until asked for.
const stitchGlow=mesh(baseball,baseball.geometry,new THREE.MeshBasicMaterial({map:paintHeat(),transparent:true,depthWrite:false}));
stitchGlow.renderOrder=5;
// `strength` 0 is the plain ball, 1 the hottest.
function glowStitches(strength) {
  stitchGlow.visible=strength>0;
  stitchGlow.material.opacity=strength;
}
glowStitches(0);

// Project the leather onto the review ball and aim picker. Four samples per pixel soften the thread and the silhouette.
function makeBallFace() {
  const { tones, light, blend, sphere } = BallSeam;
  const leather = baseball.material.map.image, { width, height } = leather;
  const texels = leather.getContext('2d').getImageData(0, 0, width, height).data;
  const size = 192, face = keptCanvas(size, size), brush = face.getContext('2d'), pixels = brush.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sum = [0, 0, 0];
    let hit = 0;
    for (let s = 0; s < 4; s++) {
      const nx = (x * 2 + s % 2 + .5) / size - 1, ny = 1 - (y * 2 + Math.floor(s / 2) + .5) / size;
      const rr = nx * nx + ny * ny;
      if (rr >= 1) continue;
      hit++;
      const nz = Math.sqrt(1 - rr), [u, v] = texel(sphere(nx, ny, nz), width, height);
      const src = (Math.min(height - 1, Math.floor(v)) * width + clamp(Math.floor(u), 0, width - 1)) * 4;
      const level = light(nx, ny, nz);
      let k = tones.length - 1;
      while (level < tones[k][0]) k--;
      const tone = tones[k][1], next = tones[k + 1];
      const fade = next ? clamp(1 - (next[0] - level) / blend) ** 2 : 0;
      const rim = 1 - .55 * clamp((rr - .9) / .07);
      for (let c = 0; c < 3; c++) {
        const shade = fade ? mix(tone[c], next[1][c], fade) : tone[c];
        sum[c] += texels[src + c] * shade / 255 * rim;
      }
    }
    if (!hit) continue;
    const dest = (y * size + x) * 4;
    for (let c = 0; c < 3; c++) pixels.data[dest + c] = sum[c] / hit;
    pixels.data[dest + 3] = hit / 4 * 255;
  }
  brush.putImageData(pixels, 0, 0);
  return face;
}

const ballFace = makeBallFace();
function drawReviewBall(ctx, { x, y, r }) {
  ctx.drawImage(ballFace, x - r, y - r, 2 * r, 2 * r);
}
