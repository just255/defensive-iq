// The line over the picture that says what was done, with a button to take it back. It goes by itself.
const SHOWN_FOR = 6000;   // milliseconds

export function makeNote(box, words, undo) {
  let timer;
  const hide = () => { clearTimeout(timer); box.hidden = true; };
  return {
    hide,
    // `back` is what Undo does; without it there is no Undo.
    show(text, back) {
      words.textContent = text;
      undo.hidden = !back;
      undo.onclick = () => { back(); hide(); };
      box.hidden = false;
      clearTimeout(timer);
      timer = setTimeout(hide, SHOWN_FOR);
    },
  };
}
