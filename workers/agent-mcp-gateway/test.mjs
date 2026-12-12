// Runs the Worker behind a local HTTP server and talks to it with the official MCP client (Streamable HTTP).
import http from 'node:http'; import assert from 'node:assert';
import worker, { keyFrom } from './worker.js';
import { Client } from '../../tools/agent-mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { StreamableHTTPClientTransport } from '../../tools/agent-mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/streamableHttp.js';
const GOOD = 'rbk_' + 'a'.repeat(48), seen = new Set(), calls = [];
const fakeBackend = async (u, init) => { const d = JSON.parse(init.body); calls.push(d); const out = (o) => new Response(JSON.stringify(o));
  if (d.key !== GOOD) return out({ ok: false, error: 'auth' });
  if (d.action === 'calls_ingest') { let added = 0, skipped = 0; const rejected = []; d.prospects.forEach((p, i) => { const g = String(p.phone).replace(/\D/g, '').slice(-10); if (g.length !== 10) return rejected.push({ index: i, name: p.name, error: 'phone' }); seen.has(g) ? skipped++ : (seen.add(g), added++); }); return out({ ok: true, added, skipped, rejected }); }
  if (d.action === 'list') return out({ ok: true, demos: [{ slug: 'big-bills-1', name: "Big Bill's", status: 'Ready' }] });
  if (d.action === 'delete') return out({ ok: false, error: 'scope' });
  return out({ ok: true, calls: [{ id: 'c1', name: 'Old School Saloon', status: 'New' }] }); };
const srv = http.createServer(async (req, res) => { const chunks = []; for await (const c of req) chunks.push(c); const url = 'http://x' + req.url;
  const r = await worker.fetch(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), {}, {}, fakeBackend);
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer())); });
await new Promise((r) => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
const connect = async (path, headers) => { const c = new Client({ name: 't', version: '1' }); await c.connect(new StreamableHTTPClientTransport(new URL(base + path), { requestInit: { headers } })); return c; };
const txt = (r) => r.content[0].text;
// health page
const h = await (await fetch(base + '/')).json(); assert.ok(h.ok && h.tools.includes('add_prospects') && h.mcp.endsWith('/mcp'));
// Bearer header on /mcp
let c = await connect('/mcp', { Authorization: 'Bearer ' + GOOD });
const tools = (await c.listTools()).tools; assert.strictEqual(tools.length, 15); assert.ok(tools.every((t) => t.inputSchema.type === 'object'));
let r = await c.callTool({ name: 'add_prospects', arguments: { source: 'grokbot', prospects: [{ name: 'Old School Saloon', phone: '(563) 555-0123' }, { name: 'Big Bills', phone: '815-555-0199' }, { name: 'Bad', phone: '123456' }] } });
assert.match(txt(r), /Added 2 new prospects\. Skipped 0/); assert.match(txt(r), /#3 Bad: The phone needs 10 digits/); assert.ok(!r.isError);
assert.strictEqual(calls.at(-1).key, GOOD); assert.strictEqual(calls.at(-1).action, 'calls_ingest'); assert.strictEqual(calls.at(-1).source, 'grokbot');
r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [{ name: 'Dup', phone: '5635550123' }] } }); assert.match(txt(r), /Added 0 new prospects\. Skipped 1/);
assert.match(txt(await c.callTool({ name: 'list_demos', arguments: {} })), /big-bills-1/); assert.match(txt(await c.callTool({ name: 'list_calls', arguments: {} })), /Old School Saloon/);
r = await c.callTool({ name: 'unknown_tool', arguments: {} }); assert.ok(r.isError); await c.close();
// the same server answers on / and with x-api-key and ?key=
for (const [p, hd] of [['/', { 'x-api-key': GOOD }], ['/mcp?key=' + GOOD, {}], ['/v1/anything', { Authorization: 'Bearer ' + GOOD }]]) { c = await connect(p, hd); assert.match(txt(await c.callTool({ name: 'list_demos', arguments: {} })), /big-bills-1/, p); await c.close(); }
// wrong key and no key give clear messages, never a crash
c = await connect('/mcp', { Authorization: 'Bearer rbk_' + 'b'.repeat(48) }); r = await c.callTool({ name: 'list_demos', arguments: {} }); assert.ok(r.isError); assert.match(txt(r), /agent key was refused/); await c.close();
c = await connect('/mcp', {}); r = await c.callTool({ name: 'list_demos', arguments: {} }); assert.ok(r.isError); assert.match(txt(r), /No agent key was sent/); await c.close();
const before = calls.length; c = await connect('/mcp', {}); await c.callTool({ name: 'list_demos', arguments: {} }); assert.strictEqual(calls.length, before); await c.close(); // no key: backend never called
// garbage and wrong methods
assert.strictEqual((await fetch(base + '/mcp', { method: 'POST', body: 'nope' })).status, 400); assert.strictEqual((await fetch(base + '/mcp', { method: 'GET', headers: { accept: 'text/event-stream' } })).status, 405);
assert.strictEqual((await fetch(base + '/mcp', { method: 'OPTIONS' })).status, 204);
// key parsing
const kr = (hdr, q = '') => keyFrom(new Request('http://x/mcp' + q, { headers: hdr }), new URL('http://x/mcp' + q));
assert.strictEqual(kr({ authorization: 'Bearer ' + GOOD }), GOOD); assert.strictEqual(kr({ 'x-api-key': GOOD }), GOOD); assert.strictEqual(kr({ authorization: GOOD }), GOOD); assert.strictEqual(kr({ authorization: 'Bearer nope' }), '');
srv.close(); console.log('agent-mcp-gateway: all assertions passed');
