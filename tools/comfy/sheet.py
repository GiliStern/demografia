import sys
from PIL import Image
out=sys.argv[1]; files=sys.argv[2:]; cols=4 if len(files)>4 else len(files); t=512
rows=(len(files)+cols-1)//cols
s=Image.new('RGB',(cols*t,rows*t),'white')
for i,f in enumerate(files):
    s.paste(Image.open(f).convert('RGB').resize((t,t),Image.LANCZOS),((i%cols)*t,(i//cols)*t))
s.save(out)
