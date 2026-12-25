// Polished stone: long veins in the second color, thin and thinner, with soft clouds of the third between them.
import { around, noise } from '../noise.mjs';
import { mix, paintTones, smooth } from '../paint-tools.mjs';

export function marble(ctx, { width, height, inch, colors }) {
  const at = noise(51), radius = height / inch[1] / 2 / Math.PI;
  // A vein lies where a slow slope across the stone, bent by the noise, passes a whole number.
  const vein = (slope, thin) => { const off = Math.abs(slope - Math.round(slope)); return thin <= 0 ? 0 : 1 - smooth(0, thin, off); };
  const paint = [[0, colors.second], [.45, mix(colors.third, colors.second, .3)], [.62, mix(colors.base, colors.third, .7)], [1, colors.base]];
  paintTones(ctx, { height, from: 0, to: width }, paint, column => row => {
    const x = column / inch[0], [y, z] = around(row / height, radius);
    const bend = at(x * .22, y * .4, z * .4) * .62 + at(x * .7, y * 1.1, z * 1.1 + 20) * .2 + at(x * 2, y * 2.6, z * 2.6 + 40) * .04;
    const bold = vein(x * .24 + y * .4 + z * .12 + bend, .012 + .06 * smooth(-.3, .6, at(x * .5, y, z + 70)));
    const fine = vein(x * .42 - y * .5 + bend * 1.3 + z * .2, .03 * smooth(-.25, .3, at(x * .6, y, z + 110)));
    const cloud = 1 - .3 * smooth(-.1, .75, at(x * .16 + bend * .4, y * .5, z * .5 + 130));
    return cloud * (1 - Math.max(bold, fine * .55));
  });
}
