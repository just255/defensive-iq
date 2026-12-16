from PIL import Image
d='E:/dev/defensive-iq/working/view-mock-astra/build-17/bat-scene/over/'
o=Image.new('RGB',(740*3+40,1020),'white')
for r,k in enumerate(('plain','ring')):
    for i,n in enumerate(('mine-scaled','under','late')):
        o.paste(Image.open(d+f'bat-{k}-{n}.png').convert('RGB').crop((20,520,760,1020)),(i*760,r*520))
o.save(d+'both.png')
