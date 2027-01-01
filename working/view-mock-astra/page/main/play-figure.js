// ---- One small man of the plays from above ----
// The small men seen from above, drawn flat on a canvas; play-figures.js is the 3D field's men, another thing. A man is pieces with flat faces,
// seen from as high up as the park is, with one light. His joints are PlayPoses'; his frame is x to his right, y ahead, z up, in shares of his size.
// A man here is one of Tell's list after PlayPlaces.put. A left-handed man, as PlayHands tells, is drawn mirrored in his own frame.
//
// playFigure.pose(play, told, view): before any is drawn, tells the men of a play how they are drawn: in the pose of the nearest of POSES moments
//   a second. man(g, man): draws him. under(g, men): under all of them, runners' rings, dust and shadows. letGo(play, t, men): first of all, the
//   batter of the play who has let his bat go, with `breaks`, when, or null. dropped(g, { x, y }, size, age, left): the bat let go `age` ms ago, by a
//   left-handed batter or a right-handed one. hand(man, what): where the ball is at his
//   throwing hand ("throw") or in his glove, { x, y }. held(man): the same for the
//   ball he has now. prepare(play, view, t, ms): makes drawings for the moments after `t`, until this frame's
//   have taken about `ms`, those it had to make itself among them. `view`: { toImage, width, height }.
//   fit(dense): the drawings are for `dense` real px to a CSS px from now on; those there are forgotten. AMBER: the page's gold.
const playFigure = (() => {
  const { KITS, INK, SKIN, SHOE, BAT, GLOVE } = playMen, { posed, blend, add, norm, STANDS } = PlayPoses, { max, min, hypot } = Math;
  const AMBER = getComputedStyle(document.documentElement).getPropertyValue('--amber').trim();
  const HIGH = Math.atan2(PlayPlaces.EYE[1], PlayPlaces.EYE[2]), SE = sin(HIGH), CE = cos(HIGH);   // as high up as the camera of the park stands
  const LIGHT = norm([-.62, -.12, .8]), VIEW = [0, -CE, SE];
  const HAIR = '#4a2d1c', POCKET = '#6d3a18', MASK = { bars: '#93a1ab', dark: '#2a3640' };
  // A man who is out is grey all over.
  const OUT = { shirt: '#a6adb0', cap: '#76828a', trim: '#c9cdcf', trousers: '#979ea1', sock: '#5f6b73', skin: '#a79e97', shoe: '#4c565d', belt: '#59636a', hair: '#6a6f73' };
  const BELT = '#17222d', SHADOW = 'rgba(4,16,20,.46)', DUST = '226,170,120';
  const TURNS = 48, STEPS = 20, KEEPS = 500, GROWS = 1.15;   // the kept drawings: ways a man is turned, steps of a pose, how many are kept (at 3 real px to a CSS px each is about 50 KB), and from one size to the next
  const POSES = 24, GROUPS = 2, AHEAD = 2000, QUICK = ['bat', 'pitch', 'throw'];   // a man takes a new pose so many times a second, while he moves with every frame; the men take turns in so many groups, so that not all need a drawing in one frame, but whoever swings or throws takes every turn, or his arm is behind the ball; ms that drawings are made ahead

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const scaled = (v, k) => min(255, k > 1 ? v + (255 - v) * (k - 1) : v * k);
  // Warm in the light, blue in the shade.
  const toned = (hex, k) => `rgb(${rgb(hex).map((v, i) => Math.round(k > 1 ? scaled(v, k) : v * (k + (1 - k) * [0, .08, .2][i]))).join()})`;
  const shaded = (hex, k) => `#${rgb(hex).map((v) => Math.round(scaled(v, k)).toString(16).padStart(2, '0')).join('')}`;

  // ---- Pieces ----
  function bend(root, end, l1, l2, pole) {   // the joint between two bones
    const way = sub(end, root), d = min(hypot(...way), (l1 + l2) * .995), n = norm(way), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - a * a)), side = norm(sub(pole, n.map((v) => v * dot(pole, n))));
    return { joint: add(add(root, n, a), side, h), end: add(root, n, d) };
  }
  const right = (yaw) => [cos(yaw), sin(yaw), 0], ahead = (yaw) => [-sin(yaw), cos(yaw), 0];
  // The corners of a ring of `sides`, and the ways the faces between them look.
  const rounds = new Map();
  function round(sides) {
    const on = (shift) => Array.from({ length: sides }, (_, i) => { const q = (i + shift) / sides * 2 * PI; return [cos(q), sin(q)]; });
    if (!rounds.has(sides)) rounds.set(sides, { corners: on(.5), looks: on(1) });
    return rounds.get(sides);
  }
  // A piece through `rings`, [middle, half width, half depth], across the ways `u` and `v`; `color(k, way)`: of the band after ring k where it looks `way`.
  // `points`: its corners, ring by ring; a face's `at` are the numbers of its own among them.
  function loft(rings, u, v, sides, color, more = 0) {
    const { corners, looks } = round(sides), points = rings.flatMap(([c, a, b]) => corners.map(([x, y]) => add(add(c, u, x * a), v, y * b))), faces = [], last = points.length - sides;
    for (let k = 0; k + 1 < rings.length; k++) {
      const from = blend(rings[k][0], rings[k + 1][0], .5);
      for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; faces.push({ at: [k * sides + i, k * sides + j, (k + 1) * sides + j, (k + 1) * sides + i], color: color(k, looks[i]), from }); }
    }
    faces.push({ at: corners.map((_, i) => i), color: color(0, [0, 0]), from: rings[1][0] }, { at: corners.map((_, i) => last + i), color: color(rings.length - 2, [0, 0]), from: rings.at(-2)[0] });
    const middle = rings.reduce((sum, [c]) => add(sum, c, 1 / rings.length), [0, 0, 0]);
    return { points, faces, middle, more };
  }
  function limb(a, b, ra, rb, color, more, sides = 6) {
    const n = norm(sub(b, a)), u = norm(cross(n, Math.abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0]));
    return loft([[a, ra, ra], [b, rb, rb]], u, cross(n, u), sides, () => color, more);
  }

  // The bat a man who struck out takes with him: in his right hand, its end down and ahead. It comes there from where the swing left it.
  const CARRIED = norm([.12, .55, -.55]);
  function carried(man, grip) {
    if (man.was !== 'bat' || man.k >= 1) return { grip, way: CARRIED };
    return { grip, way: norm(blend(posed({ ...man, pose: 'bat', u: man.wasU, was: null }).bat.way, CARRIED, man.k)) };
  }

  // His arms, neck and head, and what he has in his hands: what the ball needs to know of him, and what his pieces are built on. The left hand is first.
  function jointsOf(man) {
    const P = posed(man), { hip, chest } = P, R = right(P.yaw), up = norm(sub(chest, hip)), Y = P.yaw + P.look;
    const arms = P.hands.map((hand, i) => {
      const side = i ? 1 : -1, root = add(add(chest, R, side * .165), up, -.035);
      return { root, ...bend(root, hand, .185, .185, [side * .7 + (P.elbow[0] ?? 0), P.elbow[1], P.elbow[2]]) };
    });
    if (man.runs) return { P, R, up, Y, arms };
    const at = add(arms[0].end, norm(add(ahead(Y), [0, 0, .25 + .95 * P.up])), .045), way = norm(blend([0, 1, .35], [0, .5, .8], P.up));
    return { P, R, up, Y, arms, glove: { at, way, pocket: add(at, way, .05) } };
  }

  function build(man) {
    const { P, R, up, Y, arms, glove } = jointsOf(man), masked = man.pose === 'crouch' || man.was === 'crouch' && man.k < .35, C = man.who === 'C';
    const kit = man.out ? OUT : KITS[man.team], trousers = kit.trousers, skin = man.out ? OUT.skin : SKIN, sock = man.out ? OUT.sock : kit.cap;
    const list = [], F = ahead(P.yaw), Rh = right(P.yaw * .4), Fh = ahead(P.yaw * .4), { hip, chest } = P;
    // The trunk: seat, belt, shirt with its trim, neck. The catcher's guard covers the front.
    const spine = (k) => blend(hip, chest, k), front = norm(sub(F, up.map((v) => v * dot(F, up)))), belt = man.out ? OUT.belt : BELT;
    list.push(loft([[add(hip, up, -.045), .1, .085], [spine(.06), .125, .095], [spine(.17), .118, .088]], Rh, norm(sub(Fh, up.map((v) => v * dot(Fh, up)))), 8, () => trousers));
    list.push(loft([[spine(.15), .121, .091], [spine(.23), .119, .089], [spine(.5), .14, .1], [spine(.82), .178, .112], [spine(1), .15, .09], [add(chest, up, .026), .088, .072], [add(chest, up, .042), .058, .052]], R, front, 8,
      (k, [, y]) => k === 0 ? belt : k === 5 ? kit.trim : C && y > .3 ? k === 2 ? shaded(kit.cap, 1.18) : kit.cap : kit.shirt, .012));
    // Legs.
    P.feet.forEach((foot, i) => {
      const side = i ? 1 : -1, root = add(hip, Rh, side * .07), pole = [side * P.out, P.knee[1], P.knee[2]], { joint, end } = bend(root, add(foot, [0, 0, .035]), .225, .225, pole), low = blend(joint, end, .5), toe = norm([side * .16, 1, man.pose === 'slide' ? .9 * man.u : -min(.8, max(0, foot[2] - .06) * 8)]);
      list.push(limb(root, joint, .082, .064, trousers), limb(joint, low, .064, .054, C ? kit.cap : trousers), limb(low, end, .049, .04, C ? kit.cap : sock));
      const across = norm(cross(toe, [0, 0, 1])), tall = cross(across, toe);
      list.push(loft([[add(end, toe, -.05), .036, .034], [add(end, toe, .03), .045, .034], [add(add(end, toe, .1), tall, -.012), .036, .02]], across, tall, 6, () => man.out ? OUT.shoe : SHOE));
    });
    // Arms: a sleeve to the elbow, then skin.
    for (const { root, joint, end } of arms) list.push(limb(root, blend(root, joint, .92), .064, .056, kit.shirt, .02), limb(joint, end, .042, .036, skin, .03), limb(add(end, norm(sub(end, joint)), -.02), add(end, norm(sub(end, joint)), .045), .044, .036, skin, .035, 5));
    // Head and cap. Its far side has hair.
    const h = add(add(chest, up, .13), [0, .02, .02]), Rx = right(Y), tip = P.up ? .7 * P.up : 0, Fx = norm(add(ahead(Y), [0, 0, 1], tip)), Ux = norm(cross(Rx, Fx)), at = (y, z) => add(add(h, Fx, y), Ux, z);
    const helmet = man.runs || C, cap = kit.cap, face = (k, [x, y]) => k >= 3 ? k === 3 && helmet ? shaded(cap, .9) : cap : y < -.1 || helmet && k === 2 && Math.abs(x) > .8 ? helmet ? cap : HAIR : skin;
    list.push(loft([[at(.012, -.1), .05, .055], [at(.006, -.055), .083, .088], [at(0, .0), .098, .102], [at(0, .03), .108, .114], [at(-.004, .085), .1, .104], [at(-.008, .125), .06, .064], [at(-.01, .137), .02, .02]], Rx, Fx, 8, man.out ? (k, w) => k >= 3 ? cap : w[1] < -.1 ? OUT.hair : skin : face, .03));
    if (C && masked) list.push(loft([[at(.09, -.09), .058, .02], [at(.115, -.03), .082, .026], [at(.1, .035), .086, .03]], Rx, Fx, 6, (k, w) => w[1] > .2 ? MASK.dark : MASK.bars, .09));
    if (!C) list.push(loft([[at(.075, .032), .1, .014], [at(.15, .026), .092, .012], [at(.2, .014), .056, .008]], Rx, Ux, 6, () => shaded(cap, .82), .06));
    // Glove, or bat.
    if (glove) {
      const { at: g, way: Gy } = glove, Gz = norm(cross([1, 0, 0], Gy)), k = C ? 1.22 : 1.05;
      list.push(loft([[add(g, Gy, -.045), .05 * k, .055 * k], [g, .088 * k, .1 * k], [add(g, Gy, .03), .078 * k, .09 * k], [add(g, Gy, .034), .045 * k, .052 * k]], [1, 0, 0], Gz, 8, (n) => n >= 2 ? POCKET : GLOVE, .07));
    } else if (P.bat || man.carries) { const { grip, way } = P.bat ?? carried(man, arms[1].end); list.push(limb(add(grip, way, -.05), add(grip, way, .22), .017, .019, BAT, .05, 5), limb(add(grip, way, .22), add(grip, way, .56), .021, .038, BAT, .05, 6)); }
    return list;
  }

  // ---- On the picture ----
  // From his frame to the park's, turned the way he faces; a left-handed man is mirrored in his own frame first. The light and the way the shadows
  // fall are the park's, so they are not.
  const world = (man) => { const [i, j] = man.face, d = hypot(i, j) || 1, s = i / d, c = j / d, m = PlayHands.sign(PlayHands.left(man)); return ([x, y, z]) => [m * x * c + y * s, -m * x * s + y * c, z]; };
  const flat = (man, [X, Y, Z]) => [man.at.x + X * man.size, man.at.y - (Z * CE + Y * SE) * man.size];
  function hand(man, what) {
    const as = man.shown ?? man, { arms, glove } = jointsOf(as), [x, y] = flat(man, world(as)(what === 'throw' ? add(arms[1].end, [0, .04, .04]) : glove?.pocket ?? arms[0].end));
    return { x, y };
  }
  const held = (man) => {
    const { pose, u } = man.shown ?? man;
    return hand(man, ['throw', 'pitch'].includes(pose) && u > .1 ? 'throw' : 'take');
  };
  // Round `pts` and back to the first. Not closePath(): the browser measures the whole path at each, so a path of many faces takes ever longer; a line
  // round it needs round ends instead.
  function trace(g, pts) {
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.lineTo(pts[0][0], pts[0][1]);
  }
  function traced(g, faces) {
    g.beginPath();
    for (const pts of faces) trace(g, pts);
  }

  const TONES = 25;   // steps of light from 0 to 1: so fine that none is seen, and many faces of a piece share one

  // A man of one pose, turned one way, in shares of his size round his feet: { parts: his pieces, the farthest first, [{ tone, faces: [{ px, tone }] }],
  // shadow: the faces of his shadow }.
  function shapesOf(man) {
    const turn = world(man), shadow = [];
    const parts = build(man).map(({ points, faces, middle, more }) => {
      const turned = points.map(turn), flat = turned.map(([x, y, z]) => [x, -(z * CE + y * SE)]), fallen = turned.map(([x, y, z]) => [x + z * .72, -(y * SE + z * .1)]), seen = [];
      faces.forEach(({ at, color, from }, i) => {
        // Of its sides those wound one way in the shadow are enough for it, they cover the others: on a right-handed man those toward the light, on a
        // mirrored one those away from it. Its two ends count whichever way they look.
        let area = 0, x = 0, y = 0, z = 0;
        for (let n = 0; n < at.length; n++) {
          const p = turned[at[n]], a = fallen[at[n]], b = fallen[at[(n + 1) % at.length]];
          area += a[0] * b[1] - b[0] * a[1]; x += p[0]; y += p[1]; z += p[2];
        }
        if (area >= 0 || i >= faces.length - 2) { const fell = at.map((n) => fallen[n]); shadow.push(area < 0 ? fell.reverse() : fell); }
        const a = turned[at[0]], mid = [x / at.length, y / at.length, z / at.length], across = norm(cross(sub(turned[at[1]], a), sub(turned[at[2]], a))), out = dot(across, sub(mid, turn(from))) < 0 ? -1 : 1;
        if (out * dot(across, VIEW) > .001) seen.push({ near: dot(mid, VIEW), px: at.map((n) => flat[n]), tone: toned(color, .6 + Math.round(.62 * TONES * max(0, out * dot(across, LIGHT))) / TONES) });
      });
      seen.sort((a, b) => a.near - b.near);
      return { depth: dot(turn(middle), VIEW) + more, faces: seen, tone: seen[seen.length >> 1]?.tone };
    }).filter(({ faces }) => faces.length).sort((a, b) => a.depth - b.depth);
    return { parts, shadow };
  }

  // The box { x, y, w, h } round all points of `faces`, with `room` round it.
  function boxOf(faces, room) {
    let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const pts of faces) for (const [x, y] of pts) { a = min(a, x); b = min(b, y); c = max(c, x); d = max(d, y); }
    return { x: a - room, y: b - room, w: c - a + 2 * room, h: d - b + 2 * room };
  }

  function paintMan(g, parts, outline) {
    g.lineJoin = g.lineCap = 'round';
    g.strokeStyle = INK; g.lineWidth = outline; traced(g, parts.flatMap(({ faces }) => faces.map(({ px }) => px))); g.stroke();
    for (const { tone, faces } of parts) {
      traced(g, faces.map(({ px }) => px));
      g.strokeStyle = `${INK}b0`; g.lineWidth = .026; g.stroke();
      g.fillStyle = tone; g.fill();   // no grass shows between two faces
      for (const other of new Set(faces.map((face) => face.tone))) if (other !== tone) { traced(g, faces.filter((face) => face.tone === other).map(({ px }) => px)); g.fillStyle = other; g.fill(); }
    }
  }

  // Pictures of a man and of his shadow, side by side on a canvas of their own: { sheet, man, shadow: { left, w, h: its part of the canvas in real px,
  // box: the same in shares of his size round his feet } }. Kept: to put a picture down costs next to nothing, to draw a man takes some 150 faces, and
  // most men of a frame stand as they did in the one before.
  let dense = 1, spent = 0;   // spent: ms of this frame that went into drawings it had to make itself
  const kept = new Map();
  function fit(now) {
    dense = now;
    kept.clear();
  }
  function make(man, tall) {
    const { parts, shadow } = shapesOf(man), outline = max(2.2 / tall, .078), k = tall * dense, sheet = document.createElement('canvas'), g = sheet.getContext('2d');
    let left = 0;
    const [him, his] = [boxOf(parts.flatMap(({ faces }) => faces.map(({ px }) => px)), outline / 2 + 1.5 / k), boxOf(shadow, 1.5 / k)].map((box) => {
      const w = Math.ceil(box.w * k), h = Math.ceil(box.h * k), part = { left, w, h, box: { ...box, w: w / k, h: h / k } };
      left += w;
      return part;
    });
    sheet.width = left;
    sheet.height = max(him.h, his.h);
    const on = ({ left, box }) => g.setTransform(k, 0, 0, k, left - box.x * k, -box.y * k);
    on(him);
    paintMan(g, parts, outline);
    on(his);
    traced(g, shadow); g.fillStyle = SHADOW; g.fill();
    return { sheet, man: him, shadow: his };
  }
  function drawn(man) {
    const step = (v, n) => Math.round(v * n) / n, quarter = step(Math.atan2(man.face[0], man.face[1]) / (2 * PI), TURNS), u = step(man.u, STEPS), k = man.was ? step(man.k, 6) : 1, wasU = step(man.wasU, STEPS), stride = step(man.stride, 25), goes = stride && man.way && !STANDS.includes(man.pose), steps = goes || man.pose === 'run' ? step(man.steps % 2, STEPS / 2) : 0;
    const from = goes ? step((Math.atan2(man.way[0], man.way[1]) / (2 * PI) - quarter + 2) % 1, 12) : 0, turnedTo = (quarter + from) * 2 * PI, was = k < 1 ? man.was : null, speed = man.pose === 'run' || was === 'run' ? step(min(9, man.speed), 1) : 0, mask = man.who === 'C' && was === 'crouch' && man.k < .35;
    const tall = Math.round(Math.log(man.size) / Math.log(GROWS));
    const key = [man.team, man.runs, man.who === 'C', man.out, man.carries, man.pose, quarter, u, steps, stride, from, speed, was, was && wasU, k, mask, tall, PlayHands.left(man)].join();
    let made = kept.get(key);
    if (made) kept.delete(key);   // it goes to the end of the line: the one not shown for the longest is dropped first
    else {
      const begun = performance.now();
      made = make({ ...man, u, was, wasU, k, steps, stride, speed, way: goes ? [sin(turnedTo), cos(turnedTo)] : null, face: [sin(quarter * 2 * PI), cos(quarter * 2 * PI)] }, GROWS ** tall);
      if (kept.size >= KEEPS) kept.delete(kept.keys().next().value);
      spent += performance.now() - begun;
    }
    kept.set(key, made);
    return made;
  }

  // Puts the picture `what` of `man`, "man" or "shadow", where he stands.
  function put(g, man, what) {
    const { sheet, [what]: { left, w, h, box } } = drawn(man.shown ?? man), { at: { x, y }, size } = man;
    g.save();
    g.globalAlpha = man.alpha;
    g.imageSmoothingQuality = 'low';   // it is as large as it is shown, or nearly
    g.drawImage(sheet, left, 0, w, h, x + box.x * size, y + box.y * size, box.w * size, box.h * size);
    g.restore();
  }
  function figure(g, man) {
    if (man.alpha > 0) put(g, man, 'man');
  }

  function dust(g, x, y, r, strength) {
    const cloud = g.createRadialGradient(x, y, 0, x, y, r);
    cloud.addColorStop(0, `rgba(${DUST},${strength})`);
    cloud.addColorStop(1, `rgba(${DUST},0)`);
    ellipse(g, x, y, r, r, cloud);
  }

  function under(g, men) {
    for (const man of men) {
      if (!(man.alpha > 0)) continue;
      const { x, y } = man.at, s = man.size;
      g.save();
      g.globalAlpha = man.alpha;
      if (man.runs && !man.out) {
        const r = s * man.ring;
        ellipse(g, x, y, r, r * SE, `${AMBER}30`, `${INK}80`, 3.6);
        ellipse(g, x, y, r, r * SE, null, AMBER, 2);
      }
      if (man.pose === 'slide') dust(g, x + man.face[0] * s * .25, y - man.face[1] * s * .2, s * .6, .75 * min(1, man.speed / 4));
      if (man.pose === 'run' && man.speed > 4) for (const k of [.4, .75]) dust(g, x - man.face[0] * s * k, y + man.face[1] * s * k * SE, s * .2, .34 * min(1, (man.speed - 4) / 3));
      g.restore();
      put(g, man, 'shadow');   // his own, on the grass, thrown to the right
    }
  }

  // What becomes of the batter's bat at `t`, told before any man is drawn: after a strikeout he keeps it, and is marked so; else he lets it go
  // as he leaves. Gives him, as the timeline has him, or null while none lies on the grass.
  function letGo({ entry, runners }, t, men) {
    const bats = runners.find((man) => !man.from);
    if (!bats || bats.breaks === null || t <= bats.breaks) return null;
    if (entry.play.kind !== 'strikeout') return bats;
    const batter = men.find((man) => man.runs && !man.from);
    if (batter) batter.carries = true;
    return null;
  }

  // The bat he let go: from his hands to the grass beside the box, where it stays; a left-handed batter's to the other side.
  function dropped(g, { x, y }, size, age, left) {
    const m = PlayHands.sign(left), u = min(1, age / 300), h = .8 * (1 - u * u), at = [x + m * (.1 + .5 * u) * size, y - h * size * CE + .12 * u * size], w = -.5 - 1.1 * u, d = [m * cos(w) * size * .3, -sin(w) * size * .3 * SE];
    g.save();
    g.lineCap = 'round';
    for (const [color, k] of [[INK, .1], [BAT, .055]]) shape(g, [[at[0] - d[0], at[1] - d[1]], [at[0] + d[0], at[1] + d[1]]], null, color, size * k);
    g.restore();
  }

  // ---- Made ahead ----
  // The men who take a new pose at the turn `n` of a play, that of the turn's middle, and keep it until their next: every frame between the two, and what is made ahead for them,
  // asks for the same drawings.
  function menAt(play, n, { toImage, width, height, room }) {
    const t = min(play.dur, (max(0, n) + .5) * TURN_MS), group = (n + GROUPS) % GROUPS, told = Tell.men({ play, t, batting: play.entry.side });
    PlayPlaces.put(told, PlayPlaces.lensOf(Follow.cropAt(play, t, toImage, width, height, room), toImage, room?.man));
    letGo(play, t, told.list);
    return told.list.filter((man, i) => QUICK.includes(man.pose) || (man.runs ? man.slot : i) % GROUPS === group);
  }
  const TURN_MS = 1000 / POSES / GROUPS, turnAt = (t) => Math.floor(t / TURN_MS);
  let asked = null;   // the turn that was asked for last, { play, n, width, height, men: by id }
  function pose(play, { t, list }, view) {
    const n = turnAt(t), { width, height } = view;
    const same = asked?.play === play && asked.width === width && asked.height === height;
    if (!same || asked.n !== n) {
      const men = same && asked.n === n - 1 ? asked.men : new Map();
      for (let turn = men.size ? n : n - GROUPS + 1; turn <= n; turn++) for (const man of menAt(play, turn, view)) men.set(man.id, man);
      asked = { play, n, width, height, men };
    }
    for (const man of list) man.shown = asked.men.get(man.id);
  }

  // How far each play is made: { width, height, n: the last turn looked at, men: those of it still to be drawn }.
  const making = new WeakMap();
  function prepare(play, view, now, ms) {
    let made = making.get(play);
    if (made?.width !== view.width || made.height !== view.height || made.n < turnAt(now)) making.set(play, made = { width: view.width, height: view.height, n: turnAt(now), men: [] });
    for (const end = performance.now() + ms - spent, last = turnAt(min(play.dur, now + AHEAD)); performance.now() < end;) {
      if (made.men.length) drawn(made.men.pop());
      else if (made.n >= last) break;
      else made.men = menAt(play, ++made.n, view).filter(({ at: { x, y } }) => x > 0 && y > 0 && x < view.width && y < view.height);
    }
    spent = 0;
  }

  return { pose, man: figure, under, letGo, dropped, hand, held, prepare, fit, AMBER };
})();
