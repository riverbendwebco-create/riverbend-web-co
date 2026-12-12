#!/usr/bin/env node
/* Riverbend Calls MCP server.
   Lets an agent (Hermes, grokbot, anything that speaks MCP) add a list of prospects to the Studio Calls tab.
   Needs one environment variable: RIVERBEND_CALLS_KEY (an owner makes it in Studio > Calls > Bot key).
   Optional: RIVERBEND_API_URL (defaults to the Riverbend backend). */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const DEFAULT_URL = 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec';
const API = process.env.RIVERBEND_API_URL || DEFAULT_URL;
const KEY = process.env.RIVERBEND_CALLS_KEY || '';
const BATCH = 200;

async function post(body) {
  const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
  const text = await res.text();
  try { return JSON.parse(text); } catch { return { ok: false, error: 'server', detail: 'The Riverbend backend did not answer with data (HTTP ' + res.status + ').' }; }
}

const prospect = z.object({
  name: z.string().min(1).describe('Business name'),
  phone: z.string().min(7).describe('Phone number with area code, any format, e.g. (563) 555-0123'),
  city: z.string().optional().describe('City and state, e.g. Dubuque, IA'),
  type: z.string().optional().describe('Kind of business, e.g. Restaurant, Auto repair'),
  website: z.string().optional().describe('Their website if they have one'),
  note: z.string().optional().describe('Anything the caller should know (short)')
});

const server = new McpServer({ name: 'riverbend-calls', version: '1.0.0' });

server.tool(
  'add_prospects',
  'Add a list of prospects to the Riverbend Studio Calls tab so the team can phone them. A phone number already on the list is skipped, never duplicated. Up to 200 per call.',
  { prospects: z.array(prospect).min(1).describe('The prospects to add'), source: z.string().optional().describe('Where these came from, e.g. grokbot or hermes (shown in the list)') },
  async ({ prospects, source }) => {
    if (!KEY) return { isError: true, content: [{ type: 'text', text: 'RIVERBEND_CALLS_KEY is not set. An owner can make a key in Studio > Calls > Bot key.' }] };
    let added = 0, skipped = 0; const rejected = [];
    for (let i = 0; i < prospects.length; i += BATCH) {
      const chunk = prospects.slice(i, i + BATCH);
      const r = await post({ action: 'calls_ingest', key: KEY, source: source || 'Bot', prospects: chunk });
      if (!r.ok) {
        const why = r.error === 'auth' ? 'The bot key was refused. Ask an owner to make a new one in Studio > Calls > Bot key.' : r.error === 'locked' ? 'Too many wrong keys. Try again in 15 minutes.' : (r.detail || r.error || 'unknown error');
        return { isError: true, content: [{ type: 'text', text: (added || skipped ? `Added ${added} and skipped ${skipped} before it stopped. ` : '') + 'Stopped: ' + why }] };
      }
      added += r.added; skipped += r.skipped;
      (r.rejected || []).forEach(x => rejected.push({ ...x, index: x.index + i }));
    }
    const lines = [`Added ${added} new prospect${added === 1 ? '' : 's'}. Skipped ${skipped} already on the list.`];
    if (rejected.length) lines.push('Not added (fix and resend): ' + rejected.map(x => `#${x.index + 1} ${x.name || '(no name)'}: ${x.error === 'phone' ? 'phone needs 10 digits' : x.error === 'name' ? 'missing name' : x.error}`).join('; '));
    return { content: [{ type: 'text', text: lines.join('\n') }] };
  }
);

await server.connect(new StdioServerTransport());
