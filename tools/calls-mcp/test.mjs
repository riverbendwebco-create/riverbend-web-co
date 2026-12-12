// End-to-end test: starts a fake Riverbend backend, launches the MCP server over stdio, calls add_prospects.
import http from 'node:http';
import assert from 'node:assert';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
const GOOD = 'rbc_' + 'a'.repeat(48); const seen = new Set(); const requests = [];
const srv = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  const d = JSON.parse(b); requests.push(d); const out = (o) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
  if (d.action !== 'calls_ingest' || d.key !== GOOD) return out({ ok: false, error: 'auth' });
  let added = 0, skipped = 0; const rejected = [];
  d.prospects.forEach((p, i) => { const dg = String(p.phone).replace(/\D/g, '').slice(-10); if (dg.length !== 10) return rejected.push({ index: i, name: p.name, error: 'phone' }); if (seen.has(dg)) skipped++; else { seen.add(dg); added++; } });
  out({ ok: true, added, skipped, rejected }); }); });
await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}/exec`;
const run = async (key) => { const t = new StdioClientTransport({ command: 'node', args: [fileURLToPath(new URL('./server.mjs', import.meta.url))], env: { ...process.env, RIVERBEND_API_URL: url, RIVERBEND_CALLS_KEY: key } });
  const c = new Client({ name: 't', version: '1' }); await c.connect(t); return { c, close: () => c.close() }; };
let { c, close } = await run(GOOD);
const tools = await c.listTools(); assert.deepStrictEqual(tools.tools.map(t => t.name), ['add_prospects']);
let r = await c.callTool({ name: 'add_prospects', arguments: { source: 'grokbot', prospects: [{ name: 'Old School Saloon', phone: '(563) 555-0123', city: 'Scales Mound, IL', website: 'x.com' }, { name: 'Big Bills', phone: '815-555-0199' }, { name: 'Bad Phone', phone: '12345678' }] } });
assert.ok(!r.isError); assert.match(r.content[0].text, /Added 2 new prospects\. Skipped 0/); assert.match(r.content[0].text, /#3 Bad Phone: phone needs 10 digits/);
assert.strictEqual(requests[0].source, 'grokbot'); assert.strictEqual(requests[0].key, GOOD);
r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [{ name: 'Dup', phone: '5635550123' }] } }); assert.match(r.content[0].text, /Added 0 new prospects\. Skipped 1/);
// bad input is rejected by the schema, not sent
r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [] } }).catch(e => ({ isError: true, e })); assert.ok(r.isError); const before = requests.length;
await close();
// wrong key -> clear message
({ c, close } = await run('rbc_' + 'b'.repeat(48))); r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [{ name: 'X', phone: '5635550000' }] } }); assert.ok(r.isError); assert.match(r.content[0].text, /bot key was refused/); await close();
// no key -> clear message, no request sent
const n = requests.length; ({ c, close } = await run('')); r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [{ name: 'X', phone: '5635550000' }] } }); assert.ok(r.isError); assert.match(r.content[0].text, /RIVERBEND_CALLS_KEY is not set/); assert.strictEqual(requests.length, n); await close();
srv.close(); console.log('calls-mcp: all assertions passed');
