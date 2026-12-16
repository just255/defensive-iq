# The sweet spot's glaze, stronger: Astra's alphas 03/15/1f become 10/4d/73.
p='E:/dev/defensive-iq/working/view-mock-astra/bat-tmp.html'
s=open(p,encoding='utf-8',newline='').read()
for a,b,n in (('#ffecc903','#ffecc910',2),('#ffecc915','#ffecc94d',2),('#ffecc91f','#ffecc973',1)):
    assert s.count(a)==n,(a,s.count(a)); s=s.replace(a,b)
open(p,'w',encoding='utf-8',newline='').write(s)
