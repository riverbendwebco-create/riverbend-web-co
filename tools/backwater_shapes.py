#!/usr/bin/env python3
"""Turn a garment's own outline into a hanging 3D shape: rack/shape/<VERSION>/<key>.bin

The outline of the front photo becomes a real mesh edge, so nothing is ever left
showing around a garment. The back photo is bent to the same outline, so front and
back meet at the seams. The inside of the collar or hood is its own piece behind the
hanger, which is why the hook comes up out of the neck instead of floating in front.
Both hoodie blanks were photographed with the top of the hood out of frame. crown() closes
it with a low rounded top made of the hood's own cloth; prints and body are untouched.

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

VERSION = 'v3'
OUT = f'{ROOT}/rack/shape/{VERSION}/'
NECKS = json.load(open(FIX + 'necks.json'))
# size: natural size next to the others. thick: how full it hangs. round: how fast the
# edge rounds over. sleeve: how far a short sleeve drops. crown: how far the
# hood rises above the photo (pixels). slump: how much a hood settles under its own weight.
# rim: first photo row of the back of the hood worth using. arms: long sleeves with a gap beside the body.
PROFILE = {
    'tee': dict(size=1, thick=.05, round=.075, sleeve=.24), 'polo': dict(size=1.04, thick=.055, round=.075, sleeve=.2),
    'hoodie': dict(size=1, thick=.078, round=.085, crown=44, slump=.93, rim=2, arms=1, rest=(.215, .27), under=62), 'hoodie2': dict(size=1.05, thick=.078, round=.085, crown=46, slump=.86, rim=9, arms=1, rest=(.15, .22), under=62),
    'jacket': dict(size=1.07, thick=.09, round=.08, arms=1), 'jacketw': dict(size=1.1, thick=.075, round=.075, arms=1),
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


def body(m):
    """Outer outline with the gaps between sleeves and body closed. The gaps differ between
    the front and back photo (open, closed, longer), so matching them bends the print."""
    f = nd.binary_fill_holes(m[::3, ::3]).astype('uint8'); top = 60 + 330
    f[top:] = cv2.morphologyEx(np.pad(f, 120), cv2.MORPH_CLOSE, np.ones((1, 75), 'uint8'))[120:-120, 120:-120][top:]
    C = cv2.findContours(f, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]
    return thin(nd.gaussian_filter1d(max(C, key=cv2.contourArea)[:, 0].astype(float) + .5 - 60, 3, axis=0, mode='wrap'))


def crown(o, neck, m, h):
    """Close a hood the photo cut off. Returns the new outline, opening, mask and, for every
    point above the photo, the place in the photo its cloth comes from."""
    cap = np.where(o[:, 1] < 1.5)[0]; L, R = o[cap, 0].min(), o[cap, 0].max(); E = 2.35
    n0 = np.array([p for p in neck if p[1] > 1]); order = neck[neck[:, 1] <= 1][:, 0]; l, r = order.min(), order.max()
    arc = lambda a, b, n: np.c_[(a + b) / 2 - (b - a) / 2 * np.sign(np.cos(t := np.linspace(0, np.pi, n))) * np.abs(np.cos(t)) ** (2 / E), -h * np.abs(np.sin(t)) ** (2 / E)]
    top = arc(L, R, 48); i = np.argmin(np.where(o[:, 1] < 1.5, o[:, 0], 1e9)); q = np.roll(o, -i, 0)      # start at the left end of the cut
    rest = q[q[:, 1] >= 1.5]; k = np.argmax(np.hypot(*(np.roll(rest, -1, 0) - rest).T)); rest = np.roll(rest, -k - 1, 0)      # break where the cut was
    if abs(rest[0, 0] - R) > abs(rest[0, 0] - L): rest = rest[::-1]
    new = np.vstack([top, rest]); new = new if cv2.contourArea(np.float32(new), True) * cv2.contourArea(np.float32(o), True) > 0 else new[::-1]
    lip = arc(l, r, 40); lip[:, 1] *= 1.03; s0 = n0 if abs(n0[0, 0] - r) < abs(n0[0, 0] - l) else n0[::-1]
    seg = np.r_[0, np.cumsum(np.hypot(*np.diff(np.vstack([new, new[:1]]), axis=0).T))]; at = np.arange(0, seg[-1], 2.)     # round off the join
    fine = np.c_[[np.interp(at, seg, np.r_[new[:, a], new[0, a]]) for a in (0, 1)]].T; w = np.clip((70 - fine[:, 1:]) / 30, 0, 1)
    fine = fine * (1 - w) + nd.gaussian_filter1d(fine, 9, axis=0, mode='wrap') * w; new = thin(fine)
    m = m.copy(); f = np.zeros_like(m); cv2.fillPoly(f, [np.int32((fine + 60) * 3)], 1); m[:(70 + 60) * 3] = f[:(70 + 60) * 3]
    def source(V):
        S = V.copy(); up = V[:, 1] < 0; y = np.minimum(-V[up, 1] / h, 1); w = np.maximum(1 - y ** E, 0) ** (1 / E)
        x = [(L + R) / 2 - (R - L) / 2 * w, (l + r) / 2 - (r - l) / 2 * w, (l + r) / 2 + (r - l) / 2 * w, (L + R) / 2 + (R - L) / 2 * w]
        S[up, 0] = [np.interp(p, np.maximum.accumulate([a + i * 1e-3 for i, a in enumerate(c)]), [L + 3, l, r, R - 3]) for p, *c in zip(V[up, 0], *x)]
        S[up, 1] = 1.5 + y * h * .55; return S
    height = lambda x: h * np.maximum(1 - np.minimum(np.abs(x - (L + R) / 2) / ((R - L) / 2), 1) ** E, 0) ** (1 / E)
    return new, np.vstack([lip, s0]), m, source, height


def build(key, kind, front, back):
    """key: name of the shape. front, back: cutout stems of the photos to measure."""
    P = PROFILE[kind]; an = OV.get('anchor', {}).get(key, {})
    outer, holes, m = solid(front); o = thin(outer); hs = [thin(h) for h in holes]
    neck = np.array(next(v for k, v in NECKS.items() if k in front and (k[0] == '_' or front.startswith(k)) and (k[0] != '_' or not any(x in front and x[0] != '_' for x in NECKS))), float)
    flat_o, flat_m = body(m) if 'arms' in P else o, m
    if 'crown' in P: o, neck, m, source, height = crown(o, neck, m, P['crown'])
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
    grid = np.array([(x + (j % 2) * g / 2, y) for j, y in enumerate(np.arange(-60 if 'crown' in P else 0, 905, g * .87)) for x in np.arange(0, 900, g)])
    grid = grid[at(grid)]; grid = grid[(dist(grid) > 36) & (cKDTree(rim).query(grid)[0] > 7)]
    V = np.vstack([edge, rim, rings, grid]); T = Delaunay(V).simplices; c = V[T].mean(1); T = T[at(c)]; c = V[T].mean(1)
    a, b, d = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; area = (b[:, 0] - a[:, 0]) * (d[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (d[:, 0] - a[:, 0])
    T[area > 0] = T[area > 0][:, ::-1]; T = T[np.abs(area) > .5]; c = V[T].mean(1); In = inside(c)      # counter-clockwise once y points up

    # the back photo, bent to the same outline
    bo, _, bm = solid(back); bo = body(bm) if 'arms' in P else thin(bo); bo[:, 0] = -bo[:, 0]; bo = bo[::-1]; fo = flat_o
    lo, hi, bl, bi = fo.min(0), fo.max(0), bo.min(0), bo.max(0); norm = (bo - bl) / (bi - bl) * (hi - lo) + lo
    k = max(1, len(fo) // 220); match = dtw(fo, norm)[::k]; src = fo[::k]
    match = nd.gaussian_filter1d(match, 1, axis=0, mode='wrap') * .5 + match * .5
    at_b, at_f = V.copy(), V
    if 'crown' in P:                                          # the hood's own top edge goes to the top of the crown
        t = height(V[:, 0]); y1 = 95.; u = V[:, 1] < y1; r0 = P['rim'] * np.minimum(1, t / P['crown'] * 1.6)
        at_b[u, 1] = np.where(t[u] > 0, y1 - (y1 - r0[u]) * np.clip((y1 - V[u, 1]) / (y1 + t[u]), 0, 1), V[u, 1]); at_f = source(V)
    warp = RBFInterpolator(src, match - src, smoothing=30, kernel='thin_plate_spline')(at_b) + at_b
    ub = (warp - lo) / (hi - lo) * (bi - bl) + bl; ub[:, 0] = -ub[:, 0]

    mid = next((v for k, v in CENTER.items() if key.startswith(k)), 448) + an.get('x', 0); s = P['size'] / 900
    x, y = (V[:, 0] - mid) * s, V[:, 1] * s
    # seams: everything on the outline except the hem, the cuffs, the sleeve ends and the neck
    low = V[:, 1].max(); e = np.arange(len(edge)); ex, ey = V[e].T
    t = np.vstack([np.roll(o, -2, 0) - np.roll(o, 2, 0)] + [np.zeros_like(h) for h in hs]); t = np.abs(t) / (np.hypot(*t.T)[:, None] + 1e-6)
    open_ = ((ey > low - 26) & (t[:, 0] > .8)) | inside(V[e] + [0, 3]) | inside(V[e] + [0, 8])
    if 'sleeve' in P: open_ |= (np.abs(ex - mid) > 285) & (ey > 190) & (t[:, 0] > .75)       # sleeve ends
    if 'crown' in P: open_ &= ey > 0
    d = cKDTree(V[e][~open_]).query(V)[0] * s
    if 'crown' in P: q = np.clip(-V[:, 1] / P['crown'], 0, 1); d = d + .12 * q * q * (3 - 2 * q)      # the top of the hood opens smoothly to its full depth
    r = np.clip(d / P['round'], 0, 1); full = np.sqrt(1 - (1 - r) ** 2) * .62 + (1 - np.exp(-d / .11)) * .5
    zf = P['thick'] * full * (.86 + .22 * np.clip(y / .8, 0, 1)); zb = zf * .82
    if 'sleeve' in P:
        rx, w = np.abs(x) - .28, np.clip((np.abs(x) - (.272 + .03 * np.clip((.42 - y) / .3, 0, 1)) + .015) / .13, 0, 1); w = np.where(y > .5, 0, w * w * (3 - 2 * w)); th = w * P['sleeve']; ry = y - .1
        x, y = np.sign(x) * (.28 + rx * np.cos(th) - ry * np.sin(th)), .1 + ry * np.cos(th) + rx * np.sin(th)
    if 'slump' in P:                                          # the hood settles; the shoulders beside it stay put
        w = np.clip((.235 - np.abs(x)) / .05, 0, 1); y0 = 125 * s; y = np.where(y < y0, y0 - (y0 - y) * (1 - (1 - P['slump']) * w), y)
    # hood: rest and under say where the shoulders start beside the hood
    # hang it: the shoulders rest on the wood
    top = {}
    for i in range(len(o)):
        if P.get('under', -9) < V[i, 1] < 330: q = round(abs(x[i]) / .01); top[q] = min(top.get(q, 9), y[i])
    qx = np.array(sorted(top)); ty = np.array([top[q] for q in qx]); qx = qx * .01
    lo_, hi_ = P.get('rest', (.13, .2)); near = (qx > lo_) & (qx < hi_); lift = np.max(wood_top(qx[near]) + ty[near]) + .024 + an.get('y', 0)
    R_ = np.arange(lo_, .3, .01); Y = lift - y; flat = np.interp(R_, qx, lift - ty); bad = np.where(flat < wood_top(R_) + .018)[0]
    half = min(.255, lo_ + .01 * bad[0] if len(bad) else .255) * an.get('wood', 1)
    zi = -zb + .007; wide = In
    if 'crown' in P:                                          # the rim of the hood sweeps back to meet the hood behind the hook
        w = np.clip((14 - V[:, 1]) / (P['crown'] * .75 + 14), 0, 1); w = w * w * (3 - 2 * w); zf = zf * (1 - w) + (zi + .004) * w
        near = np.array([cv2.pointPolygonTest(path, (float(a), float(b)), True) for a, b in c]); wide = (near > -46) & (c[:, 1] < 125)      # and the lining runs on behind the rim
    os.makedirs(OUT, exist_ok=True)
    fr, inn = T[~In], T[wide]; bk = T[:, ::-1]
    with open(OUT + key + '.bin', 'wb') as f:
        np.array([len(V), fr.size, bk.size, inn.size], 'uint32').tofile(f)
        for a in (x, Y, zf, -zb, zi): (a * 10000).round().astype('int16').tofile(f)
        for a in (at_f, ub): (np.clip(np.c_[a[:, 0] / 900, 1 - a[:, 1] / 900], 0, 1) * 65535).round().astype('uint16').tofile(f)
        for a in (fr, bk, inn): a.astype('uint16').tofile(f)
    return dict(wood=round(float(half / .255), 3), box=[round(float(v), 3) for v in (x.min(), Y.min(), x.max(), Y.max())], n=len(V), t=len(T))


if __name__ == '__main__':
    import sys                                               # python3 tools/backwater_shapes.py [part of a shape name ...]
    made = json.load(open(CUTS + 'made.json')); want = sys.argv[1:]; done = json.load(open(OUT + 'shapes.json')); seen = set()
    for n, v in made.items():
        b = n.split('_')[-3]; k = {'C1717': 'tee', 'SS4500': 'hoodie', '1567': 'hoodie2', 'CT102208': 'jacket', 'NF0A3LGU': 'jacketw', 'FOA402993': 'polo'}.get(b); key = v['key']
        if not k or '_f_' not in n or key in seen or want and not any(a in key for a in want): continue
        seen.add(key); done[key] = build(key, k, n, n.replace('_f_', '_b_')[:-1] + 'b'); print(key, done[key])
    json.dump(done, open(OUT + 'shapes.json', 'w'), separators=(',', ':'))
