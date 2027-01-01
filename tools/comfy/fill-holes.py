# usage: python fill-holes.py <r,g,b> <png...>   Fills transparent areas fully enclosed by the sprite (white clothes the
# background remover keyed out) with the given colour. Areas touching the image border stay transparent.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
col = tuple(int(v) for v in sys.argv[1].split(','))
for f in sys.argv[2:]:
    a = np.asarray(Image.open(f).convert('RGBA')).copy(); t = a[..., 3] < 128
    lab, n = ndi.label(t); border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    holes = t & ~np.isin(lab, list(border)); a[holes] = (*col, 255); Image.fromarray(a).save(f); print(f.split('/')[-1], 'filled', int(holes.sum()))
