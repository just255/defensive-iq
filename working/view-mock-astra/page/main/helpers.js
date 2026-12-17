function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function seededRandom(key) {
  let state = 2166136261;
  for (const character of key) {
    state = Math.imul(state ^ character.charCodeAt(0), 16777619);
  }
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
