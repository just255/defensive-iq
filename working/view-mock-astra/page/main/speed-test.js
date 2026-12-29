// ---- The speed test ----
// How fast this phone draws today's park and the three ready ones, each in four parts, all of them twice. It starts from the menu, by the
// address alone (?speed=1, open-page.js), and runs a loop of its own: nothing here goes through what saves a pitch, a game or the pick. Its screen lies
// over the page until he leaves it, and is a step of its own in the tab's history. The sums and the text are FrameTimes's.
// It waits while a city is being made (park-city.js), and its text says when a park was measured without its city, or while one was still being made.
const speedTest = (() => {
  const BEAT_S = 1, ROUNDS = ['First time', 'Second time'];
  // A city that is being made is waited for this long at most, s: a file of code that never answers has no end of its own.
  const MOST_CITY_S = 120;
  // What the text says of a park's city, by what `putOn` gives: after the name in the park's heading, and in a line of its head.
  const OF_CITY = {
    missing: { after: 'WITHOUT ITS CITY', line: name => `No city around ${name}: it did not come.` },
    making: { after: 'A CITY STILL BEING MADE', line: name => `A city was still being made at ${name}.` }
  };
  // The ball that is followed, the same on every phone and at every load: what is thrown and hit comes from this seed and pitch number alone.
  const BALL = { seed: 'ball-5', number: 36, arm: PRACTICE_ARM, pitcher: 'practice' };
  const HIDDEN = 'The test stopped. Run it again.', TOUCH = 'Touch the screen now and then so it stays on.';
  const screenOf = $('speed-test-screen'), [says, result, copy, leaveButton] = ['.says', 'pre', '[data-do=copy]', '[data-do=leave]'].map(part => screenOf.querySelector(part));
  const behind = [document.querySelector('.menu'), document.querySelector('main')];
  // `stopped`: he or the phone ended the run. `stepGone`: Back took this screen's step already. `leaving`: the step back is asked for and has
  // not come yet. `isHeld`: the phone ended the run, and those words wait for him. `mayGoDark`: it would not promise to keep its screen on.
  let running = false, stopped = false, stepGone = false, leaving = false, isHeld = false, mayGoDark = false, words = '', refuse = null;
  // A making used up its time in this run: that one is not waited for again.
  let isOverdue = false;

  // ---- What is drawn ----
  // `start(seconds)` gives what draws one picture, `s` seconds into the part and `dt` after the picture before. Each marks the steps that are its
  // own; render() marks the park and the lines over it.
  const PARTS = [
    { name: 'batting', view: 'A', seconds: 3, start: () => () => render() },
    // Once around in the part's time. The orbit draws each of its own moves.
    { name: 'look around', view: 'L', seconds: 4, start(seconds) {
      const ONE_A_MINUTE = 60;
      Object.assign(orbit, { autoRotate: true, autoRotateSpeed: ONE_A_MINUTE / seconds });
      return (s, dt) => { orbit.update(dt); };
    } },
    { name: 'ball hit', view: 'A', seconds: 4, start(seconds, { pitch, swing, play }) {
      delete play.now;
      Object.assign(game, { phase: 'play', pitch, swing, play });
      updateUI();
      beginFollow(play, swing.contact.state.velocity);
      return s => {
        const t = Math.min(play.t_contact + s, play.t_end), clip = RELEASE + t;
        delivery.pose(Math.min(clip, delivery.duration));
        frameSteps.mark('pitcher');
        poseBatter(clip);
        frameSteps.mark('batter');
        const now = showPlay(play, t);
        frameSteps.mark('play');
        tickFollow(now, t);
        frameSteps.mark('camera');
        render();
      };
    } },
    // The same view as the first part, so that what the crowd costs is what these two differ in.
    { name: 'crowd cheers', view: 'A', seconds: 3, needsCrowd: true, start(seconds) {
      const cheer = parkCrowd.cheerFor(seconds);
      return s => {
        cheer(s);
        frameSteps.mark('crowd');
        render();
      };
    } }
  ];
  const BALL_S = PARTS.find(({ name }) => name === 'ball hit').seconds;

  // The next frame's time, ms. Fails once the run is stopped, also when no frame comes any more.
  const frame = () => new Promise((accept, reject) => {
    refuse = () => reject(new Error('stopped'));
    if (stopped) refuse();
    else requestAnimationFrame(accept);
  });
  function stop() {
    stopped = true;
    refuse?.();
  }
  // The times of all frames for `seconds`, the first one its start, and the steps of each; `draw` gets every frame after the first.
  async function frames(seconds, draw) {
    const from = await frame(), times = [from], steps = [{}];
    while (times.at(-1) - from < 1000 * seconds) {
      const now = await frame();
      frameSteps.begin();
      // Also when the drawing throws: a mark that is still heard would go on into the game after the test.
      try { draw?.((now - from) / 1000, (now - times.at(-1)) / 1000); } finally { steps.push(frameSteps.end()); }
      times.push(now);
    }
    return { times, steps };
  }
  // The ball BALL names, hit by the slugger as he is before any slider, with Standard hitting and nothing known about him: no choice on this phone
  // may change it.
  function followedHit() {
    const { seed: from, number, arm } = BALL, { pinned } = order;
    backToThePlate();
    order.pinned = SLUGGER;
    seatBatter();
    try {
      delivery.pose(RELEASE);
      const pitch = throwPitch(makePitch(0, 0, number, [], 0, TL.Regulation.EMPTY_BASES, undefined, Staff.memory(), { arm, from }), delivery.inHand(RELEASE));
      const swing = swingAt(pitch, pitch.crossing, pitch.flightMs + pitch.bestMs - CONTACT_POSE_MS,
        { tap: TL.HitOval.aim_share(BATTER), slide: timingShare(BATTER.timing) }, { type: TL.Swing.NORMAL });
      if (swing.contact.kind !== 'in_play') throw new Error(`the ball that is followed was not hit into play (${swing.contact.kind})`);
      const play = simulatePlay(swing.contact, number, from), { ball } = play.sample(Derby.firstTouch(play)), inPlay = play.t_end - play.t_contact;
      if (inPlay < BALL_S) throw new Error(`the ball that is followed is in play for ${inPlay.toFixed(1)} s, less than its part`);
      return { pitch, swing, play, carry: Math.hypot(ball.x, ball.z) };
    } finally {
      order.pinned = pinned;
      seatBatter();
    }
  }
  async function putOn({ id, name }) {
    // No park changes while a ball is in play, and the part before may have left one there.
    backToThePlate();
    // Asked before `want`, which can begin a new making: that one is waited for.
    if (!parkCity.isMaking) isOverdue = false;
    parkScene.want(id);
    while ((parkScene.shown?.id ?? TODAY) !== id) {
      if (parkScene.failed) throw new Error(`${name} could not be loaded`);
      await frame();
    }
    // A park in a city paints one more light map a little after it is on (park-city.js): here, so that it is in no part's numbers.
    parkScene.on?.readyLand();
    // At every park: a making would be in the numbers of whatever park is on.
    const isWaitedFor = () => parkCity.isMaking && !isOverdue, until = performance.now() + 1000 * MOST_CITY_S;
    if (isWaitedFor()) tell('Waiting for the city around the park.');
    while (isWaitedFor()) {
      await frame();
      isOverdue = performance.now() >= until;
    }
    // What the text has to say of the city: a key of OF_CITY, or null.
    return parkCity.isMaking ? 'making' : parkCity.isMissing ? 'missing' : null;
  }
  function backToThePlate() {
    orbit.autoRotate = false;
    nextAtBat(true);
  }
  async function runPart({ name, view, start }, seconds, hit) {
    let triangles = 0, calls = 0;
    backToThePlate();
    selectCamera(view);
    const draw = start(seconds, hit), { times, steps } = await frames(seconds, (s, dt) => {
      draw(s, dt);
      const { render: drawn } = renderer.info;
      triangles = Math.max(triangles, drawn.triangles);
      calls = Math.max(calls, drawn.calls);
    });
    return { name, times, steps, triangles, calls };
  }
  // The whole test, as its text. `seconds`: every part this long, from the test page only.
  async function measureAll(seconds) {
    const ready = [TODAY, ...PARKS.map(({ id }) => id)], parks = parkChoice.list.filter(({ id }) => ready.includes(id));
    const all = ROUNDS.length * parks.reduce((sum, { id }) => sum + PARTS.filter(({ needsCrowd }) => id !== TODAY || !needsCrowd).length, 0);
    tell('Getting ready.');
    const beat = FrameTimes.beatOf((await frames(BEAT_S)).times), hit = followedHit(), rounds = [];
    let part = 0;
    const cityLines = new Set();
    isOverdue = false;
    for (const round of ROUNDS) {
      const done = [];
      for (const park of parks) {
        const city = OF_CITY[await putOn(park)];
        if (city) cityLines.add(city.line(park.name));
        const parts = [];
        for (const each of PARTS) {
          if (each.needsCrowd && !parkScene.on) {
            parts.push({ name: each.name, none: 'no crowd' });
            continue;
          }
          tell(`${park.name}: ${each.name}. Part ${++part} of ${all}.`);
          parts.push(await runPart(each, seconds ?? each.seconds, hit));
        }
        done.push({ name: city ? `${park.name}, ${city.after}` : park.name, parts });
      }
      rounds.push({ name: round, parks: done });
    }
    return FrameTimes.text({ beat, rounds, heads: [`The Count ${versionName(VERSION)}: speed test`,
      `Screen ${innerWidth} x ${innerHeight}, pixel ratio ${devicePixelRatio.toFixed(2)}`, `Park drawn at ${canvas.width} x ${canvas.height} pixels`,
      `Ball hit: ${Math.round(hit.carry)} m`, ` seed ${BALL.seed}, ${BALL.pitcher} pitcher, pitch ${BALL.number}`, ...(menuMotion.matches ? ['No cheer: reduced motion is on.'] : []),
      ...cityLines] });
  }

  // ---- Its screen ----
  const paint = () => { says.textContent = [words, ...(mayGoDark ? [TOUCH] : [])].filter(Boolean).join(' '); };
  function tell(text) {
    words = text;
    paint();
  }
  // While it runs only a strip at the foot, with Stop; `over`: what it came to, `text` or the words alone.
  function show(text = null) {
    screenOf.dataset.state = running ? 'running' : 'over';
    result.textContent = text ?? '';
    result.hidden = copy.hidden = text === null;
    copy.firstElementChild.textContent = 'Copy';
    leaveButton.firstElementChild.textContent = running ? 'Stop' : 'Done';
    setOpen(true);
    result.scrollTop = 0;
    (text === null ? leaveButton : copy).focus({ preventScroll: true });
  }
  function setOpen(open) {
    screenOf.hidden = !open;
    for (const part of behind) part.inert = open;
  }
  function leave() {
    if (stepGone) return setOpen(false);
    if (leaving) return;
    leaving = true;
    history.back();
  }
  // This file stands before menu.js on the page, so this listener is asked first: this step is no business of any other screen.
  addEventListener('popstate', event => {
    if (screenOf.hidden) return;
    event.stopImmediatePropagation();
    stepGone = true;
    if (running) stop();
    else setOpen(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (!running || !document.hidden) return;
    tell(HIDDEN);
    isHeld = true;
    stop();
  });
  leaveButton.onclick = () => running ? stop() : leave();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(result.textContent);
      tell('Copied.');
    } catch (error) {
      console.warn(`The result was not copied (${error.message})`);
      getSelection().selectAllChildren(result);
      tell('This phone did not copy it. The text is selected: hold it and choose Copy.');
    }
  };

  // Asks the phone to keep its screen on, and says so on the screen when it does not. Gives what lets go of it.
  function keepScreenOn() {
    let lock = null, isOver = false;
    async function ask() {
      try {
        lock = await navigator.wakeLock.request('screen');
        if (isOver) lock.release();
      } catch (error) {
        console.warn(`The phone may turn its screen off during the test (${error.message})`);
        mayGoDark = true;
        paint();
      }
    }
    ask();
    return () => {
      isOver = true;
      lock?.release();
    };
  }
  async function run({ seconds } = {}) {
    if (running || !menu.open) return;
    const was = { mode, view: preset };
    running = true;
    stopped = stepGone = leaving = mayGoDark = isHeld = false;
    if (!history.state?.speedTest) history.pushState({ ...history.state, speedTest: true }, '');
    show();
    const letGo = keepScreenOn();
    let text = null;
    try {
      setMode('live');
      showMenu(false);
      text = await measureAll(seconds);
      mayGoDark = false;
      tell('');
    } catch (error) {
      if (!stopped) {
        console.warn(`The speed test broke off (${error.stack})`);
        tell(`The test broke off: ${error.message}.`);
      }
    } finally {
      letGo();
      backToThePlate();
      parkScene.want(parkChoice.id);
      setMode(was.mode);
      selectCamera(was.view);
      // Last: it seats the batter by the mode.
      showMenu(true);
      running = false;
    }
    if (stopped && !isHeld) leave();
    else show(text);
  }
  return { run, followedHit, get running() { return running; } };
})();
