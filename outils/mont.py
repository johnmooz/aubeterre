import sys
from PIL import Image
n=sys.argv[1].split(',');w=int(sys.argv[2]) if len(sys.argv)>2 else 1000
I=[Image.open(f'/tmp/{a}.png').convert('RGB') for a in n];h=int(w*I[0].height/I[0].width);c=Image.new('RGB',(2*w,h*((len(I)+1)//2)))
for i,a in enumerate(I):c.paste(a.resize((w,h),1),(i%2*w,i//2*h))
c.save('/tmp/m.png')
