"""Turn outlined item drafts on a white background into small game sprites.

Usage: python -I item-icons.py <outDir> <size> <draft.png>=<name> ...

The background is removed by flood-filling the white that touches the border,
so white inside the outline (a die, a van) survives, which a matting model
does not manage. The item is cropped, centred on a square, reduced to <size>
pixels and limited to a small palette. Writes <name>.png and preview.png.
"""
import sys
from collections import deque

import numpy as np
from PIL import Image

out_dir, size = sys.argv[1], int(sys.argv[2])
pairs = [arg.split("=") for arg in sys.argv[3:]]
WHITE = 225  # a channel above this counts as background
COLORS = 24


def remove_background(image):
    rgb = np.asarray(image.convert("RGB")).astype(int)
    light = (rgb.min(axis=2) >= WHITE)
    height, width = light.shape
    outside = np.zeros_like(light)
    queue = deque()
    for x in range(width):
        queue.extend([(0, x), (height - 1, x)])
    for y in range(height):
        queue.extend([(y, 0), (y, width - 1)])
    while queue:
        y, x = queue.popleft()
        if y < 0 or x < 0 or y >= height or x >= width:
            continue
        if outside[y, x] or not light[y, x]:
            continue
        outside[y, x] = True
        queue.extend([(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)])
    rgba = np.dstack([rgb, np.where(outside, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, "RGBA")


def to_sprite(image):
    cut = remove_background(image)
    box = cut.getbbox()
    cut = cut.crop(box)
    edge = max(cut.size)
    square = Image.new("RGBA", (edge, edge), (0, 0, 0, 0))
    square.alpha_composite(cut, ((edge - cut.width) // 2, edge - cut.height))
    inner = size - 2  # one clear pixel all round
    small = square.resize((inner, inner), Image.BOX)
    alpha = small.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    colors = small.convert("RGB").quantize(COLORS, dither=Image.Dither.NONE)
    small = colors.convert("RGBA")
    small.putalpha(alpha)
    sprite = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sprite.alpha_composite(small, (1, 1))
    return sprite


preview = Image.new("RGBA", (len(pairs) * 140, 230), (95, 95, 100, 255))
for index, (draft, name) in enumerate(pairs):
    sprite = to_sprite(Image.open(draft))
    sprite.save(f"{out_dir}/{name}.png")
    preview.alpha_composite(sprite.resize((128, 128), Image.NEAREST), (index * 140 + 6, 6))
    preview.alpha_composite(sprite.resize((40, 40), Image.NEAREST), (index * 140 + 20, 150))
    preview.alpha_composite(sprite.resize((24, 24), Image.LANCZOS), (index * 140 + 84, 158))
preview.save(f"{out_dir}/preview.png")
