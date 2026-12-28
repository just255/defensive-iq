// Small pictures of a design for the buttons that choose it: the part of a paint map where it shows, painted small by the same paint()
// and the way up that it is worn.
import { MAPS, paint } from '../index.mjs';
import { makeCanvas } from './el.mjs';

// What a picture shows of a map: its middle [u, v], its width as a share of the map's, its shape (width by height), and `fixed`, the
// choices that are the same in every picture.
const FLAT = 2.3, NO_LOGO = { batLogo: 'none', shoeLogo: 'none', battingLogo: 'none' };
const BARREL = { map: 'bat', middle: [.76, .5], share: .46, shape: FLAT }, SHOE = { map: 'shoe', middle: [.5, .52], share: 1, shape: FLAT };
const BACK = { map: 'batting_back', middle: [.5, .4], share: 1, shape: 1.15 }, STRAP = { map: 'batting_strap', middle: [.5, .5], share: .56, shape: FLAT };
const PARTS = {
  batBarrel: { ...BARREL, fixed: NO_LOGO }, batHandle: { map: 'bat', middle: [.23, .5], share: .38, shape: FLAT }, batLogo: { map: 'bat', middle: [.851, .5], share: .15, shape: FLAT },
  shoePattern: { ...SHOE, fixed: NO_LOGO }, shoeLogo: { map: 'shoe', middle: [.42, .47], share: .33, shape: FLAT },
  battingBack: { ...BACK, fixed: NO_LOGO }, battingStrap: { ...STRAP, fixed: NO_LOGO }, battingLogo: { ...STRAP, share: .28, fixed: { battingLogoPlace: 'strap' } },
};
const LOOKS = { bat: BARREL, shoes: SHOE, batting: BACK };
const ACROSS = 208, WIDEST = 1024;   // pixels of a picture, and at most of the map it is cut from
const woods = new Map();

// The view of one part's designs, by its key, or of a kind's whole ready-made looks. Nothing for one that is plain color.
export const viewOfPart = key => PARTS[key];
export const viewOfLooks = kind => LOOKS[kind];

export const emptyPicture = ({ shape }) => makeCanvas(ACROSS, Math.round(ACROSS / shape));
export function paintSmall(picture, { map, middle: [u, v], share, shape, fixed }, choice) {
  const whole = paint(map, fixed ? Object.assign(Object.create(choice), fixed) : choice, makeCanvas, { width: Math.min(WIDEST, Math.round(ACROSS / share)), woods });
  const wide = share * whole.width, tall = wide / shape;
  const pen = picture.getContext('2d');
  if (MAPS[map].upsideDown) pen.setTransform(-1, 0, 0, -1, picture.width, picture.height);
  pen.drawImage(whole, u * whole.width - wide / 2, (1 - v) * whole.height - tall / 2, wide, tall, 0, 0, picture.width, picture.height);
}
