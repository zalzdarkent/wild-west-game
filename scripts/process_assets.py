#!/usr/bin/env python3
"""Turn raw generated images into game assets. Needs: pip install pillow numpy

  sprite (magenta #FF00FF background -> trimmed transparent PNG):
    python3 scripts/process_assets.py sprite SRC OUT.png HEIGHT [LEFT RIGHT]
    LEFT/RIGHT are width fractions (0..1) to cut one object out of a row.
  background (resize, re-encode as JPG):
    python3 scripts/process_assets.py bg SRC OUT.jpg WIDTH
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def key_magenta(im):
    a = np.asarray(im.convert('RGB')).astype(float)
    m = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]  # how magenta
    alpha = np.clip((150 - m) / 90, 0, 1)
    spill = np.clip(m, 0, None) * (m > 25)  # pink fringe on edges
    a[..., 0] -= spill
    a[..., 2] -= spill
    rgba = np.dstack([np.clip(a, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def main():
    if len(sys.argv) not in (5, 7) or sys.argv[1] not in ('sprite', 'bg'):
        sys.exit(__doc__)
    mode, src, out, size = sys.argv[1], sys.argv[2], Path(sys.argv[3]), int(sys.argv[4])
    out.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src)
    if mode == 'bg':
        h = round(im.height * size / im.width)
        im.convert('RGB').resize((size, h), Image.LANCZOS).save(out, quality=88, optimize=True)
    else:
        im = key_magenta(im)
        if len(sys.argv) == 7:
            left, right = float(sys.argv[5]), float(sys.argv[6])
            im = im.crop((int(im.width * left), 0, int(im.width * right), im.height))
        box = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        if not box:
            sys.exit('nothing left after keying: is the background magenta?')
        im = im.crop(box)
        im.resize((round(im.width * size / im.height), size), Image.LANCZOS).save(out, optimize=True)
    print(out, Image.open(out).size)


if __name__ == '__main__':
    main()
