"""Cuts the photos out of Ray's Our Story design (tools/backwater_story_art/1.webp to 9.webp, Dec 30, 2026) at double size.
The words painted over the lake photo are taken out, because the page has them as real text.
Run from tools/: python3 backwater_story_photos.py sr.onnx"""
import sys
import cv2
import numpy as np
from PIL import Image
from backwater_zoom import double
IMG = '../demo/backwater/rack/img/'
art = lambda n: np.asarray(Image.open(f'backwater_story_art/{n}.webp').convert('RGB'))


def save(a, n, q=80): Image.fromarray(a.clip(0, 255).round().astype('uint8')).save(f'{IMG}{n}.webp', quality=q, method=6); print(n, a.shape)


if __name__ == '__main__':
    import onnxruntime as ort
    model = ort.InferenceSession(sys.argv[1])
    for n, box, name in ((2, (103, 381, 640, 989), 'story-hat'), (5, (723, 96, 1261, 704), 'story-concert'), (7, (103, 97, 640, 705), 'story-patch')):
        x, y, X, Y = box; save(double(art(n)[y:Y, x:X].copy(), model), name)
    a = art(1)[85:711].copy(); h, w = a.shape[:2]; m = np.zeros((h, w), np.uint8)
    for x, y, X, Y in ((90, 90, 610, 540),):
        g = a[y:Y, x:X].max(2).astype(int); m[y:Y, x:X] = (g - cv2.morphologyEx(g.astype(np.uint8), cv2.MORPH_OPEN, np.ones((41, 41), np.uint8)) > 12) * 255
    m[:, 612:] = 0; m[:, :90] = 0; m = cv2.dilate(m, np.ones((7, 7), np.uint8)); b = cv2.inpaint(a, m, 5, cv2.INPAINT_TELEA).astype(np.float32)
    xx = np.arange(w)[None, :, None]; soft = cv2.GaussianBlur(b, (0, 0), 7); k = np.clip((620 - xx) / 60, 0, 1) * (cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 9)[..., None] > .02); b = b * (1 - k) + soft * k
    d = np.clip((xx - 60) / 420, 0, 1); b = np.array([6, 8, 7]) * (1 - d) + b * d
    L = double(b.clip(0, 255).astype(np.uint8), model); L = L.mean(2, keepdims=True).repeat(3, 2) * .97 + L * .03
    save(L, 'story-lake', 76); save(L[:, 2 * 668:], 'story-lake-phone', 78)
