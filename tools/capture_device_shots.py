#!/usr/bin/env python3
"""Capture website screenshots for device mockups at the REAL browser size of each device.

RULE (see WEBSITE_BUILD_RULES.md, Device mockups): never use a third-party screenshot service, a
guessed crop or a resized full-page image inside a MacBook, iMac or iPhone frame. Capture it here, in
headless Chrome, at the device's own viewport, and size the frame to the same aspect ratio.

  MacBook          viewport 1440 x 902  (scale 1)  -> preview/river/devices/<name>.webp
                   = the 935 x 586 screen opening of the official MacBook frame image, macbook-frame.png
  iPhone 15        viewport  393 x 798  (scale 2, mobile UA, touch)  -> preview/river/devices/<name>-m.webp
                   (852 pt screen minus the 54 pt status bar that the frame draws itself)

Needs: python3 -m pip install playwright, Google Chrome, and cwebp (brew install webp).
Run:   python3 tools/capture_device_shots.py            (all)   or   ... cypher ghost
"""
import pathlib, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'preview' / 'river' / 'devices'
MAC = dict(viewport={'width': 1440, 'height': 902}, device_scale_factor=1)
IPH = dict(viewport={'width': 393, 'height': 798}, device_scale_factor=2, is_mobile=True, has_touch=True,
           user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1')
SITES = {
    'cypher': 'https://cypher-llc.com/', 'ghost': 'https://ghostplatform.ai/',
    'cosmo': 'https://cosmoplatform.ai/', 'chefnerd': 'https://chefnerdai.com/', 'tinyapp': 'https://tinyappcode.com/',
    's-restaurant': 'https://riverbendwebco.com/demo/?d=sample-restaurant',
    's-bar': 'https://riverbendwebco.com/demo/?d=sample-bar',
    's-trade': 'https://riverbendwebco.com/demo/?d=sample-trade',
    's-auto': 'https://riverbendwebco.com/demo/?d=sample-auto',
}

def to_webp(png, dest):
    subprocess.run(['cwebp', '-quiet', '-q', '84', str(png), '-o', str(dest)], check=True)

def main(names):
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p, tempfile.TemporaryDirectory() as tmp:
        b = p.chromium.launch(channel='chrome', headless=True)
        for suffix, args in (('', MAC), ('-m', IPH)):
            ctx = b.new_context(**args)
            for n in names:
                pg = ctx.new_page()
                try:
                    pg.goto(SITES[n], wait_until='load', timeout=60000)
                except Exception as e:
                    print('slow load', n, suffix, str(e)[:50])
                pg.wait_for_timeout(4000)
                w = pg.evaluate('document.documentElement.scrollWidth')
                if w > args['viewport']['width'] + 1:
                    print('WARNING', n, suffix, 'page is wider than the device viewport:', w)
                png = pathlib.Path(tmp) / f'{n}{suffix}.png'
                pg.screenshot(path=str(png))
                to_webp(png, OUT / f'{n}{suffix}.webp')
                print('saved', n + suffix)
                pg.close()
            ctx.close()
        b.close()

if __name__ == '__main__':
    main(sys.argv[1:] or list(SITES))
