// ---- A play seen from above ----
// Puts one moment of a play on the park from above: bags, the ball's ways, shadows, the small men, the labels, the ball and the tags, each drawn by
// playMarks and playFigure. It decides nothing: the play is a PlayTimeline's, and who is where, which part of the park is in view and who is named
// come from the blocks. The same moment always gives the same picture.
//
// A moment: { play: a timeline, or null between two plays; t: ms from its start, or from the step's; bases, outs: the board's now; batting: the
//   side at bat; batter: whose turn it is, his slot or EMPTY, with no play on; him: the player himself bats; from: the view (viewOf) the step
//   before ended on, or null; fresh: 0 to 1, how far a new side has come on, 1 when left out; still: one picture that stands for the whole play,
//   the men as at its last out, run or call, the ball's ways in full; batterCard, pitcherCard: the corners already name those men;
//   shift: [x, y], how far off its place the whole picture is painted, CSS px, or null;
//   step: the step it belongs to, which is warned of once when it cannot be drawn }.
// For a chart instead of a play, { chart(g, lens), step } draws on the empty park with the very same projection.
const playView = (() => {
  const screen = $('plays-from-above'), sheet = screen.querySelector('canvas'), g = sheet.getContext('2d');
  const DENSEST = 3;   // device px to a CSS px, at most
  const PREPARE_MS = 2.5;   // how long a frame of a play goes on with the drawings of the moments after it
  let width = 0, height = 0, dense = 1, last = null;
  let measureRoom, room;
  let roster = null;   // the names supplied by a mode with its own lineup
  let idle = null;   // the scene with no play that was made last, { key, play }
  let warned = null;   // the step whose picture was last warned of
  let isBehind = false;   // the city came during the play that is on: the park is taken again before the next moment that is not of it

  const box = () => ({ toImage: parkFromAbove.toImage, width, height, room });
  const labelsOf = (play) => PlayLabels.of(play, { ...box(), measure: playMarks.measure(g), names: roster ?? { day: fullGame.day, own: dayBoard.ownName } });

  // Makes what a play is drawn from, for the box as it is now. Throws on a play that cannot be drawn.
  function ready(play) {
    Acts.of(play);
    if (!width) return;
    Follow.cropAt(play, 0, parkFromAbove.toImage, width, height, room);
    labelsOf(play);
  }

  // The play of the moment, or with none the one in which nobody moves.
  function playOf({ play, bases, outs, batting, batter }) {
    if (play) return play;
    const key = JSON.stringify([fullGame.day, bases, outs, batting, batter]);
    if (idle?.key !== key) idle = { key, play: PlayTimeline.standing({ bases, outs, half: batting, batter }, COUNT_PARK) };
    return idle.play;
  }
  // When in it the men are.
  const timeOf = ({ play, t, still }) => !play ? 0 : still ? play.events.findLast(({ what }) => ['out', 'run', 'call'].includes(what)).t : t;

  function cropOf(moment) {
    const play = playOf(moment), how = [parkFromAbove.toImage, width, height, room];
    const to = moment.still && moment.play ? Follow.stillAt(play, timeOf(moment), ...how) : Follow.cropAt(play, timeOf(moment), ...how);
    const from = moment.from?.width === width && moment.from.height === height ? moment.from : null;
    return { ...Follow.glide(from, to, moment.t), width, height };
  }

  function complain({ step }, error) {
    if (warned === step) return;
    warned = step;
    console.warn(`The play from above is not drawn: ${error.message}`);
  }

  // The view of `moment` and the size of box it is for, which a later step glides from; null when there is none.
  function viewOf(moment = last) {
    if (!moment || !width) return null;
    try {
      return cropOf(moment);
    } catch (error) {
      complain(moment, error);
      return null;
    }
  }

  // A man is seen whole: he is gone before the picture's edge would cut him.
  function whole({ at: { x, y }, size, runs }) {
    const { LABEL } = PlayPlaces, FADES = 7, side = size / 2 + 2, under = runs ? side : size * LABEL.down + LABEL.high + 2;
    return clamp(Math.min(x - side, width - x - side, y - size * 1.1, height - y - under) / FADES);
  }

  function compose(moment) {
    const { bases, batting, fresh = 1, him = false, still = false, chart } = moment;
    const crop = chart ? Follow.limits(parkFromAbove.toImage, width, height) : cropOf(moment), lens = PlayPlaces.lensOf(crop, parkFromAbove.toImage, room?.man);
    parkFromAbove.paintOn(g, crop, width, height);
    if (chart) {
      playMarks.bags(g, lens, TL.Regulation.EMPTY_BASES);
      return chart(g, lens);
    }
    const play = playOf(moment), t = timeOf(moment);
    const told = Tell.men({ play, t, batting });
    PlayPlaces.put(told, lens);
    if (!still) playFigure.pose(play, told, box());   // the one picture of a still is exact
    const batter = playFigure.letGo(play, t, told.list);   // the batter whose bat lies on the grass
    for (const man of told.list) man.alpha = (still && man.runs ? 1 : man.alpha) * fresh * whole(man);
    const men = [...told.list].sort((a, b) => a.at.y - b.at.y), all = playMarks.flights(told, lens), air = playMarks.air(told, all, lens);
    const you = him && !moment.play ? men.find((man) => man.runs && !man.from) : null;
    const gone = PlayMoment.tagsAt(play, t).find(({ what }) => what === 'gone');

    playMarks.bags(g, lens, bases);
    if (!still) for (const man of men) if (man.runs) playMarks.tail(g, man, lens);
    playMarks.ways(g, all, t, play.dur, still);
    if (air) playMarks.shadow(g, air);
    playFigure.under(g, men);
    if (batter) {
      const left = PlayHands.bats(play.entry.side, batter.slot), box = PlayPlaces.boxMiddle(left);
      playFigure.dropped(g, lens.place(box), lens.size(box), t - batter.breaks, left);
    }
    for (const man of men) {
      playMarks.rings(g, man);
      playFigure.man(g, man);
    }
    for (const man of men) if (man.ball) playMarks.held(g, man);
    // Over all the men and what they hold, so that none covers a name. The ball in the air and the signs stay over the names.
    const names = labelsOf(play);
    const { batterCard, pitcherCard } = moment;
    const labeled = men.filter(man => {
      if (man.runs && !man.from && (batterCard || moment.told)) return false;
      return !(pitcherCard && man.who === 'P');
    });
    playMarks.labels(g, labeled, names, t, you, width, height);
    if (!gone && air) playMarks.ball(g, air, t);
    if (gone && !still) {
      const at = PlayMoment.ballAt(play.ball, gone.t);
      playMarks.burst(g, lens.place(at.p, at.h), t - gone.t);
    }
    playMarks.tags(g, { told, lens, play, t, batting, still, names, result: moment.told }, width, height);
    if (you) playMarks.you(g, you, width, height);

    if (moment.play && !still) playFigure.prepare(play, box(), t, PREPARE_MS);
  }

  // Sizes the canvas for the box, which also makes it as new.
  function dress() {
    sheet.width = Math.round(width * dense);
    sheet.height = Math.round(height * dense);
    g.setTransform(dense, 0, 0, dense, 0, 0);
  }

  // Off its place, and just so much larger that no edge of it comes into view.
  function shiftBy([x, y]) {
    const larger = 1 + 2 * Math.max(Math.abs(x) / width, Math.abs(y) / height);
    g.translate(width / 2 + x, height / 2 + y);
    g.scale(larger, larger);
    g.translate(-width / 2, -height / 2);
  }

  // A moment that cannot be drawn never stops the game: the park alone is painted.
  // The scale is set each time: a phone that took the canvas's memory in the background gives it back without one.
  function paint(moment) {
    try {
      g.setTransform(dense, 0, 0, dense, 0, 0);
      if (moment.shift) shiftBy(moment.shift);
      compose(moment);
    } catch (error) {
      if (moment.shift) throw error;
      complain(moment, error);
      // Nothing half drawn stays, nor a setting of the canvas.
      dress();
      try {
        parkFromAbove.paintOn(g, Follow.limits(parkFromAbove.toImage, width, height), width, height);
      } catch (second) {
        console.warn(`Nor is the park: ${second.message}`);
      }
    }
  }

  // Draws `moment`, which stays on the screen, at whatever size, until the next one.
  function draw(moment) {
    const isOver = moment.play !== last?.play;
    last = moment;
    if (isBehind && isOver) retake();
    else if (width) paint(moment);
  }

  // Takes the park that is in the scene now, and draws the last moment on it again. Nothing while the view is closed.
  function retake() {
    if (screen.hidden || !width) return;
    isBehind = false;
    playFigure.fit(dense);   // the drawings are gone with the graphics memory, too
    try {
      parkFromAbove.take(width, height, room);
    } catch (error) {
      console.warn(`The park from above was not taken: ${error.message}`);
    }
    if (last) paint(last);
  }

  // The picture has the city from now on, but no play stands still for that.
  function onCity() {
    if (last?.play) isBehind = true;
    else retake();
  }

  // Fits the drawing to its box. A box that is hidden has no size; the observer tells when it has one again.
  function fit() {
    ({ width, height } = sheet.getBoundingClientRect());
    dense = Math.min(DENSEST, devicePixelRatio);
    dress();
    if (width) room = measureRoom?.(height);
    retake();
  }

  // Made when the view first opens, after the page's own observer of the field, so on a turn the field's canvas has its new size before this takes the
  // park on it. It calls at once when it starts to watch: open() has fitted by then.
  let watch = null;
  function onBox() {
    const now = sheet.getBoundingClientRect();
    if (now.width !== width || now.height !== height) fit();
  }

  function open(names = null, measure = null) {
    measureRoom = measure;
    roster = names;
    screen.hidden = false;
    fit();
    watch ??= new ResizeObserver(onBox);
    watch.observe(sheet);
  }

  function close() {
    watch?.disconnect();
    screen.hidden = true;
    last = idle = warned = roster = measureRoom = room = null;
    isBehind = false;
    playFigure.fit(dense);
    parkFromAbove.drop();
  }

  canvas.addEventListener('webglcontextrestored', retake);
  sheet.addEventListener('contextrestored', retake);
  parkScene.onChange(retake);
  parkCity.onArrival(onCity);

  return { open, close, retake, draw, ready, viewOf };
})();
