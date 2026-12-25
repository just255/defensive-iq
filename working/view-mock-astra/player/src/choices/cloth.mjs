// The colors cloth comes in, each shade written down once: the uniform and the gear both take theirs from here.
export const option = (value, label, color) => ({ value, label, color });

const CLOTH = { cream: ['Cream', 0xfff2d5], white: ['White', 0xfffbeb], gray: ['Gray', 0xaab2b8], navy: ['Navy', 0x1d3557], green: ['Green', 0x25867c],
  pine: ['Dark green', 0x0c4547], royal: ['Royal blue', 0x2b5fb3], maroon: ['Maroon', 0x772c36], red: ['Red', 0xb3413c], gold: ['Gold', 0xf1b75b], black: ['Black', 0x20262b] };

// The options for a list of names, 'white navy red'.
export const swatches = names => names.split(' ').map(name => {
  if (!CLOTH[name]) throw new Error('There is no color called ' + name);
  return option(name, ...CLOTH[name]);
});
