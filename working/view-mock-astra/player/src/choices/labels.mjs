// The words a ballplayer would use for a name in the code: calfGirth or two_tone becomes "Calf girth", "Two tone".
export function words(name) {
  const text = name.replaceAll('_', ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
}
