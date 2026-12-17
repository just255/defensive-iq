// node build-51/frames.mjs on|off: a throwaway picture run through one derby homer (FRAMES=1 shoot.mjs derby).
import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8').split('\n').filter(l => !l.includes('process.env.FRAMES')).join('\n');
if (process.argv[2] === 'on') s = s.replace(`  const good=[];\n`, l => `  if(process.env.FRAMES) { for(const f of [.12,.3,.7,1.1,1.5,1.8,2.2,4.4,4.5,4.6]) { await open('&streak=10'+(process.env.SHOT??'')); await pitch({dx:0,dy:-1.5,ms:0},0); await evaluate('(()=>{const g=proof.game,p=g.pitch,y=g.play;for(let t=0;t<='+f+';t+=1/60)kit.step(kit.playStamp(p,y.t_contact,Math.min(t,y.t_end-y.t_contact-.01)))})()'); if(f>3.7) { await sleep(180); await evaluate('(()=>{const g=proof.game,p=g.pitch,y=g.play;kit.step(kit.playStamp(p,y.t_contact,Math.min('+f+',y.t_end-y.t_contact-.01)))})()'); } await shot('derby-frame-'+Math.round(f*100)); } return; }\n` + l);
writeFileSync('shoot.mjs', s);
