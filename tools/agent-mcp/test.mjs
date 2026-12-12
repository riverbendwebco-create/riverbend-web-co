// End-to-end: a fake Riverbend backend + the MCP server over stdio + a real MCP client.
import http from 'node:http';
import assert from 'node:assert';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
const GOOD = 'rbk_' + 'a'.repeat(48); const seen = new Set(); const requests = [];
const srv = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  const d = JSON.parse(b); requests.push(d); const out = (o) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)); };
  if (d.key !== GOOD) return out({ ok: false, error: 'auth' });
  switch (d.action) {
    case 'calls_ingest': { let added = 0, skipped = 0; const rejected = []; d.prospects.forEach((p, i) => { const dg = String(p.phone).replace(/\D/g, '').slice(-10); if (dg.length !== 10) return rejected.push({ index: i, name: p.name, error: 'phone' }); if (seen.has(dg)) skipped++; else { seen.add(dg); added++; } }); return out({ ok: true, added, skipped, rejected }); }
    case 'calls_list': return out({ ok: true, calls: [{ id: 'c1', name: 'Old School Saloon', status: 'New' }] });
    case 'calls_log': return d.outcome === 'Lost' || d.outcome === 'Pricing' ? out({ ok: true }) : out({ ok: false, error: 'outcome' });
    case 'list': return out({ ok: true, demos: [{ slug: 'big-bills-1', name: "Big Bill's", status: 'Ready' }] });
    case 'status': return out({ ok: true });
    case 'save': return out({ ok: true, slug: 'new-diner-abc12' });
    case 'delete': case 'billing_list': return out({ ok: false, error: 'scope' });
    default: return out({ ok: true });
  } }); });
await new Promise(r => srv.listen(0, r)); const url = `http://127.0.0.1:${srv.address().port}/exec`;
const start = async (key) => { const t = new StdioClientTransport({ command: 'node', args: [fileURLToPath(new URL('./server.mjs', import.meta.url))], env: { ...process.env, RIVERBEND_API_URL: url, RIVERBEND_AGENT_KEY: key } });
  const c = new Client({ name: 't', version: '1' }); await c.connect(t); return c; };
const text = r => r.content[0].text;
let c = await start(GOOD);
const names = (await c.listTools()).tools.map(t => t.name).sort();
assert.deepStrictEqual(names, ['add_demo_update', 'add_prospects', 'find_leads', 'get_demo', 'list_calls', 'list_demo_updates', 'list_demos', 'list_leads', 'log_call', 'pull_leads_into_calls', 'save_demo', 'save_lead', 'scan_website', 'set_demo_status', 'update_lead']);
// add_prospects: add, dedupe, reject
let r = await c.callTool({ name: 'add_prospects', arguments: { source: 'grokbot', prospects: [{ name: 'Old School Saloon', phone: '(563) 555-0123', website: 'x.com' }, { name: 'Big Bills', phone: '815-555-0199' }, { name: 'Bad', phone: '12345678' }] } });
assert.ok(!r.isError); assert.match(text(r), /Added 2 new prospects\. Skipped 0/); assert.match(text(r), /#3 Bad: The phone needs 10 digits/);
assert.strictEqual(requests.at(-1).action, 'calls_ingest'); assert.strictEqual(requests.at(-1).key, GOOD); assert.strictEqual(requests.at(-1).source, 'grokbot');
r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [{ name: 'Dup', phone: '5635550123' }] } }); assert.match(text(r), /Added 0 new prospects\. Skipped 1/);
// calls
r = await c.callTool({ name: 'list_calls', arguments: {} }); assert.match(text(r), /Old School Saloon/);
r = await c.callTool({ name: 'log_call', arguments: { id: 'c1', outcome: 'Pricing', note: 'asked about cost' } }); assert.ok(!r.isError); assert.deepStrictEqual([requests.at(-1).action, requests.at(-1).id, requests.at(-1).outcome, requests.at(-1).note], ['calls_log', 'c1', 'Pricing', 'asked about cost']);
// demos
r = await c.callTool({ name: 'list_demos', arguments: {} }); assert.match(text(r), /big-bills-1/);
r = await c.callTool({ name: 'set_demo_status', arguments: { slug: 'big-bills-1', status: 'Pitched' } }); assert.ok(!r.isError); assert.deepStrictEqual([requests.at(-1).action, requests.at(-1).slug, requests.at(-1).status], ['status', 'big-bills-1', 'Pitched']);
r = await c.callTool({ name: 'save_demo', arguments: { demo: { name: 'New Diner', phone: '5635550000' } } }); assert.match(text(r), /new-diner-abc12/); assert.strictEqual(requests.at(-1).demo.name, 'New Diner');
// bad input never reaches the backend
const n = requests.length; r = await c.callTool({ name: 'set_demo_status', arguments: { slug: 'x', status: 'Banana' } }).catch(e => ({ isError: true })); assert.ok(r.isError); assert.strictEqual(requests.length, n);
r = await c.callTool({ name: 'add_prospects', arguments: { prospects: [] } }).catch(e => ({ isError: true })); assert.ok(r.isError); assert.strictEqual(requests.length, n);
await c.close();
// wrong key -> clear message; no key -> clear message and nothing sent
c = await start('rbk_' + 'b'.repeat(48)); r = await c.callTool({ name: 'list_demos', arguments: {} }); assert.ok(r.isError); assert.match(text(r), /agent key was refused/); await c.close();
const m = requests.length; c = await start(''); r = await c.callTool({ name: 'list_demos', arguments: {} }); assert.ok(r.isError); assert.match(text(r), /RIVERBEND_AGENT_KEY is not set/); assert.strictEqual(requests.length, m); await c.close();
srv.close(); console.log('agent-mcp: all assertions passed');
