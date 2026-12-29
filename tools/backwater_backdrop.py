"""The tan studio backdrop behind the hats, painted to match Ray's hats page design
(light from the upper left, dark left edge, lighter floor). Run: python3 tools/backwater_backdrop.py"""
import os
import numpy as np
from PIL import Image
W, H = 1000, 880
y, x = np.mgrid[0:H, 0:W].astype(float); x /= W; y /= H
st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, t: a + (np.array(b, float) - a) * t[..., None]
c = np.zeros((H, W, 3)) + (193, 167, 138)
c = mix(c, (165, 142, 116), .75 * (1 - st(0, .5, x)) * st(.0, .35, y + x * .2))           # shade on the left
c = mix(c, (180, 154, 124), .6 * st(.55, 1, x) * (1 - st(0, .5, y)))                      # and the far top corner
d = (y - x * .8 + .12) / 1.28                                                             # the beam, a soft diagonal
c = mix(c, (232, 208, 181), .8 * np.exp(-(d / .13) ** 2) * (1 - st(.1, .75, x)))
c = mix(c, (214, 185, 154), st(.6, .78, y)); c = mix(c, (226, 198, 168), .7 * st(.75, 1, y) * st(0, .7, x))   # floor
r = np.random.default_rng(2); c += r.normal(0, 1.6, (H, W, 1))
f = os.path.dirname(os.path.abspath(__file__)) + '/../demo/backwater/rack/img/tan-v1.webp'
Image.fromarray(c.clip(0, 255).astype('uint8')).save(f, quality=84, method=6); print(os.path.getsize(f) // 1024, 'KB')
