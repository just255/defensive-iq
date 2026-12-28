// Page elements: any one with its properties and what is inside it, an empty canvas, and stripes of colors.
import { css } from '../index.mjs';

export function el(tag, properties = {}, ...inside) {
  const { data = {}, ...own } = properties, made = Object.assign(document.createElement(tag), own);
  Object.assign(made.dataset, data);
  made.append(...inside);
  return made;
}
// Kept in the document's own memory, not the graphics card's: the first call for a context settles that.
export function makeCanvas(width, height) {
  const made = el('canvas', { width, height });
  made.getContext('2d', { willReadFrequently: true });
  return made;
}
export const stripes = colors => el('span', { className: 'stripes' }, ...colors.map(color => { const stripe = el('i'); stripe.style.background = css(color); return stripe; }));
