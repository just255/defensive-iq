s=open('artifacts/SHEET-18/sheet-review.md',encoding='utf-8').read()
a=s.index('## TEST PLAN'); b=s.index('## FOR THE BACKLOG')
open('artifacts/SHEET-18/test-plan.md','w',encoding='utf-8',newline='\n').write(s[a:b]+'## Change log\n- v1, sheet review 1, 2026-12-16 (UTC)\n')
