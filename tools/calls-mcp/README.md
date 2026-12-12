# Riverbend Calls MCP

Lets Hermes, grokbot or any MCP-capable agent add a **list of prospects** to the Studio **Calls** tab. The numbers show up for the team to call.

The key it uses can add numbers and nothing else: it cannot read the list, change a result or delete anything. A phone number that is already on the list is skipped, never duplicated.

## 1. Make a bot key (an owner does this once)
Studio > **Calls** > **Bot key**. Copy it right away (it is shown once). Making a new key turns the old one off. Never put the key in the repo or in chat.

## 2. Install
```bash
cd tools/calls-mcp && npm install
```
Needs Node 18 or newer.

## 3a. Hermes
```bash
hermes mcp add riverbend-calls --command node --env RIVERBEND_CALLS_KEY=PASTE_KEY_HERE --args "$PWD/server.mjs"
hermes mcp test riverbend-calls
```
Then ask Hermes: "Add these prospects to the Calls list" with the businesses and phone numbers.

## 3b. Any other MCP agent (grokbot, Claude Code, Cursor)
Run `node tools/calls-mcp/server.mjs` over stdio with `RIVERBEND_CALLS_KEY` set, for example in an MCP config:
```json
{ "mcpServers": { "riverbend-calls": { "command": "node", "args": ["/full/path/to/tools/calls-mcp/server.mjs"], "env": { "RIVERBEND_CALLS_KEY": "PASTE_KEY_HERE" } } } }
```

## No MCP? Call the web endpoint directly
```bash
curl -L -X POST 'https://script.google.com/macros/s/AKfycbwkosfcFSHGXy8EUaAFZ7Q-SFDFllV_k4n8qBABRxoj2hv59RspTU9APLQabwP_ohaW/exec' \
  -H 'Content-Type: text/plain;charset=utf-8' \
  -d '{"action":"calls_ingest","key":"PASTE_KEY_HERE","source":"grokbot","prospects":[{"name":"Old School Saloon","phone":"(563) 555-0123","city":"Scales Mound, IL","type":"Bar & Grill","website":"example.com","note":"owner is Sam"}]}'
```
Reply: `{"ok":true,"added":1,"skipped":0,"rejected":[]}`. Up to 200 prospects per request. A prospect needs a name and a 10-digit phone. After 20 wrong keys the endpoint locks for 15 minutes.

## Tool
`add_prospects { prospects: [{ name, phone, city?, type?, website?, note? }], source? }`

## Test
`npm test` starts a fake backend and checks the whole path. The backend side is tested by `node tools/calls_tests/backend_calls.test.js` from the repo root.
