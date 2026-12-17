// The scale `name` in the address `query`, kept exactly; `start` when it is missing, and, with a warning, when it is not
// a number in SCALE_RANGE.
function scaleFrom(query, name, start) {
  const text = query.get(name);
  if (text === null) return start;
  const value = Number(text);
  if (value >= SCALE_RANGE.min && value <= SCALE_RANGE.max) return value;
  console.warn(`?${name}=${text} is not a number from ${SCALE_RANGE.min} to ${SCALE_RANGE.max}; using ${start}`);
  return start;
}
// The two scales the next swing is judged at (swingAt).
const tested = { tap: query.has('tap') ? scaleFrom(query,'tap',null) : null, slide: query.has('slide') ? scaleFrom(query,'slide',null) : null };
const swingScales = { get tap() { return tested.tap ?? TL.HitOval.aim_share(BATTER); }, get slide() { return tested.slide ?? timingShare(BATTER.timing); } };
// A refresh starts from the ratings (bb-1575): a scale given in the address counts for this load only.
{
  const address=new URL(location.href);
  for(const name of Object.keys(tested)) address.searchParams.delete(name);
  if(address.href!==location.href) history.replaceState(history.state,'',address);
}
