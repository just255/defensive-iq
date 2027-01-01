// ---- What a screen reader hears of the plays from above ----
// The one writer of the screen's status line. The picture and the words on it are hidden from a screen reader.
const playTold = (() => {
  const status = $('play-told');
  let last = null;   // the entry told last

  return {
    // A finished at-bat, once however often this is called: who, what, and the score when runs came in.
    tell(entry) {
      if (entry === last) return;
      last = entry;
      status.textContent = `${GameWords.row(entry).name}: ${GameWords.playWords(entry)}${entry.runs ? `. ${GameWords.score(entry.after)}` : ''}`;
    },
    // His turn, with `line`, the runs since his last one.
    up(line) { status.textContent = `You’re up. ${line}`; }
  };
})();
