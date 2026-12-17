import { readFileSync, writeFileSync } from 'node:fs';
const edit = (file, pairs) => { let s = readFileSync(file, 'utf8'); for (const [a, b] of pairs) { if (s.split(a).length !== 2) throw Error(`${file}: ${s.split(a).length - 1} of ${a.slice(0, 80)}`); s = s.replace(a, () => b); } writeFileSync(file, s); };
edit('strategy-cases.mjs', [
  ['// pitches (the eight ways\' shares, a way on the line counted half).\nexport const SIDE_SHARES = { "four-seam": { away: 58.5, up: 66.5 }, changeup: { away: 65, up: 20 }, curveball: { away: 56.5, up: 21 } };',
   '// pitches, right-handers to right-handed batters (build-50/tables.mjs; the eight ways\' shares, a way on the line counted half).\nexport const SIDE_SHARES = { "four-seam": { away: 59.9, up: 64.9 }, changeup: { away: 45.5, up: 17.3 }, curveball: { away: 68.3, up: 19.3 } };']]);
edit('pitch-check.mjs', [['[["slider", "0-0"], ["curveball", "4-0"]]', '[["knuckleball", "0-0"], ["curveball", "4-0"]]']]);
edit('stats-check.mjs', [
  [`	TL, seed: "stats-s1", seededRandom: pageDecl(PAGE, "seededRandom"), ZONE, FASTBALL_MPH,
	PITCHER_CARD: pageDecl(PAGE, "PITCHER_CARD",
		{ TL, PITCH_TYPES, PITCHER_CONTROL: pageDecl(PAGE, "PITCHER_CONTROL") }),
`, `	TL, seed: "stats-s1", seededRandom: pageDecl(PAGE, "seededRandom"), ZONE, habits: null,
	mound: { arm: pageDecl(PAGE, "PRACTICE_ARM", { TL, FASTBALL_MPH, PITCH_TYPES, PITCHER_CARD: pageDecl(PAGE, "PITCHER_CARD",
		{ TL, PITCH_TYPES, PITCHER_CONTROL: pageDecl(PAGE, "PITCHER_CONTROL") }) }) },
`],
  ['	BATTER, PITCH_TYPES, pitchXY: pageDecl(PAGE, "pitchXY"), inCallZone,', '	BATTER, pitchXY: pageDecl(PAGE, "pitchXY"), inCallZone,'],
  ['pageDecl(PAGE, "fastballGuide", { FASTBALL_MPH });', 'pageDecl(PAGE, "fastballGuide");'],
  ['const [shown] = fastballGuide(guidePitch.flightMs, pitch.stretch).match', 'const guide = fastballGuide({ arm: { fastball: FASTBALL_MPH }, fastballMs: guidePitch.flightMs }, pitch.stretch);\n\t\tconst [shown] = guide.match'],
  ['&& fastballGuide(guidePitch.flightMs, pitch.stretch).includes("94.2 mph"),', '&& guide.includes("94.2 mph"),']]);
edit('shoot.mjs', [
  ["proof.order.pinned=proof.SLUGGER;proof.seatBatter()'", "proof.order.pinned=proof.SLUGGER;proof.seatBatter();proof.putOnMound(proof.PRACTICE_ARM)'"],
  ['"window.proof={order,', '"window.proof={Staff,mound,habits,putOnMound,newGame,PRACTICE_ARM,order,'],
  [`  row('the cards stay shut during a pitch',await evaluate('document.getElementById("batter-card").disabled'),'');
  await evaluate('proof.nextAtBat(true)');
`, `  row('the cards stay shut during a pitch',await evaluate('document.getElementById("batter-card").disabled'),'');
  await evaluate('proof.nextAtBat(true)');
  // A new game from the menu: somebody else on the mound, nothing on the board, the leadoff man up. What he saw stays known.
  const before=await evaluate('({man:proof.mound.arm.man.id,seen:proof.habits.seen.length})');
  row('each finished pitch is something he has seen',before.seen===2,before);
  await tap('#to-menu'); await sleep(300); await tap('.menu .mode[data-mode=live]'); await sleep(100);
  const after=await evaluate('({man:proof.mound.arm.man.id,seen:proof.habits.seen.length,runs:runs.textContent,up:proof.order.up,name:document.querySelector("#pitcher-card b").textContent,want:proof.mound.arm.man.name,guide:guide.textContent,mph:proof.mound.arm.fastball})');
  row('a new game brings another pitcher and a clean board',after.man!==before.man&&after.seen===before.seen&&after.runs==='0'&&after.up===0&&after.name===after.want&&after.guide.includes(after.mph+' mph'),after);
`],
  ["  await evaluate('localStorage.removeItem(\"count-lineup\");proof.order.pinned=null;proof.seatBatter();proof.nextAtBat(true)');", "  await evaluate('localStorage.removeItem(\"count-lineup\");proof.order.pinned=null;proof.newGame();proof.nextAtBat(true)');"],
  [`    for(const who of ['batter','pitcher']) {
      await tap('#'+who+'-card'); await sleep(250); await shot('cards-'+w+'x'+h+'-'+who+'-front');`, `    // The batter, then every pitcher, with a batter he has something to say about.
    const ids=await evaluate('for(let i=0;i<24;i++)proof.habits.add({kind:"slider",stage:"even",region:"side",swung:true,worth:-.03});proof.Staff.PITCHERS.map(man=>man.id)');
    for(const who of ['batter',...ids]) {
      const button=who==='batter'?who:'pitcher';
      if(who!=='batter') {
        await evaluate('proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man=>man.id==="'+who+'")));proof.nextAtBat(true)');
        row(w+'x'+h+' his name and type fit under the field',!await evaluate('[...document.querySelectorAll("#pitcher-card *")].some(e=>e.scrollWidth>e.clientWidth+1)'),who);
      }
      await tap('#'+button+'-card'); await sleep(250); await shot('cards-'+w+'x'+h+'-'+who+'-front');`],
  ["const r=document.querySelector(\"#cards .rear\"),d=document.getElementById(\"cards\");return [", "const r=document.querySelector(\"#cards .rear\"),d=document.getElementById(\"cards\");return [...[...r.querySelectorAll(\".arsenal *,.notes *\")].map(e=>e.scrollWidth-Math.max(e.clientWidth,e.getBoundingClientRect().width)),"],
]);
