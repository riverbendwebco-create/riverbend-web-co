"""Logo extraction + show-result crops from the Facebook-viewer screenshots (originals untouched)."""
import cv2, numpy as np, sys, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
# ---- logo: white lettering + solid pink pig only (flames dropped) ----
im = cv2.imread(src + '/logo-reference.jpg')[152:908]
b, g, r = [im[..., i].astype(int) for i in range(3)]
white = np.minimum(np.minimum(r, g), b) > 185
pig = (abs(r - 255) < 40) & (abs(g - 14) < 45) & (abs(b - 140) < 45)
m = (white | pig).astype(np.uint8)
m[:, :410] = 0; m[:, 1130:] = 0
n, lab, st, _ = cv2.connectedComponentsWithStats(pig.astype(np.uint8) & m, 8)
big = 1 + int(np.argmax(st[1:, 4]))
keep = (white.astype(np.uint8) & m) | (lab == big).astype(np.uint8)
ys, xs = np.where(keep > 0)
x0, x1, y0, y1 = xs.min() - 8, xs.max() + 8, ys.min() - 8, ys.max() + 8
rgba = np.dstack([im[..., ::-1], keep * 255]).astype(np.uint8)[y0:y1, x0:x1]
a = cv2.GaussianBlur(rgba[..., 3], (3, 3), 0); rgba[..., 3] = a
Image.fromarray(rgba).save(dst + '/logo.png')
print('logo', rgba.shape)
# ---- results (crop boxes in the 1536x1067 screenshot frame) ----
G = (131, 28, 1406, 1062)
crops = {258: (368, 30, 1168, 1067), 259: (368, 30, 1168, 1067), 257: (182, 0, 1354, 1067), 260: G, 261: G, 262: G, 263: G, 264: G,
         265: (344, 88, 1190, 1062), 266: (28, 88, 1504, 1062)}
# (box in ORIGINAL frame coords) of viewer text to inpaint: page counter and name/date line
fixes = {258: [(368, 915, 800, 985), (560, 40, 780, 100)], 259: [(368, 915, 800, 985), (560, 40, 780, 100)], 260: [(560, 40, 780, 110), (131, 900, 420, 1000)], 261: [(560, 40, 780, 110), (131, 900, 420, 1000)],
         262: [(560, 40, 780, 110), (131, 900, 420, 1000)], 263: [(560, 40, 780, 110), (131, 900, 420, 1000)],
         264: [(560, 40, 780, 110), (131, 900, 420, 1000)], 265: [(560, 40, 780, 110), (344, 925, 500, 1030)],
         266: [(660, 40, 860, 110), (28, 925, 330, 1030)], 257: [(560, 40, 800, 100)]}
for k, box in crops.items():
    full = cv2.imread(f'{src}/show-results-reference-{k}.jpg')
    mask = np.zeros(full.shape[:2], np.uint8)
    for (x0, y0, x1, y1) in fixes.get(k, []):
        reg = full[y0:y1, x0:x1]
        gg = cv2.cvtColor(reg, cv2.COLOR_BGR2GRAY)
        hsv = cv2.cvtColor(reg, cv2.COLOR_BGR2HSV)
        t = ((gg > 200) & (hsv[..., 1] < 50)).astype(np.uint8) * 255
        mask[y0:y1, x0:x1] = cv2.dilate(t, np.ones((7, 7), np.uint8))
    out = cv2.inpaint(full, mask, 5, cv2.INPAINT_TELEA) if mask.any() else full
    x0, y0, x1, y1 = box
    cv2.imwrite(f'{dst}/result-{k}.jpg', out[y0:y1, x0:x1], [cv2.IMWRITE_JPEG_QUALITY, 95])
print('results ok')
