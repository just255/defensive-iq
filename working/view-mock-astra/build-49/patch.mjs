// v49: the nine-man lineup, the saved stats and the baseball cards. Run once, from the folder above, on v48's index.html.
import { readFileSync, writeFileSync } from 'node:fs';
const read = f => readFileSync('build-49/' + f, 'utf8').replace(/\r/g, '');
function edit(file, changes) {
  let s = readFileSync(file, 'utf8');
  for (const [a, b] of changes) {
    if (s.split(a).length !== 2) throw Error(`${file}: ${s.split(a).length - 1} of ${JSON.stringify(a.slice(0, 90))}`);
    s = s.replace(a, () => b);
  }
  writeFileSync(file, s);
}
const page = readFileSync('index.html', 'utf8');
const between = (from, to) => { const i = page.indexOf(from); if (i < 0) throw Error(from); return page.slice(i, page.indexOf(to, i) + to.length); };
const tallyCss = between('  .tally {\n', '  .tally dd {') + page.split('  .tally dd {')[1].split('\n')[0] + '\n';

edit('index.html', [
  // ---- Markup and styles ----
  [tallyCss, read('cards.css')],
  ['[data-game="slow"] :is(.feedback, #action, .tally, .live-only) { display: none !important; }', '[data-game="live"] .slow-only, [data-game="slow"] :is(.feedback, #action, .live-only) { display: none !important; }'],
  ['its own panel in place of the feedback, the Swing button and the tally.', 'its own panel in place of the feedback, the Swing button and the players.'],
  ['    .feedback, .deck, .action, .tally { margin-top: 5px; }', '    .feedback, .deck, .action, .strip { margin-top: 5px; }\n    .strip button { min-height: 44px; padding-block: 2px; }'],
  ['<div class="count"><strong id="count">0–0</strong></div>', '<div class="count"><strong class="slow-only" id="count">0–0</strong><span class="score live-only"><strong id="runs">0</strong><span class="micro">Runs</span></span></div>'],
  ['      <label>Contact <input id="contact" type="range" min="0" max="99" step="1"><output for="contact"></output></label>\n      <label class="live-only">Timing slide <input id="slide-scale" type="range"><output for="slide-scale"></output></label>\n', ''],
  [between('  <dl class="tally digits"', '  </dl>\n'), `  <section class="strip digits live-only" aria-label="Players">
    <button id="batter-card"><span class="micro"></span><b></b><small></small></button>
    <button id="pitcher-card"><span class="micro"></span><b></b><small></small></button>
  </section>
`],
  ['</main>\n<script id="tl-physics">', '</main>\n<dialog class="digits" id="cards" aria-label="Player card"></dialog>\n<script id="tl-physics">'],
  ['<script type="module">\n', `<script id="lineup">\n${read('lineup.js').trimEnd()}\n</script>\n<script type="module">\n`],

  // ---- The play knows who runs: his speed and how much room he wants before he goes ----
  ['		at_contact(who, start, speed, reaction, t_contact) {', `		// How much time a runner wants to spare, by his aggressiveness (0-99): Tin League's margin at 50, none at 100.
		margin_of(aggressive) {
			return Runners.RUN_MARGIN_S * 2.0 * (1.0 - aggressive / Teams.RATING_MAX);
		},
		at_contact(who, start, speed, reaction, t_contact, margin_s = Runners.RUN_MARGIN_S) {`],
  ['speed: speed, vmax: Body.top_speed(speed), reaction: react,', 'speed: speed, vmax: Body.top_speed(speed), margin_s: margin_s, reaction: react,'],
  ['		advances(time_to_b, defense_dt, e) {\n			return time_to_b + Runners.RUN_MARGIN_S < defense_dt + e;', '		advances(time_to_b, defense_dt, e, margin_s = Runners.RUN_MARGIN_S) {\n			return time_to_b + margin_s < defense_dt + e;'],
  ['			return Runners.RUN_MARGIN_S * left < -spare + r.air_e * left;', '			return r.margin_s * left < -spare + r.air_e * left;'],
  ['if (Runners.advances(Runners.time_to_next(r, t), defense_dt, e)) {', 'if (Runners.advances(Runners.time_to_next(r, t), defense_dt, e, r.margin_s)) {'],
  ['&& !Runners.advances(Runners.time_to_next(r, this.t), this._defense_dt(Runners.next_base(r)), this._runner_e())) {', '&& !Runners.advances(Runners.time_to_next(r, this.t), this._defense_dt(Runners.next_base(r)), this._runner_e(),\n					r.margin_s)) {'],
  ['			p._place_runners(situation.speeds, runner_reactions);', '			p._place_runners(situation.speeds, runner_reactions, situation.margins);'],
  ['		_place_runners(speeds, runner_reactions) {', '		_place_runners(speeds, runner_reactions, margins = {}) {'],
  ['Number(speeds[who]), reaction, this.t_contact);', 'Number(speeds[who]), reaction, this.t_contact, margins[who]);'],
  ['Number(speeds.batter), 0.0, this.t_contact));', 'Number(speeds.batter), 0.0, this.t_contact, margins.batter));'],
  ['	// The Count keeps no lineup: any base a runner holds is this slot.', '	// A runner with no place in a batting order, as in a play given no men, holds his base as this slot.'],
  ['	// The Count\'s situation: a right-handed batter and any runners, all rated league average (body.gd:21-22).\n	function count_situation(bases = Regulation.EMPTY_BASES, outs = 0) {\n		const speeds = {};',
    '	// The Count\'s situation: a right-handed batter and any runners. `men`: who -> {speed, aggressive}; a man it does not\n	// name is rated league average (body.gd:21-22).\n	function count_situation(bases = Regulation.EMPTY_BASES, outs = 0, men = {}) {\n		const speeds = {};\n		const margins = {};'],
  ['			speeds[who] = Body.RATING_AVERAGE;\n', '			speeds[who] = men[who]?.speed ?? Body.RATING_AVERAGE;\n			margins[who] = Runners.margin_of(men[who]?.aggressive ?? Body.RATING_AVERAGE);\n'],
  ['bases: bases.slice(), outs: outs, speeds: speeds };', 'bases: bases.slice(), outs: outs, speeds: speeds, margins: margins };'],
  ['	// What the play leaves behind: {outs, runs, third_out, bases_after, runner_out:', '	// What the play leaves behind, `batter` being the batter\'s own slot: {outs, runs, scored: the slots that scored,\n	// third_out, bases_after, runner_out:'],
  ['	function settle(play, events) {', '	function settle(play, events, batter = RUNNER) {'],
  ['return { outs: 0, runs: 0, third_out: false,', 'return { outs: 0, runs: 0, scored: [], third_out: false,'],
  ['		const bases_after = Regulation.EMPTY_BASES.slice();', '		const bases_after = Regulation.EMPTY_BASES.slice();\n		const slot_of = (who) => who === "batter" ? batter : play._bases_before[Bases.start_of(who) - 1];'],
  ['			for (const base of Object.values(on_base)) {\n				bases_after[base - 1] = RUNNER;', '			for (const [who, base] of Object.entries(on_base)) {\n				bases_after[base - 1] = slot_of(who);'],
  ['runs: run_events.length, third_out: third_out, bases_after: bases_after,', 'runs: run_events.length, scored: run_events.map((i) => slot_of(events[i].who)),\n			third_out: third_out, bases_after: bases_after,'],
  ['	// Simulate one batted ball with `bases` and `outs` before it (none and 0 by default).', '	// Simulate one batted ball with `bases` and `outs` before it (none and 0 by default), by `batter` (his slot) with `men`\n	// (count_situation).'],
  ['count_situation(opts.bases, opts.outs), count_defense(),', 'count_situation(opts.bases, opts.outs, opts.men), count_defense(),'],
  ['		return record(play, opts.launch);', '		return record(play, opts.launch, opts.batter);'],
  ['	function record(play, launch) {', '	function record(play, launch, batter) {'],
  ['			...settle(play, events),', '			...settle(play, events, batter),'],

  // ---- The game ----
  ['const BATTER = { bats: "R", power: 99, contact: 50 };', 'const BATTER = { bats: "R", power: 99, contact: 50, timing: 50, speed: 50, aggressive: 50 };'],
  ['// The batter (SHEET-5): right-handed, a slugger (power 99, bb-1590), Tin League\'s NORMAL swing (swing.gd:19-22). His\n', '// The man at the plate (SHEET-5), whose ratings change with the order (seatBatter); this one, a slugger (power 99,\n// bb-1590), bats in Work the Count. Right-handed, Tin League\'s NORMAL swing (swing.gd:19-22). His\n'],
  ['the aim assist (TL.HitOval.aim_share); the panel\'s slider sets it.', 'the aim assist (TL.HitOval.aim_share); his card\'s slider sets it.'],
  ['const START_SCALES = { slide: 1 / 2 };', 'const START_SCALES = { slide: 1 / 2 };\n// The share of a timing miss that counts for a batter whose timing is rated `rating`: all of it at 0, START_SCALES.slide\n// at 50, its square near 99. The contact rating works the same way (TL.HitOval.aim_share).\nconst timingShare = rating => START_SCALES.slide ** (rating / 50);'],
  ['until the Camera panel\'s slider or the address\n// (?slide=) says otherwise; and the range it can be set to.', 'for an average batter, until his timing rating or the\n// address (?slide=) says otherwise; and the range the address can set.'],
  ['  atBats: $("at-bats"), hits: $("hits"), homers: $("homers"), runs: $("runs"), walks: $("walks"), strikeouts: $("strikeouts")\n', '  runs: $("runs")\n'],
  ['  tally: { atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0 }', '  // The slots that scored on the pitch just finished.\n  scored: [],\n  tally: { atBats: 0, hits: 0, homers: 0, runs: 0, walks: 0, strikeouts: 0, outs: 0 }'],
  ['function addOuts(n) {\n', 'function addOuts(n) {\n  count("outs", n);\n'],
  ['    return { text: strikeoutLabel + detail, terminal: true };', '    return { text: strikeoutLabel + detail, terminal: true, strikeout: true };'],
  ['TL.Bases.award_first(game.bases, TL.PlayCount.RUNNER);\n    game.bases = bases;', 'TL.Bases.award_first(game.bases, batterSlot());\n    game.bases = bases;\n    game.scored = scored;'],
  ['    return { text: "Walk" + runsText(scored.length), terminal: true };', '    return { text: "Walk" + runsText(scored.length), terminal: true, walk: true };'],
  ['bases: game.bases, outs: game.outs,\n    rng:', 'bases: game.bases, outs: game.outs,\n    batter: batterSlot(), men: menInPlay(), rng:'],
  ['  count("runs", play.runs);\n  game.bases = play.bases_after;', '  count("runs", play.runs);\n  game.scored = play.scored;\n  game.bases = play.bases_after;'],
  ['  game.phase = "review";\n  placeRunners();', '  game.phase = "review";\n  creditAtBat();\n  placeRunners();'],
  ['function finishPitch() {\n  const { pitch, swing, play } = game;', 'function finishPitch() {\n  const { pitch, swing, play } = game;\n  game.scored = [];'],
  ['strikes, outs, bases, tally } = game;\n  const review', 'strikes, outs, bases, tally } = game;\n  const review'],
  ['  for (const [stat, value] of Object.entries(tally)) ui[stat].textContent = value;', '  ui.runs.textContent = tally.runs;\n  playerCards.strip(underway);'],
  ['`${balls} balls, ${strikes} strikes, ${ui.outs.textContent}', '`${mode === "live" ? `${tally.runs} runs, ` : ""}${balls} balls, ${strikes} strikes, ${ui.outs.textContent}'],
  ['  if(mode===\'slow\') slowMode.reset();\n', '  if(mode===\'slow\') slowMode.reset();\n  if(order.done) Object.assign(order,{done:false,up:(order.up+1)%Lineup.PLAYERS.length});\n  seatBatter();\n'],
  [between("let testedTap = query.has('tap')", "    show();\n  };\n}\nfor(const [name"), "const tested = { tap: query.has('tap') ? scaleFrom(query,'tap',null) : null, slide: query.has('slide') ? scaleFrom(query,'slide',null) : null };\nconst swingScales = { get tap() { return tested.tap ?? TL.HitOval.aim_share(BATTER); }, get slide() { return tested.slide ?? timingShare(BATTER.timing); } };\nfor(const [name"],
]);
// The old slider loop, whole, now that its head is alone.
edit('index.html', [[(() => { const s = readFileSync('index.html', 'utf8'), i = s.indexOf('for(const [name,start] of Object.entries(START_SCALES)) {'); return s.slice(i, s.indexOf('// A refresh starts at START_SCALES', i)); })(), ''],
  ['// A refresh starts at START_SCALES (the owner, 2026-12-16): a scale given in the address counts for this load only.', '// A refresh starts from the ratings (bb-1575): a scale given in the address counts for this load only.'],
  ["  for(const name of ['tap',...Object.keys(START_SCALES)]) address", "  for(const name of Object.keys(tested)) address"],
  ['// ---- The main menu (bb-1583, bb-1586) ----', read('cards-ui.js') + '// ---- The main menu (bb-1583, bb-1586) ----'],
  ["    const thrown = Array.from({ length: SLOW.scouted }, (_, i) =>\n      makePitch(game.balls, game.strikes, `scout${game.pitchNumber}-${i}`, game.kinds, game.outs, game.bases));\n    return PITCH_TYPES.map(type => {\n      const pitches = thrown.filter(pitch => pitch.type === type);\n      return { type, pitches, share: pitches.length / SLOW.scouted };\n    });",
    "    return scout([[game.balls, game.strikes]], SLOW.scouted, `scout${game.pitchNumber}-`, game.kinds, game.outs, game.bases);"],
  ["addEventListener('popstate', ({ state }) => {\n", "addEventListener('popstate', ({ state }) => {\n  if (playerCards.open) return playerCards.close();\n  // A step between a game and its own card changes nothing in the game.\n  if (state?.mode === mode && !menu.open && !returning) return;\n"],
  ["  if(menu.open || e.code!=='Space'", "  if(menu.open || playerCards.open || e.code!=='Space'"],
]);

// ---- The tests ----
edit('play-check.mjs', [['const r = { air_e: 0 }, sure', 'const r = { air_e: 0, margin_s: Runners.RUN_MARGIN_S }, sure']]);
edit('shoot.mjs', [
  ["'#action','.tally','#slide-scale'].some(seen)", "'#action','.strip','.score'].some(seen)"],
  ['return [out,strikeouts.textContent,document.getElementById("at-bats").textContent,', 'return [out,game.tally.strikeouts,game.tally.atBats,'],
  ["  if(url.includes('/proof/')) await evaluate(KIT_INSTALL);", "  // The proofs were written for one slugger, so he bats every time; the `cards` spec lets the nine bat.\n  if(url.includes('/proof/')) await evaluate(KIT_INSTALL+';proof.order.pinned=proof.SLUGGER;proof.seatBatter()');"],
  ['window.proof={SLOW,', 'window.proof={order,SLUGGER,seatBatter,savedStats,playerCards,SLOW,'],
]);
console.log('patched');
