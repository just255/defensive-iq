from PIL import Image
import sys
d='E:/dev/defensive-iq/working/view-mock-astra/build-17/bat-scene/'
ims=[Image.open(d+f'bat-{n}.png').convert('RGB').crop((20,480,760,1080)) for n in ('mine-scaled','under','late')]
o=Image.new('RGB',(740*3+40,600),'white')
for i,m in enumerate(ims): o.paste(m,(i*760,0))
o.save(d+'three.png')
