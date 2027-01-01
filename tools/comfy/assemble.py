import sys, numpy as np
from PIL import Image
out, frame = sys.argv[1], int(sys.argv[2]); files = sys.argv[3:7]
ims = [Image.open(f).convert('RGBA') for f in files]
sheet = Image.new('RGBA', (frame * 2, frame * 2), (0, 0, 0, 0))
for i, im in enumerate(ims):
    a = np.asarray(im).copy(); a[a[..., 3] < 128] = 0; a[a[..., 3] >= 128, 3] = 255; im = Image.fromarray(a, 'RGBA')
    b = im.getbbox(); c = im.crop(b); print(files[i].split('/')[-1], im.size, 'char', c.size)
    x = (i % 2) * frame + (frame - c.width) // 2; y = (i // 2) * frame + frame - 4 - c.height
    sheet.alpha_composite(c, (x, y))
sheet.save(out)
bg = Image.new('RGBA', (frame * 8, frame * 8), (92, 112, 92, 255)); bg.alpha_composite(sheet.resize((frame * 8, frame * 8), Image.NEAREST)); bg.convert('RGB').resize((frame * 4, frame * 4), Image.NEAREST).save(out.replace('.png', '-preview.png'))
