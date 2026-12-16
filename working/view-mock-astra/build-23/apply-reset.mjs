// A refresh puts the sliders back to their defaults: node apply-reset.mjs <folder>
import { readFileSync, writeFileSync } from "node:fs";
const dir = process.argv[2];
const EDITS = {
"index.html": [
[`    swingScales[name]=slider.valueAsNumber;
    show();
    const address=new URL(location.href);
    address.searchParams.set(name,swingScales[name]);
    history.replaceState(history.state,'',address);
  };
}`, `    swingScales[name]=slider.valueAsNumber;
    show();
  };
}
// A refresh starts at START_SCALES (the owner, 2026-12-16): a scale given in the address counts for this load only.
{
  const address=new URL(location.href);
  for(const name of Object.keys(START_SCALES)) address.searchParams.delete(name);
  if(address.href!==location.href) history.replaceState(history.state,'',address);
}`],
[`so a cached copy of this page is not served again; the sliders' settings in it stay.`, `so a cached copy of this page is not served again.`],
],
"forgive-proof.mjs": [
[`s.moved.search==='?level=hs&seed=forgive&tap=0.6&slide=0.6'`, `s.moved.search==='?level=hs&seed=forgive'`],
[`'?cam=B&slide=0.75'`, `'?cam=B'`], [`'?tap=0.42&oval=1&slide=0.75'`, `'?oval=1'`],
],
};
for (const [file, edits] of Object.entries(EDITS)) {
	const path = `${dir}/${file}`;
	let text = readFileSync(path, "utf8");
	for (const [from, to] of edits) {
		const n = text.split(from).length - 1;
		if (n !== 1) throw new Error(`${path}: ${n} matches for ${from.slice(0, 80)}`);
		text = text.replace(from, () => to);
	}
	writeFileSync(path, text);
	console.log(path, edits.length);
}
