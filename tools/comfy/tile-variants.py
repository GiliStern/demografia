# usage: python tile-variants.py <base.png> <outDir> <ring> <variant1.png> ...
# Builds a tile set whose members all share the base tile's edges, so any tile can sit next to any other.
# Only the pixels a variant really changed (the added object) are taken from it; the rest stays the base.
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
base_p, out_dir, ring = sys.argv[1], sys.argv[2], int(sys.argv[3]); vars_ = sys.argv[4:]
base = Image.open(base_p).convert('RGB'); n = base.width; B = np.asarray(base).astype(float)
yy, xx = np.mgrid[0:n, 0:n]; inner = np.minimum.reduce([xx, yy, n - 1 - xx, n - 1 - yy]) >= ring
raw = [np.asarray(base)]
for v in vars_:
    im = Image.open(v).convert('RGB'); a = np.asarray(im); k = im.width // n
    med = np.median(a.reshape(n, k, n, k, 3).transpose(0, 2, 1, 3, 4).reshape(n, n, k * k, 3), axis=2)
    med = med + np.median(B - med, axis=(0, 1))            # undo the model's global tone shift
    diff = np.abs(med - B).sum(2)
    m = ndi.binary_opening(diff > 60, iterations=1)
    m = ndi.binary_fill_holes(ndi.binary_dilation(m, iterations=2)) & inner
    lab, cnt = ndi.label(m)
    if cnt:                                                  # drop specks
        sizes = ndi.sum(m, lab, range(1, cnt + 1)); m = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s >= 12])
    out = B.copy(); out[m] = med[m]; raw.append(out.clip(0, 255).astype(np.uint8)); print(v.split('/')[-1], 'changed px', int(m.sum()))
strip = Image.fromarray(np.concatenate(raw, axis=1)); pal = strip.quantize(40, method=Image.Quantize.MEDIANCUT)
tiles = [Image.fromarray(r).quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB') for r in raw]
for i, t in enumerate(tiles): t.save(f'{out_dir}/telaviv_ground_{i}.png')
atlas = Image.new('RGB', (n * len(tiles), n)); [atlas.paste(t, (i * n, 0)) for i, t in enumerate(tiles)]; atlas.save(f'{out_dir}/telaviv_ground_atlas.png')
rng = np.random.default_rng(7); w = np.array([len(tiles) + 2] + [1] * (len(tiles) - 1), float); w /= w.sum()
G = 6; prev = Image.new('RGB', (n * G, n * G))
for y in range(G):
    for x in range(G): prev.paste(tiles[rng.choice(len(tiles), p=w)], (x * n, y * n))
prev.resize((n * G * 2, n * G * 2), Image.NEAREST).save(f'{out_dir}/telaviv_ground_preview.png'); print('tiles', len(tiles), 'size', n)
