// v51, once: puts Home Run Derby and the Swing Away sub-menu into the page. node build-51/patch.mjs
// Later changes to the rules or the mode: edit build-51/{derby.js,mode.js,derby.css} and run build-51/edit.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { sign } from './signs.mjs';
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8').trimEnd();
let page = readFileSync('index.html', 'utf8');
function swap(old, now) {
  const n = page.split(old).length - 1;
  if (n !== 1) throw Error(`${n} matches for: ${old.slice(0, 90)}`);
  page = page.replace(old, () => now);
}
const after = (old, more) => swap(old, old + more), before = (old, more) => swap(old, more + old);

// The pure block, the styles and the mode.
before('<script id="lineup">', `<script id="derby">\n${read('derby.js')}\n</script>\n`);
before('  .menu { --top: max(10px, env(safe-area-inset-top)); }', `/* derby: build-51/derby.css */\n${read('derby.css')}\n/* end derby */\n`);
before('// ---- The main menu (bb-1583, bb-1586) ----', `${read('mode.js')}\n`);

// The menu: Swing Away opens its own two.
const from = page.indexOf('<button class="mode" data-mode="live"'), to = page.indexOf('</button>', from);
const swing = page.slice(from, to), art = swing.slice(swing.indexOf('<svg'), swing.lastIndexOf('</svg>') + 6);
swap('<button class="mode" data-mode="live" aria-label="Swing Away">', '<button class="mode" data-group="swing" aria-label="Swing Away" aria-controls="swing-modes">');
swap('  <div class="modes">\n', '  <div class="modes" id="main-modes">\n');
swap('    </button>\n  </div>\n</section>\n<main>', `    </button>
  </div>
  <div class="modes" id="swing-modes" hidden>
    <button class="mode" data-mode="live" aria-label="Exhibition">
      ${sign(art, { words: 'EXHIBITION', id: 'exhibition' })}
    </button>
    <button class="mode" data-mode="derby" aria-label="Home Run Derby">
      ${sign(art, { words: 'HOME RUN DERBY', id: 'derby', red: true })}
    </button>
    <button class="back" data-back>‹ Back</button>
  </div>
</section>
<main>`);
before('  <section class="park" id="park"', `  <section class="scoreboard derby-board derby-only digits" id="derby-board">
    <div class="score"><strong id="derby-feet">0</strong><span class="micro">Feet</span></div>
    <div class="derby-outs" id="derby-outs" aria-hidden="true"></div>
    <div class="score"><strong id="derby-streak">0</strong><span class="micro" id="derby-streak-label">In a row</span></div>
  </section>

`);
after('    <canvas id="overlay" aria-hidden="true"></canvas>\n', '    <div class="derby-end derby-only digits" id="derby-end" role="status" hidden></div>\n');

// The mode itself.
swap('// The mode being played: "live" is Swing Away, "slow" is Work the Count. The menu picks it, or the address (?mode=).\nlet mode;',
  '// The mode being played: "live" is Swing Away\'s Exhibition, "derby" its Home Run Derby, "slow" Work the Count. The menu\n// picks it, or the address (?mode=).\nconst MODES = [\'live\', \'derby\', \'slow\'];\nlet mode;');
swap("setMode((history.state?.mode ?? query.get('mode')) === 'slow' ? 'slow' : 'live');", "setMode(MODES.find(name => name === (history.state?.mode ?? query.get('mode'))) ?? 'live');");
after("  if (mode === 'slow') return slowMode.step();\n", "  if (mode === 'derby' && derbyMode.over) {\n    newGame();\n    return nextAtBat(true);\n  }\n");
swap("function finishPitch() {\n", "function finishPitch() {\n  if (mode === 'derby') return derbyMode.finish();\n");
swap("manIn = slot => order.pinned ?? (mode === 'live' ? Lineup.PLAYERS[slot] : SLUGGER);", "manIn = slot => order.pinned ?? (mode === 'slow' ? SLUGGER : Lineup.PLAYERS[slot]);");
swap("batterSlot = () => mode === 'live' ? order.up : TL.PlayCount.RUNNER;", "batterSlot = () => mode === 'slow' ? TL.PlayCount.RUNNER : order.up;");
swap("pitchStretch(L,slow && mode==='live')", "pitchStretch(L,slow && mode!=='slow')");
swap("simulatePlay(swing.contact,pitch.number) : null;", "(mode==='derby' ? derbyMode.struck(swing,pitch.number) : simulatePlay(swing.contact,pitch.number)) : null;");
after("function newGame() {\n", "  if(mode==='derby') {\n    putOnMound(DERBY_ARM);\n    return derbyMode.start();\n  }\n");
swap("function startPitch() {\n  cancelAnimationFrame(game.frame);\n", "function startPitch() {\n  cancelAnimationFrame(game.frame);\n  derbyMode.cancel();\n");
after("function nextAtBat(newInning=false) {\n  cancelAnimationFrame(game.frame);\n", "  derbyMode.cancel();\n");
swap("  showPitcher(play, s, dt);\n  showRunners(s);\n", "  showPitcher(play, s, dt);\n  // In the derby he stays in the box to watch it go.\n  if (mode !== 'derby') showRunners(s);\n");
after("      beginFollow(play,game.swing.contact.state.velocity);\n", "      if(mode==='derby') derbyMode.hit(game.swing.contact);\n");
after("  if(mode==='slow') slowMode.draw();\n", "  if(mode==='derby') derbyMode.draw();\n");
after("  if (mode === 'slow') slowMode.paint();\n", "  if (mode === 'derby') derbyMode.paint();\n");
swap('(inningOver() ? "Next inning"', '(mode === "derby" ? (derbyMode.over ? "Swing again" : "Next pitch") : inningOver() ? "Next inning"');
swap("  if(menu.open) return;\n  renderer.render(scene,camera);\n  drawOverlay();\n", `  if(menu.open) return;
  const shake=mode==='derby' && preset!=='L' ? derbyMode.shake(performance.now()) : null;
  if(shake) {
    camera.position.x+=shake[0]; camera.position.y+=shake[1];
    camera.updateMatrixWorld();
  }
  renderer.render(scene,camera);
  drawOverlay();
  if(shake) {
    camera.position.x-=shake[0]; camera.position.y-=shake[1];
    camera.updateMatrixWorld();
  }
`);
// The strip under the field, and sending another man up.
swap("      put(strip.bat, `Batting", "      if (mode === 'derby') {\n        put(strip.bat, 'At the plate', man.name, `Power ${man.power}`);\n        put(...derbyMode.strip(strip.pit));\n        strip.pit.disabled = true;\n        return;\n      }\n      put(strip.bat, `Batting");
swap("<div class=\"foot\"><button data-do=\"reset\">${sure ? 'Tap again to reset' : 'Reset his stats'}</button>", "<div class=\"foot\">${mode === 'derby' ? i === order.up ? '' : '<button data-do=\"send\">Send him up</button>' : `<button data-do=\"reset\">${sure ? 'Tap again to reset' : 'Reset his stats'}</button>`}");
after("    close: leave,\n", "    send() { derbyMode.send(shown); leave(); },\n");
// The menu's two levels, each a step in the tab's history.
before("// The logo takes the same step back as the Back button;", `// Swing Away's sign opens a pair of its own, and the phone's Back closes it.
function showGroup(name) {
  $('main-modes').hidden = name === 'swing';
  $('swing-modes').hidden = name !== 'swing';
}
showGroup(history.state?.group);
`);
swap("    returning = false;\n    if (!menu.open) history.pushState({ mode }, '');\n    return;", "    returning = false;\n    if (menu.open) showGroup(state?.group);\n    else history.pushState({ mode }, '');\n    return;");
swap("  showMenu(!state?.mode);\n});", "  showGroup(state?.group);\n  showMenu(!state?.mode);\n});");
swap("for (const sign of document.querySelectorAll('.menu .mode')) sign.onclick", `document.querySelector('.menu [data-group]').onclick = () => {
  if (!returning) history.pushState({ group: 'swing' }, '');
  showGroup('swing');
};
document.querySelector('.menu [data-back]').onclick = () => history.state?.group ? history.back() : showGroup(null);
for (const sign of document.querySelectorAll('.menu .mode[data-mode]')) sign.onclick`);
writeFileSync('index.html', page);
console.log('patched');
