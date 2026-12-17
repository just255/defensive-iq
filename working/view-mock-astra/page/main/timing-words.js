function timingPhrase(ms) {
  const when = ms < 0 ? "early" : "late";
  return Math.abs(ms) < ON_TIME_MS ? "on time" : Math.abs(ms) >= WAY_OFF_MS ? `way ${when}` : when;
}
