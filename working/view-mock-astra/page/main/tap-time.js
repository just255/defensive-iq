function pointerTime(event) {
  const stamp = event.timeStamp;
  if (!Number.isFinite(stamp) || stamp <= 0) return performance.now();
  return stamp > 1e12 ? stamp - performance.timeOrigin : stamp;
}
