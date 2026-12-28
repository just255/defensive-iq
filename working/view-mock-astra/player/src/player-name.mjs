// The rules of a player's name and number, from what somebody typed. The page saves by them, and the screen where he is made types by them.
import { SAVED_NUMBER } from './save.mjs';

export const NAME_LIMIT = 12;   // the most characters of a name

// The characters of `text` as they are seen: an accented letter or an emoji is one, however it is written. A browser that cannot tell them counts
// code points, and says so.
export function charactersOf(text) {
  if (Intl.Segmenter) return [...new Intl.Segmenter().segment(text)].map(({ segment }) => segment);
  console.warn('This browser cannot tell the characters of a name apart: its code points are counted');
  return [...text];
}
// The first characters of `text`, as many as a name takes.
export const cutName = text => charactersOf(text).slice(0, NAME_LIMIT).join('');
// The name, or undefined when nothing is left of it: then the one before stays. Cut in front of a space it would end in one, so it is trimmed again.
export const nameOf = typed => cutName(typed.trim()).trim() || undefined;
// The digits in `typed`, one by one for as long as they are still a jersey number.
export function digitsOf(typed) {
  let digits = '';
  for (const digit of typed.replace(/\D/g, '')) {
    if (!SAVED_NUMBER.test(digits + digit)) break;
    digits += digit;
  }
  return digits;
}
// The number, or null for none.
export function numberOf(typed) {
  const digits = digitsOf(typed);
  return digits ? Number(digits) : null;
}
