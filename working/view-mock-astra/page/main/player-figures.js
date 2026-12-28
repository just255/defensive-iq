// What is seen of the player: the figure he is at the plate and the one he is on the bases, both dressed as his save says (player/src/save.mjs has its
// form). Who has no save gets the default look.
const PAINT_WIDTH = .5;   // how wide the canvases of his gear are, as a share of each map's full width

// The figure in runners[0], once he is dressed.
let onTheBases = null;
// What he wears now, as savedPlayers.now() gave it: { name, number, look, from }.
let dressed = null;

// Dresses him, again too: what he wore is freed once the new figures are on. Never during a pitch, because making a figure takes long. Where the look is
// `from`, as savedPlayers.now() gives it, stays on the page: a save that is blocked or bad can be seen there. The paint follows in turns of the browser's, one
// canvas each. Where he is seen at once the caller calls finishPaint() first, and the caller draws the picture.
function dressPlayer(player = savedPlayers.now()) {
  if (game.phase !== 'ready' && game.phase !== 'review') throw new Error(`The player is dressed between pitches, not during one (${game.phase})`);
  const { name, number, look, from } = player;
  const { body, pose, batLine, duration, drawn: old } = hitter;
  const canvases = { width: PAINT_WIDTH, makeCanvas: keptCanvas };
  const figure = makeSwingFigure({ look: atPlate(look), paint: canvases,
    driver: { body, pose, batLine, duration, clipText: $('cmu-swing').textContent, moments: { load: SWING_LOAD, contact: SWING_CONTACT } } });
  const running = makeRunnerFigure({ look: onBases(look), paint: canvases });
  hitter.wear(figure);
  dayBoard.dressed(name, number);
  old?.remove();
  runners[0].add(running.group);
  onTheBases?.remove();
  onTheBases = running;
  dressed = { name, number, look, from };
  document.body.dataset.playerFrom = from;
  // Making the figure left the skeleton at the clip's start.
  poseBatter(game.pitch?.clock ?? 0);
}

// Brings him up to the saved player after a change. Only another look dresses him again, which takes long; a name or number goes to the day's card alone.
function wearSaved() {
  const player = savedPlayers.now(), { name, number, look, from } = player;
  if (toText(look) !== toText(dressed.look)) return dressPlayer(player);
  if (name !== dressed.name || number !== dressed.number) dayBoard.dressed(name, number);
  dressed = { name, number, look, from };
  document.body.dataset.playerFrom = from;
}

function figureTextures(part) {
  const maps = new Set();
  part.traverse(({ material }) => {
    for (const { map } of [material ?? []].flat()) if (map) maps.add(map);
  });
  return maps;
}

// Paints now what still waits for its turn on both of them, and readies what is first seen in the middle of a play: the runner and the landing ring.
function finishPaint() {
  hitter.drawn.finishPaint();
  onTheBases.finishPaint();
  for (const part of [onTheBases.group, landingRing]) {
    renderer.compile(part, camera, scene);
    for (const map of figureTextures(part)) renderer.initTexture(map);
  }
}
