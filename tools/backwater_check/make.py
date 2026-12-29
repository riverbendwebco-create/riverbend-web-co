#!/usr/bin/env python3
"""Development only: a page that shows every product photo three ways, original, cutout and
rendered, so a bad outline can be seen at once.   python3 tools/backwater_check/make.py OUT_FOLDER
Nothing here is linked from the site and the output is not committed."""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../..'); sys.path.insert(0, ROOT + '/tools')
from backwater_cutouts import MEDIA, stem
import backwater_hats as hats
RACK = ROOT + '/demo/backwater/rack/'; OUT = os.path.abspath(sys.argv[1]); C, N = 300, 36


def sheet(a):
    i, part, src = a; o = Image.new('RGB', (C * 6, C * 6), '#fff'); k = Image.new('RGBA', (C * 6, C * 6), (0, 0, 0, 0))
    for n, q in enumerate(part):
        at = (n % 6 * C, n // 6 * C); p = Image.open(MEDIA + src[q['id']]).convert('RGB'); p.thumbnail((C, C), Image.LANCZOS); o.paste(p, (at[0] + (C - p.width) // 2, at[1] + (C - p.height) // 2))
        c = Image.open(RACK + ('h/v2/' if q.get('hat') else 'cut/v2/') + q['id'] + '.webp').convert('RGBA'); c.thumbnail((C - 16, C - 16), Image.LANCZOS); k.paste(c, (at[0] + (C - c.width) // 2, at[1] + (C - c.height) // 2))
    o.save(f'{OUT}/o{i}.webp', quality=82); k.save(f'{OUT}/c{i}.webp', quality=84)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); cat = json.load(open(RACK + 'catalog.json')); made = json.load(open(RACK + 'cut/v2/made.json'))
    src = {stem(f): f for f in os.listdir(MEDIA)}; src.update({hats.name(f): f for f in os.listdir(MEDIA)}); cells = []; seen = set()
    for p in cat['products']:
        for c in p['colors']:
            if 's' in c:
                for z in 'fb': cells.append(dict(id=c[z], t=p['t'], c=c['n'], side=z, v='Front' if z == 'f' else 'Back', s=c['s'], f=c['f'], b=c['b'], hex=c['hex'], kind=p['kind'], as_=c.get('as')))
            elif 'f' in c:
                for z in 'fb': cells.append(dict(id=c[z], t=p['t'], c=c['n'], v='Front' if z == 'f' else 'Back', flat=1))
            elif 'views' in c:
                for v in c['views']: cells.append(dict(id=v[1], t=p['t'], c=c['n'], v=v[0], hat=1, view=v))
    parts = [cells[i:i + N] for i in range(0, len(cells), N)]
    json.dump(parts, open(OUT + '/cells.json', 'w'))
    draw = '--page' not in sys.argv              # --page: only write the page again
    js = [subprocess.Popen(['node', HERE + '/draw.js', OUT, str(k), '3']) for k in range(3 * draw)]
    if draw:
      with ProcessPoolExecutor(3) as ex: list(ex.map(sheet, [(i, p, src) for i, p in enumerate(parts)]))
    for j in js: assert j.wait() == 0
    keep = ('t', 'c', 'v', 'flat', 'hat', 'as_'); page = open(HERE + '/page.html').read().replace('/*DATA*/[]', json.dumps([{k: q[k] for k in keep if q.get(k)} for q in cells], separators=(',', ':')))
    open(OUT + '/index.html', 'w').write(page); os.remove(OUT + '/cells.json'); print(len(cells), 'pictures', len(parts), 'sheets')
