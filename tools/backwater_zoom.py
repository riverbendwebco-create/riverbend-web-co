#!/usr/bin/env python3
"""Double-size hat photos for the zoom on the hat viewer: rack/h/<VERSION>/<name>-x.webp.

The photos are about 1,250 pixels wide, which goes soft at 3x zoom. Lettering, patches and
seams are redrawn at twice the size by an open source model (Real-ESRGAN general x4 v3,
BSD-3), run on this computer. Plain cloth keeps the photo's own weave, because the model
would exaggerate it. Shapes, words and colors are not changed. Look at each result.
Run it after backwater_hats.py for any new or replaced hat photo:
    python3 tools/backwater_zoom.py sr.onnx            (every hat in the catalog without one)
    python3 tools/backwater_zoom.py sr.onnx name ...   (only these photos)
sr.onnx is the model's published weights (realesr-general-x4v3.pth) saved as ONNX.
"""
import json, os, sys
import cv2
import numpy as np
from PIL import Image
import backwater_hats as hats


def double(c, model, t=128, p=12):
    a = c.astype(np.float32) / 255; h, w = a.shape[:2]
    s = cv2.GaussianBlur(a, (0, 0), 2.2); g = max((np.hypot(cv2.Sobel(s[..., k], cv2.CV_32F, 1, 0), cv2.Sobel(s[..., k], cv2.CV_32F, 0, 1)) for k in range(3)), key=lambda m: m.mean())
    m = cv2.GaussianBlur(np.clip((g - .12) / .2, 0, 1), (0, 0), 1.2)                   # where the lettering, patches and seams are
    own = cv2.resize(a, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC); own = own + .55 * (own - cv2.GaussianBlur(own, (0, 0), 1.6))      # the cloth: the photo itself, a little crisper
    fine = own.copy(); b = np.pad(a, ((p, p + t), (p, p + t), (0, 0)), 'reflect')
    for y in range(0, h, t):
        for x in range(0, w, t):
            if m[y:y + t, x:x + t].max() < .05: continue
            r = model.run(None, {'x': b[y:y + t + 2 * p, x:x + t + 2 * p].transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)[p * 4:(p + t) * 4, p * 4:(p + t) * 4]
            q = fine[y * 2:(y + t) * 2, x * 2:(x + t) * 2]; q[:] = cv2.resize(r, (t * 2, t * 2), interpolation=cv2.INTER_AREA)[:q.shape[0], :q.shape[1]]
    m = cv2.resize(m, (w * 2, h * 2))[..., None] * .72
    return (fine * m + own * (1 - m)).clip(0, 1) * 255


def save(f, model):
    n, a, c = hats.lift(f); A = cv2.resize(a.astype(np.float32), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC).clip(0, 1)
    Image.fromarray(np.dstack([double(c, model), A * 255]).round().astype('uint8'), 'RGBA').save(f'{hats.OUT}{n}-x.webp', quality=76, method=4, exact=True); return n


if __name__ == '__main__':
    import onnxruntime as ort
    model = ort.InferenceSession(sys.argv[1]); cat = json.load(open(f'{hats.ROOT}/rack/catalog.json'))
    want = sys.argv[2:] or [v[1] for p in cat['products'] if p.get('hat') for c in p['colors'] for v in c.get('views', []) if not os.path.exists(f'{hats.OUT}{v[1]}-x.webp')]
    files = {hats.name(f): f for f in os.listdir(hats.MEDIA)}
    for n in dict.fromkeys(want): print(save(files[n], model), os.path.getsize(f'{hats.OUT}{n}-x.webp') // 1000, 'KB', flush=True)
