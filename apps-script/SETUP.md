# Riverbend backend: how updates work now

The Apps Script project holds only a small loader (`Code.gs`). It loads the real code from
https://riverbendwebco.com/apps-script/backend.js, so changes pushed to GitHub go live
automatically within about 5 minutes. Nothing to paste or redeploy.

One-time switch to the loader:
1. Open the Apps Script project, Ctrl+A, Delete, paste `Code.gs`, Ctrl+S.
2. Pick **authorize** in the function dropdown, click **Run**, then **Allow**.
3. **Deploy > Manage deployments > pencil > New version > Deploy**.

To force an update right away, run **refreshBackend** in the editor.

---

# Riverbend form emails: one-time setup (about 10 minutes)

This replaces the FormSubmit emails with a clean Riverbend-branded email sent from your own Gmail. No ads. It also saves logos to Google Drive and logs every lead in a Google Sheet.

Do all of this while signed in to **riverbendwebco@gmail.com**.

1. Go to **script.new** in your browser. A blank Google Apps Script project opens.
2. Click "Untitled project" at the top and rename it **Riverbend Forms**.
3. Delete everything in the code box, then paste in the full contents of `Code.gs` from this folder. Press **Ctrl+S** (Cmd+S on Mac) to save.
4. In the function dropdown at the top (next to "Debug"), pick **sendTestEmail**, then click **Run**.
   - Google will ask for permission. Click **Review permissions**, choose riverbendwebco@gmail.com.
   - You'll see "Google hasn't verified this app". That's normal for your own script. Click **Advanced**, then **Go to Riverbend Forms (unsafe)**, then **Allow**.
   - Check your inbox: you should get a sample "New lead: Donut Brothers (test)" email. A "Riverbend Leads" folder and sheet also appear in your Google Drive.
5. Click the blue **Deploy** button (top right), then **New deployment**.
   - Click the gear next to "Select type" and choose **Web app**.
   - Description: `Riverbend forms`
   - Execute as: **Me (riverbendwebco@gmail.com)**
   - Who has access: **Anyone**
   - Click **Deploy**.
6. Copy the **Web app URL** (it starts with `https://script.google.com/macros/s/` and ends with `/exec`) and send it to Claude. Claude puts it in the site, and the new emails go live.

## If you edit Code.gs later
Click **Deploy**, then **Manage deployments**, then the pencil icon. Set Version to **New version** and click **Deploy**. The URL stays the same.

## Permissions it uses
- Send email as you (to send the lead emails to you)
- Google Drive (to save logos and signatures in the "Riverbend Leads" folder)
- Google Sheets (to log leads in the "Riverbend Leads" sheet)

It only ever emails riverbendwebco@gmail.com. It never emails customers.

## Demo Studio (riverbendwebco.com/studio)

The same script powers the Demo Studio. To turn it on:

1. Open the **Riverbend Forms** Apps Script project. Replace all the code with the latest `Code.gs` and press **Ctrl+S**.
2. Click the **gear icon (Project Settings)** on the left. Scroll to **Script Properties** and click **Add script property**.
   - Property: `ADMIN_PASSWORD`
   - Value: the password you want for the Studio (use a long one)
   - Click **Save script properties**.
3. Click **Deploy > Manage deployments**, click the **pencil icon**, set **Version** to **New version**, and click **Deploy**. The URL stays the same.
4. Go to **riverbendwebco.com/studio** and log in.

Demos are saved in the **Demos** tab of the Riverbend Leads sheet (don't edit the Data column by hand). Logos and photos go in **Riverbend Leads > Demo Images** in Drive.

To change the password, edit `ADMIN_PASSWORD` in Script Properties. Anyone logged in gets signed out within 6 hours. After 8 wrong passwords, logins lock for 15 minutes.

## Website Assistant (Studio chat)

The chat in the Studio reads a business website and fills in the demo. After pasting a new `Code.gs`:

1. In the function dropdown next to Debug, pick **authorizeWebsiteReader** and click **Run**, then **Allow** (this lets the script visit websites). Only needed once.
2. **Deploy > Manage deployments > pencil > New version > Deploy**.

It reads the main page plus Menu, About and Contact pages. It can't read Facebook or Instagram (they block it), or menus that are only pictures or PDFs.


## Calls tab (Studio)

The Studio has a **Calls** tab next to Demos. It is a simple call log tied to the leads:

- Numbers land in a **Calls** sheet in the Riverbend Leads spreadsheet (created automatically).
- Every lead the lead hunter saves (`leads_save`) that has a phone number is added to Calls on its own. **Pull from leads** adds any older saved lead that has a number. **Add number** adds one by hand. A number is never added twice.
- Tap the number to call. After the call, pick **Call back**, **Wants demo**, **Pricing** or **Lost**. That saves the result, counts the attempt and records who called and when. A note is optional.
- Results move the lead's stage in the Prospects sheet: Call back and Wants demo set Contacted, Pricing sets Pitched, Lost sets Lost. Won and Demo built leads are never moved backwards.
- The daily leads workflow is allowed to call `calls_add` directly.
- **Hermes, grokbot and other agents** use **Agent keys** (Studio; any staff member makes their own keys, owners see and delete all): one named key per tool. A key works like a salesperson for demos, leads and calls (`calls_ingest` adds a whole list of prospects) and can never reach billing, team, restaurant settings or delete a demo. Only the person who made a key can copy it again, any key can be deleted, and 20 wrong keys lock the endpoint for 15 minutes. See `tools/agent-mcp/README.md` for the MCP server and a plain `curl` example.
- Owners and salespeople both see the same list.
