from PIL import Image
d='E:/dev/defensive-iq/working/view-mock-astra/build-17/bat-scene/'
o=Image.new('RGB',(1480,820),'white')
for i,n in enumerate(('glaze-1','bat-under')):
    o.paste(Image.open(d+n+'.png').convert('RGB').crop((20,760,760,960)).resize((1480,400)),(0,i*420))
o.save(d+'zoom.png')
