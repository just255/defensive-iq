// Ready-made looks, five for each kind of gear. Each one names what differs from the start of that kind's choices.
import { startOf } from './gear-choices.mjs';

const look = (label, choices) => ({ label, choices });
const LOOKS = {
  bat: [
    look('Natural maple', { batBarrel: 'maple', batHandle: 'tape', batGrip: 'black', batRing: 'gold', batLogo: 'bison', batLogoColor: 'black' }),
    look('Torched', { batBarrel: 'tempered', batHandle: 'wood', batRing: 'none', batLogo: 'mountain', batLogoColor: 'cream', batLogoOutline: 'black' }),
    look('Night game', { batBarrel: 'fade', batBase: 'wood', batSecond: 'navy', batHandle: 'wood', batRing: 'cream', batLogo: 'heron', batLogoColor: 'cream' }),
    look('Paint shop', { batBarrel: 'splatter', batBase: 'black', batSecond: 'cream', batThird: 'red', batHandle: 'plain', batKnob: 'black', batRing: 'none', batLogo: 'volta_9', batLogoColor: 'cream', batLogoOutline: 'black' }),
    look('Sunday best', { batBarrel: 'argyle', batBase: 'cream', batSecond: 'pine', batThird: 'red', batHandle: 'tape', batGrip: 'red', batKnob: 'red', batRing: 'white', batLogo: 'shield_bolt', batLogoColor: 'pine' }),
  ],
  shoes: [
    look('Home opener', {}),
    look('Hot corner', { shoePattern: 'toe_fade', shoeBase: 'black', shoeSecond: 'red', shoeMidsole: 'black', shoeSole: 'gray', shoeCollar: 'black', shoeLaces: 'black', shoeLogo: 'talvane', shoeLogoColor: 'cream' }),
    look('Deep woods', { shoePattern: 'camo', shoeBase: 'pine', shoeSecond: 'cream', shoeCollar: 'pine', shoeLaces: 'pine', shoeLogo: 'bison', shoeLogoColor: 'cream', shoeLogoOutline: 'pine' }),
    look('Blue chip', { shoePattern: 'speckled', shoeBase: 'royal', shoeSecond: 'white', shoeThird: 'gray', shoeSole: 'royal', shoeCollar: 'royal', shoeLaces: 'royal', shoeLogo: 'northpaw', shoeLogoColor: 'white' }),
    look('Cut stone', { shoePattern: 'shards', shoeBase: 'gray', shoeSecond: 'maroon', shoeThird: 'black', shoeMidsole: 'white', shoeSole: 'black', shoeCollar: 'maroon', shoeLaces: 'white', shoeLogo: 'hammer_spike', shoeLogoColor: 'white', shoeLogoOutline: 'black' }),
  ],
  batting: [
    look('Clean hands', { battingBack: 'two_tone', battingBase: 'white', battingSecond: 'navy', battingThird: 'white', battingPalm: 'navy', battingTrim: 'white', battingStrapColor: 'navy', battingLogo: 'comet' }),
    look('Gold piping', {}),
    look('Red arrow', { battingBack: 'chevrons', battingBase: 'red', battingSecond: 'cream', battingThird: 'maroon', battingPalm: 'cream', battingTrim: 'cream', battingStrapColor: 'red', battingLogo: 'heron', battingLogoColor: 'cream' }),
    look('Green hive', { battingBack: 'honeycomb', battingBase: 'pine', battingSecond: 'green', battingThird: 'green', battingPalm: 'cream', battingTrim: 'cream', battingStrapColor: 'pine', battingLogo: 'rattlesnake', battingLogoColor: 'cream' }),
    look('High country', { battingBack: 'topo', battingBase: 'navy', battingSecond: 'royal', battingThird: 'gray', battingPalm: 'gray', battingTrim: 'gray', battingStrapColor: 'navy', battingLogo: 'northpaw', battingLogoColor: 'white' }),
  ],
  fielding: [
    look('Classic tan', {}),
    look('Broken in', { gloveShell: 'saddle', glovePalm: 'saddle', gloveWeb: 'brown', gloveLaces: 'tan', glovePiping: 'brown', gloveLining: 'tan' }),
    look('Blackout', { gloveShell: 'black', glovePalm: 'black', gloveWeb: 'black', gloveLaces: 'tan', glovePiping: 'gold', gloveLining: 'tan' }),
    look('Old mahogany', { gloveShell: 'mahogany', glovePalm: 'brown', gloveWeb: 'mahogany', gloveLaces: 'cream', glovePiping: 'cream', gloveLining: 'saddle' }),
    look('Navy and cream', { gloveShell: 'navy', glovePalm: 'cream', gloveWeb: 'navy', gloveLaces: 'cream', glovePiping: 'red', gloveLining: 'cream' }),
  ],
};
// Each look whole, ready to be used as a choice.
export const GEAR_LOOKS = Object.fromEntries(Object.entries(LOOKS).map(([kind, looks]) => [kind, looks.map(({ label, choices }) => ({ label, choices: { ...startOf(kind), ...choices } }))]));
