// What a player wears in the game: at the plate and on the bases. A look is a player as choices/player.mjs has him; none is changed here,
// each function gives a new one.
import { startPlayer } from './choices/player.mjs';

const HELMET = 'helmet', NORMAL_BAT = 'bat_normal';

// Who plays when nobody was saved.
export const DEFAULT_LOOK = Object.freeze({ ...startPlayer(), hat: HELMET, bat: NORMAL_BAT, batting: 'on' });

// He bats in a helmet, with a bat, and never in what is worn in the field. Bare hands are a choice of his own, no bat is not.
export const atPlate = look => ({ ...look, hat: HELMET, catcher: 'off', glove: 'none', bat: look.bat === 'none' ? NORMAL_BAT : look.bat });
export const onBases = look => ({ ...atPlate(look), bat: 'none' });
