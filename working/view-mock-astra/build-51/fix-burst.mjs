// Sparks scattered instead of on a spiral, bigger, and the score cells level with the lights. Applied once.
import { readFileSync, writeFileSync } from 'node:fs';
let m = readFileSync('build-51/mode.js', 'utf8'), c = readFileSync('build-51/derby.css', 'utf8'), s = readFileSync('shoot.mjs', 'utf8');
const once = (text, a, b) => { if (text.split(a).length !== 2) throw Error('not once: ' + a); return text.replace(a, () => b); };
m = once(m, `const a = i * 2.399, speed = 60 + 190 * ((i * .618) % 1);`, `const a = random() * 2 * PI, speed = 40 + 230 * Math.sqrt(random());`);
m = once(m, `r: 1.2 + 2.2 * ((i * .37) % 1), color`, `r: 1.6 + 2.8 * random(), color`);
m = once(m, `        const strong = Math.min(1, .4 + round.streak / 15), n`, `        const random = seededRandom('sparks|' + game.pitch.number);
        const strong = Math.min(1, .4 + round.streak / 15), n`);
c = once(c, `.derby-board .score { display: flex; align-items: center; gap: 6px; }`, `.derby-board .score { display: flex; align-items: center; gap: 6px; margin: 0; }`);
s = s.split('\n').filter(l => !/process\.env\.(FRAMES|BURST)/.test(l)).join('\n');
// A homer's sparks must really show: the play goes on past the wall, and the ball stays in the frame.
s = once(s, `  // How often a man who taps this well goes deep`, `  await open();
  let flown=null;
  for(let i=0;i<8 && !flown;i++) {
    await pitch({dx:0,dy:-1.5,ms:0},0);
    flown=await evaluate('(()=>{const g=proof.game,p=g.pitch,y=g.play;if(y?.scoring!=="home_run"){kit.step(kit.playStamp(p,y?y.t_contact:p.crossAt,y?y.t_end-y.t_contact:0)+400);return null;}let off=0,n=0;for(let t=0;t<=y.t_end-y.t_contact;t+=1/30){kit.step(kit.playStamp(p,y.t_contact,t));const at=proof.screen(proof.baseball.position);n++;if(t>.3&&(at.x<0||at.y<0||at.x>field.clientWidth||at.y>field.clientHeight))off++;}const b=proof.baseball.position;return {off,n,far:Math.hypot(b.x,b.z),wall:proof.TL.Launch.wall_at(0,proof.COUNT_PARK)}})()');
  }
  row('a homer stays in view and flies on past the wall',!!flown&&flown.off===0&&flown.far>flown.wall+4,flown);
  // How often a man who taps this well goes deep`);
writeFileSync('build-51/mode.js', m); writeFileSync('build-51/derby.css', c); writeFileSync('shoot.mjs', s);
