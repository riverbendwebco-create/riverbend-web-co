/* Riverbend Agent MCP gateway (Cloudflare Worker).
   A public MCP server (Streamable HTTP, stateless) so cloud agents such as Grok Bot can use the Studio.
   The agent key travels in a header (Authorization: Bearer <key> or x-api-key) or ?key=. Nothing is stored here:
   each call is forwarded to the Riverbend backend, which checks the key and its scope (demos, leads, calls only). */

const BACKEND = 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const BATCH = 200;
const STATUSES = ['Draft', 'Ready', 'Pitched', 'Won', 'Lost'];
const STAGES = ['New', 'Contacted', 'Demo built', 'Pitched', 'Won', 'Lost'];
const OUTCOMES = ['Call back', 'Wants demo', 'Pricing', 'Lost'];

const str = (d, extra = {}) => ({ type: 'string', description: d, ...extra });
const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: true });
const prospect = obj({ name: str('Business name'), phone: str('Phone with area code, any format'), city: str('City and state'), type: str('Kind of business'), website: str('Website'), note: str('Short note for the caller') }, ['name', 'phone']);
const TOOLS = [
  { name: 'add_prospects', description: 'Add a list of prospects to the Studio Calls tab so the team can phone them. Numbers already on the list are skipped. Any number of prospects.', inputSchema: obj({ prospects: { type: 'array', description: 'The prospects to add', items: prospect }, source: str('Where they came from, e.g. grokbot') }, ['prospects']), action: null },
  { name: 'list_calls', description: 'List the Calls tab: each prospect with status (New, Call back, Wants demo, Pricing, Lost), notes and attempts.', inputSchema: obj({}), action: 'calls_list', pick: 'calls' },
  { name: 'log_call', description: 'Record the result of a call on a prospect.', inputSchema: obj({ id: str('Call id from list_calls'), outcome: str('Result', { enum: OUTCOMES }), note: str('Optional note') }, ['id', 'outcome']), action: 'calls_log' },
  { name: 'pull_leads_into_calls', description: 'Add every saved lead that has a phone number to the Calls list.', inputSchema: obj({}), action: 'calls_sync' },
  { name: 'find_leads', description: 'Search for businesses near a city, for example "pizza" in "Dubuque, IA".', inputSchema: obj({ q: str('Kind of business'), city: str('City, state') }, ['q']), action: 'leads_find' },
  { name: 'list_leads', description: 'List the saved leads with stage and notes.', inputSchema: obj({}), action: 'leads_saved', pick: 'leads' },
  { name: 'save_lead', description: 'Save a lead found by find_leads (pass the lead object as returned).', inputSchema: obj({ lead: { type: 'object', description: 'The lead object', additionalProperties: true } }, ['lead']), action: 'leads_save' },
  { name: 'update_lead', description: "Change a saved lead's stage or notes.", inputSchema: obj({ id: str('Lead id'), stage: str('Stage', { enum: STAGES }), notes: str('Notes') }, ['id']), action: 'leads_update' },
  { name: 'list_demos', description: 'List the website demos with their status.', inputSchema: obj({}), action: 'list', pick: 'demos' },
  { name: 'get_demo', description: 'Read one demo in full.', inputSchema: obj({ slug: str('Demo id from list_demos') }, ['slug']), action: 'get', pick: 'demo' },
  { name: 'save_demo', description: 'Create a demo (omit slug) or replace one (give its slug). Send the whole demo object; read it with get_demo first when changing one.', inputSchema: obj({ demo: { type: 'object', description: 'Demo: name, style, category, tagline, about, address, city, phone, email, website, hours, items, specials, colors, social', additionalProperties: true }, slug: str('Existing demo id') }, ['demo']), action: 'save' },
  { name: 'set_demo_status', description: 'Move a demo to Draft, Ready, Pitched, Won or Lost.', inputSchema: obj({ slug: str('Demo id'), status: str('Status', { enum: STATUSES }) }, ['slug', 'status']), action: 'status' },
  { name: 'list_demo_updates', description: "Read a demo's update thread.", inputSchema: obj({ slug: str('Demo id') }, ['slug']), action: 'updates_list' },
  { name: 'add_demo_update', description: "Post an update on a demo's thread.", inputSchema: obj({ slug: str('Demo id'), text: str('Update text') }, ['slug', 'text']), action: 'updates_add' },
  { name: 'scan_website', description: 'Read a business website and pull out name, phone, address, hours, menu or services.', inputSchema: obj({ url: str('Website URL') }, ['url']), action: 'scan' }
];
const BY_NAME = Object.fromEntries(TOOLS.map((t) => [t.name, t]));
const WHY = {
  auth: 'The agent key was refused. Ask a teammate to make a new one in Studio > Agent keys.',
  locked: 'Too many wrong keys. Try again in 15 minutes.',
  scope: 'Agent keys cannot do that. They can use demos, leads and calls only.',
  name: 'A name is needed.', phone: 'The phone needs 10 digits.', status: 'That status is not valid.', outcome: 'The outcome must be Call back, Wants demo, Pricing or Lost.', notfound: 'Not found.'
};

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, x-api-key, mcp-session-id, mcp-protocol-version, accept', 'access-control-allow-methods': 'POST, GET, DELETE, OPTIONS', 'access-control-expose-headers': 'mcp-session-id' };
const reply = (body, status = 200, extra = {}) => new Response(body == null ? null : JSON.stringify(body), { status, headers: { ...CORS, ...(body == null ? {} : { 'content-type': 'application/json' }), ...extra } });

export function keyFrom(request, url) {
  const h = request.headers, a = h.get('authorization') || '';
  const cand = [/^bearer\s+(.+)$/i.exec(a)?.[1], h.get('x-api-key'), h.get('api-key'), h.get('x-riverbend-key'), url.searchParams.get('key'), url.searchParams.get('api_key'), a && !/\s/.test(a) ? a : ''];
  return (cand.find((v) => v && /^rbk_[a-f0-9]{48}$/.test(v.trim())) || '').trim();
}

async function backend(action, args, key, fetchImpl) {
  const res = await fetchImpl(BACKEND, { method: 'POST', headers: { 'content-type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...args, action, key }), redirect: 'follow' });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { ok: false, error: 'server', detail: 'The Riverbend backend did not answer with data (HTTP ' + res.status + ').' }; }
}
const text = (t, isError = false) => ({ content: [{ type: 'text', text: typeof t === 'string' ? t : JSON.stringify(t, null, 2) }], ...(isError ? { isError: true } : {}) });
const fail = (r) => text('Failed: ' + (WHY[r.error] || r.detail || r.message || r.error || 'unknown error'), true);

async function callTool(name, args, key, fetchImpl) {
  const tool = BY_NAME[name];
  if (!tool) return text('Unknown tool: ' + name, true);
  args = args && typeof args === 'object' ? args : {};
  if (!key) return text('No agent key was sent. Add the header "Authorization: Bearer <key>" (or x-api-key). Make a key in Studio > Agent keys.', true);
  if (name === 'add_prospects') {
    const list = Array.isArray(args.prospects) ? args.prospects : [];
    if (!list.length) return text('Send at least one prospect with a name and phone.', true);
    let added = 0, skipped = 0; const rejected = [];
    for (let i = 0; i < list.length; i += BATCH) {
      const r = await backend('calls_ingest', { source: args.source || 'Agent', prospects: list.slice(i, i + BATCH) }, key, fetchImpl);
      if (!r.ok) return text((added || skipped ? `Added ${added} and skipped ${skipped} before it stopped. ` : '') + fail(r).content[0].text, true);
      added += r.added; skipped += r.skipped; (r.rejected || []).forEach((x) => rejected.push({ ...x, index: x.index + i }));
    }
    const lines = [`Added ${added} new prospect${added === 1 ? '' : 's'}. Skipped ${skipped} already on the list.`];
    if (rejected.length) lines.push('Not added (fix and resend): ' + rejected.map((x) => `#${x.index + 1} ${x.name || '(no name)'}: ${WHY[x.error] || x.error}`).join('; '));
    return text(lines.join('\n'));
  }
  const r = await backend(tool.action, args, key, fetchImpl);
  return r.ok ? text(tool.pick ? r[tool.pick] : r) : fail(r);
}

async function rpc(msg, ctx) {
  const { id, method, params } = msg || {};
  const ok = (result) => ({ jsonrpc: '2.0', id, result });
  const err = (code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });
  if (id === undefined || id === null) return null; // notification
  switch (method) {
    case 'initialize': { const want = params && params.protocolVersion; return ok({ protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'riverbend-studio', version: '1.0.0' }, instructions: 'Work in the Riverbend Studio: add prospects to the Calls list, log calls, find and save leads, and manage website demos.' }); }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })) });
    case 'tools/call': return ok(await callTool(params && params.name, params && params.arguments, ctx.key, ctx.fetch));
    case 'resources/list': return ok({ resources: [] });
    case 'prompts/list': return ok({ prompts: [] });
    default: return err(-32601, 'Method not found: ' + method);
  }
}

export default {
  async fetch(request, env, execCtx, fetchImpl = fetch) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return reply(null, 204);
    if (request.method === 'GET' && /^\/(health|ping)?$/.test(url.pathname)) {
      return reply({ ok: true, service: 'riverbend-agent-mcp', mcp: url.origin + '/mcp', auth: 'Authorization: Bearer <agent key>', tools: TOOLS.map((t) => t.name) });
    }
    if (request.method === 'GET' || request.method === 'DELETE') return reply({ error: 'This is an MCP server. Send JSON-RPC with POST.' }, 405, { allow: 'POST, OPTIONS' });
    if (request.method !== 'POST') return reply({ error: 'method' }, 405, { allow: 'POST, OPTIONS' });
    let body;
    try { body = await request.json(); } catch { return reply({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
    const ctx = { key: keyFrom(request, url), fetch: fetchImpl };
    const batch = Array.isArray(body);
    const out = (await Promise.all((batch ? body : [body]).map((m) => rpc(m, ctx)))).filter(Boolean);
    if (!out.length) return reply(null, 202);
    return reply(batch ? out : out[0]);
  }
};
