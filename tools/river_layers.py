#!/usr/bin/env python3
"""Turn the five river reference images into 2.5D layers for the preview.
For each image: color (webp), a sky plate with the land painted out (webp), and a data map (png):
  R = disparity (near = bright), G = water mask, B = land mask (0 = sky).
Depth is built from the scene geometry: a ground plane below the horizon, the sky far away, and cliffs and
trees standing at the riverbank (they take the depth of the water's edge below them).
Usage: python3 tools/river_layers.py <img1> ... <img5>"""
import sys, cv2, numpy as np, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'preview' / 'river' / 'scene'
W, H = 1672, 941
S = {
 1: dict(yh=222, zn=170, V=0,   # high overlook, misty valley
   sky=[(0,222),(100,215),(250,215),(400,222),(600,222),(800,222),(950,220),(1100,215),(1200,212),(1300,208),(1400,203),(1500,195),(1600,185),(1672,180)],
   water=[(1000,305),(960,318),(990,330),(960,345),(800,362),(710,378),(720,392),(860,405),(950,425),(990,455),(1020,500),(1015,520),(870,560),(720,600),(560,630),(450,660),(340,690),(330,710),(420,745),(600,800),(800,860),(980,941),
          (1672,941),(1672,895),(1450,835),(1250,790),(1080,755),(1010,715),(1060,680),(1200,630),(1310,575),(1365,530),(1330,500),(1240,460),(1100,425),(950,400),(910,388),(950,375),(1020,345),(1100,325),(1130,315),(1050,305)]),
 2: dict(yh=205, zn=110, V=0,   # rapids below the overlook
   sky=[(0,160),(100,160),(200,175),(300,185),(400,195),(500,205),(600,210),(700,208),(800,205),(900,200),(950,195),(1050,175),(1150,170),(1250,153),(1350,152),(1400,140),(1450,125),(1500,108),(1560,100),(1600,95),(1672,85)],
   water=[(760,280),(720,285),(650,295),(760,300),(850,310),(870,335),(820,345),(700,360),(610,380),(640,395),(760,410),(820,440),(900,470),(1000,510),(1040,530),(1000,560),(850,580),(700,595),(530,615),(400,640),(280,665),(240,690),(200,720),(250,941),
          (950,941),(980,850),(930,770),(1000,730),(1150,705),(1260,680),(1350,650),(1400,610),(1500,580),(1560,540),(1520,480),(1460,460),(1300,445),(1200,430),(1050,410),(900,395),(830,385),(860,365),(980,345),(1050,330),(1060,320),(980,310),(900,300),(800,285)]),
 3: dict(yh=218, zn=90, V=0,    # winding river, rocks in front
   sky=[(0,150),(100,150),(200,160),(300,175),(400,190),(500,205),(600,215),(700,218),(800,215),(900,205),(1000,195),(1100,175),(1200,160),(1300,150),(1400,140),(1450,120),(1500,100),(1550,95),(1600,90),(1672,85)],
   water=[(720,290),(690,292),(760,300),(740,312),(800,325),(900,340),(990,355),(900,370),(820,390),(700,400),(620,410),(680,425),(750,445),(790,470),(880,495),(980,520),(990,530),(900,550),(780,570),(700,585),(760,610),(790,625),(700,635),(500,645),(300,660),(180,680),(150,700),(200,760),(250,800),(300,860),(330,941),
          (780,941),(820,850),(900,800),(1000,740),(1100,700),(1200,665),(1300,640),(1380,620),(1420,590),(1480,560),(1550,540),(1560,500),(1450,480),(1350,465),(1250,455),(1100,445),(950,432),(840,425),(900,405),(1000,390),(1080,375),(1100,365),(1000,345),(880,330),(780,315),(740,300)]),
 4: dict(yh=290, zn=7, V=800, vx=[(0,450),(900,1672)],   # down at the river, cliffs right
   sky=[(0,0),(380,0),(380,50),(300,110),(310,170),(300,200),(250,225),(300,240),(400,250),(500,275),(600,290),(700,285),(800,285),(900,265),(1000,240),(1050,235),(1100,245),(1150,235),(1200,215),(1250,195),(1300,185),(1400,170),(1500,150),(1550,130),(1600,115),(1672,110)],
   water=[(720,385),(800,380),(880,395),(860,410),(830,420),(760,435),(600,440),(450,445),(400,455),(420,475),(480,500),(560,540),(620,580),(700,600),(740,630),(700,660),(600,700),(500,720),(400,770),(300,800),(200,830),(100,850),(0,860),(0,941),
          (1672,941),(1672,560),(1600,555),(1500,535),(1300,510),(1100,495),(900,475),(860,465),(900,450),(950,440),(960,430),(920,420),(900,400)]),
 5: dict(yh=380, zn=7, V=800, vx=[(0,520),(800,1672)],   # calm water at eye level
   sky=[(0,0),(620,0),(610,60),(520,130),(400,200),(380,230),(300,250),(250,260),(290,300),(350,320),(400,350),(500,355),(600,360),(700,355),(750,370),(800,360),(900,335),(1000,318),(1100,312),(1150,300),(1180,270),(1220,255),(1260,210),(1290,160),(1340,140),(1420,90),(1460,85),(1520,60),(1580,45),(1640,40),(1672,45)],
   water=[(330,560),(450,540),(600,520),(800,500),(830,490),(900,485),(1100,490),(1300,495),(1672,505),(1672,941),(600,941),(580,900),(560,800),(450,770),(330,720),(250,690),(200,650),(240,620),(300,600),(350,585)]),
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
            top = int(np.argmax(col)) if col.any() else H - 1    # no water in this column (a foreground tree): stand it on the bottom row
            zc = zg[top]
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
for i, p in enumerate(sys.argv[1:6], 1): build(i, p)
print('ok', sorted(x.name for x in OUT.iterdir()))
