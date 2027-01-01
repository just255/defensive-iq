// ---- The front of a card: his photo with his number, position and name over it ----
// Shared by the day board, the players' cards, the derby's hitter and the Swing Away replay. `cards.css` draws it.
const CARD_KITS = { bat: '#6f2030', pit: '#175443' };
// Top of the cap and bottom of the chin, as fractions of the photo height for the derby crop.
const PHOTO_HEADS = {
  bell: [.1494, .5600], lindgren: [.1411, .5554], rivers: [.1190, .5655],
  castellano: [.1494, .5692], okafor: [.1273, .5692], vargas: [.1282, .5609],
  whitlock: [.1264, .5673], pruitt: [.1347, .5554], navarro: [.1476, .5600]
};
// A name from the save is plain text, including in a quoted button label.
const cardName = name => name.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
// Without a photo file, dayPortrait mounts its canvas. The logo and the row under the name are optional.
function cardFace({ photo, no, role, name, mark = false, key = '' }) {
  const [top, bottom] = PHOTO_HEADS[photo] ?? [0, 1];
  const style = photo ? `style="background-image:url(cards/${photo}.jpg);--head:${(top + bottom) / 2};--head-tall:${bottom - top}"` : '';
  return `<div class="shot" ${style}>${
    mark ? '<svg class="mark" viewBox="8 8 486 214" aria-hidden="true"><use href="#logo"/></svg>' : ''}<span class="no">${no}</span>
      <div class="name"><span class="role">${role}</span><h2 dir="auto">${cardName(name)}</h2>${key && `<div class="key">${key}</div>`}</div></div>`;
}
