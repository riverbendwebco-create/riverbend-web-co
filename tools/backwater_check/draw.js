const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), [OUT, me, of] = process.argv.slice(2);
const mt = { html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp' };
const srv = http.createServer((q, s) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { s.writeHead(e ? 404 : 200, { 'content-type': mt[p.split('.').pop()] || 'application/octet-stream' }); s.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => { console.log(String(e)); process.exit(1); });
  await p.goto(`http://localhost:${srv.address().port}/tools/backwater_check/cells.html`); await p.waitForSelector('html[data-ready]', { state: 'attached' });
  const parts = JSON.parse(fs.readFileSync(OUT + '/cells.json')); for (let i = +me; i < parts.length; i += +of) { const L = parts[i], live = L.map(q => q.flat ? null : q), u = await p.evaluate(async L => { const real = L.filter(Boolean); return real.length ? await window.draw(L.map((q, i) => q || real[0])) : null; }, live); if (u) fs.writeFileSync(`${OUT}/r${i}.webp`, Buffer.from(u.split(',')[1], 'base64')); }
  await b.close(); srv.close();
});
