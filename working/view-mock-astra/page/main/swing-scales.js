// The scale `name` in the address `query`, kept exactly; `start` when it is missing, and, with a warning, when it is not
// a number in the given range.
function scaleFrom(query, name, start, { min, max } = SCALE_RANGE) {
  const text = query.get(name);
  if (text === null) return start;
  const value = Number(text);
  if (value >= min && value <= max) return value;
  console.warn(`?${name}=${text} is not a number from ${min} to ${max}; using ${start}`);
  return start;
}
// The two scales the next swing is judged at (swingAt).
const tested = { tap: query.has('tap') ? scaleFrom(query,'tap',null) : null, slide: query.has('slide') ? scaleFrom(query,'slide',null) : null };
const swingScales = { get tap() { return tested.tap ?? TL.HitOval.aim_share(BATTER); }, get slide() { return tested.slide ?? timingShare(BATTER.timing); } };
let reachAt50In = scaleFrom(query, 'reach', REACH_RANGE.start, REACH_RANGE);
// A refresh starts from the ratings and the default reach. Address settings count for this load only.
{
  const address=new URL(location.href);
  for(const name of ['tap','slide','reach']) address.searchParams.delete(name);
  if(address.href!==location.href) history.replaceState(history.state,'',address);
}
{
  const reach = $('reach'), output = reach.nextElementSibling;
  const { min, max, step } = REACH_RANGE;
  Object.assign(reach, { min, max, step, value: reachAt50In });
  const show = () => {
    const label = `${reachAt50In} in`;
    output.textContent = label;
    reach.setAttribute('aria-valuetext', label);
  };
  reach.oninput = () => {
    if (game.counted) return;
    reachAt50In = reach.valueAsNumber;
    show();
    drawOverlay();
  };
  show();
}
// Only the New hitting has a reach.
function showReachSlider() {
  $('reach').parentElement.hidden = game.counted || !hittingChoice.isNew;
}
