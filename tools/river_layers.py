#!/usr/bin/env python3
"""Turn the four river reference images into 2.5D layers for the preview.
For each image: color (webp), a sky plate with the land painted out (webp), and a data map (png):
  R = disparity (near = bright), G = water mask, B = land mask (0 = sky).
Depth is built from the scene geometry: a ground plane below the horizon, the sky far away, and cliffs and
trees standing at the riverbank (they take the depth of the water's edge below them).
Usage: python3 tools/river_layers.py <img1> <img2> <img3> <img4>"""
import sys, cv2, numpy as np, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'preview' / 'river' / 'scene'
W, H = 1672, 941
S = {
 1: dict(yh=296, zn=170, V=0,
   sky=[(0,300),(400,300),(800,296),(1672,292)],
   water=[(230,941),(470,860),(700,760),(900,700),(1030,640),(1090,610),(1120,570),(1110,540),(1080,515),(1030,490),(960,475),(840,470),(820,455),(900,440),(1040,430),(1120,418),(1200,400),(1320,398),(1250,420),(1150,445),(1100,465),(1180,480),(1300,500),(1400,530),(1470,600),(1500,670),(1490,720),(1420,780),(1330,850),(1210,941)]),
 2: dict(yh=252, zn=110, V=0,
   sky=[(0,235),(700,240),(1150,255),(1250,265),(1400,215),(1540,170),(1672,150)],
   water=[(0,915),(300,800),(530,735),(700,665),(785,625),(800,585),(770,545),(690,520),(590,440),(640,425),(760,410),(860,385),(960,365),(1060,350),(1080,360),(980,385),(860,425),(830,445),(880,465),(1000,480),(1150,520),(1300,570),(1420,640),(1500,730),(1540,830),(1560,941),(0,941)]),
 3: dict(yh=310, zn=7, V=800, vx=[(0,440),(1110,1672)],
   sky=[(0,0),(220,0),(230,120),(320,225),(390,270),(410,305),(860,305),(1133,290),(1200,253),(1267,207),(1333,160),(1440,107),(1547,53),(1613,0),(1672,0)],
   water=[(0,640),(200,610),(375,575),(520,540),(590,505),(520,480),(460,462),(560,445),(760,440),(1200,445),(1500,460),(1672,470),(1672,941),(0,941)]),
 4: dict(yh=296, zn=7, V=800, vx=[(0,300),(1040,1672)],
   sky=[(0,180),(130,185),(150,280),(160,296),(1040,296),(1060,267),(1093,240),(1133,187),(1200,147),(1267,107),(1333,40),(1400,0),(1672,0)],
   water=[(0,725),(133,682),(333,628),(507,575),(535,545),(470,520),(440,503),(600,500),(900,508),(1100,520),(1250,560),(1400,575),(1672,595),(1672,941),(0,941)]),
}
ZFAR, ZSKY = 6000.0, 6000.0
def poly(pts, closed_bottom=False):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255); return m
def skyline_mask(pts):
    p = [(0, 0)] + pts + [(W, 0)]
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(p, np.int32)], 255); return m
def snap_skyline(img, sky):
    """move the hand-drawn skyline to the strongest edge within 18 px, column by column"""
    g = cv2.GaussianBlur(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.2)
    gy = cv2.Sobel(g, cv2.CV_32F, 0, 1, ksize=3); gx = cv2.Sobel(g, cv2.CV_32F, 1, 0, ksize=3); mag = np.hypot(gx, gy)
    line = np.array([np.argmax(sky[:, x] == 0) if (sky[:, x] == 0).any() else H for x in range(W)])
    new = line.copy()
    for x in range(W):
        y0 = line[x]
        if y0 <= 1 or y0 >= H - 1: continue
        a, b = max(1, y0 - 18), min(H - 1, y0 + 18); seg = mag[a:b, x] * np.exp(-((np.arange(a, b) - y0) / 14.0) ** 2)
        new[x] = a + int(np.argmax(seg))
    new = cv2.medianBlur(new.astype(np.float32).reshape(1, -1), 5).ravel().astype(int) if False else np.convolve(new, np.ones(5) / 5, mode='same').astype(int)
    out = np.zeros((H, W), np.uint8)
    for x in range(W): out[:max(0, new[x]), x] = 255
    return out
def build(n, path):
    c = S[n]; img = cv2.imread(path); assert img.shape[:2] == (H, W), img.shape
    sky = snap_skyline(img, skyline_mask(c['sky']))
    water = poly(c['water']); water[sky > 0] = 0
    land = 255 - sky
    yh, K = c['yh'], c['zn'] * (H - c['yh'])
    ys = np.arange(H, dtype=np.float32)
    zg = np.where(ys > yh + 2, K / np.maximum(ys - yh, 1.0), K / 2.0)            # ground plane
    zg = np.minimum(zg, K / 2.5)
    Z = np.repeat(zg[:, None], W, axis=1)
    if c['V'] > 0:                                                             # cliffs and trees stand on the bank
        wgt = np.zeros(W, np.float32)
        for a0, b0 in c.get('vx', [(0, W)]): wgt[a0:b0] = 1
        wgt = np.convolve(wgt, np.ones(81) / 81, mode='same')
        for x in range(W):
            if wgt[x] <= 0.001: continue
            col = water[:, x] > 0
            if not col.any(): continue
            top = int(np.argmax(col)); zc = zg[top]
            a = max(0, top - c['V'])
            Z[a:top, x] = Z[a:top, x] * (1 - wgt[x]) + np.minimum(Z[a:top, x], zc) * wgt[x]
    Z[sky > 0] = ZSKY
    disp = (1.0 / Z - 1.0 / ZFAR) / (1.0 / (c['zn'] * 0.9) - 1.0 / ZFAR)
    disp = np.clip(disp, 0, 1).astype(np.float32)
    lm = (land > 0).astype(np.float32)                                         # blur inside the land only (keeps the skyline edge)
    num = cv2.GaussianBlur(disp * lm, (0, 0), 4); den = cv2.GaussianBlur(lm, (0, 0), 4) + 1e-4
    disp = np.where(lm > 0, num / den, 0)
    wm = cv2.GaussianBlur(water, (0, 0), 6)
    lmask = cv2.GaussianBlur(land, (0, 0), 0.8)
    # under the sky, carry the land disparity of the skyline up the column so the mesh has no cliff at the skyline
    for x in range(W):
        sk = sky[:, x] > 0
        if sk.any() and not sk.all():
            top = int(np.argmax(~sk)); disp[:top, x] = disp[min(H - 1, top + 3), x]
    data = np.dstack([lmask, wm, (disp * 255).astype(np.uint8)])               # BGR order -> R=disp, G=water, B=land
    # river centre line per row (for the light trail on the water): R = centre x, G = width (both / image width)
    line = np.zeros((H, 4, 3), np.uint8); prev = None
    for y in range(H - 1, -1, -1):
        xs = np.where(water[y] > 0)[0]
        if len(xs) > 3: cx, wd = xs.mean(), xs.max() - xs.min(); prev = (cx, wd)
        elif prev: cx, wd = prev
        else: cx, wd = W / 2, 0
        line[y, :, 2] = int(cx / W * 255); line[y, :, 1] = int(min(wd, W) / W * 255)
    line[..., 2] = cv2.GaussianBlur(line[..., 2], (1, 31), 0); line[..., 1] = cv2.GaussianBlur(line[..., 1], (1, 31), 0)
    cv2.imwrite(str(OUT / f's{n}-line.png'), line)
    cv2.imwrite(str(OUT / f's{n}-data.png'), cv2.resize(data, (W // 2, H // 2), interpolation=cv2.INTER_AREA))
    # sky plate: paint the land out so parallax reveals sky behind the skyline, not a copy of the hills
    small = cv2.resize(img, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    msk = cv2.resize(cv2.dilate(land, np.ones((15, 15), np.uint8)), (W // 4, H // 4), interpolation=cv2.INTER_NEAREST)
    fill = cv2.inpaint(small, msk, 9, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 3)
    a = (cv2.GaussianBlur(sky, (0, 0), 2).astype(np.float32) / 255)[..., None]
    skyp = (img * a + fill * (1 - a)).astype(np.uint8)
    cv2.imwrite(str(OUT / f's{n}-sky.webp'), cv2.resize(skyp, (W // 2, H // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])
    cv2.imwrite(str(OUT / f's{n}.webp'), img, [cv2.IMWRITE_WEBP_QUALITY, 90])
    cv2.imwrite(str(OUT / f's{n}-m.webp'), cv2.resize(img, (1200, 675), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    vis = img.copy(); vis[water > 0] = (vis[water > 0] * 0.5 + np.array([255, 0, 200]) * 0.5).astype(np.uint8); vis[sky > 0] = (vis[sky > 0] * 0.6).astype(np.uint8)
    dv = cv2.applyColorMap((disp * 255).astype(np.uint8), cv2.COLORMAP_TURBO)
    cv2.imwrite(f'/tmp/rv2/check{n}.jpg', cv2.resize(np.hstack([vis, dv]), (1600, 450)))
for i, p in enumerate(sys.argv[1:5], 1): build(i, p)
print('ok', sorted(x.name for x in OUT.iterdir()))
