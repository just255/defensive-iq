// v50: the five pitchers. node build-50/patch.mjs (applied once)
import { readFileSync, writeFileSync } from 'node:fs';
let page = readFileSync('index.html', 'utf8');
const put = (from, to, n = 1) => { const got = page.split(from).length - 1; if (got !== n) throw Error(`${got} of ${n}: ${from.slice(0, 90)}`); page = page.replaceAll(from, () => to); };
const staff = readFileSync('build-50/staff.js', 'utf8').trimEnd();
put('<script id="lineup">\n', `<script id="staff">\n${staff}\n</script>\n<script id="lineup">\n`);

// The spots: every kind, right-hander to right-handed batter, and a pitcher's own leans on them.
put(`		// Outside the heart, which way off the middle, %: away from the batter, up and away, up, up and in, in, low and
		// in, low, low and away. In the heart every way is alike.
		WAY_PCT: {
			"four-seam": [17, 21, 19, 13, 10, 6, 6, 8],
			"changeup": [18, 6, 1, 2, 4, 13, 29, 26],
			"curveball": [13, 6, 4, 2, 5, 20, 27, 22],
		},`, `		// Outside the heart, which way off the middle, %: away from the batter, up and away, up, up and in, in, low and
		// in, low, low and away. In the heart every way is alike. Right-handers to right-handed batters, as the Count's all
		// are (build-50/tables.mjs).
		WAY_PCT: {
			"four-seam": [19, 16, 19, 17, 8, 3, 6, 13],
			"sinker": [12, 3, 6, 15, 25, 12, 13, 14],
			"cutter": [31, 10, 10, 6, 4, 2, 7, 30],
			"slider": [18, 2, 3, 4, 4, 4, 15, 51],
			"sweeper": [28, 3, 3, 4, 5, 2, 10, 45],
			"changeup": [4, 1, 1, 6, 15, 18, 31, 25],
			"splitter": [2, 1, 2, 6, 12, 17, 33, 28],
			"curveball": [12, 1, 4, 5, 7, 6, 24, 42],
		},`);
put(`		// band and the aim, zone-normalized as \`Pitch.zone_point\` reads it; never lower than a ball on the ground.
		aim(kind_name, count, zone, rng, bats_right) {`, `		// band and the aim, zone-normalized as \`Pitch.zone_point\` reads it; never lower than a ball on the ground. \`lean\`,
		// a pitcher's own {bands, ways}, multiplies the two tables' odds.
		aim(kind_name, count, zone, rng, bats_right, lean = {}) {
			const leaning = (weights, by) => by ? weights.map((w, i) => w * by[i]) : weights;`);
put(`			const band = PitchSpots._draw(bands, rng.randf());
			const way = PitchSpots._draw(band === AttackZones.HEART ? PitchSpots.ANY_WAY : ways, rng.randf());`,
`			const band = PitchSpots._draw(leaning(bands, lean.bands), rng.randf());
			const way = PitchSpots._draw(leaning(band === AttackZones.HEART ? PitchSpots.ANY_WAY : ways, lean.ways), rng.randf());`);

// Lineup no longer has the one pitcher.
put(`	const PITCHER = { no: 48, name: "Wade Holloway", photo: "pit-lift" };\n`, '');
put('	return { PLAYERS, PITCHER, POSITIONS,', '	return { PLAYERS, POSITIONS,');

// The practice arm, and whoever is on the mound.
put(`const FASTBALL_MPH = 94.2;

// Off-speed ratios are placeholders. Tin League's arsenal supplies spin and the pitcher's choice of kind.
`, `
// The practice arm: the pitches the park is measured with and the checks throw. The game's pitchers are Staff's.
const FASTBALL_MPH = 94.2;
// Off-speed ratios are placeholders. Tin League's arsenal supplies spin and the pitcher's choice of kind.
`);
put(`// The Count's single pitcher card (SHEET-12 R1).\n`, '');
put(`// His tiredness f: a fresh arm on every pitch (SHEET-12 R2: the Count keeps no pitch count yet).`, `const PRACTICE_ARM = { man: null, fastball: FASTBALL_MPH, types: PITCH_TYPES, card: PITCHER_CARD,
  choose: ({ count, kinds, zone, bases, outs, bats_right }, rng) =>
    TL.PitchingPlans.choose(count, kinds, 0, zone, rng, TL.Pitcher.practice(PITCH_TYPES.map(t => t.kind)), bases, outs, bats_right) };
// The pitcher on the mound (putOnMound), as Staff.arm makes one, and what the game's pitchers have seen this player do.
const mound = { arm: PRACTICE_ARM };
const habits = Staff.memory();
// A pitcher's tiredness f: a fresh arm on every pitch (SHEET-12 R2: the Count keeps no pitch count yet).`);
put(`after \`kinds\` (the at-bat's pitches so far): Tin League's
// pitcher picks the kind and his spot (tl-pitching's PitchingPlans.choose), then throws it as Tin League's rated
// computer pitcher does (TL.ComputerPitch.throw, SHEET-12): PITCHER_CARD, fresh, at the Leverage Index \`li\`, with the
// Count's rated speed for the kind; the landing moves the pitch off its aim (\`miss\`, metres) and his
`, `after \`kinds\` (the at-bat's pitches so far): the man on
// the mound picks the kind and his spot (Staff's choose), then throws it as Tin League's rated
// computer pitcher does (TL.ComputerPitch.throw, SHEET-12): his card, fresh, at the Leverage Index \`li\`, with his
// rated speed for the kind; the landing moves the pitch off its aim (\`miss\`, metres) and his
`);
put(`  const zone = ZONE;
  const plan = TL.PitchingPlans.choose({ balls, strikes }, kinds, 0, zone, rng,
    TL.Pitcher.practice(PITCH_TYPES.map(t => t.kind)), bases, outs,
    BATTER.bats === TL.Field.RIGHT);
  const type = PITCH_TYPES.find(t => t.kind === plan.kind);
  const thrown = TL.ComputerPitch.throw(PITCHER_CARD, plan.kind, PITCHER_TIREDNESS, li, strikes, bases,
    FASTBALL_MPH * type.speedRatio, METER_DIALS, rng.randf);`, `  const zone = ZONE, { arm } = mound;
  const plan = arm.choose({ count: { balls, strikes }, kinds, zone, bases, outs, bats_right: BATTER.bats === TL.Field.RIGHT,
    power: BATTER.power, known: habits }, rng);
  const type = arm.types.find(t => t.kind === plan.kind);
  const thrown = TL.ComputerPitch.throw(arm.card, plan.kind, PITCHER_TIREDNESS, li, strikes, bases,
    arm.fastball * type.speedRatio, METER_DIALS, rng.randf);`);

// What the pitch taught him.
put(`function finishPitch() {
  const { pitch, swing, play } = game;
  game.scored = [];`, `function finishPitch() {
  const { pitch, swing, play, balls, strikes } = game, before = { balls, strikes };
  game.scored = [];`);
put(`  game.phase = "review";
  creditAtBat();`, `  game.phase = "review";
  const landed = play && play.ruling !== "foul" ? (play.hit ? play.bases : 0) : null;
  habits.add({ kind: pitch.type.kind, stage: Staff.stageOf(before), region: Staff.regionOf(plateTarget(pitch), ZONE), swung: !!swing,
    worth: Staff.worthOf(before, { balls: game.balls, strikes: game.strikes }, landed) });
  creditAtBat();`);

// The guide under the field names his fastball.
put(`    ui.guide.innerHTML=fastballGuide(fastballMs,pitchStretch(L,slow));`, `    ui.guide.innerHTML=fastballGuide(mound,pitchStretch(L,slow));`);
put(`function fastballGuide(flightMs, stretch) {
  return 'Fastball <span>·</span> '+FASTBALL_MPH+' mph <span>·</span> '+Math.round(flightMs*stretch)+' ms';
}`, `function fastballGuide({ arm, fastballMs }, stretch) {
  return 'Fastball <span>·</span> '+arm.fastball+' mph <span>·</span> '+Math.round(fastballMs*stretch)+' ms';
}`);
put(`function startPitch() {`, `// A four-seamer down the middle from \`arm\`, from his hand at release: what the guide names, and how long it takes.
function middleFastball(arm) {
  delivery.pose(RELEASE);
  return throwPitch({type:{kind:'four-seam'},x:0,y:0,speed:arm.fastball},delivery.inHand(RELEASE));
}
function putOnMound(arm) {
  Object.assign(mound,{arm,fastballMs:middleFastball(arm).flightMs});
}
// A new game: a pitcher other than the last one (or the address's, ?pitcher=), nothing on the board, the top of the order.
const LAST_PITCHER_KEY='count-last-pitcher';
function newGame() {
  const asked=Staff.PITCHERS.find(man=>man.id===query.get('pitcher'));
  const man=asked ?? Staff.next(deviceStore.getItem(LAST_PITCHER_KEY),query.has('seed') ? seededRandom(seed+'|pitcher')() : Math.random());
  try { deviceStore.setItem(LAST_PITCHER_KEY,man.id); } catch (error) { console.warn(\`The last pitcher was not saved (\${error.message})\`); }
  putOnMound(Staff.arm(man));
  for(const stat of Object.keys(game.tally)) game.tally[stat]=0;
  Object.assign(order,{up:0,done:false});
}
function startPitch() {`);
put(`  // The guide's fastball down the middle from the hand at release.
  delivery.pose(RELEASE);
  const middle=throwPitch({type:PITCH_TYPES[0],x:0,y:0,speed:FASTBALL_MPH},delivery.inHand(RELEASE));
  hitter.place(`, `  // The batter stands in to the practice arm's fastball down the middle.
  const middle=middleFastball(PRACTICE_ARM);
  hitter.place(`);
put(`const fastballMs=placeField();
`, `const fastballMs=placeField();
newGame();
`);

// One store for what the phone keeps.
put(`const savedStats = (() => {
  // Reading localStorage itself throws where a browser blocks it; then nothing is kept after the page closes.
  let storage;
  try { storage = localStorage; } catch (error) {
    console.warn(\`The lineup's stats: not saved on this device (\${error.message})\`);
    storage = { getItem: () => null, setItem() {} };
  }
  return Lineup.book(storage);
})();`, `// What the phone keeps. Reading localStorage itself throws where a browser blocks it; then nothing outlives the page.
const deviceStore = (() => {
  try { return localStorage; } catch (error) {
    console.warn(\`Nothing is saved on this device (\${error.message})\`);
    return { getItem: () => null, setItem() {} };
  }
})();
const savedStats = Lineup.book(deviceStore);`);

// Work the Count offers his own pitches.
put('PITCH_TYPES.map(type => flightOf(pitch, type))', 'mound.arm.types.map(type => flightOf(pitch, type))');
put('const mph = type => `${Math.round(FASTBALL_MPH * type.speedRatio)} mph`;', 'const mph = type => `${Math.round(mound.arm.fastball * type.speedRatio)} mph`;');
put('      <div class="row">${PITCH_TYPES.map(type => chip(', '      <div class="row kinds">${mound.arm.types.map(type => chip(');
put('PITCH_TYPES.find(type => type.kind === value);', 'mound.arm.types.find(type => type.kind === value);');
put('<span class="micro">What he throws at ${game.balls}–${game.strikes}</span>', '<span class="micro">${mound.arm.man ? `${mound.arm.man.name} · ${mound.arm.man.type} · ` : \'\'}at ${game.balls}–${game.strikes}</span>');
put(`  return PITCH_TYPES.map(type => {
    const pitches`, `  return mound.arm.types.map(type => {
    const pitches`);

// His card.
put(`  // The ink of each pitch on the card's paper, in PITCH_TYPES' order.
  const INKS = ['#b3261e', '#1d7a4f', '#1f5fae'];
`, '');
put('const { three, rates, POSITIONS, PLAYERS, PITCHER } = Lineup;', 'const { three, rates, POSITIONS, PLAYERS } = Lineup;');
put("const spots = ({ type, pitches, share }, n) =>", "const spots = ({ type, pitches, share }) =>");
put('fill="${INKS[n]}"', 'fill="${type.ink}"');
put('<span>${Math.round(FASTBALL_MPH * type.speedRatio)} mph</span></div>`;', '<span>${Math.round(man.fastball * type.speedRatio)} mph</span></div>`;');
put("const rows = scout(TABS[tab], SCOUTED, 'card'), thrown", "const { man } = mound.arm, { season } = man, rows = scout(TABS[tab], SCOUTED, 'card'), thrown");
put(`    return card({ kit: KITS.pit, photo: PITCHER.photo, no: PITCHER.no, role: 'Pitcher', name: PITCHER.name, vitals: 'Throws right',
      key: [[Math.round(FASTBALL_MPH), 'MPH'], [innings, 'IP'], [tally.strikeouts, 'SO'], [tally.runs, 'Runs']],
      rear: table(['', 'IP', 'H', 'HR', 'R', 'BB', 'SO'], ['Today', innings, tally.hits, tally.homers, tally.runs, tally.walks, tally.strikeouts]) +`,
`    const line = (what, s) => [what, s.ip, s.h, s.hr, s.r, s.bb, s.so], told = habits.tell();
    const notes = [\`<b>His plan:</b> \${man.plan}\`, \`<b>Beat him:</b> \${man.beat}\`, \`In the strike zone \${Math.round(100 * strikes)}% of the time\`,
      told && \`<b>His book on you:</b> \${told}\`, rows.map(missNote).find(Boolean)].filter(Boolean).slice(0, 4);
    return card({ kit: KITS.pit, photo: man.photo, no: man.no, role: \`Pitcher · \${man.type}\`, name: man.name, vitals: \`\${man.type} pitcher · Throws right · \${Math.round(man.fastball)} mph\`,
      key: [[Math.round(man.fastball), 'MPH'], [season.era, 'ERA'], [season.so, 'SO'], [season.avg, 'AVG']],
      rear: table(['', 'IP', 'H', 'HR', 'R', 'BB', 'SO'], line('Season', season),
        line('Today', { ip: innings, h: tally.hits, hr: tally.homers, r: tally.runs, bb: tally.walks, so: tally.strikeouts })) +`);
put('<ul class="notes">${[`In the strike zone ${Math.round(100 * strikes)}% of the time`, ...rows.map(missNote)].filter(Boolean).map(note =>', '<ul class="notes">${notes.map(note =>');
put("put(strip.pit, 'Pitching', PITCHER.name, `${Math.round(FASTBALL_MPH)} mph · ${game.tally.strikeouts} SO`);", "const { man: foe, fastball } = mound.arm;\n      put(strip.pit, foe ? `Pitching · ${foe.type}` : 'Pitching', foe?.name ?? 'Practice arm', `${Math.round(fastball)} mph · ${game.tally.strikeouts} SO`);");

// A mode picked from the menu is a new game.
put(`  if (state?.mode) setMode(state.mode);
  showMenu(!state?.mode);`, `  if (state?.mode) {
    setMode(state.mode);
    newGame();
  }
  showMenu(!state?.mode);`);
put(`  setMode(sign.dataset.mode);
`, `  setMode(sign.dataset.mode);
  newGame();
`);
writeFileSync('index.html', page);
console.log('patched');
