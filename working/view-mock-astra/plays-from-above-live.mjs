// The browser rows of the plays from above that play them on a player's screen (plays-from-above-spec.mjs runs them):
//   Trot a home homer with men on, to its end, pressed away before the fade and halfway through, and with a failed draw
//   C7   Skip play by a real tap at 0.5 s and in the last second: on to the next batter, the score right, and the clock runs on
//   C8   one play of each kind for each side at bat, at two sizes, every 100 ms: the ball and the men at stake, as the page draws them, are whole
//        and clear of the scorebug, and no runner at stake is under the run sign. The rule is play-stake.mjs's.
//   C14  how long every playView.draw takes, the first after a page load only told, the first of each later play named apart, and how long the park's picture takes to take
//   C20  the longest names at two sizes: every name whole and 10 px at least; the pairs on each other are counted and told, and do not fail
//   C33  the +N tag as the page writes it: none on a homer, where the sign says the runs; on a single with a run and on a walk that forces one in
//   C34  the labels the page draws: of the fielders only the man with the ball has one, beside it those of the men who run, none a position alone
// Every row is also run with the page changed under it, which it must refuse.
import { scriptedPlays } from './full-game-walk.mjs';
import { atStake, ballBox, covered, cutOf, figure, hadLately, KNOWN, lookedFrom, meets, whoIs } from './play-stake.mjs';
import { KINDS, LONG_NAME, longestFirst, timeline, walked, world } from './plays-from-above-plays.mjs';

const PHONE = [411, 741, 3.5], SMALL = [360, 640, 3.5];
const STEP = 100, FRAME = 20;   // ms between two moments looked at, and of a frame of the plays
const LEAST_PX = 10;
const RUNS_TAG = /^\+\d+$/;   // the tag of a play's runs
const LIMITS = [['middle', .5, 4], ['99 of 100', .99, 8], ['longest', 1, 20]];   // ms a draw takes at most: [name, share of all draws, ms]

// Page side: `entry` drawn at each of `times`, with what stands over the picture: { size, label: the scorebug, sign: the result, moments: [{ t, men: as drawn, `named` with his name under him, ball: where it is, or
// null when nobody is to look for it }] }. Boxes are { x, y, w, h } in the picture's CSS px.
function looked(entry, times) {
  const { playView, parkFromAbove, playCards, TL } = proof, play = PlayTimeline.make(entry, TL.PlayCount.COUNT_PARK);
  const picture = seen.sheet.getBoundingClientRect(), [width, height] = seen.size(), gone = play.events.find(({ what }) => what === 'gone');
  const boxOf = element => { const { left, top, width: w, height: h } = element.getBoundingClientRect(); return { x: left - picture.left, y: top - picture.top, w, h }; };
  const put = (id, html) => {
    const place = document.getElementById(id);
    place.innerHTML = html;
    place.getAnimations({ subtree: true }).forEach(each => each.finish());
    return place;
  };
  const label = boxOf(document.getElementById('play-board'));
  const sign = boxOf(put('play-sign', playCards.sign('play', entry, !!entry.runs)).querySelector('.result-sign'));
  put('play-sign', '');
  const moments = times.map(t => {
    const { bases, outs } = PlayMoment.boardAt(play, t), moment = { play, t, bases, outs, batting: entry.side, from: null };
    moment.told = PlayMoment.toldAt(play, t).told;
    const drawn = seen.draw(moment), at = PlayMoment.ballAt(play.ball, t);
    const lens = PlayPlaces.lensOf(playView.viewOf(moment), parkFromAbove.toImage);
    const under = man => drawn.labels.some(each => Math.abs(each.x + each.w / 2 - man.at.x) < .5 && Math.abs(each.y - man.at.y - man.size * PlayPlaces.LABEL.down) < .5);
    return { t, told: moment.told, men: drawn.men.map(man => ({ ...man, named: !man.runs && under(man) })), ball: !at || at.kind === 'carry' || gone && t >= gone.t ? null : lens.place(at.p, at.h) };
  });
  return { size: [width, height], label, sign, moments };
}

// Page side: `entry` drawn at each of `times`, and of it every label and every word written: [{ t, labels, texts }].
function labelled(entry, times) {
  const play = PlayTimeline.make(entry, proof.TL.PlayCount.COUNT_PARK);
  return { size: seen.size(), moments: times.map(t => {
    const { bases, outs } = PlayMoment.boardAt(play, t), { labels, texts } = seen.draw({ play, t, bases, outs, batting: entry.side, from: null });
    return { t, labels, texts };
  }) };
}

// Page side: lets the play on the screen run out, a frame of the browser's own between two of the plays', so each draw is a picture it shows.
async function playOut(frame) {
  const { play } = seen.last;
  while (seen.last.play === play && document.body.dataset.playStep === 'play') {
    await new Promise(done => requestAnimationFrame(done));
    window.clock.pass(frame);
  }
}

// Page side: the page changed under a row, and put back. `how`: which change.
function change(how) {
  const [owner, names] = { view: [Follow, ['cropAt']], off: [Follow, ['cropAt']], held: [proof.playClock, ['release']], slow: [Follow, ['cropAt']], names: [PlayLabels, ['inside']], tags: [PlayMoment, ['tagsAt']], positions: [proof.playFigure, ['man']] }[how];
  const own = names.map(name => owner[name]);
  window.changed = () => names.forEach((name, i) => { owner[name] = own[i]; });
  // Everything that much lower on the screen: 90 px, or for 'off' half of the picture's height.
  const lower = px => (...args) => { const view = own[0](...args); return { ...view, y: view.y - px(args) / view.k }; };
  if (how === 'view') Follow.cropAt = lower(() => 90);
  if (how === 'off') Follow.cropAt = lower(args => args[4] / 2);
  if (how === 'held') proof.playClock.release = () => {};
  if (how === 'slow') Follow.cropAt = (...args) => { for (const end = performance.now() + 10; performance.now() < end;); return own[0](...args); };
  if (how === 'names') PlayLabels.inside = () => ({ x: -30, y: 20, w: 60, h: 14 });
  // A homer's burst is not told of: nothing tells the tags it is one, and they write its +N as they did.
  if (how === 'tags') PlayMoment.tagsAt = (...args) => own[0](...args).filter(({ what }) => what !== 'gone');
  // A position under every fielder without the ball, as the picture had them before: written as the man is drawn.
  if (how === 'positions') proof.playFigure.man = (g, man) => {
    if (!man.runs && !man.ball) {
      const { x, y, w, h } = PlayLabels.under(man, 20);
      g.beginPath();
      g.roundRect(x, y, w, h, 3);
      g.fillText(man.who, x, y);
    }
    return own[0](g, man);
  };
}

// What `work` gives with the page changed as `how` says.
export const underChange = run => async (how, work) => {
  await run(change, how);
  try { return await work(); } finally { await run(() => window.changed()); }
};

export async function liveRows({ drive, row, go, changeSize, testPage, pageFile }) {
  const { run } = drive, page = world(pageFile), all = walked(page);
  const kinds = [...new Set(all.map(one => one.entry.play.kind))];
  if (kinds.length !== KINDS) throw Error(`${kinds.length} kinds of play on the way, not ${KINDS}: ${kinds.join(', ')}`);
  const ofKind = kind => all.filter(one => one.entry.play.kind === kind);
  const eachSide = kinds.flatMap(kind => [0, 1].map(side => ofKind(kind).find(one => one.entry.side === side)).filter(Boolean));
  const longest = kinds.map(kind => longestFirst(page, ofKind(kind))[0]);
  const lengthOf = one => timeline(page, one.entry).dur;
  const times = (one, from) => Array.from({ length: Math.ceil((lengthOf(one) - from) / STEP) }, (_, i) => from + i * STEP);
  const under = underChange(run);
  const caught = (what, found) => found ? `caught "${what}": ${found}` : `MISSED "${what}"`;
  // The kept game before the play `one`, at the start of its play.
  async function atPlay(one) {
    await drive.openOn({ day: one.day, game: one.before });
    await drive.toStep('play');
    const shown = await run(() => seen.last.play?.entry.words);
    if (shown !== one.entry.words) throw Error(`day ${one.day}: the play on the screen is "${shown}", not "${one.entry.words}"`);
  }
  // The page at `size`, the game going by.
  async function on([width, height, dpr]) {
    await drive.between(width, height, { dpr });
    await drive.toStep('play');
  }

  await row('Trot', 'a home run with men on counts once and leaves the field ready after the trot, either skip or a failed draw', async () => {
    const i = all.findIndex(({ entry, after }, n) => entry.side === page.GameRules.HOME && entry.play.homer && entry.runs > 1 &&
      !entry.after.over && all[n + 1]?.before.played === after.played && !all[n + 1].entry.play.homer);
    if (i < 0) throw Error('No home run with men on followed by another play');
    const { day, before, entry, after } = all[i], next = all[i + 1].entry;
    const faults = [];
    await changeSize(...PHONE);
    // Page side. Include every axis of the individual scales and the six people in the shared mesh.
    function sizes() {
      const { fielders, runners, delivery, parkPeople } = proof;
      return [...fielders, ...runners, delivery.body].flatMap(man => man.scale.toArray()).concat(parkPeople.spots.map(man => man.tall));
    }
    async function watch(how) {
      await drive.standOn(day, before);
      await run(() => proof.parkPeople.place());
      const original = await run(sizes);
      await drive.opened();
      await drive.toStep('play');
      const ready = await run(() => {
        window.clock.pass(600);
        return proof.parkScene.on && seen.last.play?.entry.play.homer && !document.body.hasAttribute('data-trot') && proof.parkPeople.spots.map(man => man.tall);
      });
      if (!ready || ready.length !== 6 || !ready.every((tall, j) => tall > original.at(j - 6))) throw Error('The crew was not ready before the fade');
      if (how === 'early') await drive.tap('#full-game [data-do=step]');
      else {
        const entered = await run(() => {
          if (!window.clock.until(() => document.body.hasAttribute('data-trot') && seen.sheet.style.opacity === '0')) return false;
          return { sign: document.querySelector('#play-sign title')?.textContent, board: document.getElementById('play-board').getBoundingClientRect().height };
        });
        if (!entered || !entered.sign?.startsWith(`${entry.runs}-run HR · `) || !entered.board) throw Error('No trot with the sign and board');
        if (how === 'middle') {
          await run(() => {
            const { trot, t } = seen.last.moment.step;
            window.clock.pass((trot.shown.from + trot.shown.to) / 2 - t);
          });
          await drive.tap('#plays-from-above');
        }
        if (how === 'failure') {
          const back = await run(() => {
            const { renderer, fullGame } = proof, draw = renderer.render, play = seen.last.play, rows = fullGame.state.log.length;
            renderer.render = () => { throw Error('forced trot failure'); };
            try { window.clock.pass(20); } finally { renderer.render = draw; }
            return !document.body.hasAttribute('data-trot') && !seen.sheet.style.opacity && seen.last.play === play &&
              fullGame.state.log.length === rows && (sessionStorage.getItem('faults') ?? '').includes('forced trot failure');
          });
          if (!back) faults.push('failed draw did not warn and return to the same play');
        }
        if (how !== 'middle') await run(n => window.clock.until(() => proof.fullGame.state.log.length > n), before.played);
      }
      const end = await run(() => {
        const { fullGame, parkPeople, crewPlaces, PLATE_DEPTH, TL } = proof, { game, log } = fullGame.state;
        const wanted = Object.values(crewPlaces.places(TL.PlayCount.situation(game.bases, game.outs)));
        const placed = parkPeople.body.visible && wanted.every(({ x, z }, j) => parkPeople.spots[j]?.x === x && parkPeople.spots[j].z === z + PLATE_DEPTH);
        return { placed, clear: !document.body.hasAttribute('data-trot') && !seen.sheet.style.opacity,
          step: document.body.dataset.playStep, entry: seen.last.play?.entry, log, runs: game.runs, save: localStorage.getItem(GameSave.KEY) };
      });
      if (!end.placed || !end.clear || JSON.stringify(await run(sizes)) !== JSON.stringify(original)) faults.push(`${how}: field not restored`);
      if (end.step !== 'play' || end.entry?.words !== next.words || end.log.length !== after.played || end.runs.join() !== entry.after.runs.join() ||
          !end.save || JSON.parse(end.save).game?.played !== after.played) faults.push(`${how}: wrong next play, log, runs or save`);
      return JSON.stringify(end);
    }
    const skipped = await watch('early');
    for (const how of ['whole', 'middle', 'failure']) if (await watch(how) !== skipped) faults.push(`${how} differs from Skip play`);
    return [!faults.length, faults.join('; ') || `day ${day}, ${entry.words}, then ${next.words} all four ways`];
  }, /The home run trot was not drawn: forced trot failure$/);

  await row('C7', 'Skip play by a real tap at 0.5 s and in the last second goes on to the next batter, with the score right and the clock running', async () => {
    // Two plays with a run, each with the next play of the same half right after it: no card comes between.
    const i = all.findIndex((one, n) => one.entry.runs && all[n + 1]?.day === one.day && all[n + 1].entry.before.inning === one.entry.before.inning && all[n + 1].entry.side === one.entry.side);
    if (i < 0) throw Error('no play with a run has another right after it');
    const one = all[i], next = all[i + 1], faults = [], figures = [];
    await changeSize(...PHONE);
    const skipped = async at => {
      await atPlay(one);
      await run(ms => window.clock.pass(ms), at);
      const before = await run(() => proof.fullGame.state.log.length);
      await drive.tap('#full-game [data-do=step]');
      const look = () => run(() => ({ rows: proof.fullGame.state.log.length, words: seen.last.play?.entry.words, t: seen.last.t,
        score: [...document.querySelectorAll('#game-score strong')].map(each => Number(each.textContent)) }));
      await run(() => window.clock.pass(300));
      const then = await look();
      await run(() => window.clock.pass(300));
      return { before, then, later: await look() };
    };
    const wrongs = ({ before, then, later }) => [
      then.rows !== before + 1 && `${then.rows - before} at-bats count`,
      then.words !== next.entry.words && `then "${then.words}", not "${next.entry.words}"`,
      then.score.join() !== one.entry.after.runs.join() && `the score ${then.score}, not ${one.entry.after.runs}`,
      !(later.t > then.t) && `the clock stands at ${then.t} ms`].filter(Boolean);
    for (const [name, at] of [['at 0.5 s', 500], ['in the last second', lengthOf(one) - 500]]) {
      const seenNow = await skipped(at);
      faults.push(...wrongs(seenNow).map(wrong => `${name}: ${wrong}`));
      figures.push(`${name}: "${seenNow.then.words}" at ${Math.round(seenNow.then.t)} ms, then ${Math.round(seenNow.later.t)} ms, score ${seenNow.then.score}`);
    }
    await atPlay(one);
    const found = await under('held', async () => {
      await run(ms => window.clock.pass(ms), 500);
      await drive.tap('#full-game [data-do=step]');
      const t = await run(() => { window.clock.pass(300); return seen.last.t; });
      return run(t => { window.clock.pass(300); return seen.last.t > t ? '' : `the clock stands at ${Math.round(seen.last.t)} ms`; }, t);
    });
    await run(() => proof.playClock.release('finger'));
    return [!faults.length && !!found, `"${one.entry.words}"; ${faults.join('; ') || figures.join('; ')}; ${caught('a finger never let go', found)}`];
  });

  await row('C8', 'from 0.4 s after the bat, with none hit from the release, the ball and the men at stake are whole and clear of the scorebug, and no runner at stake is under the run sign', async () => {
    // Each reason once a play: `kind | size | who | what`, as play-motion-check.mjs says it.
    const looks = async (plays, size) => {
      const reasons = [], notes = { moments: 0, seen: 0 };
      for (const one of plays) {
        const play = timeline(page, one.entry), { size: box, label, sign, moments } = await run(looked, one.entry, times(one, lookedFrom(play)));
        const shape = box.map(Math.round).join(' x '), own = new Map(), tell = (who, wrong, t) => {
          const reason = `${one.entry.play.kind} | ${shape} | ${who} | ${wrong}`;
          if (!own.has(reason)) own.set(reason, `${one.entry.words} at ${Math.round(t)} ms`);
        };
        for (const { t, men, ball, told } of moments) {
          const stake = atStake(page, play, t, { list: men });
          notes.moments++;
          for (const man of men) {
            if (!man.ball && !stake.includes(man.id)) continue;
            const where = figure(man, man.named);
            const underSign = man.ball && told || man.runs && play.sign !== null && t >= play.sign && !['walk', 'homer'].includes(one.entry.play.kind);
            const wrong = covered(where, box, label) || (underSign && meets(where, sign) ? 'is under the result sign' : null);
            if (wrong) tell(whoIs(man, one.entry), wrong, t);
            else notes.seen++;
          }
          const wrong = ball && (covered(ballBox(ball), box, label) || (told && meets(ballBox(ball), sign) ? 'is under the result sign' : null));
          if (wrong) tell('ball', wrong, t);
        }
        reasons.push(...own);
      }
      return { reasons, notes, size };
    };
    const faults = [], figures = [];
    for (const size of [PHONE, SMALL]) {
      await on(size);
      const { reasons, notes } = await looks(eachSide, size), count = new Map();
      for (const [reason] of reasons) count.set(reason, (count.get(reason) ?? 0) + 1);
      for (const [reason, n] of count) if (n > (KNOWN.get(reason) ?? 0)) faults.push(`${reason}, ${n} plays, first ${reasons.find(each => each[0] === reason)[1]}`);
      const known = [...count].filter(([reason, n]) => n <= (KNOWN.get(reason) ?? 0)).map(([reason, n]) => `${reason}: ${n}`);
      figures.push(`${size[0]}x${size[1]}: ${eachSide.length} plays, ${notes.moments} moments, ${notes.seen} men at stake seen${known.length ? `, KNOWN ${known.join(', ')}` : ''}`);
    }
    const found = await under('view', async () => (await looks(eachSide.slice(0, 4), SMALL)).reasons.length);
    return [!faults.length && found > 0, `${faults.length ? `${faults.length} wrong: ${faults.slice(0, 6).join('; ')}; ` : ''}${figures.join('; ')}; ${caught('a view 90 px low', found)}`];
  });

  await row('C14', `of all playView.draw but the first after a page load, those that begin a play too, ${LIMITS.map(([name, , ms]) => `the ${name} takes at most ${ms} ms`).join(', ')}`, async () => {
    const draws = [], takes = [], loads = [];   // `loads`: the first draw of a play after each page load, which has no limit
    await changeSize(...PHONE);
    for (const kind of kinds) {
      const one = longestFirst(page, ofKind(kind))[0];
      await atPlay(one);
      await run(playOut, FRAME);
      const [load, ...later] = await run(() => seen.times.filter(({ what }) => what));
      loads.push(load);
      draws.push(...later);
      takes.push(...await run(() => seen.takes));
    }
    const at = (list, share) => list.map(({ ms }) => ms).sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(share * list.length))];
    const over = list => LIMITS.filter(([, share, ms]) => !(at(list, share) <= ms)).map(([name, share, ms]) => `the ${name} ${at(list, share)?.toFixed(2)} ms, not ${ms}`);
    const most = list => list.reduce((worst, each) => each.ms > worst.ms ? each : worst, { ms: 0 });
    const told = (list, what) => { const { what: play, t } = most(list); return `${what}: ${list.length} draws, ${LIMITS.map(([name, share]) => `${name} ${at(list, share).toFixed(2)}`).join(', ')} ms (${play} at ${Math.round(t)} ms)`; };
    const firsts = draws.filter(each => each.first), rest = draws.filter(each => !each.first);
    await atPlay(longest[0]);
    const found = await under('slow', async () => {
      const from = await run(() => seen.times.length);
      await run(() => window.clock.pass(100));
      return over(await run(from => seen.times.slice(from), from)).join(', ');
    });
    const taken = `the park's picture: ${takes.length} taken, ${Math.min(...takes.map(each => each.ms)).toFixed(1)} to ${Math.max(...takes.map(each => each.ms)).toFixed(1)} ms, pieces ${[...new Set(takes.map(each => `${each.pieces} at ${each.size.join(' x ')}`))].join(', ')}`;
    return [firsts.length > 0 && rest.length > 0 && !over(draws).length && !!found, `${over(draws).map(wrong => `${wrong}; `).join('')}${told(loads, 'the first after a page load')}; ${told(firsts, 'the first of a play')}; ${told(rest, 'the rest')}; ${taken}; ${caught('a draw 10 ms longer', found)}`];
  });

  await row('C20', `the longest names at two sizes: each whole in the picture and ${LEAST_PX} px at least; names on each other are counted, not failed`, async () => {
    const looks = async plays => {
      const faults = new Map(), overlaps = new Map(), names = new Set(), cut = new Set();
      let moments = 0, past = 0;
      for (const one of plays) {
        const { size: [width, height], moments: list } = await run(labelled, one.entry, times(one, 0));
        const tell = (what, t, into = faults) => { const key = `${one.entry.words}: ${what}`; if (!into.has(key)) into.set(key, `${key} at ${Math.round(t)} ms`); };
        for (const { t, labels } of list) {
          const shown = labels.filter(each => each.text && each.alpha > .5);
          moments++;
          shown.forEach((each, i) => {
            names.add(each.text);
            if (each.text.endsWith('.')) cut.add(each.text);
            if (each.px < LEAST_PX) tell(`"${each.text}" at ${each.px} px`, t);
            const over = Math.max(-each.x, -each.y, each.x + each.w - width, each.y + each.h - height);
            past = Math.max(past, over);
            if (over > 0) tell(`"${each.text}" leaves the picture`, t);
            for (const other of shown.slice(i + 1)) if (meets(each, other)) tell(`"${each.text}" and "${other.text}" lie on each other`, t, overlaps);
          });
        }
      }
      return { faults: [...faults.values()], overlaps: [...overlaps.values()], names, cut: [...cut], moments, past };
    };
    const faults = [], figures = [];
    await changeSize(...PHONE);
    await go(testPage);
    await drive.name(LONG_NAME);
    try {
      for (const size of [PHONE, SMALL]) {
        await on(size);
        const seenNow = await looks(longest);
        faults.push(...seenNow.faults.map(fault => `${size[0]}x${size[1]} ${fault}`));
        if (!seenNow.cut.length) faults.push(`${size[0]}x${size[1]}: his long name is never cut with a period`);
        figures.push(`${size[0]}x${size[1]}: ${longest.length} plays, ${seenNow.moments} moments, ${seenNow.names.size} names, past an edge by ${seenNow.past.toFixed(1)} px at most, cut ${seenNow.cut.join(' ') || 'none'}, ${seenNow.overlaps.length} pairs of names on each other (backlog)${seenNow.overlaps.length ? `, first ${seenNow.overlaps[0]}` : ''}`);
      }
      // All at one place past the left edge: the row must refuse it, and the count of pairs must see it.
      const moved = await under('names', () => looks(longest.slice(0, 3))), out = moved.faults.filter(fault => fault.includes('leaves the picture')).length;
      const found = out && moved.overlaps.length ? `${out} leave the picture, ${moved.overlaps.length} pairs counted` : '';
      return [!faults.length && !!found, `${faults.length ? `${faults.length} wrong: ${faults.slice(0, 6).join('; ')}; ` : ''}${figures.join('; ')}; ${caught('every name at one place past the left edge', found)}`];
    } finally { await drive.name(null); }
  });

  await row('C33', 'no +N tag on a homer, where the sign says its runs; on a single with a run and on a walk that forces one in the tag stands from the run to the end', async () => {
    const scripted = scriptedPlays(page, page.GameDays.DAYS.map(({ day }) => day)).all;
    const plays = ['homer', 'single', 'walk'].map(kind => scripted.find(entry => entry.play.kind === kind && entry.runs));
    if (plays.includes(undefined)) throw Error('a homer, a single and a walk with a run are not all scripted');
    await on(PHONE);
    const looks = async () => {
      const faults = [], figures = [];
      for (const entry of plays) {
        const want = entry.play.kind === 'homer' ? '' : `+${entry.runs}`, from = timeline(page, entry).events.find(({ what }) => what === 'run').t;
        const { moments } = await run(labelled, entry, times({ entry }, from)), written = moments.map(({ texts }) => texts.filter(text => RUNS_TAG.test(text)).join(' '));
        const off = written.filter(tag => want ? !tag : tag).length;
        if (!written.length || off || written.at(-1) !== want) faults.push(`"${entry.words}": ${off} of ${written.length} moments wrong, at the end "${written.at(-1)}", not "${want}"`);
        figures.push(`${entry.play.kind} "${entry.words}": ${written.length} moments, at the end "${written.at(-1)}"`);
      }
      return { faults, figures };
    };
    const { faults, figures } = await looks(), found = await under('tags', async () => (await looks()).faults.join(', '));
    return [!faults.length && !!found, `${faults.length ? `${faults.join('; ')}; ` : ''}${figures.join('; ')}; ${caught('the tags as they were', found)}`];
  });

  await row('C34', 'of the fielders only the man with the ball, or who had it less than 0.5 s ago, has a label; every other label is of a man who runs; none is a position alone', async () => {
    const looks = async plays => {
      const faults = new Map(), seenOf = { moments: 0, fielder: 0, runner: 0 };
      for (const one of plays) {
        const { entry } = one, play = timeline(page, entry), { moments } = await run(labelled, entry, times(one, 0));
        const running = play.runners.map(({ slot }) => `${page.GameDays.TEAMS[entry.side].men[slot].pos} ${page.PlayNames.batter(entry.side, slot)}`);
        // A label is the whole text, or the whole text cut.
        const reads = (text, whole) => text === whole || cutOf(text, whole);
        for (const { t, labels } of moments) {
          const tell = what => { const key = `${entry.words}: ${what}`; if (!faults.has(key)) faults.set(key, `${key} at ${Math.round(t)} ms`); };
          let fielders = 0;
          seenOf.moments++;
          for (const { text } of labels) {
            if (running.some(whole => reads(text, whole))) { seenOf.runner++; continue; }
            const [position, ...name] = text.split(' ');
            if (!name.length) tell(`"${text}" is a position alone`);
            else if (!(position in play.fielders) || !hadLately(play, t, position)) tell(`"${text}" is nobody's`);
            else fielders++;
          }
          if (fielders > 1) tell(`${fielders} fielders have a label`);
          seenOf.fielder += fielders;
        }
      }
      return { faults: [...faults.values()], seenOf };
    };
    await on(PHONE);
    const { faults, seenOf } = await looks(eachSide), found = await under('positions', async () => (await looks(eachSide.slice(0, 2))).faults[0]);
    return [!faults.length && seenOf.fielder > 0 && seenOf.runner > 0 && !!found, `${faults.length ? `${faults.length} wrong: ${faults.slice(0, 6).join('; ')}; ` : ''}${eachSide.length} plays, ${seenOf.moments} moments, ${seenOf.fielder} labels of a man with the ball, ${seenOf.runner} of men who run; ${caught('a position under every other fielder', found)}`];
  });
}
