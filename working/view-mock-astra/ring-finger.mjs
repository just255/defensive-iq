// The power ring's slider as the browser checks use it, in shoot.mjs and full-game-spec.mjs. At rest the ring is drawn only where it fits whole
// over the Settings sheet, so a check that measures it holds a finger on the slider: the sheet then shows that row alone.

// Page side, as text: the slider set to `value`, as a player's drag sets it.
export const setRingSize = value => `(s=>{s.value=${value};s.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('power-ring-size'))`;

// What `read()` gives while a finger is on the slider. The size stays as it was: the touch alone would move it, so it is set back under the finger.
export async function underFinger({ evaluate, call }, read) {
  const drawn = () => evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
  const { kept, point } = await evaluate(`(()=>{const s=document.getElementById('power-ring-size'),b=s.getBoundingClientRect();
    return {kept:s.value,point:{x:b.left+b.width/2,y:b.top+b.height/2}}})()`);
  await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await drawn();
  await evaluate(setRingSize(kept));
  const seen = await read();
  await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await drawn();
  return seen;
}
