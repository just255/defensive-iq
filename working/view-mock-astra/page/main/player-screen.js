// ---- My player: the player's screen over the menu ----
// The screen is a page of its own, in a frame that is made at the tap and gone after Done. Its window has playerScreen = { start(host), text(),
// leave(), showBox(box), notSaved(words) }, `text()` a text of toText(). player-host.js makes the host: what he changes is saved there and here.
// The screen is a step of the tab's history, { player: true }, and a box open in it one more, { box }: the phone's Back closes the box, then the
// screen. Only this file and menu.js write steps; the screen writes none.
const OPEN_LIMIT_MS = 20_000;   // an opening that takes longer has failed
const playerScreen = (() => {
  const button = $('my-player'), words = $('my-player-words');
  // The opening there is, { frame, screen, saver, tell, box, drop }, until it fails or he is done: open once it has a saver, loading until then.
  // What another one still answers is not heard.
  let current = null;
  // `stepping`: a step back of this file's own has not come yet. `waiting`: a tap on the plate waits for the step back that is under way.
  let stepping = false, waiting = false;
  const loading = () => !!current && !current.saver;

  // Once until its popstate has come.
  function back(steps = 1) {
    if (stepping) return;
    stepping = true;
    if (steps === 1) history.back();
    else history.go(-steps);
  }
  // The step of a box. A box that takes another's place takes its step too. With a step back under way there is none to stand on, and that
  // step's popstate closes the box.
  function step(box) {
    if (stepping) return;
    history[history.state?.box ? 'replaceState' : 'pushState']({ ...history.state, box }, '');
    current.box = box;
  }
  function refuse(box) {
    console.warn(`The player screen has no box "${box}" open: one step back`);
    back();
  }

  function close(opening) {
    current = null;
    opening.drop();   // ends the wait for the frame and for its time limit
    opening.saver?.stop();
    // What the screen cannot give back must not keep its frame on the page.
    try { opening.screen?.leave(); } catch (error) { console.error('The player screen was not left cleanly', error); }
    opening.frame.remove();
    words.textContent = '';
  }

  // The open screen is done: its look is written, he is dressed in it, and the frame goes.
  function finish() {
    const opening = current;
    let note = '';   // what the holder cannot know: that the last look never reached it
    try {
      try { opening.saver.write(); } catch (error) { note = NOT_SAVED; throw error; }
      savedPlayers.change({});   // what was refused before is tried once more
      wearSaved();
    } catch (error) {
      console.error('The player keeps what he wore', error);
    } finally {
      close(opening);
      words.textContent = note || savedPlayers.problem;
      coverMenu(false);
    }
  }

  // Loads the screen into the frame and starts it. A page that did not load has no playerScreen, or refuses to be asked for it.
  async function start(opening) {
    const { frame } = opening;
    await new Promise(loaded => {
      frame.onload = loaded;
      document.body.append(frame);
    });
    if (opening !== current) return;
    const screen = frame.contentWindow.playerScreen;
    if (!screen) throw new Error(`${frame.src} has no playerScreen`);
    opening.screen = screen;
    const heard = run => asked => { if (opening === current) run(asked); };
    const { host, tell } = playerHost(screen, { step: heard(step), back: heard(() => back()) });
    opening.tell = tell;
    await screen.start(host);
  }

  async function load() {
    const frame = document.createElement('iframe'), opening = { frame, screen: null, saver: null, tell: null, box: null, drop: null };
    Object.assign(frame, { id: 'my-player-screen', title: 'My player', src: `player/screen.html?v=${VERSION}` });
    current = opening;
    words.textContent = 'Opening your player';
    let limit;
    const over = new Promise((_, fail) => {
      opening.drop = fail;
      limit = setTimeout(() => fail(new Error(`No player screen after ${OPEN_LIMIT_MS} ms`)), OPEN_LIMIT_MS);
    });
    try {
      await Promise.race([start(opening), over]);
      if (opening !== current) return;
      opening.saver = saveWhileOpen(opening.screen.text, opening.tell);
      opening.tell();   // what was refused before the screen was there is said on it too
      words.textContent = '';
      coverMenu(true);
      frame.dataset.ready = '';
      frame.focus();
    } catch (error) {
      if (opening !== current) return;   // dropped: nobody waits for it
      console.error('The player screen did not open', error);
      close(opening);
      words.textContent = 'Could not open your player. Check the connection and tap again.';
      back();
    } finally {
      clearTimeout(limit);
    }
  }

  // The step back that is under way, the logo's or this file's, would take this tap's step with it. This listener is later than menu.js's.
  function openAfterStep() {
    waiting = true;
    addEventListener('popstate', () => {
      if (!waiting) return;   // cancel() dropped the tap
      waiting = false;
      // A game or another screen opened meanwhile: the tap is dropped.
      if (menu.open && !document.querySelector('dialog[open]')) open();
    }, { once: true });
  }
  function open() {
    if (current || waiting) return;
    if (returning || stepping) return openAfterStep();
    history.pushState({ ...history.state, player: true }, '');
    load();
  }
  // Drops a tap that waits and an opening that is under way, without words. An open screen stays.
  function cancel() {
    waiting = false;
    if (loading()) close(current);
  }

  // The tab went to the step `state`: true when that was the screen's business, and menu.js does no more.
  function onHistory(state) {
    const own = stepping;
    stepping = false;
    if (state?.player) {
      if (current?.saver) {
        if (!state.box) {
          current.box = null;
          current.screen.showBox(null);
        } else if (state.box !== current.box) refuse(state.box);
      } else if (state.box) refuse(state.box);   // no box stands before its screen: from a reload or Forward, one step back first
      else if (!current) {
        // Forward, or a reload: the step is there already.
        showGroup(state.group);
        load();
      }
      return true;
    }
    if (current?.saver) {
      finish();
      showGroup(state?.group);
      playerPlate.ask();
      button.focus();
      return true;
    }
    if (current) {
      cancel();
      showGroup(state?.group);
      return true;
    }
    // A step back of this file's own with nothing open, a failed opening's or the Back sign's, changes nothing. A game started meanwhile takes its step.
    if (own && !menu.open) keepGame();
    return own;
  }

  button.onclick = open;
  return { onHistory, open, cancel, back, get loading() { return loading(); }, get stepping() { return stepping; } };
})();
