#!/usr/bin/env python3
"""Paint the showroom surfaces (wall boards, floor, walnut) once, so shoppers' phones
do not have to. Everything is drawn from numbers; no outside pictures are used.
Run: python3 tools/backwater_textures.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'demo', 'backwater', 'rack', 'tex', '')


def grain(n, L, r):
    """One board, L long (rows) and n wide, 0 to 1."""
    f = lambda a, b: (lambda q: (q - q.mean()) / (q.std() + 1e-6))(nd.gaussian_filter(r.standard_normal((L, n)), (a, b), mode='wrap'))
    x = np.arange(n)[None] / n; bend = f(260, 40) * .35 + f(90, 26) * .1
    rings = np.sin((x * r.uniform(4, 9) + bend * 2.2 + r.uniform(0, 9)) * 6.28)
    g = .5 + .13 * rings * (f(200, 30) * .25 + .8) + .055 * f(60, .7) + .04 * f(18, .5) + .05 * f(300, 60)
    for _ in range(r.integers(0, 2)):          # a knot now and then
        cy, cx, s = r.uniform(0, L), r.uniform(.25, .75) * n, r.uniform(5, 11); Y, X = np.mgrid[0:L, 0:n]
        d = np.sqrt(((X - cx) / s) ** 2 + ((Y - cy) / (s * 1.9)) ** 2); g = g * (1 - .75 * np.exp(-d ** 2)) + .06 * np.sin(d * 5) * np.exp(-d / 2.2)
    return np.clip(g, 0, 1)


def boards(W, H, n, dark, light, seed, joints, gap=2.2, vary=.16):
    r = np.random.default_rng(seed); a = np.zeros((H, W, 3)); w = W // n; d0, l0 = np.array(dark), np.array(light)
    for c in range(n):
        y = 0 if not joints else -int(r.uniform(0, joints))
        while y < H:
            L = H if not joints else int(joints * r.uniform(.8, 1.3)); g = grain(w, L, r); k = 1 + r.uniform(-vary, vary); t = r.uniform(-.06, .06)
            b = (d0 + (l0 - d0) * np.clip(g + t, 0, 1)[..., None]) * k
            x = np.arange(w); e = np.minimum(x, w - 1 - x); b *= (1 - .85 * np.exp(-(e / gap) ** 2) - .12 * np.exp(-(e / 9.) ** 2))[None, :, None]
            if joints: yy = np.arange(L); q = np.minimum(yy, L - 1 - yy); b *= (1 - .8 * np.exp(-(q / gap) ** 2))[:, None, None]
            y0, y1 = max(0, y), min(H, y + L); a[y0:y1, c * w:c * w + w] = b[y0 - y:y1 - y]; y += L
    return a


def save(a, n, q=84): Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(OUT + n + '.webp', quality=q, method=6); print(n, os.path.getsize(OUT + n + '.webp') // 1024, 'KB')


def sunset(W=2400, H=1200):
    """Golden hour over a river, out of focus, for the homepage picture only."""
    r = np.random.default_rng(12); y = np.linspace(0, 1, H)[:, None]; x = np.linspace(0, 1, W)[None]
    stops = [0, .2, .38, .5, .56], [(70, 88, 118), (150, 128, 128), (236, 160, 98), (255, 200, 124), (255, 214, 146)]
    sky = np.stack([np.interp(y, stops[0], [c[i] for c in stops[1]]) for i in range(3)], -1) * np.ones((1, W, 1))
    d = np.hypot((x - .62) * W / H, y - .485); sky += np.exp(-(d / .05) ** 2)[..., None] * [90, 96, 110] + np.exp(-d / .22)[..., None] * [70, 44, 14]
    n = lambda a, b: (lambda q: (q - q.min()) / (q.max() - q.min()))(nd.gaussian_filter(r.standard_normal((H, W)), (a, b), mode='wrap'))
    cl = np.clip(n(16, 150) * 1.7 - .8, 0, 1)[..., None] * np.clip(1 - y / .5, 0, 1)[..., None]; sky = sky * (1 - .4 * cl) + cl * .4 * np.array([255, 176, 128])
    hz = .56
    def ridge(base, amp, s, seed, col, k):
        q = np.random.default_rng(seed); f = nd.gaussian_filter1d(q.standard_normal(W), s, mode='wrap'); f = f / np.abs(f).max(); t = nd.gaussian_filter1d(q.standard_normal(W), 3, mode='wrap'); t = t / np.abs(t).max()
        top = base - amp * (.5 + .5 * f) - .008 * k * t; m = np.clip((y - top) * H / 3, 0, 1) * (y < hz + .004); return m[..., None], np.array(col)
    for a in ((.555, .085, 190, 1, (196, 134, 96), 0), (.562, .07, 130, 2, (128, 84, 62), 1), (.566, .055, 90, 3, (62, 42, 34), 2.2)):
        m, c = ridge(*a); sky = sky * (1 - m) + c * m
    w = y[:, 0] > hz; rows = np.where(w)[0]; mir = np.clip((2 * hz * H - rows * 1.0), 0, H - 1).astype(int); water = sky[mir] * .8 + np.array([22, 14, 8])
    rip = n(2.2, 60)[rows][..., None]; water *= .78 + .44 * rip; water += (np.exp(-((x - .62) / (.02 + .07 * (y[rows] - hz))) ** 2) * (.55 + .6 * n(1.6, 26)[rows]))[..., None] * [150, 112, 66]; sky[rows] = water
    return nd.gaussian_filter(sky, (7, 7, 0))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    save(boards(2048, 1024, 32, (40, 31, 25), (104, 82, 64), 4, 0), 'wall-v2', 80)
    save(boards(1024, 1024, 8, (54, 40, 30), (122, 92, 68), 9, 620), 'floor-v2', 78)
    save(np.rot90(boards(256, 1024, 1, (46, 27, 17), (118, 74, 47), 7, 0, gap=.01)), 'walnut-v2', 86)
    Image.fromarray(np.clip(sunset(), 0, 255).astype('uint8')).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'backwater_renders', 'sunset.webp'), quality=90)
