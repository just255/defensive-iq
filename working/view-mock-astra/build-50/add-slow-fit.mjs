import { readFileSync, writeFileSync } from 'node:fs';
let s = readFileSync('shoot.mjs', 'utf8');
const a = `      await tap('#cards [data-do=close]'); await sleep(250);
    }
  }
}
`;
if (s.split(a).length !== 2) throw Error('anchor');
s = s.replace(a, () => `      await tap('#cards [data-do=close]'); await sleep(250);
    }
    // Work the Count asks about his own four or five pitches.
    for(const who of ids) {
      await go(testPage+'?level=mlb&mode=slow');
      await evaluate('proof.putOnMound(proof.Staff.arm(proof.Staff.PITCHERS.find(man=>man.id==="'+who+'")));proof.nextAtBat(true)');
      const clipped='[document.documentElement.scrollWidth>innerWidth,document.documentElement.scrollHeight>innerHeight+1,[...deck.querySelectorAll(".chip,.arsenal *,.micro")].some(e=>e.scrollWidth>Math.ceil(e.getBoundingClientRect().width)+1)]';
      const before=await evaluate(clipped); await shot('cards-'+w+'x'+h+'-'+who+'-scout');
      await evaluate('cancelAnimationFrame(proof.game.frame);document.querySelector("#deck [data-do=step]").click();cancelAnimationFrame(proof.game.frame)');
      const chips=await evaluate('[[...deck.querySelectorAll("[data-pick=type]")].map(b=>b.dataset.value).join(),proof.mound.arm.types.map(t=>t.kind).join(),...'+clipped+']'); await shot('cards-'+w+'x'+h+'-'+who+'-picks');
      row(w+'x'+h+' Work the Count offers his pitches and fits: '+who,!before.some(Boolean)&&chips[0]===chips[1]&&!chips.slice(2).some(Boolean),[before,chips]);
    }
  }
}
`);
writeFileSync('shoot.mjs', s);
