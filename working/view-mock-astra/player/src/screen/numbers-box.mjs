// The box for a player as text: one is pasted into it, or copied out of it by hand where the browser keeps the clipboard shut.
import { fromText } from '../index.mjs';

// `say(text)` shows a note, `use(player, unread)` gets the player he pasted and the entries that were not understood.
export function makeNumbersBox(dialog, boxes, { say, use }) {
  const part = name => dialog.querySelector('#numbers-' + name), text = part('text'), problem = part('problem');
  const box = boxes.add('numbers', dialog);
  function open(title, words) {
    part('title').textContent = title;
    text.value = words;
    problem.textContent = '';
    box.open();
  }
  part('close').onclick = box.leave;
  part('use').onclick = () => {
    const { player, unread } = fromText(text.value);
    if (!player) { problem.textContent = 'This is not a copied player: it needs a line such as "Preset: Athlete".'; return; }
    box.leave();
    use(player, unread);
  };
  return {
    paste: () => open('Paste a player', ''),
    // True when `words` are on the clipboard.
    async copy(words) {
      try {
        await navigator.clipboard.writeText(words);
      } catch (error) {   // refused, or no clipboard on this address: he copies it by hand
        console.warn('The clipboard did not take the player', error);
        open('Copy this player', words);
        text.select();
        return false;
      }
      say('Copied. Paste it in a message.');
      return true;
    },
  };
}
