// ---- The front of a card: his photo with his number, position and name over it ----
// Shared by the players' cards (player-cards.js) and the derby's hitter (derby/hitter-card.js). `cards.css` draws it.
const CARD_KITS = { bat: '#6f2030', pit: '#175443' };
// Where a hitter's head is on his photo, as shares of its height from the top: a photo shown in less than its height keeps the head in view.
const PHOTO_HEADS = { 'bat-load': [.24, .39], 'bat-finish': [.29, .41], 'bat-stance': [.27, .42], 'bat-portrait': [.245, .575] };
// `mark` puts the game's logo on it and `key` is a row of HTML under the name; both can be left out.
function cardFace({ photo, no, role, name, mark = false, key = '' }) {
  const [top, bottom] = PHOTO_HEADS[photo] ?? [0, 1];
  return `<div class="shot" style="background-image:url(cards/${photo}.jpg);--head:${(top + bottom) / 2};--head-tall:${bottom - top}">${
    mark ? '<svg class="mark" viewBox="8 8 486 204" aria-hidden="true"><use href="#logo"/></svg>' : ''}<span class="no">${no}</span>
      <div class="name"><span class="role">${role}</span><h2>${name}</h2>${key && `<div class="key">${key}</div>`}</div></div>`;
}
