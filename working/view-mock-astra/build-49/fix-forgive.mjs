import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('forgive-proof.mjs', 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a.slice(0, 70)); s = s.replace(a, () => b); };
const i = s.indexOf('// On the page as loaded: the two labels'), j = s.indexOf('// T12 on the swing in review');
s = s.slice(0, i) + `// On the card of the man at the plate: his two ratings, then the slider of \`rating\` moved to \`value\`; the labels and the
// address after it.
function moveRating(rating,value) {
  document.getElementById('batter-card').click();
  const card=document.getElementById('cards'), slider=of=>card.querySelector('[data-rating='+of+']');
  const labels=()=>['contact','timing'].map(of=>slider(of).nextElementSibling.textContent);
  const before=labels(), moved=slider(rating);
  moved.value=value;
  moved.dispatchEvent(new Event('input',{bubbles:true}));
  const after=labels();
  card.close();
  return {before,after,search:location.search};
}

` + s.slice(j);
put('contact 23 and a timing share of 0.6 leave it as judged', 'a man rated 50 and 50 moved to contact 23 and timing 37 leaves it as judged');
put('function nextSwing(hitCase,moveScale) {\n', 'function nextSwing(hitCase,moveRating) {\n  Object.assign(Lineup.PLAYERS[0],proof.SLUGGER);\n  proof.order.pinned=null;\n  proof.seatBatter();\n');
put("  moveScale('contact','23');\n  const moved=moveScale('slide-scale','0.6'), kept", "  moveRating('contact','23');\n  const moved=moveRating('timing','37'), kept");
put('inPage(nextSwing,hitCase,moveScale)', 'inPage(nextSwing,hitCase,moveRating)');
put('uses(s.next,9**-.23,.6)', 'uses(s.next,9**-.23,.5**(37/50))');
put("s.moved.after.join()==='23,60%'", "s.moved.after.join()==='23,37'");
put("[['?cam=B','50,50%','?cam=B'],['?tap=0.42&oval=1','50,50%','?oval=1']]", "[['?cam=B','68,60','?cam=B'],['?tap=0.42&oval=1','68,60','?oval=1']]");
put("inPage(moveScale,'slide-scale','0.75')", "inPage(moveRating,'timing','75')");
put("  await go(page+'?level=hs');\n  await evaluate(\"document.querySelector('#camera-toggle').click();document.querySelector('#adjustments').scrollIntoView()\");\n  await shot('forgive-sliders');\n", '');
writeFileSync('forgive-proof.mjs', s);
