J='E:/dev/defensive-iq/working/view-mock-astra/'
h=open(J+'build-17/bat-scene/bat-tmp.html',encoding='utf-8',newline='').read()
nl='\r\n' if '\r\n' in h else '\n'
a=h.index('/** Draw the review bat'); b=h.index('function drawSweetSpot')
art=open(J+'build-17/bat-final.js',encoding='utf-8').read().replace('export function','function')
h=h[:a]+art.replace('\n',nl)+nl+h[b:]
for p in (J+'bat-tmp.html',J+'build-17/bat-scene/bat-tmp.html'): open(p,'w',encoding='utf-8',newline='').write(h)
