#!/usr/bin/env python3
"""Turn a garment's own outline into a hanging 3D shape: rack/shape/<VERSION>/<key>.bin

The outline of the front photo becomes a real mesh edge, so nothing is ever left
showing around a garment. The back photo is bent to the same outline, so front and
back meet at the seams. The inside of the collar or hood is its own piece behind the
hanger, which is why the hook comes up out of the neck instead of floating in front.

Per blank settings live in PROFILE, per shape corrections in
backwater_overrides/overrides.json under "anchor" (see build()).
"""
import json, os
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import RBFInterpolator
from scipy.spatial import Delaunay, cKDTree
from backwater_cutouts import FIX, OUT as CUTS, OV, ROOT

VERSION = 'v2'
OUT = f'{ROOT}/rack/shape/{VERSION}/'
NECKS = json.load(open(FIX + 'necks.json'))
# size: natural size next to the others. thick: how full it hangs. round: how fast the
# edge rounds over. sleeve: how far a short sleeve drops. hood: photo crops the hood flat.
PROFILE = {
    'tee': dict(size=1, thick=.05, round=.075, sleeve=.24), 'polo': dict(size=1.04, thick=.055, round=.075, sleeve=.2),
    'hoodie': dict(size=1, thick=.078, round=.085, hood=.03, rest=(.215, .27), under=62), 'hoodie2': dict(size=1.05, thick=.078, round=.085, hood=.03, flare=.2, rest=(.15, .22), under=62),
    'jacket': dict(size=1.07, thick=.09, round=.08), 'jacketw': dict(size=1.1, thick=.075, round=.075),
}
CENTER = {'1567': 434, 'SS4500': 455, 'CT102208_f_cb54': 422, 'CT102208_f_4c76': 420, 'CT102208_f_c6cf': 416, 'NF0A3LGU_f_b29d': 430,
          'NF0A3LGU_f_a847': 419, 'FOA402993_f_3bTr': 458, 'FOA402993_f_52': 452, 'FOA402993_f_62FI': 454, 'FOA402993_f_9Ftr': 447, 'FOA402993_f_Tn21': 445}


def wood_top(x):
    """Top edge of the hanger (see hangerParts in garment.js)."""
    return np.interp(np.abs(x), [0, .05, .1, .15, .2, .255, .3], [.0, -.03, -.052, -.074, -.098, -.128, -.16])


def solid(stem):
    a = np.asarray(Image.open(CUTS + stem + '.webp'))[..., 3].astype(np.float32)
    b = nd.gaussian_filter(np.pad(a, 60, mode='constant'), 1.1)
    b = cv2.resize(b, None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC)
    m = (b > 120).astype('uint8')
    C, H = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    outer = max((i for i in range(len(C)) if H[0][i][3] < 0), key=lambda i: cv2.contourArea(C[i]))
    pt = lambda c: (c[:, 0].astype(float) + .5) / 3 - 60
    holes = [pt(C[i]) for i in range(len(C)) if H[0][i][3] == outer and cv2.contourArea(C[i]) > 900 * 9]
    m = cv2.drawContours(np.zeros_like(m), C, outer, 1, -1)
    for h in holes: cv2.fillPoly(m, [np.int32((h + 60) * 3)], 0)
    soft = lambda c: nd.gaussian_filter1d(c, 9, axis=0, mode='wrap')      # steady the edge by a pixel or two
    out = pt(C[outer]); flat = (out[:, 1] < 1.5) | (out[:, 1] > 897); out = np.where(flat[:, None], out, soft(out))
    return out, [soft(h) for h in holes], m


def thin(c, step=9):
    """Fewer points along an outline, keeping its corners."""
    k = cv2.approxPolyDP(np.float32(c)[:, None], .45, True)[:, 0]; out = []
    for a, b in zip(k, np.roll(k, -1, 0)):
        n = max(1, int(np.hypot(*(b - a)) // step)); out += [a + (b - a) * i / n for i in range(n)]
    out = np.array(out); keep = [0]
    for i in range(1, len(out)):
        if np.hypot(*(out[i] - out[keep[-1]])) > 2.2: keep.append(i)
    return out[keep]


def dtw(A, B):
    """Match two closed outlines point by point, going round once."""
    def feat(P):
        t = np.roll(P, -3, 0) - np.roll(P, 3, 0); t /= np.hypot(*t.T)[:, None] + 1e-6; return np.c_[P / 40, t * 1.2]
    s = np.argmin(((B - A[0]) ** 2).sum(1)); B = np.roll(B, -s, 0)
    D = ((feat(A)[:, None] - feat(B)[None]) ** 2).sum(2); n, m = D.shape; S = np.full((n, m), np.inf); S[0] = np.cumsum(D[0]); S[:, 0] = np.cumsum(D[:, 0])
    for i in range(1, n):
        for j in range(1, m): S[i, j] = D[i, j] + min(S[i - 1, j], S[i, j - 1], S[i - 1, j - 1])
    i, j, out = n - 1, m - 1, {}
    while i or j:
        out.setdefault(i, []).append(j)
        o = [(S[a, b], a, b) for a, b in ((i - 1, j - 1), (i - 1, j), (i, j - 1)) if a >= 0 and b >= 0]; _, i, j = min(o)
    return np.array([B[out[i]].mean(0) if i in out else B[0] for i in range(n)])


def build(key, kind, front, back):
    """key: name of the shape. front, back: cutout stems of the photos to measure."""
    P = PROFILE[kind]; an = OV.get('anchor', {}).get(key, {})
    outer, holes, m = solid(front); o = thin(outer); hs = [thin(h) for h in holes]
    neck = np.array(next(v for k, v in NECKS.items() if k in front and (k[0] == '_' or front.startswith(k)) and (k[0] != '_' or not any(x in front and x[0] != '_' for x in NECKS))), float)
    path = np.float32(neck)[:, None]; inside = lambda q: np.array([cv2.pointPolygonTest(path, (float(x), float(y)), False) >= 0 for x, y in q])
    at = lambda q: m[np.clip(((q[:, 1] + 60) * 3).astype(int), 0, m.shape[0] - 1), np.clip(((q[:, 0] + 60) * 3).astype(int), 0, m.shape[1] - 1)] > 0
    D = nd.distance_transform_edt(m) / 3; dist = lambda q: D[np.clip(((q[:, 1] + 60) * 3).astype(int), 0, D.shape[0] - 1), np.clip(((q[:, 0] + 60) * 3).astype(int), 0, D.shape[1] - 1)]
    rim = []
    for a, b in zip(neck, np.roll(neck, -1, 0)):
        n = max(1, int(np.hypot(*(b - a)) // 7)); rim += [a + (b - a) * i / n for i in range(n)]
    rim = np.array(rim); rim = rim[at(rim)]; rim = rim[dist(rim) > 3.5]
    edge = np.vstack([o] + hs); g = 20; rings = []
    for r_, st in ((6, 10), (14, 12), (25, 15)):              # rings that follow the edge, so it rounds over smoothly
        for c in cv2.findContours((D > r_).astype('uint8'), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
            if len(c) > 200: rings.append((c[::st * 3, 0] + .5) / 3 - 60)
    rings = np.vstack(rings); rings = rings[cKDTree(rim).query(rings)[0] > 5]
    grid = np.array([(x + (j % 2) * g / 2, y) for j, y in enumerate(np.arange(0, 905, g * .87)) for x in np.arange(0, 900, g)])
    grid = grid[at(grid)]; grid = grid[(dist(grid) > 36) & (cKDTree(rim).query(grid)[0] > 7)]
    V = np.vstack([edge, rim, rings, grid]); T = Delaunay(V).simplices; c = V[T].mean(1); T = T[at(c)]; c = V[T].mean(1)
    a, b, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; area = (b[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (d[:, 0] - a[:, 0])
    T[area > 0] = T[area > 0][:, ::-1]; T = T[np.abs(area) > .5]; c = V[T].mean(1); In = inside(c)      # counter-clockwise once y points up

    # the back photo, bent to the same outline
    bo, bh, _ = solid(back); bo = thin(bo); bo[:, 0] = -bo[:, 0]; bo = bo[::-1]
    lo, hi, bl, bi = o.min(0), o.max(0), bo.min(0), bo.max(0); norm = (bo - bl) / (bi - bl) * (hi - lo) + lo
    k = max(1, len(o) // 220); match = dtw(o, norm)[::k]; src = o[::k]
    match = nd.gaussian_filter1d(match, 1, axis=0, mode='wrap') * .5 + match * .5
    warp = RBFInterpolator(src, match - src, smoothing=30, kernel='thin_plate_spline')(V) + V
    ub = (warp - lo) / (hi - lo) * (bi - bl) + bl; ub[:, 0] = -ub[:, 0]

    mid = next((v for k, v in CENTER.items() if key.startswith(k)), 448) + an.get('x', 0); s = P['size'] / 900
    x, y = (V[:, 0] - mid) * s, V[:, 1] * s
    # seams: everything on the outline except the hem, the cuffs, the sleeve ends and the neck
    low = V[:, 1].max(); e = np.arange(len(edge)); ex, ey = V[e].T
    t = np.vstack([np.roll(o, -2, 0) - np.roll(o, 2, 0)] + [np.zeros_like(h) for h in hs]); t = np.abs(t) / (np.hypot(*t.T)[:, None] + 1e-6)
    open_ = ((ey > low - 26) & (t[:, 0] > .8)) | ((ey < 2) if 'hood' in P else False) | inside(V[e] + [0, 3]) | inside(V[e] + [0, 8])
    if 'sleeve' in P: open_ |= (np.abs(ex - mid) > 285) & (ey > 190) & (t[:, 0] > .75)       # sleeve ends
    d = cKDTree(V[e][~open_]).query(V)[0] * s
    r = np.clip(d / P['round'], 0, 1); full = np.sqrt(1 - (1 - r) ** 2) * .62 + (1 - np.exp(-d / .11)) * .5
    zf = P['thick'] * full * (.86 + .22 * np.clip(y / .8, 0, 1)); zb = zf * .82
    if 'sleeve' in P:
        rx, w = np.abs(x) - .28, np.clip((np.abs(x) - (.272 + .03 * np.clip((.42 - y) / .3, 0, 1)) + .015) / .13, 0, 1); w = np.where(y > .5, 0, w * w * (3 - 2 * w)); th = w * P['sleeve']; ry = y - .1
        x, y = np.sign(x) * (.28 + rx * np.cos(th) - ry * np.sin(th)), .1 + ry * np.cos(th) + rx * np.sin(th)
    if 'flare' in P: x = x * (1 - P['flare'] * np.clip(1 - y / .062, 0, 1) ** 1.3)      # a hood cropped by the photo closes in at the top
    if 'hood' in P: y = y - P['hood'] * np.maximum(0, 1 - (x / .2) ** 2) * np.maximum(0, 1 - y / .16)
    # hood: rest and under say where the shoulders start beside the hood
    # hang it: the shoulders rest on the wood
    top = {}
    for i in range(len(o)):
        if P.get('under', -9) < V[i, 1] < 330: q = round(abs(x[i]) / .01); top[q] = min(top.get(q, 9), y[i])
    qx = np.array(sorted(top)); ty = np.array([top[q] for q in qx]); qx = qx * .01
    lo_, hi_ = P.get('rest', (.13, .2)); near = (qx > lo_) & (qx < hi_); lift = np.max(wood_top(qx[near]) + ty[near]) + .024 + an.get('y', 0)
    R_ = np.arange(lo_, .3, .01); Y = lift - y; flat = np.interp(R_, qx, lift - ty); bad = np.where(flat < wood_top(R_) + .018)[0]
    half = min(.255, lo_ + .01 * bad[0] if len(bad) else .255) * an.get('wood', 1)
    zi = -zb + .007
    os.makedirs(OUT, exist_ok=True)
    fr, inn = T[~In], T[In]; bk = T[:, ::-1]
    with open(OUT + key + '.bin', 'wb') as f:
        np.array([len(V), fr.size, bk.size, inn.size], 'uint32').tofile(f)
        for a in (x, Y, zf, -zb, zi): (a * 10000).round().astype('int16').tofile(f)
        for a in (V, ub): (np.clip(np.c_[a[:, 0] / 900, 1 - a[:, 1] / 900], 0, 1) * 65535).round().astype('uint16').tofile(f)
        for a in (fr, bk, inn): a.astype('uint16').tofile(f)
    return dict(wood=round(float(half / .255), 3), box=[round(float(v), 3) for v in (x.min(), Y.min(), x.max(), Y.max())], n=len(V), t=len(T))


if __name__ == '__main__':
    made = json.load(open(CUTS + 'made.json')); done = set()
    for n, v in made.items():
        if len(__import__("sys").argv) > 1 and not any(a in v["key"] for a in __import__("sys").argv[1:]): continue
        b = n.split('_')[-3]; k = {'C1717': 'tee', 'SS4500': 'hoodie', '1567': 'hoodie2', 'CT102208': 'jacket', 'NF0A3LGU': 'jacketw', 'FOA402993': 'polo'}.get(b)
        if k and '_f_' in n and v['key'] not in done: done.add(v['key']); print(v['key'], build(v['key'], k, n, n.replace('_f_', '_b_')[:-1] + 'b'))
