#!/usr/bin/env node
/* Riverbend Agent MCP server.
   Lets an agent (Hermes, grokbot, anything that speaks MCP) work in the Riverbend Studio: demos, leads and calls.
   A key acts like a signed-in salesperson. It can never reach billing, team, payments, restaurant settings or delete a demo.
   Needs RIVERBEND_AGENT_KEY (an owner makes it in Studio > Agent keys). Optional: RIVERBEND_API_URL, RIVERBEND_AGENT_NAME. */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const DEFAULT_URL = 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
const API = process.env.RIVERBEND_API_URL || DEFAULT_URL;
const KEY = process.env.RIVERBEND_AGENT_KEY || '';
const BATCH = 200;

async function call(action, args = {}) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ ...args, action, key: KEY }) });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { ok: false, error: 'server', detail: 'The Riverbend backend did not answer with data (HTTP ' + res.status + ').' }; }
}
const WHY = {
  auth: 'The agent key was refused. Ask an owner to make a new one in Studio > Agent keys.',
  locked: 'Too many wrong keys. Try again in 15 minutes.',
  scope: 'Agent keys cannot do that. They can use demos, leads and calls only.',
  notfound: 'Not found.', name: 'A name is needed.', phone: 'The phone needs 10 digits.', status: 'That status is not valid.', stage: 'That stage is not valid.', outcome: 'The outcome must be Call back, Wants demo, Pricing or Lost.'
};
const say = (o) => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }] });
const fail = (r) => ({ isError: true, content: [{ type: 'text', text: 'Failed: ' + (WHY[r.error] || r.detail || r.message || r.error || 'unknown error') }] });
const noKey = () => ({ isError: true, content: [{ type: 'text', text: 'RIVERBEND_AGENT_KEY is not set. An owner can make a key in Studio > Agent keys.' }] });
/* every tool goes through this: key check, call, tidy errors */
const run = (action, build = (a) => a, show = (r) => r) => async (args) => {
  if (!KEY) return noKey();
  const r = await call(action, build(args));
  return r.ok ? say(show(r)) : fail(r);
};

const server = new McpServer({ name: 'riverbend-studio', version: '2.0.0' });
const slug = z.string().min(1).describe('The demo id (slug) from list_demos');

/* ---- Calls ---- */
const prospect = z.object({
  name: z.string().min(1).describe('Business name'),
  phone: z.string().min(7).describe('Phone number with area code, any format, e.g. (563) 555-0123'),
  city: z.string().optional().describe('City and state, e.g. Dubuque, IA'),
  type: z.string().optional().describe('Kind of business, e.g. Restaurant'),
  website: z.string().optional().describe('Their website if they have one'),
  note: z.string().optional().describe('Anything the caller should know (short)')
});
server.tool('add_prospects', 'Add a list of prospects to the Studio Calls tab so the team can phone them. A number already on the list is skipped. Any number of prospects (sent 200 at a time).',
  { prospects: z.array(prospect).min(1), source: z.string().optional().describe('Where they came from, e.g. grokbot (shown in the list)') },
  async ({ prospects, source }) => {
    if (!KEY) return noKey();
    let added = 0, skipped = 0; const rejected = [];
    for (let i = 0; i < prospects.length; i += BATCH) {
      const r = await call('calls_ingest', { source: source || process.env.RIVERBEND_AGENT_NAME || 'Agent', prospects: prospects.slice(i, i + BATCH) });
      if (!r.ok) return { ...fail(r), content: [{ type: 'text', text: (added || skipped ? `Added ${added} and skipped ${skipped} before it stopped. ` : '') + fail(r).content[0].text }] };
      added += r.added; skipped += r.skipped; (r.rejected || []).forEach((x) => rejected.push({ ...x, index: x.index + i }));
    }
    const lines = [`Added ${added} new prospect${added === 1 ? '' : 's'}. Skipped ${skipped} already on the list.`];
    if (rejected.length) lines.push('Not added (fix and resend): ' + rejected.map((x) => `#${x.index + 1} ${x.name || '(no name)'}: ${WHY[x.error] || x.error}`).join('; '));
    return say(lines.join('\n'));
  });
server.tool('list_calls', 'List the Calls tab: each prospect with status (New, Call back, Wants demo, Pricing, Lost), notes, attempts and who called.', {}, run('calls_list', (a) => a, (r) => r.calls));
server.tool('log_call', 'Record the result of a call on a prospect.', { id: z.string().describe('The call id from list_calls'), outcome: z.enum(['Call back', 'Wants demo', 'Pricing', 'Lost']), note: z.string().optional() }, run('calls_log'));
server.tool('pull_leads_into_calls', 'Add every saved lead that has a phone number to the Calls list.', {}, run('calls_sync'));

/* ---- Leads ---- */
server.tool('find_leads', 'Search for businesses near a city (for example "pizza" in "Dubuque, IA").', { q: z.string().describe('What kind of business'), city: z.string().optional().describe('City, state') }, run('leads_find'));
server.tool('list_leads', 'List the saved leads (the Prospects sheet) with stage and notes.', {}, run('leads_saved', (a) => a, (r) => r.leads));
server.tool('save_lead', 'Save a lead found by find_leads (pass the lead object as returned).', { lead: z.record(z.any()).describe('The lead object: id, name, phone, address, website, type, rating and so on') }, run('leads_save'));
server.tool('update_lead', 'Change a saved lead\'s stage or notes.', { id: z.string(), stage: z.enum(['New', 'Contacted', 'Demo built', 'Pitched', 'Won', 'Lost']).optional(), notes: z.string().optional() }, run('leads_update'));

/* ---- Demos ---- */
server.tool('list_demos', 'List the website demos with their status.', {}, run('list', (a) => a, (r) => r.demos));
server.tool('get_demo', 'Read one demo in full.', { slug }, run('get', (a) => a, (r) => r.demo));
server.tool('save_demo', 'Create a demo (leave slug out) or replace an existing one (give its slug). Send the whole demo object as the Studio uses it: name, style, category, tagline, about, address, city, phone, email, website, hours, items, specials, colors, social. Read it with get_demo first when changing one.',
  { demo: z.record(z.any()), slug: z.string().optional() }, run('save'));
server.tool('set_demo_status', 'Move a demo to Draft, Ready, Pitched, Won or Lost.', { slug, status: z.enum(['Draft', 'Ready', 'Pitched', 'Won', 'Lost']) }, run('status'));
server.tool('list_demo_updates', 'Read the update thread on a demo.', { slug }, run('updates_list'));
server.tool('add_demo_update', 'Post an update on a demo\'s thread (it shows as written by this agent).', { slug, text: z.string().min(1).max(2000) }, run('updates_add'));
server.tool('scan_website', 'Read a business website and pull out its name, phone, address, hours, menu or services.', { url: z.string().url() }, run('scan'));

await server.connect(new StdioServerTransport());
