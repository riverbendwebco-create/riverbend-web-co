"""Remove the Facebook viewer text/icons (bottom-left) from the pig screenshots.
Originals stay untouched in content/originals. The overlay rectangle is replaced with
shavings floor cloned from a floor-only patch of the same photo (same rows, so the
gradient matches). No animal pixels are used or covered; if a body touches the
rectangle only the clear columns are replaced."""
import cv2, numpy as np, sys, glob, os
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
Y0, Y1, X1 = 1235, 1462, 420
def floor_score(patch):
    b, g, r = [patch[..., i].astype(int) for i in range(3)]
    shav = (r > g) & (g > b) & (r > 170) & ((r - b) > 14)
    skin = ((r - g) > 20) & ((g - b) < 32) & (r > 150)
    dark = (patch.mean(2) < 120)
    return (1 - shav.mean()) + 3 * skin.mean() + 3 * dark.mean()
for p in sorted(glob.glob(src + '/past-2024-*.jpg')):
    im = cv2.imread(p); h, w = im.shape[:2]
    gray = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    # columns on the left that hold a dark body (277): leave those alone
    dark_cols = (gray[Y0:Y1, :X1] < 130).sum(0) > 40
    xa = 0
    while xa < X1 and dark_cols[xa]:
        xa += 1
    xa = xa + 30 if xa else 0
    ww = X1 - xa
    best = None
    for sx in range(470, w - ww, 40):
        patch = im[Y0:Y1, sx:sx + ww]
        sc = floor_score(patch)
        if best is None or sc < best[0]:
            best = (sc, sx)
    sx = best[1]
    patch = im[Y0:Y1, sx:sx + ww].copy()
    out = im.copy()
    mask = np.full(patch.shape[:2], 255, np.uint8)
    mask[:3] = 0; mask[:, -1:] = 0
    center = (xa + ww // 2, Y0 + (Y1 - Y0) // 2)
    out = cv2.seamlessClone(patch, out, mask, center, cv2.NORMAL_CLONE)
    if xa:  # a second pig's body sits under the text: white text on dark body, inpaint by threshold
        reg = out[Y0:Y1, :xa]
        m = (cv2.cvtColor(reg, cv2.COLOR_BGR2GRAY) > 150).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((7, 7), np.uint8))
        full = np.zeros(out.shape[:2], np.uint8); full[Y0:Y1, :xa] = m
        out = cv2.inpaint(out, full, 6, cv2.INPAINT_TELEA)
    out = out[:1462]
    cv2.imwrite(os.path.join(dst, os.path.basename(p)), out, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(os.path.basename(p), 'src x', sx, 'score %.3f' % best[0], 'xa', xa)
