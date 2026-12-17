// A homer flies on past the wall in the derby, its fire is bigger, the park's ground reaches the city. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
let m = readFileSync('build-51/mode.js', 'utf8'), p = readFileSync('index.html', 'utf8'), c = readFileSync('build-51/derby.css', 'utf8');
const once = (text, a, b) => { if (text.split(a).length !== 2) throw Error('not once: ' + a); return text.replace(a, () => b); };
m = once(m, `        crossed = play.frames.find(({ ball }) => Math.hypot(ball.x, ball.z - PLATE_DEPTH) > TL.Launch.wall_at(TL.Field.bearing_of(toTL(ball)), COUNT_PARK))?.t ?? Infinity;
`, `        crossed = play.t_end;
        flyOn(play, contact.state.spin);
`);
m = once(m, `  function playOut(play) {`, `  // A play ends as a homer clears the wall; here it flies on, down to the seats.
  function flyOn(play, spin) {
    const inside = play.sample, wall = play.t_end, at = inside(wall), step = TL.Flight.STEP, air = TL.Air.still(), path = [[at.ball, at.vel]];
    while (path.length * step < PAST_WALL_S && path.at(-1)[0].y > SEATS_Y) path.push(TL.Flight.step(...path.at(-1), step, spin, air.density, air.wind));
    play.sample = t => {
      if (t <= wall) return inside(t);
      const [ball, vel] = path[Math.min(path.length - 1, Math.round((t - wall) / step))];
      return { ...at, ball, vel };
    };
    play.t_end = wall + (path.length - 1) * step;
    path.slice(1).forEach(([ball], i) => play.frames.push({ t: wall + (i + 1) * step, ball: fromTL(ball), holder: '' }));
  }
  function playOut(play) {`);
m = once(m, `TRAIL = 16, AFTER_OUT_S = .35;`, `TRAIL = 22, AFTER_OUT_S = .35, PAST_WALL_S = 1.5, SEATS_Y = 4;`);
// In flight the trail is read off the play, so it is the same at any frame rate.
m = once(m, `        trail.push(baseball.position.clone());
        if (trail.length > TRAIL) trail.shift();
        drawFire(trail, now);`, `        if (game.phase === 'play') {
          const { play } = game, t = play.now ?? play.t_contact;
          trail = Array.from({ length: TRAIL }, (_, i) => t - (TRAIL - 1 - i) * .022).filter(s => s >= play.t_contact).map(s => fromTL(play.sample(s).ball));
        } else {
          trail.push(baseball.position.clone());
          if (trail.length > TRAIL) trail.shift();
        }
        drawFire(trail, now);`);
m = once(m, `const r = Math.min(60, Math.max(7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;`,
  `const r = Math.min(60, Math.max(game.phase === 'play' ? 17 : 7, screenRadius(at, BALL_R) * 2.9)) * (1 - .78 * age) * flicker;`);
p = once(p, `const ground = mesh(diamond,new THREE.PlaneGeometry(350,215),turf,0,0,-85);
`, `const ground = mesh(diamond,new THREE.PlaneGeometry(350,215),turf,0,0,-85);
// Past the turf's far edge, dark ground out to the city: from high over the field there was a gap.
mesh(sky,new THREE.CircleGeometry(230,64).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:0x2c5148}),0,-.12,0);
`);
c = once(c, `  .derby-board { grid-template-columns: auto 1fr auto; }
`, `  .derby-board { grid-template-columns: auto 1fr auto; align-items: center; }
`);
writeFileSync('build-51/mode.js', m); writeFileSync('build-51/derby.css', c); writeFileSync('index.html', p);
