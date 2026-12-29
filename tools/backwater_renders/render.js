// node tools/backwater_renders/render.js [names]   needs Playwright. Writes demo/backwater/rack/img/*.webp
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), mt = { html: 'text/html', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp' };
const SIZE = { 'hero-1': [1600, 900, 1.5], 'hero-2': [1600, 900, 1.5], 'hero-3': [1600, 900, 1.5], 'hero-1-phone': [600, 640, 1.8], 'hero-2-phone': [600, 640, 1.8], 'hero-3-phone': [600, 640, 1.8], club: [1000, 860, 1.4], custom: [1000, 860, 1.4], classics: [560, 700, 1.5], mens: [560, 700, 1.5], womens: [560, 700, 1.5], hoodies: [560, 700, 1.5] };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': mt[p.split('.').pop()] || 'application/octet-stream' }); s.end(b); }); }).listen(0, async () => {
  const arg = process.argv.slice(2), draft = arg.includes('draft'), pick = arg.filter(a => a !== 'draft'), names = pick.length ? pick : Object.keys(SIZE), spots = n => path.join(__dirname, 'spots', n + '.json'); fs.mkdirSync(path.join(__dirname, 'spots'), { recursive: true });
  for (const n of names) await (async () => {
    const [w, h, d] = SIZE[n], b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: draft ? 1 : d });
    p.on('pageerror', e => console.log(n, String(e))); p.on('console', m => m.type() === 'error' && console.log(n, m.text()));
    await p.goto(`http://localhost:${srv.address().port}/tools/backwater_renders/render.html?shot=${n}${draft ? '&n=6' : ''}`); await p.waitForSelector('html[data-ready]', { timeout: 580000, state: 'attached' }); const sp = await p.evaluate(() => window.spots || []); if (/^hero/.test(n)) fs.writeFileSync(spots(n), JSON.stringify(sp));
    const png = path.join(require('os').tmpdir(), n + '.png'); await p.screenshot({ path: png, timeout: 60000 }); await b.close();
    if (draft) { fs.copyFileSync(png, `/home/user/rack/r-${n}.png`); console.log(n); return; } const out = path.join(ROOT, 'demo/backwater/rack/img', (/^(classics|mens|womens|hoodies)$/.test(n) ? 'col-' : '') + n + '-v2.webp');
    execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").save(sys.argv[2],quality=80,method=6)', png, out]); console.log(n, fs.statSync(out).size);
  })(); srv.close();
});
