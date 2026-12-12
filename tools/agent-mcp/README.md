# Riverbend Agent MCP

Lets Hermes, grokbot or any MCP-capable agent work in the Riverbend Studio: **demos, leads and calls**.

An agent key acts like a signed-in salesperson. It can **never** reach billing or payments, team members, restaurant settings, owner-only pages, or delete a demo. Any key can be deleted in Studio > **Agent keys**; a key cannot make or delete keys.

## 1. Make a key (any staff member, once per tool)
Studio > **Agent keys** > name it (Hermes, grokbot...) > **Make key**. The panel shows the **API URL**, the **key** and a ready-to-paste Hermes command, each with a Copy button. You can copy the key (and the URL) again any time from the key's row; only the person who made a key can copy it. Never put the key in the repo or in chat.

Staff see and can delete only their own keys. Owners see and can delete every key. Deleting a key stops anything using it right away.

## 2. Install
```bash
cd tools/agent-mcp && npm install
```
Needs Node 18 or newer.

## 3a. Hermes
```bash
hermes mcp add riverbend --command node --env RIVERBEND_AGENT_KEY=PASTE_KEY_HERE --args "$PWD/server.mjs"
hermes mcp test riverbend
```

## 3b. Any other MCP agent (grokbot, Claude Code, Cursor)
```json
{ "mcpServers": { "riverbend": { "command": "node", "args": ["/full/path/to/tools/agent-mcp/server.mjs"], "env": { "RIVERBEND_AGENT_KEY": "PASTE_KEY_HERE" } } } }
```

## Cloud tools (Grok Bot and anything that cannot run a program on your Mac)
A hosted copy of this server runs on Cloudflare, so cloud agents can use the Studio with one link. In Studio > Agent keys, click Make key and copy the **connection link** (the address with the key built in). Paste it into the tool. Treat it like a password; Delete turns it off.

For tools with separate fields, or to see the pieces:

- **MCP URL:** `https://riverbend-agent-mcp.janderson-6f5.workers.dev/mcp`
- **Key:** in the link as `?key=<key>`, or send the header `Authorization: Bearer <key>` (or `x-api-key: <key>`).
- **Grok Bot:** make a key, copy the "Grok Bot" line from the panel and send it to the bot in chat ("Add a custom MCP server called riverbend at <connection link>").
- Do not use the raw Google Apps Script address for these tools. It ignores headers and fails on any extra path (a 404).

The code is in `workers/agent-mcp-gateway/` (deploy with `cd workers/agent-mcp-gateway && npm install && npx wrangler deploy`). It stores nothing: each call is passed to the Studio backend, which checks the key and its scope.

## Tools
| Area | Tool | What it does |
|---|---|---|
| Calls | `add_prospects` | Add a list of prospects (name + phone, plus city, type, website, note). Duplicates are skipped. |
| Calls | `list_calls`, `log_call`, `pull_leads_into_calls` | See the list, record Call back / Wants demo / Pricing / Lost, pull saved leads in. |
| Leads | `find_leads`, `list_leads`, `save_lead`, `update_lead` | Search for businesses, see and update saved leads. |
| Demos | `list_demos`, `get_demo`, `save_demo`, `set_demo_status` | See, build, update and move demos (Draft, Ready, Pitched, Won, Lost). |
| Demos | `list_demo_updates`, `add_demo_update`, `scan_website` | Read and post on a demo's thread; read a business website. |

Optional settings: `RIVERBEND_AGENT_NAME` (shown as the source of added prospects), `RIVERBEND_API_URL`.

## No MCP? Call the web endpoint directly
Every action takes the key in the JSON body (the endpoint cannot read headers, so `Authorization: Bearer` is ignored). Send a POST with `-d` and follow the redirect with `-L`. Do not add `-X POST`: curl would repeat the POST on Google's redirect and get a 405 error.
```bash
curl -L 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec' \
  -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"action":"calls_ingest","key":"PASTE_KEY_HERE","source":"grokbot","prospects":[{"name":"Old School Saloon","phone":"(563) 555-0123","city":"Scales Mound, IL"}]}'
```
Opening the URL in a browser only shows `Riverbend form handler is running.`, which means it is up. Reply to the call above: `{"ok":true,"added":1,"skipped":0,"rejected":[]}`. Allowed actions: `list get save status scan image updates_list updates_add leads_status leads_find leads_verify leads_saved leads_save leads_update leads_demo calls_list calls_add calls_log calls_sync calls_remove calls_ingest`. Anything else answers `{"ok":false,"error":"scope"}`. After 20 wrong keys the endpoint locks for 15 minutes.

## Tests
`npm test` here starts a fake backend and checks every tool end to end. The backend (keys, scope, revoking, lockout) is tested by `node tools/calls_tests/backend_calls.test.js` from the repo root.
