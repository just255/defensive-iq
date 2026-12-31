// The one holder of the saved player: what he is now, and every change of him, which it saves. What the device refuses stays here until the page is closed.
const OLD_KEY = 'count-players-old';   // the last save that could not be used, as it was
const NOT_SAVED = 'This browser will not save your player.';

// A first change makes him a player even when the browser refuses to write it.
function hasPlayer({ from }) {
  return from === 'save' || from === 'memory';
}

// player- and 8 hex digits, not one of `ids`.
function newPlayerId(ids) {
  let id;
  do id = `player-${crypto.getRandomValues(new Uint32Array(1))[0].toString(16).padStart(8, '0')}`; while (ids.includes(id));
  return id;
}

// `storage` gives the browser's storage. A browser that blocks it throws as soon as it is named, so it is asked for at each use. deviceStore is not used
// here: it takes a text it cannot keep and says nothing.
function openPlayers(storage, warn) {
  // The fields that were changed and not written yet, or null; and the words for the player while that is so.
  let waiting = null, problem = '';
  const saved = () => { const store = storage(); return store.getItem(SAVE_KEY); };

  // The save with what waits in it. Where the storage cannot be read he is made of the changes alone.
  function withWaiting() {
    let text = null;
    try { text = saved(); } catch { /* change() has said it, and `problem` stands */ }
    return changedSave(text, waiting, newPlayerId).text;
  }

  return {
    get problem() { return problem; },
    // The player as readSave() gives him, his number without a zero in front. `from` is 'memory' when a part of him could not be saved.
    now() {
      const player = readSave({ getItem: waiting ? withWaiting : saved }, warn);
      return { ...player, number: player.number && String(Number(player.number)), ...(waiting && { from: 'memory' }) };
    },
    // Changes any of { name, number, look }, as changedSave() takes them, together with what still waits; {} only tries that again.
    change(change) {
      const all = mergedChange(waiting, change);
      if (!Object.keys(all).length) return;
      changedSave(null, all, newPlayerId);   // a change that is wrong in itself throws here, and is not taken for a refusal
      try {
        const text = saved(), made = changedSave(text, all, newPlayerId), store = storage();
        // The old text first: when it is refused, it is not written over.
        if (made.old !== null) store.setItem(OLD_KEY, made.old);
        if (made.text !== text) store.setItem(SAVE_KEY, made.text);
        waiting = null;
        problem = '';
      } catch (error) {
        waiting = all;
        problem = NOT_SAVED;
        warn(`The player is not saved, and kept until the page is closed (${error.message})`);
      }
    },
  };
}
const savedPlayers = openPlayers(() => localStorage, words => console.warn(words));
