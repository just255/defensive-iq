// The box for his name and number. What is typed is held to what a save takes. Done hands it on; any other way out drops it.
import { NAME_LIMIT, charactersOf, cutName, digitsOf } from '../index.mjs';

// `who()` gives { name, number } as they stand, the number '' for none; `done(typed)` gets the two as they were typed.
export function makeNameBox(dialog, boxes, { who, done }) {
  const part = name => dialog.querySelector('#name-' + name), text = part('text'), number = part('number'), count = part('count');
  const counted = () => { count.textContent = `${charactersOf(text.value).length}/${NAME_LIMIT}`; };
  // The caret stays where it was.
  function hold(field, keep) {
    const kept = keep(field.value), at = field.selectionStart;
    if (kept === field.value) return;
    field.value = kept;
    field.setSelectionRange(at, at);
  }
  const box = boxes.add('name', dialog, () => {
    ({ name: text.value, number: number.value } = who());
    counted();
    text.focus();
    text.setSelectionRange(text.value.length, text.value.length);
  });
  function finish() {
    done({ name: text.value, number: number.value });
    box.leave();
  }
  for (const [field, keep] of [[text, cutName], [number, digitsOf]]) {
    const settle = () => { hold(field, keep); counted(); };
    // Not while a keyboard is composing: it would lose what it holds. compositionend comes when it lets go.
    field.addEventListener('input', event => { if (event.isComposing) counted(); else settle(); });
    field.addEventListener('compositionend', settle);
    field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.isComposing) finish(); });
  }
  part('done').onclick = finish;
  return box;
}
