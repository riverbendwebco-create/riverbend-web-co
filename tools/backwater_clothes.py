"""Tile pictures for the clothing pages, from Ray's design (tools/backwater_clothes/design.png).
The folded shirt (its shape, folds and seams) comes from the picture with the artwork taken off. Every product's own
artwork and fabric color then go on it from the store's real photos, so no design is redrawn. Tees only: hoodies,
jackets and the rest show their real cutouts. Also paints the slate behind them.
Run: python3 tools/backwater_clothes.py  (add names to redo only some). Writes demo/backwater/rack/t/v1/ and img/slate-v1.webp"""
import os, sys, json, collections
from concurrent.futures import ProcessPoolExecutor
import numpy as np, cv2; cv2.setNumThreads(1)
from PIL import Image
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); R = HERE + '/../demo/backwater/rack'
CUT, OUT, N = R + '/cut/v2/', R + '/t/v1/', 800
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
lum = lambda a: a[..., :3] @ np.float32([.3, .59, .11])


def master():
    d = np.asarray(Image.open(HERE + '/backwater_clothes/design.png').convert('RGB')).astype(np.float32)[133:501, 1181:1547]
    a = cv2.resize(d, (N, N), interpolation=cv2.INTER_LANCZOS4); L = G(lum(a), 1.2)
    m = L > 88; lab, n = nd.label(m); m = nd.binary_fill_holes(lab == 1 + np.argmax(nd.sum(m, lab, range(1, n + 1))))
    m = nd.binary_opening(m, iterations=3); al = np.clip((G(m.astype(np.float32), 2.6) - .5) * 1.7 + .42, 0, 1)      # a hair inside the edge
    L = lum(a); base = np.median(L[560:700, 220:580]); art = np.zeros((N, N), bool); art[150:530, 232:590] = True
    ink = nd.binary_dilation(art & (L < G(np.where(m, L, base), 40) * .86), iterations=9)
    hull = nd.binary_closing(ink, iterations=22) & art
    s = np.where(m, L, base) / base; low = s.copy(); low[hull] = np.nan
    w = (~hull & m).astype(np.float32); v = np.where(w > 0, s, 0).astype(np.float32); low = np.full((N, N), 1., np.float32)
    for q in (90, 60, 40, 26, 16): c = np.clip(G(w, q) * 5, 0, 1); low = low * (1 - c) + c * G(v, q) / np.maximum(G(w, q), 1e-4)      # folds fade into the chest
    k = np.clip(G(hull.astype(np.float32), 5) * 1.6, 0, 1); s = s * (1 - k) + low * k
    r = np.random.default_rng(4); g = G(r.normal(0, 1, (N, N)).astype(np.float32), .8); g2 = G(r.normal(0, 1, (N, N)).astype(np.float32), 3)
    return al, (s + g / g.std() * .012 + g2 / g2.std() * .008).astype(np.float32)


def load(f): return np.asarray(Image.open(CUT + f + '.webp').convert('RGBA')).astype(np.float32)


def blanks(T):
    """The empty shirt in each color: the middle value across the designs printed on it, smoothed over what they share."""
    B = {}
    for c in sorted({f.split('_', 2)[2] for f in T}):
        F = [f for f in ALL if f.endswith('_' + c) and not f.startswith('13028946')][:9] or [f for f in T if f.endswith('_' + c)][:1]
        M = np.median([load(f)[..., :3] for f in F], 0).astype(np.float32); fab = np.median(M[620:800, 300:600], (0, 1)); M = cv2.resize(M, (225, 225), interpolation=cv2.INTER_AREA); w = (np.abs(M - fab).max(2) < 11).astype(np.float32); o = np.tile(fab, (225, 225, 1)).astype(np.float32)
        for q in (15, 6): k = np.clip(G(w, q) * 3, 0, 1)[..., None]; o = o * (1 - k) + k * G(M * w[..., None], q) / np.maximum(G(w, q), 1e-3)[..., None]
        B[c] = cv2.resize(o, (900, 900), interpolation=cv2.INTER_CUBIC)
    return B


def one(f):
    I = load(f); c = f.split('_', 2)[2]; side = c[-1]; B = BL[c]; fab = np.median(B[620:800, 300:600], (0, 1)); al, sh = AL, SH
    if f.startswith('13028946'):                                       # photographed smaller, whole shirt
        a = I[..., 3] > 128; ys = np.where(a.any(1))[0]; row = np.where(a[int(ys[0] + (ys[-1] - ys[0]) * .62)])[0]; k = 462 / (row[-1] - row[0]); cx = (row[-1] + row[0]) / 2; ty = 16 - ys[0] * k
        fab = np.median(I[..., :3][a], 0); D = I[..., :3] - fab; D *= np.clip((np.abs(D).max(2) - 16) / 14, 0, 1)[..., None]; bx = np.zeros((900, 900), np.float32); q = lambda x, y: (int(cx + (x - 401) / k), int((y - ty) / k)); (x0, y0), (x1, y1) = q(415, 120), q(615, 330); bx[y0:y1, x0:x1] = 1; D *= G(bx, 4)[..., None]
    else:
        k, cx, ty = .958, 451, 1; D = I[..., :3] - B; D *= np.clip((np.abs(D).max(2) - 7) / 8, 0, 1)[..., None]                 # leave the fabric's own grain out
        bx = np.zeros((900, 900), np.float32); bx[95 if side == 'b' else 130:760, 225:680] = 1; D *= G(bx, 4)[..., None]
    M = np.float32([[k, 0, 401 - cx * k], [0, k, ty]]); D = cv2.warpAffine(D, M, (N, N), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    dark = 1 - np.clip(fab.mean() / 110, 0, 1); s = sh[..., None] * (1 - .1 * np.clip((fab.mean() - 90) / 90, 0, 1))
    base = fab * (1 + (s - 1) * (1 + .5 * dark)) + np.clip(s - 1, 0, 1) * 60 * dark
    ink = np.clip(np.abs(D).max(2, keepdims=True) / 22, 0, 1); full = base + D; lit = full * (1 + (s - 1) * .8)      # the folds run through the ink too
    out = base * (1 - ink) + (lit if dark < .5 else (fab + D) * (1 + (s - 1) * .9)) * ink if dark >= .5 else base * (1 - ink) + (fab + D) * s * ink
    if side == 'f':                                                    # the front has its own collar
        F = blankf(c, fab); w = NECK[..., None]; out = out * (1 - w) + F[..., :3] * w; al = al * (1 - NECK) + F[..., 3] / 255 * NECK
    im = np.dstack([out.clip(0, 255), al * 255]).astype('uint8'); im = Image.fromarray(im, 'RGBA'); im.save(OUT + f + '.webp', quality=84, method=5); im.resize((400, 400), Image.LANCZOS).save(OUT + f + '-s.webp', quality=82, method=5); return f


def blankf(c, fab):
    f = FRONT.get(c); I = load(f) if f else load(FRONT['C1717_00p_f']);
    if not f: I[..., :3] *= fab / np.median(I[620:800, 300:600, :3], (0, 1))
    M = np.float32([[.93, 0, 401 - 451 * .93], [0, .93, 20]]); return cv2.warpAffine(I, M, (N, N), flags=cv2.INTER_AREA)


ALL = sorted(f[:-5] for f in os.listdir(CUT) if f.endswith('.webp') and not f.endswith('-s.webp'))
cat = json.load(open(R + '/catalog.json')); T = sorted({c[p['lead']] for p in cat['products'] if p.get('kind') == 'tee' and p.get('lead') for c in p['colors'] if c.get(p['lead'])})
FRONT = {}
for f in ALL:
    if '_C1717_' in f and f.endswith('_f') and not f.startswith('13028946'): FRONT.setdefault(f.split('_', 2)[2], f)
y, x = np.mgrid[:N, :N]; NECK = G((((x - 401) / 104) ** 2 + ((y - 40) / 62) ** 2 < 1).astype(np.float32), 7)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); AL, SH = master(); pick = [f for f in T if any(a in f for a in sys.argv[1:])] if sys.argv[1:] else T; BL = blanks(pick)
    with ProcessPoolExecutor(4) as ex: n = len(list(ex.map(one, pick, chunksize=4)))
    r = np.random.default_rng(7); z = np.zeros((N, N), np.float32)                                      # slate: fine cleft running slightly downhill
    for sx, sy, w in ((60, 30, 1.6), (18, 7, 1.5), (6, 2.2, 1.3), (1.6, .8, .9)):
        q = cv2.GaussianBlur(r.normal(0, 1, (N, N)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy, borderType=cv2.BORDER_REFLECT); z += w * q / q.std()
    z = cv2.warpAffine(z, cv2.getRotationMatrix2D((400, 400), -14, 1.35), (N, N)); g = np.gradient(z, axis=0) + .6 * np.gradient(z, axis=1); g = np.clip(g / g.std(), -2.5, 3)
    v = 31 + 5 * g + 2.4 * z / z.std(); v *= 1.12 - .5 * (((x / N - .5) ** 2 + (y / N - .42) ** 2) * 1.5); Image.fromarray(np.dstack([v, v, v * 1.02]).clip(0, 255).astype('uint8')).save(R + '/img/slate-v1.webp', quality=80, method=6)
    print(n, 'tiles', sum(os.path.getsize(OUT + f) for f in os.listdir(OUT)) // 1024, 'KB; slate', os.path.getsize(R + '/img/slate-v1.webp') // 1024, 'KB')
