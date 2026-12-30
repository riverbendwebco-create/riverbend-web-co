/** RIVERBEND_BACKEND
 * Riverbend Web Co. form handler (Google Apps Script)
 * Loaded by apps-script/Code.gs from riverbendwebco.com. Edit this file and push; it goes live within 5 minutes.
 *
 * Receives the Free Preview form and signed Service Agreements from
 * riverbendwebco.com, then:
 *   1. Sends a clean, branded email to the owner (Reply goes to the customer)
 *   2. Saves any uploaded logo / signature to Google Drive
 *   3. Logs every submission to a Google Sheet
 *
 * Setup: see apps-script/SETUP.md
 */

var OWNER_EMAIL = 'riverbendwebco@gmail.com';
var SITE = 'riverbendwebco.com';
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'application/pdf'];

/* ---------- Web endpoint ---------- */

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (data.type && data.event_id && data.merchant_id) return json_(billWebhook_(data)); // Square webhook (nudge only)
    if (data.action && /^pay_/.test(String(data.action))) return json_(pay_(data)); // client payment page (private link)
    if (data.action && /^auth_/.test(String(data.action))) return json_(auth_(data)); // sign-in (individual accounts)
    if (data.action && /^rest_/.test(String(data.action))) return json_(rest_(data)); // restaurant online ordering (public)
    if (data.action && /^shop_/.test(String(data.action))) return json_(shop_(data)); // Backwater store checkout (public)
    if (data.action) return json_(studio_(data)); // Demo Studio (password protected)
    if (data._honey) return json_({ ok: true }); // bot trap: pretend success
    if (!throttle_()) return json_({ ok: false, error: 'busy' });
    if (data.kind === 'booking') return json_(bookCall_(data.fields || {})); // /book/ page: pick a date and time
    if (data.kind === 'custom_agreement') return json_(customAgreement_(data)); // /sign/<client>/ e-sign page for a one-off agreement

    var kind = data.kind === 'agreement' ? 'agreement' : data.kind === 'custom' ? 'custom' : 'lead';
    var f = clean_(data.fields || {});
    if (kind === 'lead' && (!f['Business Name'] || !f['Contact Name'] || !f['Phone or Email'])) {
      return json_({ ok: false, error: 'missing' });
    }
    // Custom app / portal / software inquiry: notification only. Never creates an agreement or a charge;
    // an owner reviews the project and sends a personalized proposal.
    if (kind === 'custom') return json_(customInquiry_(f));
    // Agreement 3.x: the plan text is written by the server from its price book, never taken from the page.
    var agBook = kind === 'agreement' ? billBookForVersion_(unesc_(f['Agreement Version'] || '')) : '';
    if (billNewBook_(agBook)) {
      var pk3 = billPlanKey_(unesc_(f['Plan Key'] || ''));
      if (!pk3) return json_({ ok: false, error: 'plan' });
      f['Plan'] = billPlanText_(agBook, pk3.tier, pk3.pay);
      f['Agreement Version'] = BILL_BOOKS[agBook].agreement;
    }

    var file = decodeFile_(data.file, kind === 'agreement' ? 'signature' : 'logo', f['Business Name'] || f['Business']);
    var driveUrl = '';
    if (file) {
      var saved = folder_(kind === 'agreement' ? 'Signatures' : 'Logos').createFile(file.blob);
      driveUrl = saved.getUrl();
    }
    var sheetUrl = log_(kind, f, driveUrl);
    var bill = null;
    var signer = kind === 'agreement' && data.token ? authSession_(String(data.token)) : null;
    if (kind === 'agreement') { try { bill = billCreateFromAgreement_(f, signer); } catch (eb) { console.error(eb); } }

    var pdf = null;
    if (kind === 'agreement') { try { pdf = agreementPdf_(f, file); } catch (ep) { console.error(ep); } }
    var mail = kind === 'agreement' ? agreementEmail_(f, file, driveUrl, sheetUrl, bill) : leadEmail_(f, file, driveUrl, sheetUrl);
    var reply = /@/.test(f['Phone or Email'] || f['Email'] || '') ? (f['Phone or Email'] || f['Email']) : '';
    var opts = { to: OWNER_EMAIL, subject: (kind === 'agreement' && billNewBook_(agBook) && !billBookLive_(agBook) ? '[NEW-PRICING PREVIEW, sandbox] ' : '') + mail.subject, htmlBody: mail.html, body: mail.text, name: 'Riverbend Website' };
    if (reply && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(reply)) opts.replyTo = reply;
    if (file) {
      opts.attachments = [file.blob];
      if (file.previewable) opts.inlineImages = { preview: file.blob };
    }
    if (pdf) opts.attachments = (opts.attachments || []).concat([pdf]);
    MailApp.sendEmail(opts);
    if (kind === 'agreement' && pdf) { try { agreementToClient_(f, pdf); } catch (ec) { console.error(ec); } }
    // The client only gets the payment link on screen once Square is live (owner approved).
    // Practice runs: a business named "TEST ..." gets the payment button in test mode too.
    var showPay = bill && (bill.account.env === 'production' || /^test\b/i.test(bill.account.business));
    return json_({ ok: true, pay: showPay ? billPayUrl_(bill.key) : '' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'version') return json_({ ok: true, billing: BILL_VERSION, restaurant: REST_V, shop: SHOP_V, book: BOOK_V });
  if (p.action === 'cal') { try { return calFeedGet_(p.k); } catch (ec) { console.error(ec); return ContentService.createTextOutput('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Riverbend Web Co.//Studio Calendar//EN\r\nEND:VCALENDAR\r\n').setMimeType(ContentService.MimeType.ICAL); } }
  if (p.action === 'book_taken') { try { return json_(bookTaken_()); } catch (eb) { console.error(eb); return json_({ ok: false, error: 'server' }); } }
  if (p.action === 'unsub') { try { return json_(outUnsub_(String(p.t || ''))); } catch (eu) { console.error(eu); return json_({ ok: false, error: 'server' }); } }
  if (p.action === 'demo_view') { try { return json_(demoView_(String(p.slug || ''), String(p.dev || ''), p)); } catch (ev) { console.error(ev); return json_({ ok: false }); } }
  if (p.action === 'demo') {
    try { applySeeds_(); } catch (e0) { console.error(e0); }
    try { return json_(publicDemo_(String(p.slug || ''))); } catch (err) { console.error(err); return json_({ ok: false, error: 'server' }); }
  }
  return ContentService.createTextOutput('Riverbend form handler is running.');
}

/* ---------- Email templates ---------- */

function leadEmail_(f, file, driveUrl, sheetUrl) {
  var reach = f['Phone or Email'] || '';
  var isEmail = /@/.test(reach);
  var digits = reach.replace(/\D/g, '');
  var actions = [];
  if (isEmail) actions.push(btn_('mailto:' + reach + '?subject=' + encodeURIComponent('Your free website preview from Riverbend Web Co.'), 'Email ' + first_(f['Contact Name']), true));
  else if (digits.length >= 10) {
    actions.push(btn_('tel:+1' + digits.slice(-10), 'Call ' + first_(f['Contact Name']), true));
    actions.push(btn_('sms:+1' + digits.slice(-10), 'Text', false));
  }
  if (sheetUrl) actions.push(btn_(sheetUrl, 'Open lead sheet', false));

  var rows = [
    ['Business', f['Business Name']],
    ['Contact', f['Contact Name']],
    [isEmail ? 'Email' : 'Phone', reach],
    ['Business type', f['Business Type']],
    ['Plan interest', f['Plan Interest']],
    ['Logo', file ? (file.name + (driveUrl ? ' &nbsp;<a href="' + driveUrl + '" style="color:#0052CC;text-decoration:none;font-weight:600">View in Drive</a>' : '')) : '<span style="color:#94A3B8">Not provided</span>']
  ];
  var steps = [
    'Reply within one business day.',
    'Build their free preview with their name and info on it.',
    'Send the preview and set up a quick chat.'
  ];
  var html = layout_({
    label: 'New free preview request',
    title: f['Business Name'],
    sub: f['Contact Name'] + ' &middot; ' + now_(),
    actions: actions,
    rows: rows,
    image: file && file.previewable ? { cid: 'preview', caption: 'Their logo' } : null,
    steps: steps
  });
  return {
    subject: unesc_('New lead: ' + f['Business Name'] + (f['Business Type'] ? ' (' + f['Business Type'] + ')' : '')),
    html: html,
    text: unesc_('New free preview request\n\n' + plain_(rows))
  };
}

/* ---------- Custom technology inquiries (apps, portals, dashboards, software) ---------- */
var CUSTOM_FIELDS = ['Business Name', 'Contact Name', 'Phone', 'Email', 'Business Type', 'What They Need', 'Desired Features', 'Payment Processing', 'Subscriptions', 'Automation and Integrations', 'Preferred Payment Option', 'Project Details'];
function customInquiry_(f) {
  var phone = String(f['Phone'] || ''), email = unesc_(String(f['Email'] || ''));
  if (!f['Business Name'] || !f['Contact Name'] || (!phone.replace(/\D/g, '') && !email)) return { ok: false, error: 'missing' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'email' };
  var ss = ss_(), sh = ss.getSheetByName('Custom Tech Inquiries');
  if (!sh) { sh = ss.insertSheet('Custom Tech Inquiries'); sh.appendRow(['Time'].concat(CUSTOM_FIELDS).concat(['Status'])); sh.setFrozenRows(1); sh.getRange(1, 1, 1, CUSTOM_FIELDS.length + 2).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF'); }
  var safe = function (v) { v = unesc_(String(v || '')); return /^[=+\-@]/.test(v) ? "'" + v : v; };
  sh.appendRow([new Date()].concat(CUSTOM_FIELDS.map(function (k) { return safe(f[k]); })).concat(['New: owner review']));
  var digits = phone.replace(/\D/g, ''), actions = [];
  if (email) actions.push(btn_('mailto:' + email + '?subject=' + encodeURIComponent('Your custom project with Riverbend Web Co.'), 'Email ' + first_(f['Contact Name']), true));
  if (digits.length >= 10) { actions.push(btn_('tel:+1' + digits.slice(-10), 'Call', !email)); actions.push(btn_('sms:+1' + digits.slice(-10), 'Text', false)); }
  actions.push(btn_(ss.getUrl(), 'Open inquiry sheet', false));
  var rows = CUSTOM_FIELDS.filter(function (k) { return f[k]; }).map(function (k) { return [k, f[k]]; });
  var html = layout_({ label: 'New custom technology inquiry', title: f['Business Name'], sub: f['Contact Name'] + ' &middot; ' + now_(), actions: actions, rows: rows,
    steps: ['Reply within one business day and book the free consultation.', 'Scope the project: features, integrations, infrastructure.', 'Send a personalized proposal. Nothing is agreed or charged until an owner approves it and the client signs.'] });
  var opts = { to: OWNER_EMAIL, subject: unesc_('Custom tech inquiry: ' + f['Business Name'] + (f['What They Need'] ? ' (' + String(f['What They Need']).slice(0, 60) + ')' : '')), htmlBody: html, body: unesc_('New custom technology inquiry\n\n' + plain_(rows)), name: 'Riverbend Website' };
  if (email) opts.replyTo = email;
  MailApp.sendEmail(opts);
  return { ok: true };
}

function agreementEmail_(f, file, driveUrl, sheetUrl, bill) {
  var actions = [];
  if (/@/.test(f['Email'] || '')) actions.push(btn_('mailto:' + f['Email'] + '?subject=' + encodeURIComponent('Welcome to Riverbend Web Co.'), 'Email ' + first_(f['Owner']), true));
  var d = (f['Phone'] || '').replace(/\D/g, '');
  if (d.length >= 10) actions.push(btn_('tel:+1' + d.slice(-10), 'Call', !actions.length));
  if (sheetUrl) actions.push(btn_(sheetUrl, 'Open lead sheet', false));
  var scope = Object.keys(f).filter(function (k) { return /^Scope: /.test(k) && f[k]; }).map(function (k) { return [k.replace(/^Scope: /, 'Scope: '), f[k]]; });
  var rows = [
    ['Plan', f['Plan']],
    ['Business', f['Business']],
    ['Owner', f['Owner']],
    ['Phone', f['Phone']],
    ['Email', f['Email']],
    ['Signed', f['Signed']],
    ['Signature', (f['Signature'] || '') + (driveUrl ? ' &nbsp;<a href="' + driveUrl + '" style="color:#0052CC;text-decoration:none;font-weight:600">View in Drive</a>' : '')]
  ];
  rows = rows.concat(scope);
  if (bill) rows.push(['Payment setup', '<a href="' + billPayUrl_(bill.key) + '" style="color:#0052CC;text-decoration:none;font-weight:600">Client payment link</a>' + (bill.account.env === 'production' ? '' : ' (TEST MODE: Square sandbox, not shown to the client yet)')]);
  var html = layout_({
    label: 'Signed service agreement',
    title: f['Business'],
    sub: (f['Plan'] || '') + ' &middot; signed by ' + f['Owner'],
    actions: actions,
    rows: rows,
    image: file && file.previewable ? { cid: 'preview', caption: 'Signature' } : null,
    steps: [
      'The client sets up payment with the secure Square link (the setup fee is charged then if paying upfront). You get an email when it is done. Do not start development before that.',
      'Confirm the project scope in writing.',
      'Collect logo, hours, menu or services and photos within 5 days.',
      'Build the preview, get approval, and launch.'
    ],
    accent: '#16A34A'
  });
  return { subject: unesc_('Signed agreement: ' + f['Business'] + ' (' + (f['Plan'] || '') + ')'), html: html, text: 'Signed service agreement\n\n' + plain_(rows) };
}

function layout_(o) {
  var accent = o.accent || '#0052CC';
  var font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  var rowsHtml = o.rows.filter(function (r) { return r[1]; }).map(function (r, i) {
    return '<tr><td style="' + font + 'padding:13px 0;border-top:' + (i ? '1px solid #EEF2F6' : '0') + ';color:#64748B;font-size:13px;width:130px;vertical-align:top">' + r[0] + '</td>' +
      '<td style="' + font + 'padding:13px 0;border-top:' + (i ? '1px solid #EEF2F6' : '0') + ';color:#0F172A;font-size:15px;font-weight:600;vertical-align:top">' + r[1] + '</td></tr>';
  }).join('');
  var actionsHtml = o.actions.length ? '<tr><td style="padding:0 32px 8px">' + o.actions.join('') + '</td></tr>' : '';
  var imageHtml = o.image ? '<tr><td style="padding:8px 32px 0"><div style="' + font + 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin-bottom:8px">' + o.image.caption + '</div>' +
    '<div style="border:1px solid #E2E8F0;border-radius:10px;padding:18px;text-align:center;background:#F8FAFC"><img src="cid:' + o.image.cid + '" alt="' + o.image.caption + '" style="max-width:100%;max-height:160px"></div></td></tr>' : '';
  var stepsHtml = o.steps.map(function (s, i) {
    return '<tr><td style="' + font + 'width:26px;vertical-align:top;padding:4px 0"><div style="width:20px;height:20px;border-radius:6px;background:' + accent + ';color:#fff;font-size:12px;font-weight:700;text-align:center;line-height:20px">' + (i + 1) + '</div></td>' +
      '<td style="' + font + 'font-size:14px;color:#334155;padding:4px 0 4px 6px">' + s + '</td></tr>';
  }).join('');

  return '<!doctype html><html><body style="margin:0;padding:0;background:#F1F5F9">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #E2E8F0">' +
    // header
    '<tr><td style="background:#0F172A;padding:18px 32px"><table role="presentation" width="100%"><tr>' +
    '<td style="' + font + 'color:#FFFFFF;font-size:15px;font-weight:800;letter-spacing:.02em">Riverbend <span style="color:#60A5FA">Web Co.</span></td>' +
    '<td align="right" style="' + font + 'color:#94A3B8;font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase">' + SITE + '</td></tr></table></td></tr>' +
    '<tr><td style="height:4px;background:' + accent + ';line-height:4px;font-size:0">&nbsp;</td></tr>' +
    // title
    '<tr><td style="padding:30px 32px 6px">' +
    '<div style="' + font + 'font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:' + accent + '">' + o.label + '</div>' +
    '<div style="' + font + 'font-size:28px;line-height:1.2;font-weight:800;color:#0F172A;margin-top:8px">' + o.title + '</div>' +
    '<div style="' + font + 'font-size:14px;color:#64748B;margin-top:6px">' + o.sub + '</div></td></tr>' +
    '<tr><td style="height:18px"></td></tr>' +
    actionsHtml +
    // details
    '<tr><td style="padding:12px 32px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rowsHtml + '</table></td></tr>' +
    imageHtml +
    // next steps
    '<tr><td style="padding:22px 32px 30px"><div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;padding:16px 18px">' +
    '<div style="' + font + 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#64748B;margin-bottom:8px">Next steps</div>' +
    '<table role="presentation" cellpadding="0" cellspacing="0">' + stepsHtml + '</table></div></td></tr>' +
    '</table>' +
    '<div style="' + font + 'font-size:12px;color:#94A3B8;margin-top:14px">Sent automatically from the form on ' + SITE + '. Hit Reply to answer the customer directly.</div>' +
    '</td></tr></table></body></html>';
}

function btn_(href, label, primary) {
  var font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  return '<a href="' + href + '" style="' + font + 'display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border-radius:8px;font-size:14px;font-weight:700;text-decoration:none;' +
    (primary ? 'background:#0052CC;color:#FFFFFF;border:1px solid #0052CC' : 'background:#FFFFFF;color:#0F172A;border:1px solid #CBD5E1') + '">' + label + '</a>';
}

/* ---------- Helpers ---------- */

function clean_(obj) {
  var out = {};
  Object.keys(obj).slice(0, 30).forEach(function (k) {
    var key = String(k).slice(0, 40);
    out[key] = esc_(String(obj[k] == null ? '' : obj[k]).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, 500));
  });
  return out;
}

function esc_(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function decodeFile_(file, prefix, biz) {
  if (!file || !file.data) return null;
  var type = String(file.type || '').toLowerCase();
  if (ALLOWED_TYPES.indexOf(type) < 0) return null;
  var bytes = Utilities.base64Decode(String(file.data).replace(/^data:[^,]*,/, ''));
  if (!bytes.length || bytes.length > MAX_FILE_BYTES) return null;
  var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg', 'application/pdf': 'pdf' }[type];
  var safeBiz = String(biz || 'business').replace(/&[a-z#0-9]+;/gi, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'business';
  var name = prefix + '-' + safeBiz + '.' + ext;
  return { blob: Utilities.newBlob(bytes, type, name), name: name, previewable: /^image\/(png|jpeg|webp)$/.test(type) };
}

function folder_(sub) {
  var props = PropertiesService.getScriptProperties();
  var rootId = props.getProperty('ROOT_FOLDER');
  var root;
  try { root = rootId ? DriveApp.getFolderById(rootId) : null; } catch (e) { root = null; }
  if (!root) { root = DriveApp.createFolder('Riverbend Leads'); props.setProperty('ROOT_FOLDER', root.getId()); }
  var it = root.getFoldersByName(sub);
  return it.hasNext() ? it.next() : root.createFolder(sub);
}

function log_(kind, f, fileUrl) {
  var ss = ss_();
  var un = unesc_;
  var safe = function (s) { s = un(s); return /^[=+\-@]/.test(s) ? "'" + s : s; }; // block spreadsheet formula injection
  if (kind === 'agreement') {
    var sa = ss.getSheetByName('Signed Agreements'); if (sa.getRange(1, 10).getValue() === '') sa.getRange(1, 9, 1, 2).setValues([['Scope', 'Agreement Version']]);
    sa.appendRow([new Date(), safe(f['Plan']), safe(f['Business']), safe(f['Owner']), safe(f['Phone']), safe(f['Email']), safe(f['Signed']), fileUrl, safe(Object.keys(f).filter(function (k) { return /^Scope: /.test(k) && f[k]; }).map(function (k) { return k.replace(/^Scope: /, '') + ': ' + f[k]; }).join(' | ').slice(0, 5000)), safe(f['Agreement Version'] || '')]);
  } else {
    ss.getSheetByName('Preview Requests').appendRow([new Date(), safe(f['Business Name']), safe(f['Contact Name']), safe(f['Phone or Email']), safe(f['Business Type']), safe(f['Plan Interest']), fileUrl, 'New']);
  }
  return ss.getUrl();
}

function ss_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss;
  try { ss = id ? SpreadsheetApp.openById(id) : null; } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('Riverbend Leads');
    props.setProperty('SHEET_ID', ss.getId());
    DriveApp.getFileById(ss.getId()).moveTo(folder_root_());
    var a = ss.getSheets()[0].setName('Preview Requests');
    a.appendRow(['Received', 'Business', 'Contact', 'Phone or Email', 'Business Type', 'Plan Interest', 'Logo', 'Status']);
    var b = ss.insertSheet('Signed Agreements');
    b.appendRow(['Received', 'Plan', 'Business', 'Owner', 'Phone', 'Email', 'Signed', 'Signature']);
    [a, b].forEach(function (s) { s.setFrozenRows(1); s.getRange(1, 1, 1, 8).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF'); });
  }
  return ss;
}

function folder_root_() {
  folder_('Logos');
  return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('ROOT_FOLDER'));
}

function throttle_() {
  var cache = CacheService.getScriptCache();
  var n = Number(cache.get('rb_count') || 0);
  if (n > 30) return false; // max ~30 submissions per 10 minutes
  cache.put('rb_count', String(n + 1), 600);
  return true;
}

function unesc_(s) { return String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'); }
function first_(name) { return String(name || '').split(' ')[0] || 'them'; }
function now_() { return Utilities.formatDate(new Date(), 'America/Chicago', "EEE, MMM d 'at' h:mm a"); }
function plain_(rows) { return rows.filter(function (r) { return r[1]; }).map(function (r) { return r[0] + ': ' + String(r[1]).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' '); }).join('\n'); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* Run this once from the editor to grant permissions and send yourself a sample email. */
function sendTestEmail() {
  var e = { postData: { contents: JSON.stringify({ kind: 'lead', fields: { 'Business Name': 'Donut Brothers (test)', 'Contact Name': 'Test Customer', 'Phone or Email': '(563) 555-0123', 'Business Type': 'Bar/Restaurant', 'Plan Interest': 'Growth' } }) } };
  Logger.log(doPost(e).getContent());
}

/* =====================================================================
 * DEMO STUDIO
 * Password-protected admin (riverbendwebco.com/studio) that saves demo
 * websites for prospects, and a public endpoint that serves one demo by
 * its link (riverbendwebco.com/demo/?d=slug). Private fields (contact,
 * notes, status) are never sent to the public demo page.
 *
 * Password: Apps Script > Project Settings > Script Properties >
 *   Property ADMIN_PASSWORD = your password
 * ===================================================================== */

var DEMO_STYLES = ['pub', 'lounge', 'trade', 'western'];
var DEMO_STATUS = ['Draft', 'Ready', 'Pitched', 'Won', 'Lost'];
var DEMO_IMG_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
var DEMO_MAX_IMG = 2 * 1024 * 1024;
var TOKEN_TTL = 6 * 60 * 60; // 6 hours

/* One-time demo updates made outside the Studio live in demo/data/seeds.json
   (data only, so the design team can ship them without touching this file).
   Each seed runs once per key, goes through normalizeDemo_, keeps the logo,
   status and notes, and then the Studio owns the demo again.
   Seed fields: key, slug, data, optional patch (merge into the saved demo)
   and dropHero (remove an uploaded hero image). */
var SEEDS_URL = 'https://riverbendwebco.com/demo/data/seeds.json';
function demoSeeds_() {
  var cache = CacheService.getScriptCache();
  var raw = cache.get('demo_seeds');
  if (raw == null) {
    try {
      var r = UrlFetchApp.fetch(SEEDS_URL + '?t=' + Date.now(), { muteHttpExceptions: true, followRedirects: true });
      raw = r.getResponseCode() === 200 ? r.getContentText() : '[]';
    } catch (e) { raw = '[]'; }
    if (raw.length < 90000) cache.put('demo_seeds', raw, 300);
  }
  var list;
  try { list = JSON.parse(raw); } catch (e) { return []; }
  if (!Array.isArray(list)) return [];
  return list.filter(function (sd) {
    return sd && /^[a-z0-9-]{1,60}$/.test(String(sd.key)) && (/^[a-z0-9-]{3,80}$/.test(String(sd.slug)) || (!sd.slug && sd.patch && /^[\w &'.-]{3,80}$/.test(String(sd.matchName || '')))) &&
      sd.data && typeof sd.data === 'object' && !Array.isArray(sd.data);
  }).slice(-100); /* newest seeds; older ones have already run once */
}
function applySeeds_() {
  var props = PropertiesService.getScriptProperties();
  demoSeeds_().forEach(function (sd) {
    if (props.getProperty('seed_' + sd.key)) return;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(10000)) return;
    try {
      if (props.getProperty('seed_' + sd.key)) return;
      var sh = demoSheet_();
      var rows = [];
      if (sd.slug) { var r0 = findRow_(sh, sd.slug); if (r0) rows.push(r0); }
      else if (sd.matchName && sd.patch) {
        /* patch every demo whose business name matches (used when the slug is not known) */
        var want = String(sd.matchName).toLowerCase().replace(/[^a-z0-9]/g, ''), last = sh.getLastRow();
        if (want && last >= 2) sh.getRange(2, 1, last - 1, 2).getValues().forEach(function (v, i) {
          if (String(v[1]).toLowerCase().replace(/[^a-z0-9]/g, '') === want) rows.push(i + 2);
        });
      }
      rows.forEach(function (row) {
        var slug = String(sh.getRange(row, 1).getValue());
        var prev = JSON.parse(sh.getRange(row, 7).getValue() || '{}');
        var src = JSON.parse(JSON.stringify(sd.data));
        if (sd.patch) { var base = JSON.parse(JSON.stringify(prev)); Object.keys(src).forEach(function (k) { base[k] = src[k]; }); src = base; }
        src.private = prev.private || {};
        var demo = normalizeDemo_(src);
        demo.logoId = prev.logoId || '';
        demo.heroId = prev.heroId || '';
        if (sd.dropHero && demo.heroId) { trash_(demo.heroId); demo.heroId = ''; }
        demo.updated = new Date().toISOString();
        var safe = function (v) { v = String(v || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; };
        sh.getRange(row, 1, 1, 7).setValues([[slug, safe(demo.name), demo.style, safe(demo.city), demo.private.status, new Date(), JSON.stringify(demo)]]);
      });
      props.setProperty('seed_' + sd.key, new Date().toISOString());
    } catch (e) { console.error(e); } finally { lock.releaseLock(); }
  });
}

function studio_(d) {
  try { applySeeds_(); } catch (e) { console.error(e); }
  if (d.action === 'login') return login_(String(d.password || ''));
  if (d.action === 'bot_login') return botLogin_(String(d.jwt || ''));
  // Billing has its own owner-only login (not the Studio password).
  var me = authSession_(d.token), legacy = authLegacyOn_();
  if (d.action === 'billing_login') return legacy ? billLogin_(String(d.password || '')) : { ok: false, error: 'disabled' };
  if (d.action === 'billing_reset') return legacy ? billPwReset_() : { ok: false, error: 'disabled' };
  // Agent keys (Hermes, grokbot, any tool): act like a signed-in salesperson for demos, leads and calls. Never billing, team, payments, deleting demos.
  if (!me && d.key) {
    var ag = agentFor_(d);
    if (!ag.ok) return ag;
    if (!AGENT_OK[d.action]) return { ok: false, error: 'scope', detail: 'Agent keys can use demos, leads and calls. This action is not allowed for an agent.' };
    me = ag.user;
  }
  if (/^agent_key/.test(String(d.action))) { if (!me || (me.role !== 'owner' && me.role !== 'sales')) return { ok: false, error: 'auth' }; return agentKeys_(d, me); }
  if (/^team_/.test(String(d.action))) { if (!me || me.role !== 'owner') return { ok: false, error: 'auth' }; return team_(d, me); }
  if (d.action === 'sales_customers') { if (!me) return { ok: false, error: 'auth' }; return salesCustomers_(me); }
  if (/^billing_/.test(String(d.action))) {
    // Owners only (server-side). Salespeople are refused even if they call this directly.
    if (!(me && me.role === 'owner') && !(legacy && billAuthed_(d.token)) && !botAuthed_(d.token, d.action)) return { ok: false, error: 'auth' };
    d._who = me ? me.email : (botAuthed_(d.token, d.action) ? 'daily job' : 'shared billing password');
    // Payment settings, live Square changes and test tools need an individual owner account.
    if (!me && !botAuthed_(d.token, d.action) && BILL_OWNER_ONLY[d.action]) { var den = { ok: false, error: 'account', detail: 'Sign in with your own owner account (riverbendwebco.com/login) for payment settings.' }; billAudit_(d, den); return den; }
    if (d.action === 'billing_logout') { CacheService.getScriptCache().remove('btok_' + d.token); return { ok: true }; }
    var res;
    try { res = billing_(d); } catch (eb) { console.error(eb); res = { ok: false, error: 'server', detail: String(eb).slice(0, 200) }; }
    billAudit_(d, res);
    return res;
  }
  if (me) { if (me.role !== 'owner' && !(me.role === 'agent' ? AGENT_OK : AUTH_SALES_OK)[d.action]) return { ok: false, error: 'auth' }; }
  else if (!(legacy && authed_(d.token)) && !botAuthed_(d.token, d.action)) return { ok: false, error: 'auth' };
  if (me && me.role === 'sales' && /^leads_/.test(d.action)) return leadsForRep_(d, me);
  if (/^outreach_/.test(String(d.action))) { if (!me || me.role !== 'owner') return { ok: false, error: 'auth' }; return outreach_(d, me); }
  if (/^restaurant_/.test(String(d.action))) { if (!me || me.role !== 'owner') return { ok: false, error: 'auth' }; return restaurant_(d, me); }
  if (/^store_/.test(String(d.action))) { if (!me || me.role !== 'owner') return { ok: false, error: 'auth' }; return store_(d); }
  switch (d.action) {
    case 'list': return { ok: true, demos: demoUpdateCounts_(listDemos_()) };
    case 'updates_list': return demoUpdatesList_(String(d.slug || ''));
    case 'updates_add': return demoUpdateAdd_(String(d.slug || ''), String(d.text || ''), me);
    case 'get': return getDemo_(String(d.slug || ''), true);
    case 'save': return saveDemo_(d);
    case 'delete': return deleteDemo_(String(d.slug || ''));
    case 'status': return setDemoStatus_(String(d.slug || ''), String(d.status || ''));
    case 'demo_meta': return setDemoMeta_(d, me);
    case 'staff_list': return staffList_();
    case 'agreement_status': return customAgreementStatus_(String(d.id || ''));
    case 'scan': return scanSite_(String(d.url || ''));
    case 'image': return grabImage_(String(d.url || ''));
    case 'logout': CacheService.getScriptCache().remove('tok_' + d.token); return { ok: true };
    case 'calls_list': return callsList_();
    case 'calls_add': return callsAdd_(d.call || d, me ? me.name : '', me);
    case 'calls_dial': return callsDial_(String(d.id || ''), me, d._who);
    case 'calls_log': return callsLog_(d, me);
    case 'calls_note': return callsLog_({ id: d.id, note: d.text, noteOnly: true }, me);
    case 'calls_query': return callsQuery_(d, me);
    case 'calls_calendar': return callsCalendar_(d);
    case 'studio_chat': return studioChat_(d, me);
    case 'studio_chat_key': return studioChatKey_(d, me);
    case 'cal_feed': return calFeedLink_(d, me);
    case 'calls_get': return callsGet_(d, me);
    case 'calls_update': return callsUpdate_(d, me);
    case 'calls_follow': return callsFollow_(d, me);
    case 'calls_dnc': return callsDnc_(d, me);
    case 'calls_reserve': return callsReserve_(d, me);
    case 'calls_bulk': return callsBulk_(d, me);
    case 'calls_demo_check': return callsDemoCheck_(d);
    case 'calls_demo_link': return callsDemoLink_(d, me);
    case 'calls_perf': return callsPerf_(d, me);
    case 'calls_goals': return { ok: true, goals: callsGoals_() };
    case 'calls_goals_set': return callsGoalsSet_(d, me);
    case 'calls_script': return { ok: true, script: callsScript_() };
    case 'calls_script_set': return callsScriptSet_(d, me);
    case 'calls_sync': return callsSync_(d);
    case 'calls_remove': return callsRemove_(String(d.id || ''), me);
    case 'calls_ingest': return callsIngest_(d);
    case 'leads_status': return leadsStatus_();
    case 'leads_key': return leadsSetKey_(String(d.key || ''));
    case 'leads_find': return leadsFind_(d);
    case 'leads_verify': return leadsVerify_(d);
    case 'leads_saved': return { ok: true, leads: leadsSaved_() };
    case 'leads_save': return leadsSave_(d.lead || {});
    case 'leads_update': return leadsUpdate_(String(d.id || ''), d);
    case 'leads_demo': return leadsDemo_(d.lead || {});
  }
  return { ok: false, error: 'unknown' };
}

/* Studio password. Only a salted SHA-256 hash lives here (this file is public).
   To change it: pick a long random password, set STUDIO_PW_HASH to
   sha256(STUDIO_PW_SALT + password) in hex, and bump STUDIO_PW_GEN so
   everyone signed in with the old password is signed out.
   Leave STUDIO_PW_HASH empty to fall back to Script Properties > ADMIN_PASSWORD. */
var STUDIO_PW_SALT = 'c3ec4cc852cac2e771470ef8de7a11a6';
var STUDIO_PW_HASH = '983a93265453b7a91d8ce828b405a35ac9909bc9d7a45a272e340d416288d0d8';
var STUDIO_PW_GEN = '3';

/* Daily lead finder robot (.github/workflows/daily-leads.yml).
   It has no password: GitHub gives the running job a signed ID token (OIDC), and we
   check GitHub's signature and that it is our own daily-leads workflow on main.
   The robot can only find, check and save leads. */
var BOT_REPO = 'riverbendwebco-create/riverbend-web-co';
var BOTS = {
  leads: { workflow: BOT_REPO + '/.github/workflows/daily-leads.yml@refs/heads/main', aud: 'riverbend-leads', actions: { leads_find: 1, leads_verify: 1, leads_saved: 1, leads_save: 1, calls_add: 1 } },
  billing: { workflow: BOT_REPO + '/.github/workflows/daily-billing.yml@refs/heads/main', aud: 'riverbend-billing', actions: { billing_tick: 1 } }
};
var GH_OIDC = 'https://token.actions.githubusercontent.com';

function b64uBytes_(s) { s = String(s); while (s.length % 4) s += '='; return Utilities.base64DecodeWebSafe(s); }
function bytesHex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function modPow_(b, e, m) {
  var r = BigInt(1), zero = BigInt(0), one = BigInt(1);
  b = b % m;
  while (e > zero) { if ((e & one) === one) r = (r * b) % m; e = e >> one; b = (b * b) % m; }
  return r;
}
function rsaVerify_(n64, e64, data, sig64) {
  var nHex = bytesHex_(b64uBytes_(n64)).replace(/^(00)+/, '');
  var k = Math.ceil(nHex.length / 2);
  var n = BigInt('0x' + nHex), e = BigInt('0x' + bytesHex_(b64uBytes_(e64)));
  var sigHex = bytesHex_(b64uBytes_(sig64));
  if (sigHex.length / 2 !== k) return false;
  var m = modPow_(BigInt('0x' + sigHex), e, n).toString(16);
  while (m.length < k * 2) m = '0' + m;
  var hash = bytesHex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, data, Utilities.Charset.UTF_8));
  var tail = '003031300d060960864801650304020105000420' + hash;
  var want = '0001' + new Array(k * 2 - 4 - tail.length + 1).join('f') + tail;
  return sameHex_(m, want);
}
function ghKeys_(force) {
  var cache = CacheService.getScriptCache();
  var hit = !force && cache.get('gh_jwks');
  if (hit) return JSON.parse(hit);
  var r = UrlFetchApp.fetch(GH_OIDC + '/.well-known/jwks', { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { keys: [] };
  var t = r.getContentText();
  if (t.length < 90000) cache.put('gh_jwks', t, 6 * 60 * 60);
  return JSON.parse(t);
}
function botLogin_(jwt) {
  var p = jwt.split('.');
  if (p.length !== 3) return { ok: false, error: 'auth' };
  try {
    var head = JSON.parse(Utilities.newBlob(b64uBytes_(p[0])).getDataAsString());
    var c = JSON.parse(Utilities.newBlob(b64uBytes_(p[1])).getDataAsString());
    if (head.alg !== 'RS256') return { ok: false, error: 'auth' };
    var now = Date.now() / 1000;
    var bot = Object.keys(BOTS).filter(function (k) { return BOTS[k].workflow === c.workflow_ref && BOTS[k].aud === c.aud; })[0];
    if (!bot || c.iss !== GH_OIDC || c.repository !== BOT_REPO || c.ref !== 'refs/heads/main' || !(c.exp > now) || !(c.iat < now + 120)
      || ['schedule', 'workflow_dispatch', 'push'].indexOf(c.event_name) < 0) return { ok: false, error: 'auth' };
    var find = function (ks) { return (ks.keys || []).filter(function (k) { return k.kid === head.kid && k.kty === 'RSA'; })[0]; };
    var key = find(ghKeys_(false)) || find(ghKeys_(true));
    if (!key || !rsaVerify_(key.n, key.e, p[0] + '.' + p[1], p[2])) return { ok: false, error: 'auth' };
  } catch (e) { return { ok: false, error: 'auth' }; }
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('bot_' + token, bot, 3600);
  return { ok: true, token: token };
}
function botAuthed_(token, action) {
  if (!token || !/^[a-f0-9]{64}$/.test(String(token))) return false;
  var bot = CacheService.getScriptCache().get('bot_' + token);
  return !!(bot && BOTS[bot] && BOTS[bot].actions[action]);
}

function sha256Hex_(v) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function sameHex_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function login_(pw) {
  if (!authLegacyOn_()) return { ok: false, error: 'disabled' };
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('rb_fail') || 0);
  if (fails >= 8) return { ok: false, error: 'locked' };
  var ok = false;
  if (STUDIO_PW_HASH) {
    ok = !!pw && sameHex_(sha256Hex_(STUDIO_PW_SALT + pw), STUDIO_PW_HASH);
  } else {
    var real = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
    if (!real) { ensurePassword_(); return { ok: false, error: 'nopassword' }; }
    ok = !!pw && sameHash_(pw, real);
  }
  if (!ok) {
    cache.put('rb_fail', String(fails + 1), 900); // lock for 15 min after 8 misses
    Utilities.sleep(600);
    return { ok: false, error: 'badpassword' };
  }
  cache.remove('rb_fail');
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  cache.put('tok_' + token, STUDIO_PW_GEN, TOKEN_TTL);
  return { ok: true, token: token };
}

function sameHash_(a, b) {
  var x = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, a, Utilities.Charset.UTF_8);
  var y = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, b, Utilities.Charset.UTF_8);
  var diff = 0;
  for (var i = 0; i < x.length; i++) diff |= (x[i] ^ y[i]);
  return diff === 0;
}

function authed_(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(String(token))) return false;
  var cache = CacheService.getScriptCache();
  if (cache.get('tok_' + token) !== STUDIO_PW_GEN) return false; // old sessions end when the password changes
  cache.put('tok_' + token, STUDIO_PW_GEN, TOKEN_TTL); // sliding session
  return true;
}

function demoSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('Demos');
  if (!sh) {
    sh = ss.insertSheet('Demos');
    sh.appendRow(['Slug', 'Business', 'Style', 'City', 'Status', 'Updated', 'Data (do not edit)']);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, 7).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
  }
  return sh;
}

function findRow_(sh, slug) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var slugs = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < slugs.length; i++) if (slugs[i][0] === slug) return i + 2;
  return 0;
}

function listDemos_() {
  var sh = demoSheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 7).getValues().map(function (r) {
    var cat = '', pv = {}; try { var j = JSON.parse(r[6] || '{}') || {}; cat = String(j.category || '').slice(0, 60); pv = j.private || {}; } catch (e) {}
    return { slug: r[0], name: r[1], style: r[2], city: r[3], status: r[4], updated: r[5] ? new Date(r[5]).toISOString() : '', category: cat,
      assignee: String(pv.assignee || ''), followUp: pv.followUp || null, created: String(pv.created || ''),
      pnote: /\b\d{1,2}\/\d{1,2}\b/.test(String(pv.notes || '')) ? String(pv.notes).slice(0, 600) : '' }; // internal notes, only when they hold a date (calendar)
  }).filter(function (r) { return r.slug; }).sort(function (a, b) { return a.updated < b.updated ? 1 : -1; });
}

function getDemo_(slug, withPrivate) {
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return { ok: false, error: 'notfound' };
  var sh = demoSheet_();
  var row = findRow_(sh, slug);
  if (!row) return { ok: false, error: 'notfound' };
  var demo = JSON.parse(sh.getRange(row, 7).getValue() || '{}');
  demo.slug = slug;
  if (!withPrivate) delete demo.private;
  demo.logo = imgData_(demo.logoId);
  demo.hero = imgData_(demo.heroId);
  delete demo.logoId; delete demo.heroId;
  return { ok: true, demo: demo };
}

/* ---------- Demo views: know when a prospect opens their demo ----------
   The demo page pings this once per browser session. Opens from the Riverbend team (signed in on that device)
   are skipped on the page itself. Logs to the "Demo Views" tab and emails the owner on the first open,
   then at most once every 3 hours per demo. Stored: device, browser, time zone and the approximate city/region and internet provider
   the visitor's own browser looked up. The IP address itself is never sent to or stored by us. */
function demoView_(slug, dev, x) {
  x = x || {};
  if (!/^[a-z0-9-]{3,80}$/.test(slug)) return { ok: false };
  var cache = CacheService.getScriptCache();
  var rk = 'dvr_' + slug, n = Number(cache.get(rk) || 0);
  if (n > 40) return { ok: true };                       // flood guard
  cache.put(rk, String(n + 1), 600);
  var r = getDemo_(slug, false);
  if (!r.ok) return { ok: false };
  var name = String((r.demo && r.demo.name) || slug);
  dev = /^(phone|tablet|computer)$/.test(dev) ? dev : 'unknown device';
  var city = clip_(x.city, 60), region = clip_(x.region, 20), country = clip_(x.country, 3), isp = clip_(x.isp, 70);
  var place = [city, region].filter(Boolean).join(', ') + (country && country !== 'US' ? (city || region ? ' ' : '') + country : '');
  var tzs = clip_(x.tz, 50), dtl = [clip_(x.os, 12), clip_(x.br, 12)].filter(Boolean).join(' ') + (x.scr ? ' ' + clip_(x.scr, 12) : ''), refh = clip_(x.ref, 80);
  var props = PropertiesService.getScriptProperties(), ck = 'DV_' + slug.slice(0, 60);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  var count;
  try {
    count = Number(props.getProperty(ck) || 0) + 1; props.setProperty(ck, String(count));
    var ss = ss_(), sh = ss.getSheetByName('Demo Views');
    var DVH = ['Opened', 'Business', 'Demo', 'Device', 'Open #', 'Place', 'Internet provider', 'Time zone', 'Browser', 'Came from'];
    if (!sh) { sh = ss.insertSheet('Demo Views'); sh.appendRow(DVH); sh.setFrozenRows(1); }
    if (String(sh.getRange(1, 6).getValue()) !== 'Place') sh.getRange(1, 1, 1, DVH.length).setValues([DVH]);
    sh.getRange(1, 1, 1, DVH.length).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
    var safe = function (v) { v = String(v || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    sh.appendRow([new Date(), safe(name), 'https://riverbendwebco.com/demo/?d=' + slug, dev, count, safe(place), safe(isp), safe(tzs), safe(dtl), safe(refh)]);
  } finally { lock.releaseLock(); }
  var mk = 'dvm_' + slug;
  if (!cache.get(mk)) {
    cache.put(mk, '1', 10800);
    var when = Utilities.formatDate(new Date(), 'America/Chicago', "EEE MMM d 'at' h:mm a");
    var link = 'https://riverbendwebco.com/demo/?d=' + slug;
    var head = count === 1 ? name + ' just opened their demo for the first time' : name + ' opened their demo again';
    MailApp.sendEmail({ to: OWNER_EMAIL, name: 'Riverbend Studio',
      subject: (count === 1 ? 'Opened: ' : 'Opened again: ') + name + ' demo',
      body: head + '.\n\nWhen: ' + when + ' (Central)\nDevice: ' + dev + (dtl ? ' (' + dtl + ')' : '') + '\nWhere: ' + (place || 'not available') + (isp ? '\nInternet: ' + isp : '') + (tzs ? '\nTime zone: ' + tzs : '') + (refh ? '\nCame from: ' + refh : '') + '\nTimes opened: ' + count + '\n\nDemo: ' + link + '\nAll opens: Riverbend Leads sheet, Demo Views tab.\n',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F172A"><p style="font-size:18px;font-weight:bold;margin:0 0 12px">' + esc_(head) + '</p>' +
        '<p style="margin:0 0 4px"><b>When:</b> ' + esc_(when) + ' (Central)</p><p style="margin:0 0 4px"><b>Device:</b> ' + esc_(dev + (dtl ? ' (' + dtl + ')' : '')) + '</p><p style="margin:0 0 4px"><b>Where:</b> ' + esc_(place || 'not available') + '</p>' + (isp ? '<p style="margin:0 0 4px"><b>Internet:</b> ' + esc_(isp) + '</p>' : '') + (tzs ? '<p style="margin:0 0 4px"><b>Time zone:</b> ' + esc_(tzs) + '</p>' : '') + (refh ? '<p style="margin:0 0 4px"><b>Came from:</b> ' + esc_(refh) + '</p>' : '') + '<p style="margin:0 0 16px"><b>Times opened:</b> ' + count + '</p>' +
        '<p style="margin:0 0 16px"><a href="' + link + '" style="background:#1D4ED8;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Open their demo</a></p>' +
        '<p style="color:#64748B;font-size:13px;margin:0">Every open is listed in the Riverbend Leads sheet, Demo Views tab. You get at most one email every 3 hours per demo.</p></div>' });
  }
  return { ok: true };
}

function publicDemo_(slug) {
  var r = getDemo_(slug, false);
  if (r.ok) delete r.demo.updated;
  return r;
}

function saveDemo_(d) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = demoSheet_();
    var src = d.demo || {};
    var slug = String(d.slug || '');
    var row = slug ? findRow_(sh, slug) : 0;
    var prev = row ? JSON.parse(sh.getRange(row, 7).getValue() || '{}') : {};
    var demo = normalizeDemo_(src);
    if (!demo.name) return { ok: false, error: 'name' };

    ['reviews', 'reviewsSource', 'reviewLink', 'heroUrl', 'storyPhoto', 'variant', 'x'].forEach(function (k) { if (src[k] === undefined && prev[k] !== undefined) demo[k] = prev[k]; });
    if (d.hero || d.removeHero) demo.heroUrl = '';
    demo.private = demo.private || {};
    ['assignee', 'followUp', 'created', 'pricing'].forEach(function (k) { if (!demo.private[k] && prev.private && prev.private[k]) demo.private[k] = prev.private[k]; });
    if (!demo.private.created && !row) demo.private.created = new Date().toISOString();
    demo.logoId = prev.logoId || '';
    demo.heroId = prev.heroId || '';
    if (d.removeLogo) { trash_(demo.logoId); demo.logoId = ''; }
    if (d.removeHero) { trash_(demo.heroId); demo.heroId = ''; }
    if (d.logo) { var l = saveImg_(d.logo, 'logo', demo.name); if (l) { trash_(demo.logoId); demo.logoId = l; } }
    if (d.hero) { var h = saveImg_(d.hero, 'hero', demo.name); if (h) { trash_(demo.heroId); demo.heroId = h; } }

    if (!row) {
      slug = slugify_(demo.name) + '-' + Utilities.getUuid().replace(/-/g, '').slice(0, 5);
      sh.appendRow([slug]);
      row = sh.getLastRow();
    }
    demo.updated = new Date().toISOString();
    var safe = function (s) { s = String(s || ''); return /^[=+\-@]/.test(s) ? "'" + s : s; };
    sh.getRange(row, 1, 1, 7).setValues([[slug, safe(demo.name), demo.style, safe(demo.city), demo.private.status, new Date(), JSON.stringify(demo)]]);
    return { ok: true, slug: slug };
  } finally {
    lock.releaseLock();
  }
}

/* Quick status change from the Studio card buttons (Ready, Pitched, Won, Lost). Only the status changes. */
/* ---------- Demo "Current update" threads ----------
   Salespeople post status updates on a demo's business; owners reply with next steps.
   One row per message in the "Demo Updates" sheet. Posting needs an individual account
   (the name on each message comes from the signed-in session, never from the form). */
function demoUpdatesSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('Demo Updates');
  if (!sh) { sh = ss.insertSheet('Demo Updates'); sh.appendRow(['Time', 'Demo', 'Business', 'Name', 'Email', 'Role', 'Message']); sh.setFrozenRows(1); }
  return sh;
}
function demoUpdatesAll_() {
  var sh = demoUpdatesSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 7).getValues().map(function (r) {
    return { t: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), slug: String(r[1]), name: String(r[3]), role: String(r[5]), text: String(r[6]) };
  });
}
function demoUpdateCounts_(demos) {
  try {
    var by = {};
    demoUpdatesAll_().forEach(function (u) { var b = by[u.slug] = by[u.slug] || { n: 0, last: null, recent: [], dated: [] }; b.n++; b.last = u; b.recent.push(u); if (b.recent.length > 3) b.recent.shift();
      if (/\b\d{1,2}\/\d{1,2}\b/.test(u.text)) { b.dated.push(u); if (b.dated.length > 25) b.dated.shift(); } }); // every note with a date in it, for the Studio calendar
    (demos || []).forEach(function (d) {
      var b = by[d.slug];
      if (b) d.updates = { n: b.n, t: b.last.t, name: b.last.name, role: b.last.role,
        recent: b.recent.map(function (u) { return { t: u.t, name: u.name, role: u.role, text: String(u.text).slice(0, 600) }; }),
        dated: b.dated.map(function (u) { return { t: u.t, name: u.name, text: String(u.text).slice(0, 300) }; }) };
    });
  } catch (e) { console.error(e); }
  return demos;
}
function demoUpdatesList_(slug) {
  if (!slug) return { ok: false, error: 'slug' };
  return { ok: true, updates: demoUpdatesAll_().filter(function (u) { return u.slug === slug; }).map(function (u) { return { t: u.t, name: u.name, role: u.role, text: u.text }; }) };
}
function demoUpdateAdd_(slug, text, me) {
  if (!me) return { ok: false, error: 'account', detail: 'Sign in with your own Riverbend account to post updates.' };
  text = text.replace(/\r\n?/g, '\n').trim();
  if (!slug) return { ok: false, error: 'slug' };
  if (!text) return { ok: false, error: 'empty' };
  if (text.length > 2000) return { ok: false, error: 'long', detail: 'Keep updates under 2,000 characters.' };
  var sh0 = demoSheet_(), row = findRow_(sh0, slug);
  if (!row) return { ok: false, error: 'notfound' };
  var biz = String(sh0.getRange(row, 2).getValue() || '');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    // A leading = + - @ would make Sheets treat the message as a formula: store it as plain text.
    demoUpdatesSheet_().appendRow([new Date(), slug, biz, me.name, me.email, me.role === 'owner' ? 'Owner' : 'Salesperson', /^[=+\-@]/.test(text) ? "'" + text : text]);
  } finally { lock.releaseLock(); }
  try { demoUpdateNotify_(slug, biz, text, me); } catch (e) { console.error(e); }
  return demoUpdatesList_(slug);
}
// Email everyone else on the team (active accounts) when someone posts in a demo's thread.
function demoUpdateNotify_(slug, biz, text, me) {
  var u = authUsers_(), to = [];
  Object.keys(u).forEach(function (k) { var x = u[k]; if (x.status === 'active' && x.email && x.email !== me.email) to.push(x.email); });
  if (!to.length) return 0;
  var role = me.role === 'owner' ? 'Owner' : 'Salesperson', link = 'https://' + SITE + '/studio/#update=' + encodeURIComponent(slug);
  MailApp.sendEmail({ to: to.join(','), name: 'Riverbend Web Co.', subject: (me.role === 'owner' ? 'Reply' : 'Update') + ' on ' + (biz || 'a demo') + ' from ' + me.name,
    body: me.name + ' (' + role + ') posted on ' + (biz || 'a demo') + ':\n\n' + text + '\n\nOpen the thread to reply:\n' + link +
      '\n\nReplies to this email are not posted. Reply in the Demo Studio so the whole team sees it.\n\nRiverbend Web Co.' });
  return to.length;
}
/* Follow-up (internal reminder only; nothing is ever sent): { date: 'YYYY-MM-DD', time: 'HH:MM' or '', note } or null. */
function fuClean_(f) {
  if (!f || typeof f !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(f.date || ''))) return null;
  var t = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(f.time || '')) ? String(f.time) : '';
  var n = String(f.note || '').replace(/\r\n?/g, '\n').slice(0, 300);
  return { date: String(f.date), time: t, note: n };
}
/* Team members a demo can be assigned to (active accounts only). Names and emails only. */
function staffList_() {
  var u = authUsers_();
  return { ok: true, staff: Object.keys(u).map(function (k) { return u[k]; }).filter(function (x) { return x.status === 'active' && x.email && (x.role === 'owner' || x.role === 'sales'); })
    .map(function (x) { return { email: x.email, name: x.name || x.email, role: x.role === 'owner' ? 'Owner' : 'Salesperson' }; })
    .sort(function (a, b) { return a.name.localeCompare(b.name); }) };
}
/* Assignment and follow-up for one demo. Does not touch the demo's other fields or its Last Updated time.
   Owners can assign anyone. A salesperson can only assign a demo to themselves or clear it. */
function setDemoMeta_(d, me) {
  var slug = String(d.slug || '');
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var sh = demoSheet_(), row = findRow_(sh, slug);
    if (!row) return { ok: false, error: 'notfound' };
    var demo = JSON.parse(sh.getRange(row, 7).getValue() || '{}');
    demo.private = demo.private || {};
    if (d.assignee !== undefined) {
      var a = String(d.assignee || '').toLowerCase();
      if (a) {
        var users = authUsers_(), x = users[a];
        if (!x || x.status !== 'active' || (x.role !== 'owner' && x.role !== 'sales')) return { ok: false, error: 'assignee', detail: 'That person is not an active team member.' };
        if (me && me.role !== 'owner' && me.email !== a) return { ok: false, error: 'auth', detail: 'Salespeople can only assign a demo to themselves.' };
      } else if (me && me.role !== 'owner' && demo.private.assignee && demo.private.assignee !== me.email) return { ok: false, error: 'auth', detail: 'Only the owner or the assigned person can clear an assignment.' };
      demo.private.assignee = a;
    }
    if (d.followUp !== undefined) demo.private.followUp = d.followUp === null ? null : fuClean_(d.followUp);
    if (d.pricing !== undefined) demo.private.pricing = String(d.pricing == null ? '' : d.pricing).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f<>]/g, ' ').trim().slice(0, 1000); // team only, never on the public demo
    sh.getRange(row, 7).setValue(JSON.stringify(demo));
    return { ok: true, slug: slug, assignee: demo.private.assignee || '', followUp: demo.private.followUp || null, pricing: demo.private.pricing || '' };
  } finally { lock.releaseLock(); }
}
function setDemoStatus_(slug, status) {
  if (DEMO_STATUS.indexOf(status) < 0) return { ok: false, error: 'status' };
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = demoSheet_();
    var row = findRow_(sh, slug);
    if (!row) return { ok: false, error: 'notfound' };
    var demo = JSON.parse(sh.getRange(row, 7).getValue() || '{}');
    demo.private = demo.private || {};
    demo.private.status = status;
    demo.updated = new Date().toISOString();
    sh.getRange(row, 5, 1, 3).setValues([[status, new Date(), JSON.stringify(demo)]]);
    return { ok: true, slug: slug, status: status };
  } finally {
    lock.releaseLock();
  }
}

function deleteDemo_(slug) {
  var sh = demoSheet_();
  var row = findRow_(sh, slug);
  if (!row) return { ok: false, error: 'notfound' };
  var demo = JSON.parse(sh.getRange(row, 7).getValue() || '{}');
  trash_(demo.logoId); trash_(demo.heroId);
  sh.deleteRow(row);
  return { ok: true };
}

function normalizeDemo_(s) {
  var t = function (v, max, multi) {
    v = String(v == null ? '' : v);
    v = multi ? v.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ') : v.replace(/[\u0000-\u001F\u007F]/g, ' ');
    return v.trim().slice(0, max);
  };
  var url = function (v) { v = t(v, 300); return /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : ''; };
  var color = function (v, dflt) { v = t(v, 7); return /^#[0-9a-fA-F]{6}$/.test(v) ? v : dflt; };
  var arr = function (v) { return Array.isArray(v) ? v : []; };
  var extra = function (v, depth) {
    if (v == null) return undefined;
    if (typeof v === 'string') return t(v, 600, true);
    if (typeof v === 'number') return isFinite(v) ? v : undefined;
    if (typeof v === 'boolean') return v;
    if (depth >= 3 || typeof v !== 'object') return undefined;
    if (Array.isArray(v)) return v.slice(0, 40).map(function (i) { return extra(i, depth + 1); }).filter(function (i) { return i !== undefined; });
    var o = {};
    Object.keys(v).slice(0, 40).forEach(function (k) { if (/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(k)) { var e = extra(v[k], depth + 1); if (e !== undefined) o[k] = e; } });
    return o;
  };
  var x = s.x && typeof s.x === 'object' && !Array.isArray(s.x) ? extra(s.x, 0) : {};
  if (JSON.stringify(x).length > 20000) x = {};
  var style = DEMO_STYLES.indexOf(s.style) >= 0 ? s.style : 'pub';
  var p = s.private || {};
  var hours = arr(s.hours).slice(0, 7).map(function (h) { return t(h, 60); });
  while (hours.length < 7) hours.push('');
  return {
    name: t(s.name, 80),
    style: style,
    category: t(s.category, 60),
    tagline: t(s.tagline, 120),
    about: t(s.about, 1200, true),
    address: t(s.address, 120),
    city: t(s.city, 60),
    phone: t(s.phone, 30),
    email: t(s.email, 100),
    website: url(s.website),
    hours: hours,
    items: arr(s.items).slice(0, 60).map(function (i) { var o = { group: t(i.group, 40), name: t(i.name, 80), price: t(i.price, 20), desc: t(i.desc, 240) }; var ph = t(i.photo, 400); if (/^https:\/\/[^\s"'<>]+$/i.test(ph)) o.photo = ph; return o; }).filter(function (i) { return i.name; }),
    specials: arr(s.specials).slice(0, 12).map(function (i) { var o = { title: t(i.title, 80), when: t(i.when, 60), detail: t(i.detail, 240) }; var ph = arr(i.photos).slice(0, 8).map(function (u) { return url(u); }).filter(function (u) { return /^https:/i.test(u); }); if (ph.length) o.photos = ph; return o; }).filter(function (i) { return i.title; }),
    reviews: arr(s.reviews).slice(0, 12).map(function (r) { return { text: t(r.text, 600), name: t(r.name, 60), stars: Math.max(1, Math.min(5, parseInt(r.stars, 10) || 5)) }; }).filter(function (r) { return r.text && r.name; }),
    reviewsSource: t(s.reviewsSource, 120),
    reviewLink: url(s.reviewLink),
    heroUrl: /^https:/i.test(url(s.heroUrl)) ? url(s.heroUrl) : '',
    storyPhoto: /^https:/i.test(url(s.storyPhoto)) ? url(s.storyPhoto) : '',
    variant: /^[a-z0-9-]{1,30}$/.test(String(s.variant || '')) ? String(s.variant) : '',
    x: x,
    colors: { primary: color((s.colors || {}).primary, ''), accent: color((s.colors || {}).accent, '') },
    heroPreset: /^[0-9a-f-]{8,40}$/.test(String(s.heroPreset || '')) ? String(s.heroPreset) : '',
    photos: arr(s.photos).slice(0, 12).map(function (u) { u = t(u, 400); return /^https:\/\/[^\s"'<>]+\.(png|jpe?g|webp)(\?[^\s"'<>]*)?$/i.test(u) ? u : ''; }).filter(Boolean),
    social: { facebook: url((s.social || {}).facebook), instagram: url((s.social || {}).instagram) },
    private: {
      contact: t(p.contact, 80),
      contactPhone: t(p.contactPhone, 40),
      notes: t(p.notes, 2000, true),
      pricing: t(p.pricing, 1000, true),
      status: DEMO_STATUS.indexOf(p.status) >= 0 ? p.status : 'Draft',
      assignee: /^[^\s@]{1,64}@[^\s@]{1,120}$/.test(String(p.assignee || '')) ? String(p.assignee).toLowerCase() : '',
      followUp: fuClean_(p.followUp),
      created: /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(String(p.created || '')) ? String(p.created) : ''
    }
  };
}

function saveImg_(file, kind, name) {
  if (!file || !file.data) return '';
  var type = String(file.type || '').toLowerCase();
  if (DEMO_IMG_TYPES.indexOf(type) < 0) return '';
  if (kind === 'hero' && type === 'image/svg+xml') return '';
  var bytes = Utilities.base64Decode(String(file.data).replace(/^data:[^,]*,/, ''));
  if (!bytes.length || bytes.length > DEMO_MAX_IMG) return '';
  var ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/svg+xml': 'svg' }[type];
  var f = folder_('Demo Images').createFile(Utilities.newBlob(bytes, type, kind + '-' + slugify_(name) + '.' + ext));
  return f.getId();
}

function imgData_(id) {
  if (!id) return '';
  try {
    var blob = DriveApp.getFileById(id).getBlob();
    return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
  } catch (e) { return ''; }
}

function trash_(id) { if (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} } }

function slugify_(s) {
  return String(s || 'demo').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'demo';
}

/* First run: create a strong Studio password and email it to the owner.
   Change it anytime in Project Settings > Script Properties > ADMIN_PASSWORD. */
function ensurePassword_() {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (props.getProperty('ADMIN_PASSWORD')) return;
    var words = ['River', 'Bluff', 'Lock', 'Dam', 'Main', 'Shot', 'Tower', 'Bridge', 'Harbor', 'Cable', 'Eagle', 'Point', 'Oak', 'Ember', 'Tap', 'Crew'];
    var pick = function () { return words[Math.floor(Math.random() * words.length)]; };
    var pw = pick() + '-' + pick() + '-' + pick() + '-' + (1000 + Math.floor(Math.random() * 9000));
    props.setProperty('ADMIN_PASSWORD', pw);
    MailApp.sendEmail({
      to: OWNER_EMAIL, name: 'Riverbend Website', subject: 'Your Demo Studio password',
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:15px;color:#0F172A">' +
        '<p>Your Riverbend Demo Studio is ready.</p>' +
        '<p><b>Link:</b> <a href="https://riverbendwebco.com/studio/">riverbendwebco.com/studio</a><br>' +
        '<b>Password:</b> <span style="font-family:monospace;font-size:17px;background:#F1F5F9;padding:3px 6px;border-radius:4px">' + pw + '</span></p>' +
        '<p>Share both with your design team. To change the password, open the script in Apps Script, go to Project Settings, Script Properties, ADMIN_PASSWORD.</p></div>'
    });
  } finally { lock.releaseLock(); }
}

/* Optional: run this once from the editor to get the password emailed right away. */
function setupStudio() { ensurePassword_(); Logger.log('Password emailed to ' + OWNER_EMAIL); }

/* =====================================================================
 * WEBSITE READER (Studio chat assistant)
 * Reads a business website and pulls out what it can: name, phone,
 * email, address, hours, menu or services with prices, about text and
 * social links. Uses structured data first, then page text.
 * ===================================================================== */

var DAY_KEYS = ['mo', 'tu', 'we', 'th', 'fr', 'sa', 'su'];

function scanSite_(raw) {
  var url = normUrl_(raw);
  if (!url) return { ok: false, error: 'badurl' };
  var first = fetchPage_(url);
  if (!first) return { ok: false, error: 'unreachable' };
  var pages = [first];
  var host = hostOf_(first.url);
  var origin = (first.url.match(/^https?:\/\/[^\/]+/i) || [''])[0];
  var home = origin + '/';
  if (first.url.replace(/[?#].*$/, '') !== home) { var hp = fetchPage_(home); if (hp) pages.push(hp); }
  var links = navLinks_(first.html + ' ' + (pages[1] ? pages[1].html : ''), first.url, host).filter(function (u) { return u.replace(/\/$/, '') !== first.url.replace(/\/$/, '') && u !== home; });
  var gal = links.filter(function (u) { return /gallery|photos|pictures/i.test(u); }).slice(0, 1);
  var extra = gal.concat(links.filter(function (u) { return gal.indexOf(u) < 0; })).slice(0, 5);
  extra.forEach(function (u) { var p = fetchPage_(u); if (p) pages.push(p); });

  var out = { name: '', category: '', tagline: '', about: '', address: '', city: '', phone: '', email: '',
    hours: ['', '', '', '', '', '', ''], items: [], social: { facebook: '', instagram: '' }, style: '', website: first.url };
  var types = [];
  pages.forEach(function (pg) { fromJsonLd_(pg.html, out, types); });
  pages.forEach(function (pg) { fromHtml_(pg, out); });
  if (out.items.length < 5) pages.forEach(function (pg) { if (out.items.length < 60) menuFromText_(pg.html, out); });
  var media = [];
  pages.forEach(function (pg) { menuMedia_(pg.html, pg.url, media); });
  var pics = media.filter(function (m) { return !/\.pdf(\?|$)/i.test(m); }), pdfs = media.filter(function (m) { return /\.pdf(\?|$)/i.test(m); });
  out.menuFiles = media.slice(0, 6);
  var photos = [];
  pages.forEach(function (pg) { sitePhotos_(pg.html, pg.url, photos, media); });
  out.photos = photos.slice(0, 30);
  out.menuRead = 0;
  if (out.items.length < 5 && media.length) {
    var queue = (pics.length ? pics : pdfs).slice(0, 3), before = out.items.length;
    queue.forEach(function (u) { var txt = ocr_(u); if (txt) { out.menuRead++; menuFromLines_(txt.split(/\r?\n/), out); } });
    out.menuFromPictures = out.items.length - before;
  }
  if (!out.hours.some(String)) pages.forEach(function (pg) { hoursFromText_(embeddedText_(pg.html), out); });
  if (out.hours.filter(String).length < 7) pages.forEach(function (pg) { hoursFromText_(textOf_(pg.html), out); });
  out.phone = fmtPhone_(out.phone);
  out.style = styleFromTypes_(types) || guessStyle_(out.name + ' ' + out.category + ' ' + out.about + ' ' + pages.map(function (p) { return p.title; }).join(' '));
  out.items = out.items.slice(0, 60);
  var count = ['name', 'phone', 'email', 'address', 'about'].filter(function (k) { return out[k]; }).length + (out.hours.some(String) ? 1 : 0) + (out.items.length ? 1 : 0);
  return { ok: true, found: out, pages: pages.map(function (p) { return p.url; }), score: count };
}

function normUrl_(u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
  if (!/^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(:\d+)?(\/[^\s"'<>]*)?$/i.test(u)) return '';
  if (/^https?:\/\/(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.)/i.test(u)) return '';
  if (/^https?:\/\/[^\/]+$/i.test(u)) u += '/';
  return u;
}
function hostOf_(u) { var m = String(u).match(/^https?:\/\/([^\/:?#]+)/i); return m ? m[1].toLowerCase().replace(/^www\./, '') : ''; }

function fetchPage_(url) {
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RiverbendDemoStudio/1.0; +https://riverbendwebco.com)' } });
    if (r.getResponseCode() >= 400) return null;
    var ct = String((r.getHeaders() || {})['Content-Type'] || (r.getHeaders() || {})['content-type'] || '');
    if (ct && !/html|xml|text/i.test(ct)) return null;
    var html = r.getContentText().slice(0, 1500000);
    var t = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
    return { url: url, html: html, title: decode_(t).trim() };
  } catch (e) { return null; }
}

function navLinks_(html, base, host) {
  var want = /(menu|food|drink|about|contact|hours|location|visit|services|our-story|find-us|gallery|photos|pictures)/i;
  var seen = {}, out = [];
  var re = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>/gi, m;
  while ((m = re.exec(html)) && out.length < 12) {
    var abs = absUrl_(m[1], base);
    if (!abs || hostOf_(abs) !== host) continue;
    var path = abs.replace(/^https?:\/\/[^\/]+/i, '');
    if (!want.test(path) || /\.(pdf|jpe?g|png|gif|zip)$/i.test(path)) continue;
    var key = abs.replace(/\/$/, '');
    if (seen[key] || key === base.replace(/\/$/, '')) continue;
    seen[key] = 1; out.push(abs);
  }
  return out;
}
function absUrl_(h, base) {
  h = decode_(h).trim();
  if (/^(mailto|tel|javascript|data):/i.test(h)) return '';
  if (/^https?:\/\//i.test(h)) return h;
  var origin = (base.match(/^https?:\/\/[^\/]+/i) || [''])[0];
  if (h.indexOf('//') === 0) return 'https:' + h;
  if (h.charAt(0) === '/') return origin + h;
  return base.replace(/[^\/]*$/, '') + h;
}

function fromJsonLd_(html, out, types) {
  var re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi, m;
  while ((m = re.exec(html))) {
    var data; try { data = JSON.parse(m[1].trim()); } catch (e) { continue; }
    walkLd_(data, function (o) {
      var t = [].concat(o['@type'] || []).join(' ');
      var biz = /(LocalBusiness|Restaurant|BarOrPub|FoodEstablishment|CafeOrCoffeeShop|Bakery|Winery|Brewery|Store|Contractor|Service|Plumber|Electrician|Roofing|HVAC|Locksmith|AutoRepair|Organization)/i.test(t) || o.telephone || o.address;
      if (!biz || /WebSite|WebPage|BreadcrumbList|ImageObject/i.test(t)) return;
      types.push(t);
      if (!out.name && o.name) out.name = clip_(o.name, 80);
      if (!out.phone && o.telephone) out.phone = clip_(o.telephone, 30);
      if (!out.email && o.email) out.email = clip_(String(o.email).replace(/^mailto:/i, ''), 100);
      if (!out.about && o.description) out.about = clip_(o.description, 1200);
      if (!out.category && t) out.category = humanType_(t);
      var a = [].concat(o.address || [])[0];
      if (a && typeof a === 'object' && !out.address) {
        out.address = clip_(a.streetAddress || '', 120);
        out.city = clip_([a.addressLocality, a.addressRegion].filter(Boolean).join(', '), 60);
      } else if (typeof a === 'string' && !out.address) splitAddr_(a, out);
      [].concat(o.sameAs || []).forEach(function (u) { socialOf_(String(u), out); });
      ldHours_(o, out);
      ldMenu_(o.hasMenu, out);
    });
  }
}
function walkLd_(d, fn) {
  if (!d || typeof d !== 'object') return;
  if (Array.isArray(d)) { d.forEach(function (x) { walkLd_(x, fn); }); return; }
  fn(d);
  if (d['@graph']) walkLd_(d['@graph'], fn);
}
function ldHours_(o, out) {
  if (out.hours.some(String)) return;
  [].concat(o.openingHoursSpecification || []).forEach(function (s) {
    if (!s || !s.dayOfWeek) return;
    var range = s.opens && s.closes ? fmtTime_(s.opens) + ' - ' + fmtTime_(s.closes) : 'Closed';
    if (s.opens === '00:00' && s.closes === '00:00') range = 'Closed';
    [].concat(s.dayOfWeek).forEach(function (d) { var i = dayIx_(String(d).replace(/^.*\//, '')); if (i >= 0) out.hours[i] = range; });
  });
  [].concat(o.openingHours || []).forEach(function (s) { hoursFromText_(String(s).replace(/(\d\d:\d\d)-(\d\d:\d\d)/g, function (_, a, b) { return fmtTime_(a) + ' - ' + fmtTime_(b); }), out); });
}
function ldMenu_(m, out) {
  if (!m || typeof m !== 'object') return;
  [].concat(m).forEach(function (menu) {
    [].concat(menu.hasMenuSection || []).forEach(function (sec) {
      [].concat(sec.hasMenuItem || []).forEach(function (it) { pushItem_(out, sec.name, it.name, priceOf_(it.offers), it.description); });
    });
    [].concat(menu.hasMenuItem || []).forEach(function (it) { pushItem_(out, '', it.name, priceOf_(it.offers), it.description); });
  });
}
function priceOf_(o) { o = [].concat(o || [])[0]; if (!o || o.price == null) return ''; var p = String(o.price); return /^\d/.test(p) ? '$' + p.replace(/\.00$/, '') : p; }

function fromHtml_(pg, out) {
  var h = pg.html, meta = function (n) { var r = new RegExp('<meta[^>]+(?:property|name)\\s*=\\s*["\']' + n + '["\'][^>]*content\\s*=\\s*["\']([^"\']*)["\']', 'i'); var m = h.match(r) || h.match(new RegExp('<meta[^>]+content\\s*=\\s*["\']([^"\']*)["\'][^>]*(?:property|name)\\s*=\\s*["\']' + n + '["\']', 'i')); return m ? decode_(m[1]).trim() : ''; };
  if (!out.name) out.name = clip_(meta('og:site_name') || bizFromTitle_(pg.title), 80);
  var desc = meta('description') || meta('og:description');
  if (!out.about && desc.length > 40) out.about = clip_(desc, 1200);
  if (!out.tagline && desc) { var first = desc.split(/(?<=[.!])\s/)[0]; if (first.length <= 110) out.tagline = first; }
  var m, re = /href\s*=\s*["']([^"']+)["']/gi;
  while ((m = re.exec(h))) {
    var u = decode_(m[1]);
    if (!out.phone && /^tel:/i.test(u)) out.phone = clip_(u.replace(/^tel:/i, '').replace(/^\+?1(?=\d{10}$)/, ''), 30);
    else if (!out.email && /^mailto:/i.test(u)) out.email = clip_(u.replace(/^mailto:/i, '').split('?')[0], 100);
    else socialOf_(u, out);
  }
  var text = textOf_(h);
  if (!out.phone) { var ph = text.match(/\(?\b\d{3}\)?[\s.\-]\d{3}[\s.\-]\d{4}\b/); if (ph) out.phone = ph[0]; }
  if (!out.email) { var em = text.match(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/); if (em && !/(example|sentry|wix|squarespace)\./i.test(em[0])) out.email = em[0]; }
  if (!out.address) {
    var ad = text.match(/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Z0-9][\w.'\- ]{1,40}?\s(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Way|Hwy|Highway|Ct|Court|Pl|Place|Pkwy|Parkway|Sq|Square)\b\.?(?:,?\s*(?:Suite|Ste|Unit|#)\s*[\w\-]+)?(?:,?\s*[A-Z][a-zA-Z .]+,\s*[A-Z]{2}(?:\s+\d{5})?)?/);
    if (ad) splitAddr_(ad[0], out);
  }
  if (!out.about) {
    var ps = h.match(/<p[^>]*>([\s\S]*?)<\/p>/gi) || [];
    for (var i = 0; i < ps.length; i++) { var t = textOf_(ps[i]).replace(/\s+/g, ' ').trim(); if (t.length > 120 && !/cookie|javascript|copyright/i.test(t)) { out.about = clip_(t, 1200); break; } }
  }
}
function splitAddr_(a, out) {
  a = String(a).replace(/\s+/g, ' ').trim();
  var m = a.match(/^(.*?),\s*([A-Za-z .]+,\s*[A-Z]{2})(?:\s+\d{5})?$/);
  if (m) { out.address = clip_(m[1], 120); if (!out.city) out.city = clip_(m[2], 60); }
  else out.address = clip_(a, 120);
}
function socialOf_(u, out) {
  if (!out.social.facebook && /^https?:\/\/(www\.|m\.)?facebook\.com\/(?!sharer|share|dialog|plugins|tr\b)[^\s"'?#]+/i.test(u)) out.social.facebook = u.split('?')[0];
  if (!out.social.instagram && /^https?:\/\/(www\.)?instagram\.com\/(?!p\/|explore)[^\s"'?#]+/i.test(u)) out.social.instagram = u.split('?')[0];
}

function textOf_(html) {
  return decode_(String(html)
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(h[1-4])[^>]*>/gi, '\n\u00A7H ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/td|\/th|\/section|\/article|\/dd|\/dt|li|p|div|tr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\u00A0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
}
function decode_(s) {
  return String(s || '').replace(/&#(\d+);/g, function (_, n) { return String.fromCharCode(+n); }).replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;|&rsquo;/g, "'").replace(/&ndash;|&mdash;/g, '-');
}
function clip_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }

function menuFromText_(html, out) {
  var lines = textOf_(html).split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
  var group = '', price = /(?:^|\s)\$\s?(\d{1,3}(?:\.\d{2})?)(?:\s*\/\s*\$?\d{1,3}(?:\.\d{2})?)?\s*$/;
  for (var i = 0; i < lines.length && out.items.length < 60; i++) {
    var l = lines[i];
    if (l.indexOf('\u00A7H ') === 0) { var g = l.slice(3).trim(); if (g.length <= 40 && !price.test(g)) group = g; continue; }
    var m = l.match(price);
    if (!m) continue;
    var name = l.slice(0, m.index).replace(/[\s.\u2026\-|:]+$/, '').trim(), desc = '';
    if (!name || /^\$/.test(name)) { var prev = (lines[i - 1] || '').replace(/^\u00A7H /, ''); if (prev && prev.length <= 80 && !price.test(prev)) name = prev; }
    if (!name || name.length > 80 || /total|subtotal|tax|shipping|cart|gift card/i.test(name)) continue;
    var next = lines[i + 1] || '';
    if (next && next.indexOf('\u00A7H ') !== 0 && !price.test(next) && next.length > 15 && next.length <= 240) desc = next;
    pushItem_(out, group, name, '$' + m[1].replace(/\.00$/, ''), desc);
  }
}
function pushItem_(out, group, name, price, desc) {
  name = clip_(name, 80); if (!name) return;
  if (out.items.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) return;
  out.items.push({ group: clip_(group, 40), name: name, price: clip_(price, 20), desc: clip_(desc, 240) });
}

function hoursFromText_(text, out) {
  var D = '(mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:r|rs|rsday|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)';
  var T = '(\\d{1,2}(?::\\d{2})?\\s*(?:a\\.?m\\.?|p\\.?m\\.?)?|noon|midnight)';
  var re = new RegExp(D + '(?:\\s*(?:-|\u2013|\u2014|&|and|to|thru|through)\\s*' + D + ')?\\s*(?:[:.,]|from)?\\s*(?:' + T + '\\s*(?:-|\u2013|\u2014|to|until|till)\\s*' + T + '|(closed))', 'gi');
  var m, hit = false;
  while ((m = re.exec(text))) {
    var a = dayIx_(m[1]), b = m[2] ? dayIx_(m[2]) : a;
    if (a < 0 || b < 0) continue;
    var val = m[5] ? 'Closed' : cleanTime_(m[3]) + ' - ' + cleanTime_(m[4]);
    for (var i = a, n = 0; n < 7; i = (i + 1) % 7, n++) { if (!out.hours[i]) out.hours[i] = val; if (i === b) break; }
    hit = true;
  }
  return hit;
}
function dayIx_(d) { return DAY_KEYS.indexOf(String(d || '').toLowerCase().slice(0, 2)); }
function cleanTime_(t) { t = String(t).toLowerCase().replace(/\./g, '').replace(/\s+/g, ''); return t.replace(/:00(?=[ap]m|$)/, ''); }
function fmtTime_(hhmm) {
  var m = String(hhmm).match(/^(\d{1,2}):(\d{2})/); if (!m) return String(hhmm);
  var h = +m[1], mm = m[2], ap = h >= 12 && h < 24 ? 'pm' : 'am'; h = h % 12 || 12;
  return h + (mm === '00' ? '' : ':' + mm) + ap;
}
function humanType_(t) {
  var x = String(t).split(/\s+/).filter(function (w) { return !/^(LocalBusiness|Organization|Thing|Place)$/.test(w); })[0] || '';
  var named = { BarOrPub: 'Bar & Grill', CafeOrCoffeeShop: 'Coffee Shop', FoodEstablishment: 'Restaurant', HomeAndConstructionBusiness: 'Home Services', AutoRepair: 'Auto Repair', HVACBusiness: 'Heating & Cooling', RoofingContractor: 'Roofing' };
  return named[x] || x.replace(/([a-z])([A-Z])/g, '$1 $2').trim();
}
function styleFromTypes_(types) {
  var t = types.join(' ');
  if (/(Contractor|Plumber|Electrician|Roofing|HVAC|Locksmith|AutoRepair|HomeAndConstruction|MovingCompany|HousePainter|GeneralContractor)/.test(t)) return 'trade';
  if (/(BarOrPub|Brewery|SportsActivityLocation)/.test(t)) return 'pub';
  if (/(Winery|NightClub)/.test(t)) return 'lounge';
  return '';
}
function fmtPhone_(p) {
  var d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : String(p || '');
}
function guessStyle_(s) {
  s = String(s).toLowerCase();
  if (/(roof|plumb|hvac|heating|cooling|electric|contract|construct|landscap|lawn|repair|auto|mechanic|clean|paint|remodel|concrete|garage door|pest|tree service|towing|handyman|install)/.test(s)) return 'trade';
  if (/(lounge|cocktail|supper|bistro|fine dining|wine bar|steakhouse|tasting|speakeasy|chophouse)/.test(s)) return 'lounge';
  return 'pub';
}

/* Run once from the editor after updating, to allow website reading. */
function authorizeWebsiteReader() {
  var r = UrlFetchApp.fetch('https://riverbendwebco.com/', { muteHttpExceptions: true });
  Logger.log('Website reader ready (' + r.getResponseCode() + ')');
}

/* ---------- Menus posted as pictures or PDFs ---------- */

function menuMedia_(html, base, list) {
  // Any URL in the page source (tags, meta tags, scripts, JSON) that looks like a menu file.
  var any = /(?:https?:)?[^\s"'()<>,;]*menu[^\s"'()<>,;]*\.(?:png|jpe?g|webp|pdf)(?:\?[^\s"'()<>]*)?/gi, mm;
  while ((mm = any.exec(html)) && list.length < 8) {
    var raw = mm[0].replace(/\\\//g, '/').replace(/^[^h\/]*(?=https?:|\/)/i, '');
    var u0 = absUrl_(raw, base);
    if (!u0 || /lazy-load-placeholder|logo|thumb|-\d+x\d+\./i.test(u0)) continue;
    var key = u0.replace(/\?.*$/, '');
    if (!list.some(function (x) { return x.replace(/\?.*$/, '') === key; })) list.push(u0);
  }
  var re = /<(a|img)\b[^>]*>/gi, m;
  while ((m = re.exec(html)) && list.length < 8) {
    var tag = m[0];
    var src = (tag.match(/\b(?:href|data-src|data-lazy-src|src)\s*=\s*["']([^"']+)["']/i) || [])[1] || '';
    var hrefs = [];
    ['href', 'data-src', 'data-lazy-src', 'src', 'data-full'].forEach(function (a) { var x = tag.match(new RegExp('\\b' + a + '\\s*=\\s*["\']([^"\']+)["\']', 'i')); if (x) hrefs.push(x[1]); });
    var alt = (tag.match(/\balt\s*=\s*["']([^"']*)["']/i) || [])[1] || '';
    hrefs.forEach(function (h) {
      var u = absUrl_(h, base);
      if (!u || !/\.(png|jpe?g|webp|pdf)(\?|$)/i.test(u)) return;
      if (!/menu/i.test(u) && !/menu/i.test(alt)) return;
      if (/lazy-load-placeholder|logo/i.test(u)) return;
      if (list.indexOf(u) < 0) list.push(u);
    });
  }
}

/* Uses Google Drive's built-in text recognition (OCR): uploads the file as a
   temporary Google Doc, reads the text, then deletes it. */
function ocr_(url) {
  var id = '';
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    if (r.getResponseCode() >= 400) return '';
    var blob = r.getBlob();
    var type = String(blob.getContentType() || '').toLowerCase();
    if (!/^(image\/(png|jpe?g|webp)|application\/pdf)/.test(type)) {
      type = /\.pdf(\?|$)/i.test(url) ? 'application/pdf' : /\.png(\?|$)/i.test(url) ? 'image/png' : 'image/jpeg';
    }
    var bytes = blob.getBytes();
    if (!bytes.length || bytes.length > 10 * 1024 * 1024) return '';
    var token = ScriptApp.getOAuthToken();
    var boundary = 'rb' + Utilities.getUuid().replace(/-/g, '');
    var meta = JSON.stringify({ name: 'riverbend-ocr-temp', mimeType: 'application/vnd.google-apps.document' });
    var head = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + boundary + '\r\nContent-Type: ' + type + '\r\n\r\n';
    var tail = '\r\n--' + boundary + '--';
    var payload = Utilities.newBlob(head).getBytes().concat(bytes).concat(Utilities.newBlob(tail).getBytes());
    var up = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&ocrLanguage=en&fields=id', {
      method: 'post', contentType: 'multipart/related; boundary=' + boundary, payload: payload,
      headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    if (up.getResponseCode() >= 300) { console.error('OCR upload failed: ' + up.getContentText().slice(0, 300)); return ''; }
    id = JSON.parse(up.getContentText()).id;
    var ex = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id + '/export?mimeType=text/plain', {
      headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
    return ex.getResponseCode() < 300 ? ex.getContentText() : '';
  } catch (e) {
    console.error(e);
    return '';
  } finally {
    if (id) { try { UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + id, { method: 'delete', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }); } catch (e2) {} }
  }
}

/* Turns recognized menu text into items. Handles prices on the same line,
   prices on the next line, and columns where names and prices come out as
   separate lists. */
function menuFromLines_(rawLines, out) {
  var P = /\$\s?\d{1,3}(?:[.,]\d{2})?/;
  var PONLY = /^\s*\$?\s?\d{1,3}[.,]\d{2}\s*$|^\s*\$\s?\d{1,3}\s*$/;
  var lines = rawLines.map(function (l) { return clip_(l.replace(/[\u2022\u00B7|]+/g, ' '), 200); }).filter(function (l) { return l && l.length > 1; });
  var group = '', pendingNames = [], pendingDesc = {};
  // Lines that are the business name, its address or fine print (common on menu pictures), never menu items
  var bizWords = String(out.name || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2; });
  var isNoise = function (l) {
    var t = l.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return true;
    if (/^\d{1,5} [a-z0-9 ]*\b(st|street|ave|avenue|rd|road|blvd|dr|drive|hwy|highway|ln|lane|way|ct|court|pl|place)\b/.test(t)) return true;
    if (/\b(ia|iowa|il|wi)\b \d{5}\b/.test(t) || /\b(www|http|consuming raw|foodborne|gratuity|prices subject)\b/.test(t)) return true;
    if (bizWords.length && t.split(' ').every(function (w) { return bizWords.indexOf(w) >= 0; })) return true;
    return false;
  };
  var isHeading = function (l) { return l.length >= 3 && l.length <= 32 && !P.test(l) && /[A-Z]/.test(l) && l === l.toUpperCase() && !/^\d/.test(l) && !isNoise(l); };
  var looksName = function (l) { return l.length >= 3 && l.length <= 48 && !P.test(l) && /^[A-Z0-9'"(]/.test(l) && l.split(' ').length <= 7 && !/[.!?]$/.test(l) && !/^(served|choose|our|your|enjoy|add|homemade|other|with|on|and|topped|includes|comes)\b/i.test(l); };
  var fmt = function (p) { p = p.replace(/\s/g, '').replace(',', '.'); if (p.charAt(0) !== '$') p = '$' + p; return p.replace(/\.00$/, ''); };
  var flush = function () { pendingNames = []; };
  var last = null;
  var push = function (g, n, pr, d) {
    n = n.replace(/\s*\*+\s*$/, '').trim();
    if (n.split(' ').length > 5 && /[.!]$/.test(n)) { d = (n + ' ' + (d || '')).trim(); n = g || n; }
    var before = out.items.length;
    pushItem_(out, g, n, pr, d);
    if (out.items.length > before) last = out.items[out.items.length - 1];
  };
  for (var i = 0; i < lines.length && out.items.length < 60; i++) {
    var l = lines[i];
    if (/[a-z]{2}/i.test(l) && isNoise(l.replace(P, ''))) continue;
    if (isHeading(l)) { group = l.replace(/[*\s]+$/, '').toLowerCase().replace(/(^|[\s(\-\/])(\w)/g, function (_, a, c) { return a + c.toUpperCase(); }); flush(); continue; }
    if (PONLY.test(l)) {
      if (pendingNames.length) { var nm = pendingNames.shift(); push(nm.g, nm.n, fmt(l), nm.d || ''); }
      continue;
    }
    var m = l.match(P);
    if (m) {
      var name = l.slice(0, m.index).replace(/[\s.\u2026\-:]+$/, '').trim();
      var after = l.slice(m.index + m[0].length).trim();
      if (!name && pendingNames.length) { var pn = pendingNames.shift(); push(pn.g, pn.n, fmt(m[0]), pn.d || ''); continue; }
      if (!name || name.length > 60) continue;
      var desc = '';
      var nx = lines[i + 1] || '';
      if (nx && !P.test(nx) && !isHeading(nx) && (nx.length > 24 || /^[a-z(]/.test(nx) || /,/.test(nx))) { desc = nx; i++; }
      if (after && after.length > 10) desc = (after + ' ' + desc).trim();
      push(group, name, fmt(m[0]), desc);
      flush();
      continue;
    }
    var descLike = l.length > 24 || /^[a-z(]/.test(l) || /,/.test(l);
    if (looksName(l) && !(descLike && last && !last.desc && !pendingNames.length)) { pendingNames.push({ g: group, n: l, d: '' }); continue; }
    if (pendingNames.length && l.length > 10) pendingNames[pendingNames.length - 1].d = clip_((pendingNames[pendingNames.length - 1].d + ' ' + l).trim(), 240);
    else if (last && !last.desc && l.length > 10) last.desc = clip_(l, 240);
  }
}

function bizFromTitle_(t) {
  var parts = String(t || '').split(/\s[|\u2013\u2014\-:]\s/).map(function (x) { return x.trim(); }).filter(Boolean);
  var generic = /^(home|homepage|welcome|food|menu|menus|our menu|drinks|bar|about|about us|contact|contact us|events|hours|gallery|testimonials|services|location|locations|order online)$/i;
  var good = parts.filter(function (x) { return !generic.test(x); });
  return (good[0] || parts[0] || '');
}

/* Text that a site injects with JavaScript (HTML inside script strings),
   e.g. hours added by jQuery after the page loads. */
function embeddedText_(html) {
  var out = [], sre = /<script\b[^>]*>([\s\S]*?)<\/script>/gi, m;
  while ((m = sre.exec(html))) {
    var js = m[1];
    if (!/(mon|tues|wednes|thurs|fri|satur|sun)day/i.test(js) || js.indexOf('<') < 0) continue;
    var str = /(["'])((?:\\.|(?!\1).){10,4000}?)\1/g, q;
    while ((q = str.exec(js))) {
      var v = q[2];
      if (/</.test(v) && /(mon|tues|wednes|thurs|fri|satur|sun)day/i.test(v)) out.push(textOf_(v.replace(/\\(["'\/])/g, '$1')));
    }
  }
  return out.join('\n');
}

/* ---------- Photos from their website ---------- */

function sitePhotos_(html, base, list, skip) {
  var re = /[^\s"'()<>,;]+\.(?:png|jpe?g|webp)(?:\?[^\s"'()<>]*)?/gi, m;
  var bad = /(logo|icon|favicon|sprite|placeholder|lazy|badge|avatar|emoji|spinner|loader|pixel|blank|spacer|arrow|button|menu|social|facebook|instagram|twitter|google|yelp|tripadvisor|payment|visa|mastercard|cms_websites\/img|wp-includes|\/plugins\/)/i;
  while ((m = re.exec(html)) && list.length < 40) {
    var raw = m[0].replace(/\\\//g, '/').replace(/&amp;/g, '&').replace(/^[^h\/]*(?=https?:|\/)/i, '');
    var u = absUrl_(raw, base);
    if (!u || bad.test(u.replace(/\?.*$/, ''))) continue;
    if (/[-_](\d{2,3})x(\d{2,3})\.(png|jpe?g|webp)$/i.test(u)) continue; // tiny WordPress thumbnails
    var path = u.replace(/\?.*$/, '');
    if ((skip || []).some(function (x) { return x.replace(/\?.*$/, '') === path; })) continue;
    var hit = null;
    for (var i = 0; i < list.length; i++) if (list[i].url === path) { hit = list[i]; break; }
    var isThumb = /[?&](w|width|h|height)=\d{2,3}\b/i.test(u);
    if (hit) { if (isThumb && hit.thumb === hit.url) hit.thumb = u; continue; }
    list.push({ url: path, thumb: isThumb ? u : path });
  }
}

function grabImage_(raw) {
  var url = normUrl_(raw);
  if (!url) return { ok: false, error: 'badurl' };
  try {
    var r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RiverbendDemoStudio/1.0; +https://riverbendwebco.com)' } });
    if (r.getResponseCode() >= 400) return { ok: false, error: 'unreachable' };
    var blob = r.getBlob();
    var type = String(blob.getContentType() || '').toLowerCase().split(';')[0];
    if (!/^image\/(png|jpeg|webp)$/.test(type)) {
      if (/\.png(\?|$)/i.test(url)) type = 'image/png';
      else if (/\.webp(\?|$)/i.test(url)) type = 'image/webp';
      else if (/\.jpe?g(\?|$)/i.test(url)) type = 'image/jpeg';
      else return { ok: false, error: 'notimage' };
    }
    var bytes = blob.getBytes();
    if (!bytes.length || bytes.length > 12 * 1024 * 1024) return { ok: false, error: 'toobig' };
    return { ok: true, type: type, data: Utilities.base64Encode(bytes) };
  } catch (e) { return { ok: false, error: 'unreachable' }; }
}

/* ===================== riverbendwebcoleads =====================
   Chat portal at /leads. Finds local businesses on Google (Places API, New),
   flags the ones with no website, only a social page, or a weak site, saves
   them to the "Prospects" tab of the Riverbend Leads sheet, and builds a
   Studio demo from any lead. The Google key lives in Script Properties
   (PLACES_KEY) and is never sent back to the browser. */
var LEADS_CENTER = { latitude: 42.5006, longitude: -90.6646 };
var LEADS_DAILY_CAP = 300;
var LEADS_STAGES = ['New', 'Contacted', 'Demo built', 'Pitched', 'Won', 'Lost'];
var LEADS_FIELDS = 'places.id,places.displayName,places.formattedAddress,places.shortFormattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.primaryType,places.primaryTypeDisplayName,places.googleMapsUri,places.businessStatus,places.regularOpeningHours,places.location,nextPageToken';
var LEADS_SOCIAL = /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|linktr\.ee|yelp\.com|tiktok\.com|x\.com|twitter\.com|google\.com|goo\.gl|g\.page|business\.site|doordash\.com|grubhub\.com|ubereats\.com|toasttab\.com|order\.online|menufy\.com|slicelife\.com|beyondmenu\.com|allmenus\.com|tripadvisor\.com|nextdoor\.com|angi\.com|homeadvisor\.com|thumbtack\.com|bbb\.org|houzz\.com|booksy\.com|vagaro\.com|styleseat\.com)$/i;
var LEADS_FREE = /(^|\.)(wixsite\.com|godaddysites\.com|weebly\.com|weeblysite\.com|carrd\.co|square\.site|mystrikingly\.com|webflow\.io|wordpress\.com|blogspot\.com|site123\.me|jimdosite\.com)$/i;
var LEADS_HEADERS = ['Saved', 'Place ID', 'Business', 'Type', 'Phone', 'Address', 'Website', 'Lead', 'Rating', 'Reviews', 'Stage', 'Notes', 'Demo', 'Google Maps'];

function leadsKey_() { return PropertiesService.getScriptProperties().getProperty('PLACES_KEY') || ''; }
function leadsDay_() { return 'leadsCalls_' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyyMMdd'); }
function leadsUsed_() { return Number(PropertiesService.getScriptProperties().getProperty(leadsDay_()) || 0); }
function leadsBump_() { var p = PropertiesService.getScriptProperties(); p.setProperty(leadsDay_(), String(leadsUsed_() + 1)); }

function leadsStatus_() {
  return { ok: true, hasKey: !!leadsKey_(), free: !leadsKey_(), usedToday: leadsUsed_(), cap: LEADS_DAILY_CAP, stages: LEADS_STAGES };
}

function leadsSetKey_(key) {
  key = key.trim();
  if (!/^AIza[0-9A-Za-z_\-]{30,45}$/.test(key)) return { ok: false, error: 'badkey', message: 'That does not look like a Google API key. It starts with AIza.' };
  var r = leadsCall_(key, { textQuery: 'coffee in Dubuque, IA', pageSize: 1 }, 'places.id');
  if (!r.ok) return r;
  PropertiesService.getScriptProperties().setProperty('PLACES_KEY', key);
  return { ok: true };
}

function leadsCall_(key, body, mask) {
  if (leadsUsed_() >= LEADS_DAILY_CAP) return { ok: false, error: 'cap', message: 'Daily search limit reached (' + LEADS_DAILY_CAP + '). It resets at midnight.' };
  var res;
  try {
    res = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': mask || LEADS_FIELDS },
      payload: JSON.stringify(body)
    });
  } catch (e) { return { ok: false, error: 'google', message: 'Could not reach Google. Try again in a minute.' }; }
  leadsBump_();
  var j = {};
  try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  if (res.getResponseCode() >= 400) {
    var m = (j.error && j.error.message) || ('Google returned ' + res.getResponseCode());
    if (/billing/i.test(m)) m = 'Google says billing is not turned on for this key yet. Add a card in Google Cloud > Billing, then try again.';
    else if (/not been used|disabled|not enabled/i.test(m)) m = 'The Places API (New) is not turned on for this key yet. Enable it in Google Cloud, wait a minute, then try again.';
    else if (/API key not valid|invalid/i.test(m)) m = 'Google says that key is not valid. Copy it again from Google Cloud > Credentials.';
    return { ok: false, error: 'google', message: m };
  }
  return { ok: true, data: j };
}

function leadsFind_(d) {
  var key = leadsKey_();
  if (!key) return leadsFindFree_(d);
  var q = clip_(d.q, 80), city = clip_(d.city || 'Dubuque, IA', 40);
  if (!q) return { ok: false, error: 'empty' };
  var text = q + ' in ' + city;
  var near = /dubuque/i.test(city) || !d.city;
  var cacheKey = 'lq_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, text.toLowerCase())).slice(0, 22);
  var cache = CacheService.getScriptCache();
  var places = null, hit = cache.get(cacheKey);
  if (hit) { try { places = JSON.parse(hit); } catch (e) {} }
  if (!places) {
    places = [];
    var token = '', pages = 0;
    do {
      var body = { textQuery: text, pageSize: 20 };
      if (near) body.locationBias = { circle: { center: LEADS_CENTER, radius: 25000 } };
      if (token) body.pageToken = token;
      var r = leadsCall_(key, body);
      if (!r.ok) { if (places.length) break; return r; }
      places = places.concat(r.data.places || []);
      token = r.data.nextPageToken || '';
      pages++;
      if (token) Utilities.sleep(300);
    } while (token && pages < 3);
    var json = JSON.stringify(places);
    if (json.length < 95000) cache.put(cacheKey, json, 6 * 60 * 60);
  }

  var leads = places.filter(function (p) { return !p.businessStatus || p.businessStatus === 'OPERATIONAL'; }).map(leadFromPlace_);
  if (near) leads = leads.filter(function (l) { return l.km < 0 || l.km <= 32; });
  leadsCheckSites_(leads, d.check !== false);
  var saved = {};
  leadsSaved_().forEach(function (s) { saved[s.id] = s.stage || 'New'; });
  leads.forEach(function (l) { if (saved[l.id]) l.saved = saved[l.id]; });
  var rank = { none: 0, social: 1, weak: 2, chain: 4, site: 3 };
  leads.sort(function (a, b) { return (rank[a.kind] - rank[b.kind]) || (b.reviews - a.reviews); });
  var counts = { total: leads.length, none: 0, social: 0, weak: 0, site: 0, chain: 0 };
  leads.forEach(function (l) { counts[l.kind]++; });
  return { ok: true, query: text, leads: leads, counts: counts, usedToday: leadsUsed_(), cap: LEADS_DAILY_CAP };
}

function leadFromPlace_(p) {
  var full = String(p.formattedAddress || '');
  var parts = full.split(',').map(function (x) { return x.trim(); });
  var city = parts.length >= 3 ? parts[parts.length - 3] + ', ' + String(parts[parts.length - 2]).split(' ')[0] : '';
  var hours = ((p.regularOpeningHours || {}).weekdayDescriptions || []).map(function (w) {
    return String(w).replace(/^[A-Za-z]+:\s*/, '').replace(/[\u2013\u2014]/g, '-').replace(/[\u2009\u202f\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
  });
  return {
    id: String(p.id || ''), name: clip_((p.displayName || {}).text, 120), type: clip_((p.primaryTypeDisplayName || {}).text, 60),
    ptype: String(p.primaryType || ''), phone: clip_(p.nationalPhoneNumber, 30), website: clip_(p.websiteUri, 300),
    address: parts[0] || '', city: city, full: full, rating: Number(p.rating || 0), reviews: Number(p.userRatingCount || 0),
    maps: clip_(p.googleMapsUri, 300), hours: hours.length === 7 ? hours : [], kind: 'site', issues: [],
    km: p.location ? leadsKm_(p.location.latitude, p.location.longitude) : -1
  };
}
function leadsKm_(lat, lng) {
  var R = 6371, t = Math.PI / 180, a = LEADS_CENTER.latitude * t, b = Number(lat) * t;
  var x = Math.sin((b - a) / 2), y = Math.sin((Number(lng) - LEADS_CENTER.longitude) * t / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(x * x + Math.cos(a) * Math.cos(b) * y * y)));
}

function leadsSiteKey_(u) { return 'sc1_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(u))).slice(0, 22); }

function leadsCheckSites_(leads, deep) {
  var year = new Date().getFullYear();
  var cache = CacheService.getScriptCache();
  var toCheck = [];
  leads.forEach(function (l) {
    var host = hostOf_(l.website);
    if (!l.website) { l.kind = 'none'; l.issues.push(l.source === 'free' ? (l.unverified ? 'No website listed on the map (search check was busy, double check)' : 'No website found on the map or in a web search') : 'No website on Google'); return; }
    if (LEADS_SOCIAL.test(host)) { l.kind = 'social'; l.issues.push('Only a ' + leadsSiteName_(host) + ' page, no real website'); return; }
    if (/\/(locations?|stores?|restaurants?)\//i.test(l.website) || /\/location\b/i.test(l.website)) { l.kind = 'chain'; l.issues.push('Chain or franchise location'); return; }
    if (LEADS_FREE.test(host)) { l.kind = 'weak'; l.issues.push('Free builder site (' + host + ')'); }
    if (/^http:\/\//i.test(l.website)) l.httpOnly = true;
    var hit = cache.get(leadsSiteKey_(l.website));
    if (hit) { try { var o = JSON.parse(hit); l.website = o.w || l.website; if (o.b) l.blocked = true; (o.i || []).forEach(function (x) { l.issues.push(x); }); return; } catch (e) {} }
    toCheck.push(l);
  });
  if (!deep) { toCheck.forEach(function (l) { l.pending = true; }); }
  else if (toCheck.length) {
    var batch = toCheck.slice(0, 30);
    var orig = batch.map(function (l) { return l.website; });
    var reqs = batch.map(function (l) {
      return { url: l.httpOnly ? l.website.replace(/^http:/i, 'https:') : l.website, muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: true,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RiverbendLeads/1.0; +https://riverbendwebco.com)' } };
    });
    var res = [];
    try { res = UrlFetchApp.fetchAll(reqs); } catch (e) { res = leadsFetchEach_(reqs); }
    batch.forEach(function (l, i) {
      var pre = l.issues.length;
      leadsSiteOne_(l, res[i], year);
      if (res[i]) cache.put(leadsSiteKey_(orig[i]), JSON.stringify({ w: l.website, i: l.issues.slice(pre), b: !!l.blocked }), 24 * 60 * 60);
    });
  }
  leads.forEach(function (l) { if (l.kind === 'site' && l.issues.length) l.kind = 'weak'; });
}

function leadsSiteOne_(l, r, year) {
  if (!r) { if (l.httpOnly) l.issues.push('No secure https version'); return; }
  var code = r.getResponseCode();
  if (code === 401 || code === 403 || code === 429 || code === 503) { l.blocked = true; return; }
  if (code >= 400) {
    var home = (l.website.match(/^https?:\/\/[^\/]+/i) || [''])[0] + '/';
    var hr = null; if (home !== l.website) { try { hr = UrlFetchApp.fetch(home, { muteHttpExceptions: true, followRedirects: true }); } catch (x) {} }
    if (hr && hr.getResponseCode() < 400) { l.website = home; return; }
    if (hr && [401, 403, 429, 503].indexOf(hr.getResponseCode()) >= 0) { l.blocked = true; return; }
    l.issues.push('Website is down or broken (error ' + code + ')'); return;
  }
  if (l.httpOnly) l.website = l.website.replace(/^http:/i, 'https:');
  var html = '';
  try { html = r.getContentText().slice(0, 400000); } catch (e) { return; }
  if (!/<meta[^>]+name=["']?viewport/i.test(html)) l.issues.push('Not built for phones');
  var ys = [], m, re = /(?:&copy;|©|copyright)\s*(?:&nbsp;|\s)*(?:(?:19|20)\d{2}\s*(?:-|&ndash;|–)\s*)?((?:19|20)\d{2})/gi;
  while ((m = re.exec(html))) ys.push(Number(m[1]));
  if (ys.length) { var y = Math.max.apply(null, ys); if (y <= year - 3) l.issues.push('Not updated since ' + y); }
  if (/wix\.com|wixstatic|godaddy|websitebuilder|weebly|squarespace-cdn|jimdo|site123/i.test(html) && l.kind !== 'weak') l.builder = true;
  if (html.length < 3000 && !/<script/i.test(html)) l.issues.push('Almost empty page');
}

function leadsSiteName_(host) {
  var m = { 'facebook.com': 'Facebook', 'fb.com': 'Facebook', 'fb.me': 'Facebook', 'instagram.com': 'Instagram', 'linktr.ee': 'Linktree', 'yelp.com': 'Yelp',
    'business.site': 'old Google', 'google.com': 'Google', 'g.page': 'Google', 'toasttab.com': 'online ordering', 'order.online': 'online ordering', 'doordash.com': 'DoorDash',
    'grubhub.com': 'Grubhub', 'ubereats.com': 'Uber Eats', 'menufy.com': 'online ordering', 'slicelife.com': 'online ordering' };
  var k = Object.keys(m).filter(function (x) { return host === x || host.slice(-x.length - 1) === '.' + x; })[0];
  return k ? m[k] : host;
}

function leadsSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('Prospects');
  if (!sh) {
    sh = ss.insertSheet('Prospects');
    sh.appendRow(LEADS_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, LEADS_HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function leadsSaved_() {
  var sh = leadsSheet_();
  var n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, LEADS_HEADERS.length).getValues().map(function (r) {
    return { saved: r[0] ? Utilities.formatDate(new Date(r[0]), 'America/Chicago', 'MMM d') : '', id: String(r[1]), name: String(r[2]), type: String(r[3]),
      phone: String(r[4]), address: String(r[5]), website: String(r[6]), lead: String(r[7]), rating: Number(r[8] || 0), reviews: Number(r[9] || 0),
      stage: String(r[10] || 'New'), notes: String(r[11] || ''), demo: String(r[12] || ''), maps: String(r[13] || '') };
  }).filter(function (x) { return x.id; }).reverse();
}

function leadsRow_(sh, id) {
  var n = sh.getLastRow();
  if (n < 2 || !id) return 0;
  var ids = sh.getRange(2, 2, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}

function leadsSave_(l) {
  var id = clip_(l.id, 200);
  if (!id || !clip_(l.name, 120)) return { ok: false, error: 'bad' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = leadsSheet_();
    if (leadsRow_(sh, id)) return { ok: true, already: true };
    var safe = function (s) { s = String(s || ''); return /^[=+\-@]/.test(s) ? "'" + s : s; };
    var address = [clip_(l.address, 160), clip_(l.city, 60)].filter(String).join(', ');
    sh.appendRow([new Date(), id, safe(clip_(l.name, 120)), safe(clip_(l.type, 60)), safe(clip_(l.phone, 30)), safe(address),
      safe(clip_(l.website, 300)), safe(clip_((l.issues || []).join('; '), 300)), Number(l.rating || 0), Number(l.reviews || 0), 'New', safe(clip_(l.note || '', 200)), '', safe(clip_(l.maps, 300))]);
  } finally { lock.releaseLock(); }
  // A lead with a phone number goes straight onto the Calls list (best effort; never blocks saving the lead).
  try { if (leadDigits_(l.phone)) callsAdd_({ name: l.name, phone: l.phone, city: l.city, type: l.type, source: 'Hunter', leadId: id }, ''); } catch (e) { console.error(e); }
  return { ok: true };
}

function leadsUpdate_(id, d) {
  var sh = leadsSheet_();
  var row = leadsRow_(sh, id);
  if (!row) return { ok: false, error: 'notfound' };
  if (d.stage !== undefined) { if (LEADS_STAGES.indexOf(String(d.stage)) < 0) return { ok: false, error: 'stage' }; sh.getRange(row, 11).setValue(String(d.stage)); }
  if (d.notes !== undefined) { var n = clip_(d.notes, 500); sh.getRange(row, 12).setValue(/^[=+\-@]/.test(n) ? "'" + n : n); }
  if (d.remove) sh.deleteRow(row);
  return { ok: true };
}

/* ---------- Calls: a simple call log tied to the leads ---------- */
var CALLS_HEADERS = ['Added', 'ID', 'Business', 'Phone', 'City', 'Type', 'Source', 'Status', 'Note', 'Last call', 'Attempts', 'Called by', 'Lead ID', 'Tapped by', 'Tapped at', 'Taps', 'Tap log',
  'Assigned email', 'Assigned name', 'Follow-up', 'Contact name', 'Email', 'Website', 'Address', 'State', 'Research', 'Do not call', 'DNC note', 'Demo slug', 'Reserved by', 'Reserved at', 'Archived', 'Updated'];
var CALLS_OUTCOMES = ['Call back', 'Wants demo', 'Lost', 'Pricing', 'Voicemail', 'Called'];
var CALLS_STAGE = { 'Call back': 'Contacted', 'Wants demo': 'Contacted', 'Pricing': 'Pitched', 'Voicemail': 'Contacted', 'Called': 'Contacted', 'Lost': 'Lost' };

function leadDigits_(p) {
  var d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
  return d.length === 10 ? d : '';
}
function callsSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('Calls');
  if (!sh) {
    sh = ss.insertSheet('Calls');
    sh.appendRow(CALLS_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, CALLS_HEADERS.length).setFontWeight('bold');
    sh.getRange(1, 4, 1000, 1).setNumberFormat('@');
  }
  try { callsEnsureCols_(sh); } catch (eg) { console.error(eg); }
  return sh;
}
function callsList_() {
  var sh = callsSheet_(), n = sh.getLastRow();
  if (n < 2) return { ok: true, calls: [], outcomes: CALLS_OUTCOMES };
  var rows = sh.getRange(2, 1, n - 1, CALLS_HEADERS.length).getValues().filter(function (r) { return !callsIso_(r[26]) && !callsIso_(r[31]); }).map(function (r) {
    return { added: r[0] ? new Date(r[0]).toISOString() : '', id: String(r[1]), name: String(r[2]), phone: leadDigits_(r[3]), city: String(r[4]), type: String(r[5]),
      source: String(r[6]), status: String(r[7] || 'New'), note: String(r[8] || ''), last: r[9] ? new Date(r[9]).toISOString() : '', attempts: Number(r[10] || 0), by: String(r[11] || ''), leadId: String(r[12] || ''),
      dialBy: String(r[13] || ''), dialAt: r[14] ? new Date(r[14]).toISOString() : '', taps: Number(r[15] || 0), tapLog: callsTapLog_(r[16]) };
  }).filter(function (x) { return x.id; });
  return { ok: true, calls: rows.reverse(), outcomes: CALLS_OUTCOMES };
}
/* Last tap per person, kept as JSON in the Tap log column so every caller's time shows, not just the latest. */
function callsTapLog_(v) { try { var o = JSON.parse(String(v || '{}')); var a = []; Object.keys(o).forEach(function (k) { a.push({ who: k, at: o[k] }); }); a.sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); }); return a.slice(0, 6); } catch (e) { return []; } }
function callsRow_(sh, id) {
  var n = sh.getLastRow();
  if (n < 2 || !id) return 0;
  var ids = sh.getRange(2, 2, n - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return i + 2;
  return 0;
}
/* Call alert: when someone taps a phone number on the Calls list, write it to the "Call Clicks" tab and email the owner only
   (who tapped, which business and number, when). Taps by the owner are logged but not emailed. The same person tapping the same
   number again within 2 minutes is ignored so a double tap does not send two emails. A tap is a tap on the number, not proof the call connected. */
function callsDial_(id, me, legacyWho) {
  var sh = callsSheet_(), row = callsRow_(sh, id);
  if (!row) return { ok: false, error: 'notfound' };
  var r = sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0];
  var biz = String(r[2] || ''), digits = leadDigits_(r[3]);
  var who = me ? String(me.name || me.email || 'Unknown') : String(legacyWho || 'Shared Studio password');
  var email = me && me.email ? String(me.email) : '';
  var isOwner = !!(me && me.role === 'owner');
  var cache = CacheService.getScriptCache(), key = 'cdial_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, who + '|' + id)).slice(0, 40);
  var now = new Date();
  if (cache.get(key)) return { ok: true, dup: true, dialBy: who, dialAt: now.toISOString() };
  cache.put(key, '1', 120);
  // Stamp the Calls row: who tapped it last and when (shown under the business name).
  try { var tl = {}; try { tl = JSON.parse(String(r[16] || '{}')) || {}; } catch (e3) { tl = {}; } tl[who] = now.toISOString(); sh.getRange(row, 17).setValue(JSON.stringify(tl)); } catch (e4) { console.error(e4); }
  try { if (!String(sh.getRange(1, 14).getValue())) sh.getRange(1, 14, 1, 3).setValues([['Tapped by', 'Tapped at', 'Taps']]); sh.getRange(row, 14, 1, 3).setValues([[/^[=+\-@]/.test(who) ? "'" + who : who, now, Number(sh.getRange(row, 16).getValue() || 0) + 1]]); } catch (e0) { console.error(e0); }
  try {
    var ss = ss_(), cs = ss.getSheetByName('Call Clicks');
    if (!cs) { cs = ss.insertSheet('Call Clicks'); cs.appendRow(['When', 'Who tapped', 'Their email', 'Business', 'Phone', 'Call ID']); cs.setFrozenRows(1); cs.getRange(1, 1, 1, 6).setFontWeight('bold'); cs.getRange(1, 5, 1000, 1).setNumberFormat('@'); }
    var safe = function (v) { v = String(v || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    cs.appendRow([now, safe(who), safe(email), safe(biz), digits, id]);
  } catch (e) { console.error(e); }
  if (!isOwner) {
    try {
      var when = Utilities.formatDate(now, 'America/Chicago', "EEE MMM d, yyyy 'at' h:mm a 'Central'");
      var ph = digits ? '(' + digits.slice(0, 3) + ') ' + digits.slice(3, 6) + '-' + digits.slice(6) : '';
      MailApp.sendEmail({ to: OWNER_EMAIL, name: 'Riverbend Studio', subject: 'Call: ' + who + ' tapped ' + biz + ' ' + ph,
        body: who + (email ? ' (' + email + ')' : '') + ' tapped the phone number for ' + biz + ' ' + ph + '\n' + when + '\n\nThis shows the number was tapped in Studio Calls. It does not confirm the call connected. The full list is in the Call Clicks tab of the Riverbend Leads sheet.' });
    } catch (e2) { console.error(e2); }
  }
  return { ok: true, dialBy: who, dialAt: now.toISOString(), taps: Number(sh.getRange(row, 16).getValue() || 0), tapLog: callsTapLog_(sh.getRange(row, 17).getValue()) };
}
/* ---------- Agent keys: let Hermes, grokbot or any tool use the Studio ----------
   An owner makes named keys in Studio > Agent keys. A key acts like a signed-in salesperson: demos, leads and calls only.
   It can never reach billing, team, payments, restaurant settings or delete a demo. Each key is stored so its maker can copy it again; only the maker is ever shown it, and a key cannot make or read keys. */
var AGENT_OK = { list: 1, get: 1, save: 1, status: 1, scan: 1, image: 1, updates_list: 1, updates_add: 1,
  leads_status: 1, leads_find: 1, leads_verify: 1, leads_saved: 1, leads_save: 1, leads_update: 1, leads_demo: 1,
  calls_list: 1, calls_add: 1, calls_log: 1, calls_dial: 1, calls_sync: 1, calls_remove: 1, calls_ingest: 1 };
function agentList_() { try { var a = JSON.parse(authProps_().getProperty('AGENT_KEYS') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function agentFor_(d) {
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('agent_fail') || 0);
  if (fails >= 20) return { ok: false, error: 'locked' };
  var key = String(d.key || ''), list = agentList_(), hit = null;
  if (/^rbk_[a-f0-9]{48}$/.test(key)) {
    var h = sha256Hex_('agent:' + key);
    list.forEach(function (k) { if (!hit && sameHex_(k.hash, h)) hit = k; });
  }
  if (!hit) { cache.put('agent_fail', String(fails + 1), 900); return { ok: false, error: 'auth' }; }
  var now = Date.now();
  if (!hit.last || now - new Date(hit.last).getTime() > 5 * 60 * 1000) {   // note when it was last used, at most every 5 minutes
    var lock = LockService.getScriptLock(); lock.waitLock(5000);
    try { var cur = agentList_(); cur.forEach(function (k) { if (k.id === hit.id) k.last = new Date(now).toISOString(); }); authProps_().setProperty('AGENT_KEYS', JSON.stringify(cur)); } finally { lock.releaseLock(); }
  }
  return { ok: true, user: { email: 'agent:' + hit.id, name: hit.name + ' (agent)', role: 'agent' } };
}
function agentKeys_(d, me) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var list = agentList_();
    var isOwner = me.role === 'owner', mine = String(me.email || '').toLowerCase();
    var canSee = function (k) { return isOwner || String(k.ownerEmail || '').toLowerCase() === mine; };
    if (d.action === 'agent_keys') return { ok: true, all: isOwner, keys: list.filter(canSee).map(function (k) { var mineKey = String(k.ownerEmail || '').toLowerCase() === mine; return { id: k.id, name: k.name, created: k.created, last: k.last || '', by: k.by || '', mine: mineKey, key: mineKey ? (k.key || '') : '' }; }) };
    if (d.action === 'agent_key_new') {
      var name = clip_(d.name, 40);
      if (!name) return { ok: false, error: 'name', detail: 'Name the key, for example Hermes or grokbot.' };
      if (list.length >= 40) return { ok: false, error: 'toomany', detail: 'Revoke a key you no longer use first.' };
      if (list.some(function (k) { return k.name.toLowerCase() === name.toLowerCase(); })) return { ok: false, error: 'dup', detail: 'You already have a key with that name.' };
      var key = 'rbk_' + Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 16), hash = sha256Hex_('agent:' + key);
      list.push({ id: hash.slice(0, 8), name: name, hash: hash, created: new Date().toISOString(), last: '', by: me.name || me.email || '', ownerEmail: String(me.email || ''), key: key });
      authProps_().setProperty('AGENT_KEYS', JSON.stringify(list));
      return { ok: true, key: key, id: hash.slice(0, 8), name: name };
    }
    if (d.action === 'agent_key_revoke') {
      var id = String(d.id || ''), n = list.length;
      list = list.filter(function (k) { return k.id !== id || !canSee(k); });
      if (list.length === n) return { ok: false, error: 'notfound' };
      authProps_().setProperty('AGENT_KEYS', JSON.stringify(list));
      return { ok: true };
    }
    return { ok: false, error: 'bad' };
  } finally { lock.releaseLock(); }
}
/* Bulk add: an agent sends a whole list of prospects (also reachable through the normal agent-key gate). */
function callsIngest_(d) {
  var list = d.prospects;
  if (!Array.isArray(list) || !list.length) return { ok: false, error: 'bad', detail: 'Send a prospects list.' };
  if (list.length > 200) return { ok: false, error: 'toomany', detail: 'Send 200 prospects or fewer at a time.' };
  var source = clip_(d.source, 40) || 'Agent', added = 0, skipped = 0, bad = [];
  list.forEach(function (p, i) {
    p = p && typeof p === 'object' ? p : {};
    var note = clip_([p.note, p.website ? 'Website: ' + clip_(p.website, 120) : ''].filter(String).join(' | '), 300);
    var r = callsAdd_({ name: p.name, phone: p.phone, city: p.city, type: p.type, note: note, source: source }, '');
    if (!r.ok) bad.push({ index: i, name: clip_(p.name, 60), error: r.error });
    else if (r.already) skipped++;
    else added++;
  });
  return { ok: true, added: added, skipped: skipped, rejected: bad };
}
/* ---------- Calls v2 (Dec 15 2026): history, follow-ups, assignment, Do Not Call, reservations, performance ----------
   Everything here is additive. The Calls sheet keeps its first 17 columns exactly as before; new details live in columns 18+ and in the
   append-only "Call History" tab. Nothing is ever rewritten or reset. Permissions are enforced here, not just in the page. */
var CALLS_RES_MIN = 15;        // a reservation expires after this many minutes without a heartbeat
var CALLS_HIST_HEADERS = ['When', 'Call ID', 'Business', 'Type', 'Employee', 'Email', 'Outcome', 'Note', 'Follow-up', 'Seconds'];
var CALLS_STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
function callsIso_(v) { if (v instanceof Date) return isNaN(v) ? '' : v.toISOString(); return String(v || ''); }
function callsSafe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function callsState_(s) {
  s = String(s || '').replace(/\s+/g, ' ').trim(); if (!s) return '';
  var up = s.toUpperCase(); if (CALLS_STATES[up]) return CALLS_STATES[up];
  for (var k in CALLS_STATES) if (CALLS_STATES[k].toLowerCase() === s.toLowerCase()) return CALLS_STATES[k];
  return '';
}
/* State from the stored value, else the end of "City, ST" or "City, ST 12345" in the city or address. Never guessed beyond that. */
function callsStateOf_(stored, city, address) {
  var st = callsState_(stored); if (st) return st;
  var from = function (t) {
    var parts = String(t || '').split(','); if (parts.length < 2) return '';
    var last = parts[parts.length - 1].trim().replace(/\s+\d{5}(-\d{4})?$/, '').replace(/\.$/, '');
    return callsState_(last) || (parts.length > 2 ? callsState_(parts[parts.length - 2]) : '');
  };
  return from(city) || from(address);
}
function callsWho_(me) { return me ? String(me.name || me.email || 'Unknown') : 'Shared Studio password'; }
function callsKey_(me) { return me ? String(me.email || me.name || '') : 'shared'; }
function callsIsOwner_(me) { return !!(me && me.role === 'owner'); }
function callsHistSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('Call History');
  if (!sh) { sh = ss.insertSheet('Call History'); sh.appendRow(CALLS_HIST_HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, CALLS_HIST_HEADERS.length).setFontWeight('bold'); }
  return sh;
}
/* One line in the append-only history. type: call | note | status | follow | assign | dnc | demo | edit */
function callsHist_(id, biz, type, me, outcome, note, follow, seconds) {
  try {
    callsHistSheet_().appendRow([new Date(), String(id), callsSafe_(biz), type, callsSafe_(callsWho_(me)), callsSafe_(me && me.email || ''), outcome || '', callsSafe_(clip2_(note, 1000)), callsSafe_(follow || ''), seconds || '']);
  } catch (e) { console.error(e); }
}
function clip2_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, ' ').replace(/\r\n?/g, '\n').trim().slice(0, n); }
function callsFollowClean_(f) {
  if (!f || typeof f !== 'object' || !/^\d{4}-\d{2}-\d{2}$/.test(String(f.date || ''))) return null;
  return { date: String(f.date), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(f.time || '')) ? String(f.time) : '', tz: clip_(f.tz, 40), note: clip2_(f.note, 300),
    contact: clip_(f.contact, 80), reminder: f.reminder === true, assignee: clip_(f.assignee, 120).toLowerCase() };
}
/* Callbacks written by the old page live as a date inside the note (12/15 or 12/15/26). Read them as a follow-up so nothing disappears. */
function callsNoteFollow_(note, today) {
  var re = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, m, last = null, y0 = Number(String(today).slice(0, 4));
  while ((m = re.exec(String(note || '')))) {
    var mo = +m[1], d = +m[2], y = m[3] ? +m[3] : y0; if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
    var dt = new Date(Date.UTC(y, mo - 1, d)); if (dt.getUTCMonth() !== mo - 1) continue;
    var iso = dt.toISOString().slice(0, 10);
    if (!m[3] && iso < today) iso = (y0 + 1) + iso.slice(4);
    last = iso;
  }
  if (!last) return null;
  var tm = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(String(note || '')), time = '';
  if (tm) { var h = (+tm[1]) % 12; if (/pm/i.test(tm[3])) h += 12; time = (h < 10 ? '0' : '') + h + ':' + (tm[2] || '00'); }
  return { date: last, time: time, tz: '', note: '', contact: '', reminder: false, legacy: true };
}
function callsWebStatus_(o, lead) {
  var w = lead ? String(lead.website || '') : '', issues = lead ? String(lead.lead || '').toLowerCase() : '';
  if (lead) {
    if (!w) return 'none';
    if (/facebook\.com|fb\.com|instagram\.com/i.test(w) || /facebook|only a social/.test(issues)) return 'social';
    return issues ? 'weak' : 'has';
  }
  return o.website ? 'listed' : 'unknown';
}
function callsLeadMap_() {
  var m = {}; try { leadsSaved_().forEach(function (l) { m[l.id] = l; }); } catch (e) { console.error(e); }
  return m;
}
function callsEnsureCols_(sh) {
  var need = CALLS_HEADERS.length;
  try { if (sh.getMaxColumns && sh.getMaxColumns() < need) sh.insertColumnsAfter(sh.getMaxColumns(), need - sh.getMaxColumns()); } catch (e) { console.error(e); }
  var hdr = sh.getRange(1, 1, 1, need).getValues()[0], fix = false;
  for (var i = 0; i < need; i++) if (!String(hdr[i])) { hdr[i] = CALLS_HEADERS[i]; fix = true; }
  if (fix) sh.getRange(1, 1, 1, need).setValues([hdr]);
}
/* One sheet row -> a clean object. ctx = { today:'YYYY-MM-DD', hm:'HH:MM', leads:{} } */
function callsObj_(r, row, ctx) {
  while (r.length < CALLS_HEADERS.length) r.push('');
  var fu = null; try { fu = r[19] ? JSON.parse(String(r[19])) : null; } catch (e) { fu = null; }
  var status = String(r[7] || 'New');
  if (!fu && status === 'Call back') fu = callsNoteFollow_(r[8], ctx.today);
  var city = String(r[4] || ''), address = String(r[23] || ''), website = String(r[22] || '');
  var nm = /Website:\s*(\S+)/i.exec(String(r[8] || '')); if (!website && nm) website = nm[1];
  var lead = r[12] ? ctx.leads[String(r[12])] : null;
  if (lead && !website) website = String(lead.website || '');
  var o = { row: row, id: String(r[1]), name: String(r[2]), phone: leadDigits_(r[3]), city: city, type: String(r[5]), source: String(r[6]), status: status, note: String(r[8] || ''),
    last: callsIso_(r[9]), attempts: Number(r[10] || 0), by: String(r[11] || ''), leadId: String(r[12] || ''), dialBy: String(r[13] || ''), dialAt: callsIso_(r[14]), taps: Number(r[15] || 0),
    added: callsIso_(r[0]), assignee: String(r[17] || '').toLowerCase(), assigneeName: String(r[18] || ''), follow: fu, contact: String(r[20] || ''), email: String(r[21] || ''), website: website,
    address: address || (lead ? String(lead.address || '') : ''), research: String(r[25] || ''), dnc: callsIso_(r[26]), dncNote: String(r[27] || ''), demo: String(r[28] || ''), resBy: String(r[29] || ''),
    resAt: callsIso_(r[30]), archived: callsIso_(r[31]), updated: callsIso_(r[32]) };
  o.state = callsStateOf_(r[24], city, o.address);
  o.web = callsWebStatus_(o, lead);
  o.lead = lead || null;
  o.followState = '';
  if (fu) { var late = fu.date < ctx.today || (fu.date === ctx.today && fu.time && fu.time < ctx.hm); o.followState = late ? 'overdue' : fu.date === ctx.today ? 'today' : 'upcoming'; }
  else if (status === 'Call back') o.followState = 'none';
  o.reserved = !!(o.resBy && o.resAt && Date.now() - new Date(o.resAt).getTime() < CALLS_RES_MIN * 60000);
  return o;
}
function callsCtx_(d) {
  var today = /^\d{4}-\d{2}-\d{2}$/.test(String(d.today || '')) ? String(d.today) : new Date().toISOString().slice(0, 10);
  var hm = /^\d{2}:\d{2}$/.test(String(d.hm || '')) ? String(d.hm) : '00:00';
  return { today: today, hm: hm, leads: callsLeadMap_() };
}
function callsAll_(ctx) {
  var sh = callsSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  var vals = sh.getRange(2, 1, n - 1, CALLS_HEADERS.length).getValues(), out = [];
  for (var i = 0; i < vals.length; i++) if (vals[i][1]) out.push(callsObj_(vals[i], i + 2, ctx));
  return out;
}
function callsCanWork_(o, me) { return callsIsOwner_(me) || !o.assignee || (me && me.role === 'agent') || (me && o.assignee === String(me.email || '').toLowerCase()); }
function callsHeldByOther_(o, me) { return o.reserved && o.resBy !== callsKey_(me); }
var CALLS_QUEUES = { 'new': 1, 'Call back': 1, 'Wants demo': 1, 'Pricing': 1, 'Voicemail': 1, 'called': 1, 'Lost': 1 };
function callsInQueue_(o, q) {
  if (q === 'all') return o.status !== 'Lost'; // Lost leads live only in the Lost queue
  if (q === 'new') return o.status === 'New' && !o.dialAt;
  if (q === 'called') return o.status === 'Called' || (o.status === 'New' && !!o.dialAt);
  return o.status === q;
}
function callsSearchMatch_(o, q) {
  var t = String(q || '').toLowerCase().trim(); if (!t) return true;
  var digits = t.replace(/\D/g, '');
  var hay = (o.name + ' ' + o.city + ' ' + o.state + ' ' + o.type + ' ' + o.contact + ' ' + o.address).toLowerCase();
  return hay.indexOf(t) >= 0 || (digits.length >= 3 && o.phone.indexOf(digits) >= 0);
}
function callsCompact_(o) {
  var prev = o.research || (o.lead ? String(o.lead.lead || '') : '') || '';
  return { id: o.id, name: o.name, phone: o.phone, city: o.city, state: o.state, type: o.type, status: o.status, last: o.last, dialAt: o.dialAt, attempts: o.attempts, taps: o.taps, by: o.by,
    assignee: o.assignee, assigneeName: o.assigneeName, follow: o.follow, followState: o.followState, web: o.web, preview: prev.slice(0, 110), note: o.note.slice(0, 120), dnc: !!o.dnc,
    demo: o.demo, reserved: o.reserved ? o.resBy : '', source: o.source, contact: o.contact, added: o.added, archived: !!o.archived };
}
function callsSortKey_(o, s) {
  var t = function (v) { var x = Date.parse(v); return isNaN(x) ? 0 : x; };
  switch (s) {
    case 'oldest': return t(o.added);
    case 'contacted': return t(o.last) || t(o.dialAt);
    case 'stale': return t(o.last) || t(o.dialAt);
    case 'az': case 'za': return o.name.toLowerCase();
    case 'callback': return o.follow ? o.follow.date + ' ' + (o.follow.time || '23:59') : '';
    case 'state': return (o.state || '~') + ' ' + o.city.toLowerCase();
    default: return t(o.added);
  }
}
function callsSort_(list, s) {
  s = s || 'recent';
  var asc = { oldest: 1, stale: 1, az: 1, state: 1, callback: 1 }[s] === 1;
  list.forEach(function (o, i) { o._i = i; });
  list.sort(function (a, b) {
    var x = callsSortKey_(a, s), y = callsSortKey_(b, s), c;
    if (s === 'callback') { if (!x && !y) c = 0; else if (!x) return 1; else if (!y) return -1; else c = x < y ? -1 : x > y ? 1 : 0; return c || a._i - b._i; }
    if (s === 'contacted' || s === 'stale') { var ax = x, by = y; if (!ax && !by) c = 0; else if (!ax) return s === 'stale' ? -1 : 1; else if (!by) return s === 'stale' ? 1 : -1; else c = ax < by ? -1 : ax > by ? 1 : 0; if (s === 'contacted') c = -c; return c || a._i - b._i; }
    c = x < y ? -1 : x > y ? 1 : 0; if (!asc) c = -c;
    return c || a._i - b._i;
  });
  return list;
}
/* The big read: filters, counts, sort and one page, all on the server. */
function callsQuery_(d, me) {
  var ctx = callsCtx_(d), all = callsAll_(ctx), mine = me ? String(me.email || '').toLowerCase() : '';
  var live = all.filter(function (o) { return !o.archived; });
  var inCall = function (o) { return !o.dnc; };
  var counts = { all: live.filter(function (o) { return o.status !== 'Lost'; }).length, dnc: 0, archived: all.length - live.length, follow: { overdue: 0, today: 0, upcoming: 0, none: 0 }, team: { mine: 0, none: 0, people: {} }, states: {}, types: {}, sources: {}, web: {}, attempts: 0 };
  ['new', 'Call back', 'Wants demo', 'Pricing', 'Voicemail', 'called', 'Lost'].forEach(function (q) { counts[q] = 0; });
  live.forEach(function (o) {
    counts.attempts += o.attempts;
    if (o.dnc) { counts.dnc++; return; }
    Object.keys(CALLS_QUEUES).forEach(function (q) { if (callsInQueue_(o, q)) counts[q]++; });
    if (o.followState && counts.follow[o.followState] !== undefined) counts.follow[o.followState]++;
    if (o.assignee) { counts.team.people[o.assignee] = (counts.team.people[o.assignee] || 0) + 1; if (o.assignee === mine) counts.team.mine++; } else counts.team.none++;
    var st = o.state || 'Unknown location'; counts.states[st] = (counts.states[st] || 0) + 1;
    if (o.type) counts.types[o.type] = (counts.types[o.type] || 0) + 1;
    if (o.source) counts.sources[o.source] = (counts.sources[o.source] || 0) + 1;
    counts.web[o.web] = (counts.web[o.web] || 0) + 1;
  });
  var q = String(d.queue || 'all'), list;
  if (q === 'dnc') list = live.filter(function (o) { return o.dnc; });
  else if (q === 'archived') list = all.filter(function (o) { return o.archived; });
  else list = live.filter(function (o) { return inCall(o) && callsInQueue_(o, q); });
  var f = d.filters && typeof d.filters === 'object' ? d.filters : {};
  if (f.state) list = list.filter(function (o) { return (o.state || 'Unknown location') === f.state; });
  if (f.type) list = list.filter(function (o) { return o.type === f.type; });
  if (f.source) list = list.filter(function (o) { return o.source === f.source; });
  if (f.web) list = list.filter(function (o) { return o.web === f.web; });
  if (f.status) list = list.filter(function (o) { return callsInQueue_(o, f.status); });
  if (f.follow) list = list.filter(function (o) { return f.follow === 'unscheduled' ? o.status === 'Call back' && !o.follow : f.follow === 'due' ? (o.followState === 'overdue' || o.followState === 'today') : o.followState === f.follow; });
  if (f.team === 'mine') list = list.filter(function (o) { return mine && o.assignee === mine; });
  else if (f.team === 'none') list = list.filter(function (o) { return !o.assignee; });
  else if (f.team) list = list.filter(function (o) { return o.assignee === String(f.team).toLowerCase(); });
  if (f.q) list = list.filter(function (o) { return callsSearchMatch_(o, f.q); });
  if (d.eligible) list = list.filter(function (o) { return !o.dnc && !o.archived && callsCanWork_(o, me) && !callsHeldByOther_(o, me); });
  callsSort_(list, String(d.sort || 'recent'));
  var total = list.length, out = { ok: true, total: total, counts: counts };
  if (d.idsOnly) { out.ids = list.slice(0, 20000).map(function (o) { return { id: o.id, name: o.name }; }); if (d.full) out.rows = list.slice(0, 5000).map(callsCompact_); return out; }
  var size = Math.max(10, Math.min(100, Number(d.pageSize) || 50)), page = Math.max(1, Number(d.page) || 1);
  out.page = page; out.pageSize = size; out.rows = list.slice((page - 1) * size, page * size).map(callsCompact_);
  return out;
}
function callsHistFor_(id) {
  var sh = callsHistSheet_(), n = sh.getLastRow(), out = [];
  if (n < 2) return out;
  var ids = sh.getRange(2, 2, n - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0 && out.length < 150; i--) if (String(ids[i][0]) === id) {
    var r = sh.getRange(i + 2, 1, 1, CALLS_HIST_HEADERS.length).getValues()[0];
    out.push({ at: callsIso_(r[0]), type: String(r[3]), who: String(r[4]), outcome: String(r[6]), note: String(r[7]), follow: String(r[8]), seconds: r[9] ? Number(r[9]) : 0 });
  }
  return out;
}
/* Studio Calendar: every callback date (set dates and dates read from notes) plus every note in the call history
   that mentions a date, for leads that are not archived or on Do Not Call. Read fresh each time the calendar opens. */
function callsCalendar_(d) {
  var ctx = callsCtx_(d), dated = /\b\d{1,2}\/\d{1,2}\b/, notes = {};
  var hs = callsHistSheet_(), hn = hs.getLastRow();
  if (hn >= 2) hs.getRange(2, 1, hn - 1, CALLS_HIST_HEADERS.length).getValues().forEach(function (r) {
    var note = String(r[7] || ''); if (!dated.test(note)) return;
    var id = String(r[1]); (notes[id] = notes[id] || []).push({ t: callsIso_(r[0]), name: String(r[4] || ''), text: note.slice(0, 300) });
    if (notes[id].length > 15) notes[id].shift();
  });
  var out = [];
  callsAll_(ctx).forEach(function (o) {
    if (o.archived || o.dnc) return;
    var ns = notes[o.id] || [];
    if (dated.test(o.note)) ns = [{ t: o.updated || o.last || o.added, name: 'Lead notes', text: o.note.slice(0, 300) }].concat(ns);
    if (!o.follow && !ns.length) return;
    out.push({ id: o.id, name: o.name, city: o.city, state: o.state, status: o.status, assignee: o.assignee, assigneeName: o.assigneeName, phone: o.phone,
      follow: o.follow, followState: o.followState, notes: ns });
  });
  return { ok: true, leads: out };
}
function callsDemoInfo_(slug) {
  if (!slug) return null;
  try { var sh = demoSheet_(), row = findRow_(sh, slug); if (!row) return { slug: slug, missing: true }; var r = sh.getRange(row, 1, 1, 6).getValues()[0]; return { slug: slug, name: String(r[1]), status: String(r[4]), updated: callsIso_(r[5]) }; } catch (e) { return null; }
}
function callsGet_(d, me) {
  var ctx = callsCtx_(d), sh = callsSheet_(), row = callsRowIn_(sh, String(d.id || ''));
  if (!row) return { ok: false, error: 'notfound' };
  var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, ctx);
  var tl = []; try { var raw = sh.getRange(row, 17).getValue(); tl = callsTapLog_(raw); } catch (e) {}
  var lead = o.lead ? { website: o.lead.website, issues: o.lead.lead, notes: o.lead.notes, maps: o.lead.maps, rating: o.lead.rating, reviews: o.lead.reviews, saved: o.lead.saved, stage: o.lead.stage, address: o.lead.address } : null;
  var hist = callsHistFor_(o.id), items = hist.map(function (h) { return h; });
  if (!hist.some(function (h) { return h.type === 'call'; }) && o.last) items.push({ at: o.last, type: 'call', who: o.by, outcome: o.status, note: o.note, legacy: true });
  var full = callsCompact_(o);
  full.note = o.note; full.dncNote = o.dncNote; full.contact = o.contact; full.email = o.email; full.website = o.website; full.address = o.address; full.research = o.research;
  full.dncAt = o.dnc; full.demoInfo = callsDemoInfo_(o.demo); full.reservedAt = o.resAt; full.lead = lead; full.tapLog = tl; full.history = items; full.canWork = callsCanWork_(o, me); full.heldByOther = callsHeldByOther_(o, me);
  return { ok: true, call: full };
}
function callsRowIn_(sh, id) { return callsRow_(sh, id); }
function callsMark_(sh, row, o) { sh.getRange(row, 33).setValue(new Date()); }

/* ---- writes ---- */
function callsPhone_(v) { return leadDigits_(v); }
function callsNorm_(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function callsSameBiz_(a, b) { a = callsNorm_(a); b = callsNorm_(b); return !!a && !!b && (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0); }

function callsLog_(d, me) {
  var id = String(d.id || ''), outcome = String(d.outcome || ''), noteOnly = d.noteOnly === true;
  if (!noteOnly && CALLS_OUTCOMES.indexOf(outcome) < 0) return { ok: false, error: 'outcome' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  var leadId = '', biz = '', fuText = '';
  try {
    var sh = callsSheet_(), row = callsRow_(sh, id);
    if (!row) return { ok: false, error: 'notfound' };
    var ctx = { today: '0000-00-00', hm: '00:00', leads: {} }, cur = sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], o = callsObj_(cur.slice(), row, ctx);
    if (o.dnc) return { ok: false, error: 'dnc', detail: 'This business asked not to be called.' };
    if (!noteOnly) {
      if (!callsCanWork_(o, me)) return { ok: false, error: 'assigned', detail: 'This lead is assigned to ' + (o.assigneeName || o.assignee) + '.' };
      if (callsHeldByOther_(o, me) && !(callsIsOwner_(me) && d.force === true)) return { ok: false, error: 'reserved', detail: o.resBy + ' is working on this lead right now.' };
    }
    biz = o.name; leadId = o.leadId;
    var text = d.note === undefined || d.note === null ? String(cur[8] || '') : clip_(d.note, 300);
    if (noteOnly) {
      sh.getRange(row, 9).setValue(callsSafe_(text));
      if (d.note !== undefined && String(d.note).trim() && String(d.note).trim() !== o.note.trim()) callsHist_(id, biz, 'note', me, '', d.note, '', '');
      return { ok: true };
    }
    sh.getRange(row, 8, 1, 5).setValues([[outcome, callsSafe_(text), new Date(), Number(cur[10] || 0) + 1, me ? me.name : String(cur[11] || '')]]);
    if (outcome === 'Call back') {
      var fu = callsFollowClean_(d.followUp);
      if (fu) { fu.by = callsWho_(me); fu.set = new Date().toISOString(); sh.getRange(row, 20).setValue(JSON.stringify(fu)); fuText = fu.date + (fu.time ? ' ' + fu.time : '') + (fu.note ? ' ' + fu.note : ''); }
    } else if (cur[19]) { sh.getRange(row, 20).setValue(''); }
    if (o.resBy === callsKey_(me) || callsIsOwner_(me)) sh.getRange(row, 30, 1, 2).setValues([['', '']]);
    if (me && me.role !== 'agent' && !o.assignee && d.claim === true) sh.getRange(row, 18, 1, 2).setValues([[String(me.email || '').toLowerCase(), me.name || '']]);
    callsMark_(sh, row);
  } finally { lock.releaseLock(); }
  callsHist_(id, biz, 'call', me, outcome, d.note === undefined ? '' : d.note, fuText, Number(d.seconds) > 0 ? Math.round(Number(d.seconds)) : '');
  if (leadId) {
    try {
      var ls = leadsSheet_(), lr = leadsRow_(ls, leadId);
      if (lr) {
        var stage = String(ls.getRange(lr, 11).getValue() || 'New');
        if (stage !== 'Won' && stage !== 'Demo built' && !(stage === 'Pitched' && CALLS_STAGE[outcome] === 'Contacted')) ls.getRange(lr, 11).setValue(CALLS_STAGE[outcome]);
      }
    } catch (e) { console.error(e); }
  }
  return { ok: true };
}
function callsAdd_(c, who, me) {
  var name = clip_(c.name, 120), digits = leadDigits_(c.phone);
  if (!name) return { ok: false, error: 'name', detail: 'Add the business name.' };
  if (!digits) return { ok: false, error: 'phone', detail: 'That phone number needs 10 digits.' };
  var email = clip_(c.email, 120); if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return { ok: false, error: 'email', detail: 'That email address does not look right.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), n = sh.getLastRow();
    if (n >= 2) {
      var ex = sh.getRange(2, 1, n - 1, 13).getValues();
      for (var i = 0; i < ex.length; i++) {
        if (leadDigits_(ex[i][3]) !== digits) continue;
        var sameLead = c.leadId && String(ex[i][12]) === String(c.leadId);
        // Same number and the same (or clearly similar) business is a duplicate. A different business on the same number is only added when the person confirms it.
        if (sameLead || callsSameBiz_(ex[i][2], name) || c.force !== true) return { ok: true, already: true, existing: { id: String(ex[i][1]), name: String(ex[i][2]) }, sameBusiness: !!(sameLead || callsSameBiz_(ex[i][2], name)) };
      }
    }
    var row = sh.getLastRow() + 1, id = Utilities.getUuid().replace(/-/g, '').slice(0, 12), st = callsState_(c.state);
    sh.getRange(row, 4).setNumberFormat('@');
    sh.getRange(row, 1, 1, 13).setValues([[new Date(), id, callsSafe_(name), digits, callsSafe_(clip_(c.city, 60)), callsSafe_(clip_(c.type, 60)),
      callsSafe_(clip_(c.source || (who ? 'Added by ' + who : 'Manual'), 60)), 'New', callsSafe_(clip_(c.note, 300)), '', 0, '', callsSafe_(clip_(c.leadId, 200))]]);
    var extra = [[c.assignTo ? String(c.assignTo).toLowerCase() : '', c.assignName ? String(c.assignName) : '', '', callsSafe_(clip_(c.contact, 80)), callsSafe_(email), callsSafe_(clip_(c.website, 200)), callsSafe_(clip_(c.address, 160)),
      st, callsSafe_(clip2_(c.research, 4000)), '', '', '', '', '', '', new Date()]];
    sh.getRange(row, 18, 1, 16).setValues(extra);
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}
function callsRemove_(id, me) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, id);
    if (!row) return { ok: false, error: 'notfound' };
    if (callsIso_(sh.getRange(row, 27).getValue())) return { ok: false, error: 'dnc', detail: 'A Do Not Call business is archived instead of deleted so the restriction is kept.' };
    sh.deleteRow(row);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* Pull saved leads onto the list. dryRun only counts. Duplicates (same phone) are never added twice and never touch history. */
function callsSync_(d) {
  d = d || {};
  var states = Array.isArray(d.states) ? d.states.map(String) : [], types = Array.isArray(d.types) ? d.types.map(String) : [];
  var sh = callsSheet_(), n = sh.getLastRow(), have = {}, haveLead = {};
  if (n >= 2) sh.getRange(2, 1, n - 1, 13).getValues().forEach(function (r) { var p = leadDigits_(r[3]); if (p) have[p] = 1; if (r[12]) haveLead[String(r[12])] = 1; });
  var res = { ok: true, available: 0, added: 0, duplicates: 0, skipped: 0, noPhone: 0, errors: 0, byState: {}, byType: {}, dryRun: d.dryRun === true };
  leadsSaved_().reverse().forEach(function (l) {
    var digits = leadDigits_(l.phone);
    if (!digits) { res.noPhone++; return; }
    var city = String(l.address || '').split(',').slice(-2).join(',').trim(), st = callsStateOf_('', city, l.address) || 'Unknown location';
    if (states.length && states.indexOf(st) < 0) { res.skipped++; return; }
    if (types.length && types.indexOf(String(l.type || '')) < 0) { res.skipped++; return; }
    res.available++;
    if (have[digits] || haveLead[l.id]) { res.duplicates++; return; }
    res.byState[st] = (res.byState[st] || 0) + 1; if (l.type) res.byType[l.type] = (res.byType[l.type] || 0) + 1;
    if (d.dryRun === true) return;
    var r = callsAdd_({ name: l.name, phone: l.phone, city: city, type: l.type, source: 'Leads', leadId: l.id, website: l.website, address: l.address }, '', null);
    if (!r.ok) res.errors++; else if (r.already) res.duplicates++; else { res.added++; have[digits] = 1; }
  });
  res.willAdd = Object.keys(res.byState).reduce(function (s, k) { return s + res.byState[k]; }, 0);
  return res;
}

/* Edit a lead's details. Owners and whoever the lead is assigned to (or anyone, if it is unassigned). History is never touched. */
function callsUpdate_(d, me) {
  var id = String(d.id || ''), f = d.fields && typeof d.fields === 'object' ? d.fields : {};
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, id);
    if (!row) return { ok: false, error: 'notfound' };
    var cur = sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], o = callsObj_(cur.slice(), row, { today: '0000-00-00', hm: '00:00', leads: {} });
    if (!callsCanWork_(o, me)) return { ok: false, error: 'assigned', detail: 'This lead is assigned to ' + (o.assigneeName || o.assignee) + '.' };
    var changed = [], set = function (col, v, label) { sh.getRange(row, col).setValue(v); changed.push(label); };
    if (f.name !== undefined) { var nm = clip_(f.name, 120); if (!nm) return { ok: false, error: 'name', detail: 'Add the business name.' }; if (nm !== o.name) set(3, callsSafe_(nm), 'name'); }
    if (f.phone !== undefined) {
      var dg = leadDigits_(f.phone); if (!dg) return { ok: false, error: 'phone', detail: 'That phone number needs 10 digits.' };
      if (dg !== o.phone) {
        var n = sh.getLastRow(), dup = n >= 2 && sh.getRange(2, 1, n - 1, 4).getValues().some(function (r, i) { return i + 2 !== row && leadDigits_(r[3]) === dg && callsSameBiz_(r[2], f.name !== undefined ? f.name : o.name); });
        if (dup) return { ok: false, error: 'dup', detail: 'That number is already on the list for a business with the same name.' };
        sh.getRange(row, 4).setNumberFormat('@'); set(4, dg, 'phone');
      }
    }
    if (f.city !== undefined && clip_(f.city, 60) !== o.city) set(5, callsSafe_(clip_(f.city, 60)), 'city');
    if (f.type !== undefined && clip_(f.type, 60) !== o.type) set(6, callsSafe_(clip_(f.type, 60)), 'category');
    if (f.state !== undefined) { var st = f.state === '' ? '' : callsState_(f.state); if (f.state !== '' && !st) return { ok: false, error: 'state', detail: 'Pick a US state.' }; set(25, st, 'state'); }
    if (f.contact !== undefined) set(21, callsSafe_(clip_(f.contact, 80)), 'contact');
    if (f.email !== undefined) { var em = clip_(f.email, 120); if (em && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(em)) return { ok: false, error: 'email', detail: 'That email address does not look right.' }; set(22, callsSafe_(em), 'email'); }
    if (f.website !== undefined) set(23, callsSafe_(clip_(f.website, 200)), 'website');
    if (f.address !== undefined) set(24, callsSafe_(clip_(f.address, 160)), 'address');
    if (f.research !== undefined) { if (!callsIsOwner_(me)) return { ok: false, error: 'auth', detail: 'Only owners can edit lead research.' }; set(26, callsSafe_(clip2_(f.research, 4000)), 'research'); }
    if (changed.length) { callsMark_(sh, row); callsHist_(id, o.name, 'edit', me, '', 'Edited: ' + changed.join(', '), '', ''); }
    return { ok: true, changed: changed };
  } finally { lock.releaseLock(); }
}
function callsFollowSet_(sh, row, o, fu, me) {
  sh.getRange(row, 20).setValue(fu ? JSON.stringify(Object.assign(fu, { by: callsWho_(me), set: new Date().toISOString() })) : '');
  callsMark_(sh, row);
  callsHist_(o.id, o.name, 'follow', me, '', fu ? fu.note : 'Follow-up cleared', fu ? fu.date + (fu.time ? ' ' + fu.time : '') : '', '');
}
function callsFollow_(d, me) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, String(d.id || ''));
    if (!row) return { ok: false, error: 'notfound' };
    var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} });
    if (o.dnc) return { ok: false, error: 'dnc' };
    if (!callsCanWork_(o, me)) return { ok: false, error: 'assigned', detail: 'This lead is assigned to ' + (o.assigneeName || o.assignee) + '.' };
    var fu = d.followUp === null ? null : callsFollowClean_(d.followUp);
    if (d.followUp !== null && !fu) return { ok: false, error: 'date', detail: 'Pick a callback date.' };
    callsFollowSet_(sh, row, o, fu, me);
    return { ok: true, follow: fu };
  } finally { lock.releaseLock(); }
}
/* Do Not Call: any signed-in person can record a request. Only an owner can lift it. It is not the same as Lost. */
function callsDnc_(d, me) {
  var on = d.on !== false;
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, String(d.id || ''));
    if (!row) return { ok: false, error: 'notfound' };
    var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} });
    if (!on && !callsIsOwner_(me)) return { ok: false, error: 'auth', detail: 'Only an owner can lift a Do Not Call.' };
    if (on) { sh.getRange(row, 27, 1, 2).setValues([[new Date(), callsSafe_(clip_(d.note, 200))]]); sh.getRange(row, 30, 1, 2).setValues([['', '']]); }
    else sh.getRange(row, 27, 1, 2).setValues([['', '']]);
    callsMark_(sh, row);
    callsHist_(o.id, o.name, 'dnc', me, '', on ? 'Do Not Call recorded. ' + clip_(d.note, 200) : 'Do Not Call lifted', '', '');
    return { ok: true, dnc: on };
  } finally { lock.releaseLock(); }
}
/* A short hold so two people do not call the same business. It expires on its own, so a closed tab never locks a lead. */
function callsReserve_(d, me) {
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, String(d.id || ''));
    if (!row) return { ok: false, error: 'notfound' };
    var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} }), key = callsKey_(me);
    if (d.release === true) { if (o.resBy === key || callsIsOwner_(me)) sh.getRange(row, 30, 1, 2).setValues([['', '']]); return { ok: true }; }
    if (o.dnc) return { ok: false, error: 'dnc' };
    if (!callsCanWork_(o, me)) return { ok: false, error: 'assigned', detail: 'Assigned to ' + (o.assigneeName || o.assignee) + '.' };
    if (callsHeldByOther_(o, me)) return { ok: false, error: 'reserved', by: o.resBy, detail: o.resBy + ' is working on this lead.' };
    sh.getRange(row, 30, 1, 2).setValues([[callsSafe_(key), new Date()]]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function callsAssignCheck_(to, me) {
  if (!to) return { ok: true, email: '', name: '' };
  var u = authUsers_()[String(to).toLowerCase()];
  if (!u || u.status !== 'active' || (u.role !== 'owner' && u.role !== 'sales')) return { ok: false, error: 'assignee', detail: 'That person is not an active team member.' };
  if (!callsIsOwner_(me) && String(me && me.email || '').toLowerCase() !== u.email) return { ok: false, error: 'auth', detail: 'Salespeople can only assign a lead to themselves.' };
  return { ok: true, email: u.email, name: u.name || u.email };
}
/* Several leads at once. Owners can do everything. Salespeople can change status and follow-ups on leads they may work, and claim or release their own. */
function callsBulk_(d, me) {
  var ids = Array.isArray(d.ids) ? d.ids.map(String).slice(0, 500) : [], op = String(d.op || '');
  if (!ids.length) return { ok: false, error: 'none', detail: 'Select at least one lead.' };
  var owner = callsIsOwner_(me);
  if ((op === 'remove' || op === 'archive' || op === 'unarchive') && !owner) return { ok: false, error: 'auth', detail: 'Only owners can archive or remove leads.' };
  var asg = null;
  if (op === 'assign') { asg = callsAssignCheck_(d.to, me); if (!asg.ok) return asg; }
  var fu = null;
  if (op === 'followup') { fu = callsFollowClean_(d.followUp); if (!fu) return { ok: false, error: 'date', detail: 'Pick a follow-up date.' }; }
  if (op === 'status' && d.status !== 'New' && CALLS_OUTCOMES.indexOf(String(d.status)) < 0) return { ok: false, error: 'outcome' };
  if (['assign', 'status', 'followup', 'archive', 'unarchive', 'remove', 'dnc'].indexOf(op) < 0) return { ok: false, error: 'bad' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var res = { ok: true, done: 0, skipped: 0, reasons: {} }, skip = function (why) { res.skipped++; res.reasons[why] = (res.reasons[why] || 0) + 1; };
  try {
    var sh = callsSheet_(), n = sh.getLastRow(), rows = {};
    if (n >= 2) sh.getRange(2, 2, n - 1, 1).getValues().forEach(function (r, i) { rows[String(r[0])] = i + 2; });
    var del = [];
    ids.forEach(function (id) {
      var row = rows[id]; if (!row) { skip('not found'); return; }
      var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} });
      if (op === 'remove') { if (o.dnc) { skip('Do Not Call (archive instead)'); return; } del.push(row); res.done++; return; }
      if (op === 'archive' || op === 'unarchive') { sh.getRange(row, 32).setValue(op === 'archive' ? new Date() : ''); callsMark_(sh, row); callsHist_(id, o.name, 'edit', me, '', op === 'archive' ? 'Archived' : 'Restored from archive', '', ''); res.done++; return; }
      if (op === 'dnc') { sh.getRange(row, 27, 1, 2).setValues([[new Date(), callsSafe_(clip_(d.note, 200))]]); sh.getRange(row, 30, 1, 2).setValues([['', '']]); callsMark_(sh, row); callsHist_(id, o.name, 'dnc', me, '', 'Do Not Call recorded. ' + clip_(d.note, 200), '', ''); res.done++; return; }
      if (op === 'assign') {
        if (!owner && o.assignee && o.assignee !== String(me && me.email || '').toLowerCase()) { skip('assigned to someone else'); return; }
        sh.getRange(row, 18, 1, 2).setValues([[asg.email, callsSafe_(asg.name)]]); callsMark_(sh, row);
        callsHist_(id, o.name, 'assign', me, '', asg.email ? 'Assigned to ' + asg.name : 'Unassigned', '', ''); res.done++; return;
      }
      if (o.dnc) { skip('Do Not Call'); return; }
      if (!callsCanWork_(o, me)) { skip('assigned to someone else'); return; }
      if (op === 'status') {
        sh.getRange(row, 8).setValue(String(d.status)); if (String(d.status) !== 'Call back' && sh.getRange(row, 20).getValue()) sh.getRange(row, 20).setValue('');
        callsMark_(sh, row); callsHist_(id, o.name, 'status', me, String(d.status), 'Status changed (not a call)', '', ''); res.done++; return;
      }
      if (op === 'followup') {
        var f2 = Object.assign({}, fu); f2.by = callsWho_(me); f2.set = new Date().toISOString();
        sh.getRange(row, 20).setValue(JSON.stringify(f2)); if (o.status !== 'Call back') sh.getRange(row, 8).setValue('Call back');
        callsMark_(sh, row); callsHist_(id, o.name, 'follow', me, '', f2.note, f2.date + (f2.time ? ' ' + f2.time : ''), ''); res.done++; return;
      }
    });
    del.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
  } finally { lock.releaseLock(); }
  return res;
}
/* Linking a call to a Demo Studio demo. The demo is created in the normal Demo Studio editor; here we only remember the link and avoid duplicates. */
function callsDemoCheck_(d) {
  var sh = callsSheet_(), row = callsRow_(sh, String(d.id || ''));
  if (!row) return { ok: false, error: 'notfound' };
  var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} });
  var linked = callsDemoInfo_(o.demo), matches = [];
  if (!linked || linked.missing) listDemos_().forEach(function (x) { if (callsSameBiz_(x.name, o.name)) matches.push({ slug: x.slug, name: x.name, status: x.status, city: x.city }); });
  return { ok: true, linked: linked && !linked.missing ? linked : null, matches: matches.slice(0, 5) };
}
function callsDemoLink_(d, me) {
  var slug = String(d.slug || '');
  var dm = callsDemoInfo_(slug); if (!dm || dm.missing) return { ok: false, error: 'demo', detail: 'That demo was not found.' };
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = callsSheet_(), row = callsRow_(sh, String(d.id || ''));
    if (!row) return { ok: false, error: 'notfound' };
    var o = callsObj_(sh.getRange(row, 1, 1, CALLS_HEADERS.length).getValues()[0], row, { today: '0000-00-00', hm: '00:00', leads: {} });
    if (o.demo && o.demo !== slug && callsDemoInfo_(o.demo) && !callsDemoInfo_(o.demo).missing) return { ok: false, error: 'linked', detail: 'This lead already has a demo.' };
    sh.getRange(row, 29).setValue(slug); callsMark_(sh, row);
    callsHist_(o.id, o.name, 'demo', me, '', 'Linked to demo ' + dm.name, '', '');
    if (o.assignee) { try { var dsh = demoSheet_(), dr = findRow_(dsh, slug), dj = JSON.parse(dsh.getRange(dr, 7).getValue() || '{}'); dj.private = dj.private || {}; if (!dj.private.assignee) { dj.private.assignee = o.assignee; dsh.getRange(dr, 7).setValue(JSON.stringify(dj)); } } catch (e) { console.error(e); } }
    return { ok: true, demo: dm };
  } finally { lock.releaseLock(); }
}

/* ---- performance, goals, script ---- */
var CALLS_GOAL_KEYS = ['calls', 'demos', 'callbacks'];
function callsGoals_() { try { var g = JSON.parse(authProps_().getProperty('CALLS_GOALS') || '{}'); return g && typeof g === 'object' ? g : {}; } catch (e) { return {}; } }
function callsGoalsSet_(d, me) {
  if (!callsIsOwner_(me)) return { ok: false, error: 'auth' };
  var src = d.goals && typeof d.goals === 'object' ? d.goals : {}, clean = function (o) { var r = {}; CALLS_GOAL_KEYS.forEach(function (k) { var v = Math.round(Number(o && o[k])); if (v > 0 && v <= 100000) r[k] = v; }); return r; };
  var out = { team: clean(src.team), people: {}, by: callsWho_(me), at: new Date().toISOString() };
  var users = authUsers_(); Object.keys(src.people || {}).slice(0, 40).forEach(function (e) { var k = String(e).toLowerCase(); if (users[k]) { var c = clean(src.people[e]); if (Object.keys(c).length) out.people[k] = c; } });
  authProps_().setProperty('CALLS_GOALS', JSON.stringify(out));
  return { ok: true, goals: out };
}
function callsHistRange_(fromMs, toMs, who) {
  var sh = callsHistSheet_(), n = sh.getLastRow(), out = [];
  if (n < 2) return out;
  sh.getRange(2, 1, n - 1, CALLS_HIST_HEADERS.length).getValues().forEach(function (r) {
    if (String(r[3]) !== 'call') return;
    var t = r[0] instanceof Date ? r[0].getTime() : Date.parse(r[0]);
    if (isNaN(t) || t < fromMs || t >= toMs) return;
    if (who && String(r[5]).toLowerCase() !== who) return;
    out.push({ t: t, id: String(r[1]), who: String(r[4]), email: String(r[5]).toLowerCase(), outcome: String(r[6]) });
  });
  return out;
}
function callsPerf_(d, me) {
  var owner = callsIsOwner_(me), mine = me ? String(me.email || '').toLowerCase() : '';
  var who = owner ? String(d.who || '').toLowerCase() : mine;
  if (!owner && !mine) return { ok: false, error: 'auth' };
  var from = Date.parse(d.from), to = Date.parse(d.to);
  if (isNaN(from) || isNaN(to) || to <= from) return { ok: false, error: 'range', detail: 'Pick a valid date range.' };
  var b = d.buckets || {}, bt = function (k) { var t = Date.parse(b[k]); return isNaN(t) ? 0 : t; };
  var rows = callsHistRange_(Math.min(from, bt('month') || from, bt('week') || from, bt('today') || from), Math.max(to, Date.now() + 86400000), who);
  var inR = rows.filter(function (r) { return r.t >= from && r.t < to; });
  var tally = function (list) { var o = { calls: list.length, 'Call back': 0, 'Wants demo': 0, 'Pricing': 0, 'Voicemail': 0, 'Called': 0, 'Lost': 0 }; list.forEach(function (r) { if (o[r.outcome] !== undefined) o[r.outcome]++; }); return o; };
  var uniq = function (list) { var m = {}; list.forEach(function (r) { m[r.id] = 1; }); return Object.keys(m).length; };
  var t = tally(inR), conv = t.calls - t.Voicemail;
  var people = {}; inR.forEach(function (r) { var k = r.email || r.who; (people[k] = people[k] || { name: r.who, email: r.email, list: [] }).list.push(r); });
  var team = Object.keys(people).map(function (k) { var p = people[k], tt = tally(p.list); return { name: p.name, email: p.email, calls: tt.calls, unique: uniq(p.list), callbacks: tt['Call back'], demos: tt['Wants demo'], pricing: tt.Pricing, voicemails: tt.Voicemail, lost: tt.Lost }; }).sort(function (a, c) { return c.calls - a.calls; });
  var since = function (k) { var s = bt(k); return s ? rows.filter(function (r) { return r.t >= s; }) : []; };
  var wk = since('week'), wkT = tally(wk);
  // Won, where verifiable: linked demos whose status is Won. Demos carry no win date, so this is all-time, never tied to the date range.
  var ctx = { today: '0000-00-00', hm: '00:00', leads: {} }, linked = 0, won = 0, contacted = 0;
  callsAll_(ctx).forEach(function (o) { if (who && o.assignee !== who && o.by.toLowerCase() !== (me ? String(me.name || '').toLowerCase() : '')) return; if (o.attempts > 0) contacted++; if (o.demo) { linked++; var di = callsDemoInfo_(o.demo); if (di && di.status === 'Won') won++; } });
  var goals = callsGoals_(), g = (who && goals.people && goals.people[who]) || (!who && goals.team) || null;
  var weekPerson = {}; wk.forEach(function (r) { var k = r.email || r.who; weekPerson[k] = weekPerson[k] || []; weekPerson[k].push(r); });
  return { ok: true, range: { from: d.from, to: d.to }, who: who, totals: { attempts: t.calls, unique: uniq(inR), callbacks: t['Call back'], demos: t['Wants demo'], pricing: t.Pricing, voicemails: t.Voicemail, called: t.Called, lost: t.Lost, conversations: conv },
    buckets: { today: since('today').length, week: wk.length, month: since('month').length }, team: owner ? team : team.filter(function (x) { return x.email === mine; }),
    rates: { demo: conv ? t['Wants demo'] / conv : null, callback: conv ? t['Call back'] / conv : null, pricing: conv ? t.Pricing / conv : null, conversations: conv, attempts: t.calls },
    allTime: { contacted: contacted, linkedDemos: linked, won: won, leadToCustomer: contacted ? won / contacted : null, demoToCustomer: linked ? won / linked : null },
    goals: { team: goals.team || {}, people: goals.people || {}, week: { calls: wkT.calls, demos: wkT['Wants demo'], callbacks: wkT['Call back'] }, applied: g, weekByPerson: owner ? Object.keys(weekPerson).map(function (k) { var tt = tally(weekPerson[k]); return { email: k, name: weekPerson[k][0].who, calls: tt.calls, demos: tt['Wants demo'], callbacks: tt['Call back'] }; }) : [] } };
}
var CALLS_SCRIPT_SECTIONS = ['opening', 'owner', 'opportunity', 'services', 'demo', 'pricing', 'objections', 'closing', 'callback'];
function callsScript_() { try { var s = JSON.parse(authProps_().getProperty('CALLS_SCRIPT') || '{}'); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
function callsScriptSet_(d, me) {
  if (!callsIsOwner_(me)) return { ok: false, error: 'auth' };
  var src = d.sections && typeof d.sections === 'object' ? d.sections : {}, out = { sections: {}, by: callsWho_(me), at: new Date().toISOString() };
  CALLS_SCRIPT_SECTIONS.forEach(function (k) { out.sections[k] = clip2_(src[k], 3000); });
  authProps_().setProperty('CALLS_SCRIPT', JSON.stringify(out));
  return { ok: true, script: out };
}

function leadsDemo_(l) {
  var name = clip_(l.name, 120);
  if (!name) return { ok: false, error: 'bad' };
  var host = hostOf_(l.website || '');
  var demo = { name: name, category: clip_(l.type, 60), address: clip_(l.address, 160), city: clip_(l.city, 60) || 'Dubuque, IA',
    phone: fmtPhone_(l.phone), hours: (l.hours || []).slice(0, 7), items: [], specials: [], photos: [], social: { facebook: '', instagram: '' },
    website: l.website || '', style: '', private: { status: 'Draft', contact: '', contactPhone: '', notes: 'Found with riverbendwebcoleads. ' + (l.issues || []).join('; ') + (l.maps ? ' Google: ' + l.maps : '') } };
  if (/facebook\.com|fb\.com/i.test(host)) demo.social.facebook = l.website;
  if (/instagram\.com/i.test(host)) demo.social.instagram = l.website;
  var scanned = false;
  if (l.website && !LEADS_SOCIAL.test(host)) {
    var s = scanSite_(l.website);
    if (s.ok) {
      var f = s.found; scanned = true;
      ['tagline', 'about', 'email'].forEach(function (k) { if (f[k]) demo[k] = f[k]; });
      if (f.items && f.items.length) demo.items = f.items;
      if (f.hours && f.hours.some(String) && !demo.hours.some(String)) demo.hours = f.hours;
      if (f.photos && f.photos.length) demo.photos = f.photos.slice(0, 12);
      if (f.social) { if (f.social.facebook) demo.social.facebook = f.social.facebook; if (f.social.instagram) demo.social.instagram = f.social.instagram; }
      if (f.style) demo.style = f.style;
    }
  }
  if (!demo.style) {
    var t = (name + ' ' + (l.type || '') + ' ' + (l.ptype || '')).toLowerCase();
    demo.style = /(bbq|barbecue|barbeque|saloon|smokehouse|steak|country|western|honky)/.test(t) ? 'western' : guessStyle_(t);
  }
  var r = saveDemo_({ demo: demo });
  if (!r.ok) return r;
  var sh = leadsSheet_(), row = leadsRow_(sh, clip_(l.id, 200));
  if (!row) { leadsSave_(l); row = leadsRow_(sh, clip_(l.id, 200)); }
  if (row) { sh.getRange(row, 13).setValue(r.slug); if (String(sh.getRange(row, 11).getValue() || 'New') === 'New') sh.getRange(row, 11).setValue('Demo built'); }
  return { ok: true, slug: r.slug, scanned: scanned, items: demo.items.length, photos: demo.photos.length, email: demo.email || '' };
}


/* ---------- Free lead source (no key, no card) ----------
   Business list: OpenStreetMap through public Overpass servers (cached 24 h).
   Website check: OSM website tag, then a free DuckDuckGo search for the
   business name. A lead is only called "no website" when neither finds one. */
var OSM_BBOX = '42.43,-90.82,42.60,-90.58';
var OSM_WIDE = '42.06,-91.26,42.94,-90.06'; /* about 30 miles around Dubuque */
var OSM_TOWNS = { 'east dubuque': '42.47,-90.66,42.51,-90.61', 'galena': '42.39,-90.46,42.44,-90.40', 'asbury': '42.50,-90.79,42.53,-90.73',
  'peosta': '42.43,-90.87,42.47,-90.82', 'dyersville': '42.46,-91.15,42.50,-91.10', 'epworth': '42.43,-90.95,42.46,-90.91', 'cascade': '42.28,-91.03,42.31,-90.99',
  'platteville': '42.71,-90.51,42.76,-90.44', 'bellevue': '42.24,-90.44,42.28,-90.40', 'farley': '42.43,-91.02,42.45,-90.99', 'maquoketa': '42.05,-90.69,42.09,-90.64' };
var OSM_CATS = [
  [/bar|pub|tavern|tap|saloon|lounge/, 'nwr["amenity"~"^(bar|pub|biergarten|nightclub)$"]'],
  [/brewer|winer|distill/, 'nwr["craft"~"^(brewery|winery|distillery)$"];nwr["industrial"="brewery"];nwr["shop"="wine"]'],
  [/pizza/, 'nwr["cuisine"~"pizza"]'],
  [/mexican|taco/, 'nwr["cuisine"~"mexican|tex-mex|taco"]'],
  [/asian|chinese|thai|sushi|japanese/, 'nwr["cuisine"~"chinese|thai|japanese|sushi|asian|vietnamese|korean"]'],
  [/bbq|barbecue|smokehouse/, 'nwr["cuisine"~"bbq|barbecue"]'],
  [/coffee|cafe/, 'nwr["amenity"="cafe"];nwr["shop"="coffee"]'],
  [/baker|donut/, 'nwr["shop"~"^(bakery|pastry|confectionery)$"];nwr["cuisine"~"donut"]'],
  [/food truck/, 'nwr["amenity"="fast_food"]["food_truck"="yes"]'],
  [/restaurant|diner|grill|eater|food/, 'nwr["amenity"~"^(restaurant|fast_food)$"]'],
  [/car wash/, 'nwr["amenity"="car_wash"]'],
  [/auto body/, 'nwr["shop"="car_repair"]["service"~"body"];nwr["craft"="car_painter"]'],
  [/auto|mechanic|tire|oil/, 'nwr["shop"~"^(car_repair|tyres|car_parts)$"]'],
  [/plumb/, 'nwr["craft"="plumber"]'],
  [/electric/, 'nwr["craft"="electrician"]'],
  [/roof/, 'nwr["craft"="roofer"]'],
  [/hvac|heating/, 'nwr["craft"~"^(hvac|heating_engineer)$"]'],
  [/contractor|construction|remodel|builder/, 'nwr["craft"~"^(builder|carpenter|tiler|plasterer|stonemason|window_construction|floorer)$"];nwr["office"="construction_company"]'],
  [/landscap|lawn|tree/, 'nwr["craft"~"^(gardener|landscaper)$"];nwr["shop"="garden_centre"]'],
  [/clean/, 'nwr["shop"~"^(dry_cleaning|laundry)$"];nwr["craft"="cleaning"]'],
  [/paint/, 'nwr["craft"="painter"]'],
  [/concrete|paving|asphalt/, 'nwr["craft"~"^(stonemason|paver)$"]'],
  [/handym/, 'nwr["craft"="handyman"]'],
  [/pest/, 'nwr["craft"="pest_control"]'],
  [/tow/, 'nwr["shop"="car_repair"]["service:vehicle:towing"="yes"]'],
  [/mover/, 'nwr["office"="moving_company"]'],
  [/barber/, 'nwr["shop"="hairdresser"]["hairdresser"="barber"];nwr["shop"="hairdresser"]["name"~"[Bb]arber"]'],
  [/hair|salon/, 'nwr["shop"="hairdresser"]'],
  [/nail/, 'nwr["shop"="beauty"]["beauty"~"nails"];nwr["shop"="beauty"]["name"~"[Nn]ail"]'],
  [/tattoo/, 'nwr["shop"="tattoo"]'],
  [/spa|massage/, 'nwr["shop"~"^(massage|beauty)$"];nwr["leisure"="spa"]'],
  [/gym|fitness/, 'nwr["leisure"~"^(fitness_centre|sports_centre)$"]'],
  [/dentist/, 'nwr["amenity"="dentist"]'],
  [/chiropract/, 'nwr["healthcare"="chiropractor"];nwr["healthcare:speciality"="chiropractic"]'],
  [/veterinar/, 'nwr["amenity"="veterinary"]'],
  [/boutique|cloth/, 'nwr["shop"~"^(clothes|boutique|shoes|fashion_accessories)$"]'],
  [/florist/, 'nwr["shop"="florist"]'],
  [/gift|antique/, 'nwr["shop"~"^(gift|antiques|second_hand|craft)$"]'],
  [/real estate/, 'nwr["office"="estate_agent"]'],
  [/insurance/, 'nwr["office"="insurance"]'],
  [/lawyer/, 'nwr["office"="lawyer"]'],
  [/daycare/, 'nwr["amenity"~"^(childcare|kindergarten)$"]'],
  [/church/, 'nwr["amenity"="place_of_worship"]'],
  [/photograph/, 'nwr["craft"="photographer"];nwr["shop"="photo"]'],
  [/pet groom/, 'nwr["shop"="pet_grooming"]']
];
var OSM_SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
var DIRECTORY_HOSTS = /(^|\.)(facebook\.com|instagram\.com|yelp\.com|tripadvisor\.com|mapquest\.com|yellowpages\.com|bbb\.org|google\.com|apple\.com|foursquare\.com|restaurantji\.com|menupix\.com|allmenus\.com|zomato\.com|opentable\.com|doordash\.com|grubhub\.com|ubereats\.com|toasttab\.com|linkedin\.com|wikipedia\.org|nextdoor\.com|angi\.com|homeadvisor\.com|thumbtack\.com|houzz\.com|manta\.com|chamberofcommerce\.com|dexknows\.com|superpages\.com|loc8nearme\.com|wanderlog\.com|traveldubuque\.com|dubuquechamber\.com|tiktok\.com|x\.com|twitter\.com|youtube\.com|pinterest\.com|indeed\.com|glassdoor\.com|zillow\.com|realtor\.com|booksy\.com|vagaro\.com|styleseat\.com|groupon\.com|untappd\.com|menuweb\.menu|sirved\.com|beerandbrewing\.com|duckduckgo\.com|bing\.com|kwwl\.com|telegraphherald\.com|thonline\.com|patch\.com|cityofdubuque\.org|birdeye\.com|waze\.com|roadtrippers\.com|top-rated\.online|nicelocal\.com|cybo\.com|opendi\.us|n49\.com|brownbook\.net|hotfrog\.com|merchantcircle\.com|citysearch\.com|local\.com|showmelocal\.com|usarestaurants\.info|restaurantguru\.com|menuwithprice\.com|wheree\.com|restaurantmenu\.us|menupages\.com|happycow\.net|mapcarta\.com|yably\.com|pubcrawlers\.com|barsandpubs\.us|postmates\.com|seamless\.com|slicelife\.com|beyondmenu\.com|menufy\.com)$/i;

function leadsFindFree_(d) {
  var raw = clip_(d.q, 80).toLowerCase(), cityIn = clip_(d.city || '', 40).toLowerCase();
  if (!raw) return { ok: false, error: 'empty' };
  var town = cityIn.split(',')[0].trim();
  var wide = !!d.wide;
  var bbox = d.bbox || (wide ? OSM_WIDE : (OSM_TOWNS[town] || OSM_BBOX));
  var cityLabel = d.bbox ? d.city : (wide ? 'Dubuque area' : (OSM_TOWNS[town] ? d.city : 'Dubuque, IA'));
  var sel = '';
  for (var i = 0; i < OSM_CATS.length; i++) if (OSM_CATS[i][0].test(raw)) { sel = OSM_CATS[i][1]; break; }
  if (!sel) { var safeName = raw.replace(/[^a-z0-9 &'-]/g, '').trim(); if (!safeName) return { ok: false, error: 'empty' }; sel = 'nwr["name"~"' + safeName + '",i]'; }
  var parts = sel.split(';').map(function (x) { return x.trim() + '["name"](' + bbox + ');'; }).join('');
  var q = '[out:json][timeout:45];(' + parts + ');out tags center 200;';
  var cache = CacheService.getScriptCache();
  var ck = 'osm_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, q)).slice(0, 22);
  var els = null, hit = cache.get(ck);
  if (hit) { try { els = JSON.parse(hit); } catch (e) {} }
  if (!els) {
    for (var s = 0; s < OSM_SERVERS.length && !els; s++) {
      try {
        var r = UrlFetchApp.fetch(OSM_SERVERS[s], { method: 'post', payload: { data: q }, muteHttpExceptions: true,
          headers: { 'User-Agent': 'RiverbendLeads/1.0 (riverbendwebco.com)' } });
        var t = r.getContentText();
        if (r.getResponseCode() === 200 && /^\s*\{/.test(t)) els = (JSON.parse(t).elements || []).map(function (e) { return { id: e.type + '/' + e.id, tags: e.tags || {}, lat: e.lat || (e.center || {}).lat, lon: e.lon || (e.center || {}).lon }; });
      } catch (e) {}
    }
    if (!els) return { ok: false, error: 'busy', message: 'The free map service is busy right now. Try again in a minute.' };
    var json = JSON.stringify(els);
    if (json.length < 95000) cache.put(ck, json, 24 * 60 * 60);
  }
  var seen = {};
  var leads = els.filter(function (e) {
    var n = String(e.tags.name || '').toLowerCase();
    if (!n || seen[n]) return false; seen[n] = 1;
    if (wide && e.lat && leadsKm_(e.lat, e.lon) > 49) return false;
    return !e.tags['disused:amenity'] && !e.tags['disused:shop'];
  }).slice(0, wide ? 250 : 60).map(function (e) {
    var tg = e.tags;
    var addr = [tg['addr:housenumber'], tg['addr:street']].filter(String).join(' ');
    var web = tg.website || tg['contact:website'] || tg.url || '';
    if (web && !/^https?:\/\//i.test(web)) web = 'https://' + web;
    var fb = tg['contact:facebook'] || tg.facebook || '';
    var city = tg['addr:city'] ? tg['addr:city'] + ', ' + (tg['addr:state'] || d.state || 'IA') : cityLabel;
    var type = humanTag_(tg);
    return { id: 'osm:' + e.id, name: clip_(tg.name, 120), type: type, ptype: tg.amenity || tg.shop || tg.craft || tg.office || '',
      phone: fmtPhone_(tg.phone || tg['contact:phone'] || ''), website: clip_(web || fb, 300), address: clip_(addr, 160), city: city,
      full: [addr, city].filter(String).join(', '), rating: 0, reviews: 0, brand: !!(tg.brand || tg['brand:wikidata']),
      maps: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(tg.name + ' ' + (addr || '') + ' ' + city),
      hours: [], kind: 'site', issues: [], source: 'free',
      oh: !!tg.opening_hours, em: !!(tg.email || tg['contact:email']), email: clip_(tg.email || tg['contact:email'] || '', 100), so: !!(fb || tg['contact:instagram'] || tg.instagram) };
  });
  var fast = !!d.fast;
  leadsVerifyFree_(leads, fast || !!d.noSearch);
  leadsCheckSites_(leads, !fast && d.check !== false);
  leadsFinish_(leads);
  var saved = {};
  leadsSaved_().forEach(function (x) { saved[x.id] = x.stage || 'New'; });
  leads.forEach(function (l) { if (saved[l.id]) l.saved = saved[l.id]; });
  var rank = { none: 0, social: 1, weak: 2, site: 3, chain: 4 };
  leads.sort(function (a, b) { return (rank[a.kind] - rank[b.kind]) || a.name.localeCompare(b.name); });
  var counts = { total: leads.length, none: 0, social: 0, weak: 0, site: 0, chain: 0 };
  leads.forEach(function (l) { counts[l.kind]++; });
  return { ok: true, free: true, query: raw + ' in ' + cityLabel, leads: leads, counts: counts };
}

function humanTag_(tg) {
  var v = tg.cuisine && (tg.amenity === 'restaurant' || tg.amenity === 'fast_food') ? String(tg.cuisine).split(';')[0] + ' restaurant' : (tg.amenity || tg.shop || tg.craft || tg.office || tg.leisure || tg.healthcare || '');
  v = String(v).replace(/_/g, ' ');
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : '';
}

function leadsFinish_(leads) {
  leads.forEach(function (l) {
    if (l.brand) { l.kind = 'chain'; l.issues = ['Chain or franchise location']; l.pending = false; l.searchPending = false; }
    if (l.searchPending) { l.pending = true; l.issues = ['Checking for a website...']; }
    if (l.found) l.issues.unshift('Website found: ' + hostOf_(l.website));
  });
}

/* Second step of a fast search: check up to 8 leads at a time while the list is already on screen. */
function leadsVerify_(d) {
  var list = (d.leads || []).slice(0, 8).map(function (l) {
    return { id: clip_(l.id, 200), name: clip_(l.name, 120), type: clip_(l.type, 60), ptype: clip_(l.ptype, 40), phone: clip_(l.phone, 40),
      website: l.searchPending ? '' : clip_(l.website, 300), address: clip_(l.address, 160), city: clip_(l.city, 60), full: clip_(l.full, 220),
      rating: Number(l.rating) || 0, reviews: Number(l.reviews) || 0, brand: !!l.brand, maps: clip_(l.maps, 400), hours: [],
      found: !!l.found && !l.searchPending, kind: 'site', issues: [], source: 'free', oh: !!l.oh, em: !!l.em, so: !!l.so };
  }).filter(function (l) { return l.id && l.name; });
  leadsVerifyFree_(list, false, 22000);
  leadsCheckSites_(list, true);
  leadsFinish_(list);
  return { ok: true, leads: list };
}

/* For leads with no website on the map, search the web for one.
   Small batches so the free search does not rate-limit us. */
function leadsVerifyFree_(leads, cacheOnly, budget) {
  var need = leads.filter(function (l) { return !l.website && !l.brand; });
  var cache = CacheService.getScriptCache();
  var keyOf = function (l) { return 'ws3_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, l.name + '|' + l.city)).slice(0, 20); };
  var todo = [];
  need.forEach(function (l) {
    var c = cache.get(keyOf(l));
    if (c === null) todo.push(l); else { l.checked = true; if (c) { l.website = c; l.found = true; } }
  });
  if (cacheOnly) { todo.forEach(function (l) { l.searchPending = true; }); return; }
  var ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
  var start = Date.now();
  todo = guessDomains_(todo, ua, cache, keyOf);
  var ends = ['https://lite.duckduckgo.com/lite/?q=', 'https://html.duckduckgo.com/html/?q='], e = 0, misses = 0;
  for (var i = 0; i < todo.length && Date.now() - start < (budget || 45000) && misses < 3; i += 4) {
    var batch = todo.slice(i, i + 4);
    var reqs = batch.map(function (l) {
      return { url: ends[e % 2] + encodeURIComponent('"' + l.name + '" ' + l.city.split(',')[0]), muteHttpExceptions: true, followRedirects: true,
        headers: { 'User-Agent': ua, 'Accept-Language': 'en-US,en' } };
    });
    e++;
    var res;
    try { res = UrlFetchApp.fetchAll(reqs); } catch (x) { res = leadsFetchEach_(reqs); }
    var got = 0;
    batch.forEach(function (l, j) {
      var r = res[j];
      if (!r || r.getResponseCode() !== 200) return;
      var html = r.getContentText();
      if (/anomaly|challenge-form|captcha/i.test(html) || html.length < 2000) return;
      got++;
      l.checked = true;
      var site = siteFromResults_(html, l.name);
      if (site) { l.website = site; l.found = true; }
      cache.put(keyOf(l), site || '', 7 * 24 * 60 * 60);
    });
    if (!got) { misses++; Utilities.sleep(1500); } else { misses = 0; Utilities.sleep(250); }
  }
  leads.forEach(function (l) { if (!l.website && !l.checked && !l.brand) l.unverified = true; });
}

function siteFromResults_(html, name) {
  var words = String(name).toLowerCase().replace(/&/g, ' and ').replace(/'s\b/g, 's').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
    .filter(function (w) { return w.length > 2 && !/^(the|and|bar|grill|restaurant|inc|llc|company|shop|dubuque|of|pub|tap|cafe|co)$/.test(w); });
  if (!words.length) words = String(name).toLowerCase().replace(/[^a-z0-9]/g, '').length > 3 ? [String(name).toLowerCase().replace(/[^a-z0-9]/g, '')] : [];
  var re = /href="([^"]+)"/g, m, seen = {}, n = 0;
  while ((m = re.exec(html)) && n < 12) {
    var u = m[1].replace(/&amp;/g, '&');
    var g = u.match(/[?&]uddg=([^&]+)/);
    if (g) { try { u = decodeURIComponent(g[1]); } catch (x) { continue; } }
    if (!/^https?:\/\//i.test(u)) continue;
    var host = hostOf_(u);
    if (!host || seen[host] || /duckduckgo\.com|w3\.org/i.test(host)) continue;
    seen[host] = 1; n++;
    if (DIRECTORY_HOSTS.test(host) || LEADS_SOCIAL.test(host)) continue;
    var hostWord = host.split('.').slice(0, -1).join('').replace(/[^a-z0-9]/g, '');
    if (words.some(function (w) { return hostWord.indexOf(w) >= 0; })) return 'https://' + host + '/';
  }
  return '';
}


// fetchAll fails as a whole when one site has a bad certificate or dead domain. Instead of
// opening every site one at a time (very slow), split the batch in half and retry, so the
// bad site is isolated while the rest still load in parallel.
function leadsFetchEach_(reqs) {
  if (reqs.length <= 1) return reqs.map(function (q) { try { return UrlFetchApp.fetch(q.url, q); } catch (e) { return null; } });
  var h = Math.ceil(reqs.length / 2);
  var part = function (x) { try { return UrlFetchApp.fetchAll(x); } catch (e) { return leadsFetchEach_(x); } };
  return part(reqs.slice(0, h)).concat(part(reqs.slice(h)));
}

/* Try the web addresses local businesses usually use: name.com, namedbq.com, namedubuque.com.
   All names are looked up at once through Google DNS, then only the ones that exist are opened, also at once. */
function domainPlan_(name, city) {
  var base = String(name).toLowerCase().replace(/&/g, 'and').replace(/'s\b/g, 's').replace(/[^a-z0-9 ]/g, '').trim();
  var noThe = base.replace(/^the\s+/, '');
  var slug = noThe.replace(/\s+/g, ''), slugThe = base.replace(/\s+/g, '');
  if (slug.length < 4) return null;
  var town = String(city || 'Dubuque').split(',')[0].toLowerCase().replace(/[^a-z]/g, '');
  var short = town === 'dubuque' ? 'dbq' : '';
  var oneWord = noThe.split(/\s+/).length < 2;
  var cands = [oneWord ? '' : slug + '.com', oneWord ? '' : slugThe + '.com', short ? slug + short + '.com' : '', slug + town + '.com', short ? slugThe + short + '.com' : '', slugThe + town + '.com']
    .filter(function (x, i, a) { return x && a.indexOf(x) === i; });
  var words = noThe.split(/\s+/).filter(function (w) { return w.length > 2 && !/^(and|bar|grill|restaurant|pub|tap|cafe|inc|llc|company)$/.test(w); });
  if (!words.length) words = [slug];
  return { cands: cands, words: words, town: town };
}

function domainMatch_(plan, cand, r) {
  if (!r) return false;
  var code = r.getResponseCode();
  if (code === 403 || code === 401) return /(dbq|dubuque)\.com$/.test(cand);
  if (code >= 400) return false;
  var html = String(r.getContentText()).slice(0, 200000).toLowerCase();
  if (/domain (is )?for sale|buy this domain|parked free|this domain may be for sale|godaddy\.com\/domainsearch|sedoparking|hugedomains|dan\.com/.test(html)) return false;
  var title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || '';
  var hay = title + ' ' + html.slice(0, 60000), w = plan.words, t = plan.town;
  var hits = w.filter(function (x) { return hay.indexOf(x) >= 0; }).length;
  return hits >= Math.max(1, Math.ceil(w.length * 0.6)) && hay.indexOf(w[0]) >= 0 && (!t || hay.indexOf(t) >= 0 || hay.indexOf('iowa') >= 0 || hay.indexOf(', ia') >= 0 || hay.indexOf('563') >= 0);
}

function guessDomains_(todo, ua, cache, keyOf) {
  var plans = todo.map(function (l) { return domainPlan_(l.name, l.city); });
  var all = [];
  plans.forEach(function (p, i) { if (p) p.cands.forEach(function (c) { all.push([i, c]); }); });
  if (!all.length) return todo;
  var dns = [];
  try { dns = UrlFetchApp.fetchAll(all.map(function (k) { return { url: 'https://dns.google/resolve?type=A&name=' + k[1], muteHttpExceptions: true }; })); } catch (e) { dns = []; }
  var live = all.filter(function (k, j) {
    var r = dns[j]; if (!r) return true;
    try { var o = JSON.parse(r.getContentText()); return o.Status === 0 && (o.Answer || []).length > 0; } catch (e) { return true; }
  });
  var found = {};
  if (live.length) {
    var reqs = live.map(function (k) { return { url: 'https://' + k[1] + '/', muteHttpExceptions: true, followRedirects: true, validateHttpsCertificates: false, headers: { 'User-Agent': ua } }; });
    var res; try { res = UrlFetchApp.fetchAll(reqs); } catch (x) { res = leadsFetchEach_(reqs); }
    live.forEach(function (k, j) { if (!found[k[0]] && domainMatch_(plans[k[0]], k[1], res[j])) found[k[0]] = 'https://' + k[1] + '/'; });
  }
  return todo.filter(function (l, i) {
    if (!found[i]) return true;
    l.website = found[i]; l.found = true; l.checked = true; cache.put(keyOf(l), found[i], 7 * 24 * 60 * 60); return false;
  });
}

/* =====================================================================
   BILLING (Square)
   How it works:
   - Signing the agreement creates a billing account (status "Awaiting payment setup").
   - The client opens their private /pay/ link, sees the schedule, and saves a card with
     Square's secure card form. Riverbend never sees card numbers; we keep only Square's
     customer and card IDs. Pay-upfront clients are charged the setup fee right then.
   - An owner clicks "Website Live - Activate Billing" in /billing/. That charges the
     prorated launch payment once (duplicate clicks and retries cannot double charge).
   - The daily billing job (.github/workflows/daily-billing.yml) charges the 1st of each
     month, retries failures on the 3rd and 5th, sends the agreement's reminders and flags
     past-due accounts. It never touches a website, hosting or a domain.
   - Test mode (Square sandbox) is the default. Customer emails in test mode go only to
     Riverbend. Going live needs an owner to switch modes in /billing/ settings.
   ===================================================================== */

/* Price books. Every account stores the book it signed under (a.book), so existing agreements keep
   their contracted prices and terms forever. Legacy accounts without a book are 'v2' (Agreement 2.1).
   commit = minimum number of FULL monthly payments (the prorated launch charge is not one of them;
   a launch on the 1st counts as the first). 0 = month-to-month from launch. All money in cents.
   after = the $0-down CARE RATE (v3): from the first monthly billing period after the 12-month minimum
   (the 13th period counting from the first full payment) the monthly rate drops to this amount. */
var BILL_BOOKS = {
  v2: { agreement: '2.1', consent: 'Recurring Payment Authorization, Version 2.1', fee: 'setup fee',
    commit: { zero: 12, once: 0 },
    tiers: {
      starter: { n: 'Starter', zero: 10900, care: 5000, once: 49900 },
      custom: { n: 'Custom', zero: 17900, care: 7500, once: 99900 },
      premium: { n: 'Premium', zero: 34900, care: 10000, once: 249900 } } },
  v3: { agreement: '3.0', consent: 'Recurring Payment Authorization, Version 3.0', fee: 'development fee',
    commit: { zero: 12, once: 6 },
    tiers: {
      starter: { n: 'Starter', zero: 14900, after: 10900, care: 7900, once: 79900 },
      custom: { n: 'Custom', zero: 24900, after: 17900, care: 11900, once: 149900 },
      premium: { n: 'Premium', zero: 37900, after: 26900, care: 17900, once: 249900 } } },
  /* Agreement 3.1 (Dec 8, 2026): no care rate; $0 down stays at the same rate after the 12-month minimum. */
  v4: { agreement: '3.1', consent: 'Recurring Payment Authorization, Version 3.1', fee: 'development fee',
    commit: { zero: 12, once: 6 },
    tiers: {
      starter: { n: 'Starter', zero: 24900, care: 14900, once: 99900 },
      custom: { n: 'Custom', zero: 39900, care: 24900, once: 149900 },
      premium: { n: 'Premium', zero: 49900, care: 29900, once: 199900 } } }
};
var BILL_TIERS = BILL_BOOKS.v2.tiers; // legacy name: Agreement 2.1 prices
/* New pricing (Agreement 3.0) goes live only after the owner approves it: set PRICING_V3_LIVE = true in the
   same push that publishes the new homepage. Until then a Version 3.0 signature (from the /preview/pricing/
   page) creates a SANDBOX test account: emails go only to Riverbend and nothing real is charged. */
var PRICING_V3_LIVE = true;
/* Agreement 3.1 (BILL_BOOKS.v4) for new signups: set PRICING_V31_LIVE = true in the same push that publishes the 3.1 pages.
   Until then a Version 3.1 signature creates a SANDBOX test account (emails only to Riverbend, nothing real charged). */
var PRICING_V31_LIVE = true;
function billV3Live_() { return PRICING_V3_LIVE === true; }
function billV31Live_() { return PRICING_V31_LIVE === true; }
function billActiveBook_() { return billV31Live_() ? 'v4' : billV3Live_() ? 'v3' : 'v2'; }
function billBookForVersion_(v) { v = String(v || '').trim(); return v === '3.1' ? 'v4' : v === '3.0' ? 'v3' : 'v2'; }
function billNewBook_(book) { return book === 'v3' || book === 'v4'; }      // 3.x books: development fee, upfront minimum, server-written plan text
function billBookLive_(book) { return book === 'v4' ? billV31Live_() : book === 'v3' ? billV3Live_() : true; }
function billBook_(a) { return BILL_BOOKS[(a && a.book) || 'v2'] || BILL_BOOKS.v2; }
function billT_(a) { return billBook_(a).tiers[a.tier]; }
function billCommit_(a) { return billBook_(a).commit[a.pay] || 0; }
/* The monthly rate for a billing period ('YYYY-MM'). Only v3 $0-down accounts change: from the period after
   the 12-month minimum they pay the care rate (a.after). Periods count from the first full payment. */
function billFirstFull_(a) { return !a.launch ? '' : a.launch.slice(8) === '01' ? period_(a.launch) : period_(firstNext_(a.launch)); }
function billPeriodIndex_(a, per) { var f = billFirstFull_(a); if (!f) return -1; return (+per.slice(0, 4) - +f.slice(0, 4)) * 12 + (+per.slice(5, 7) - +f.slice(5, 7)); }
function billRate_(a, per) { if (!a.after || !a.launch || !per) return a.monthly; return billPeriodIndex_(a, per) >= billCommit_(a) ? a.after : a.monthly; }
function billOptName_(a) { return a.pay === 'zero' ? '$0 Down' : (billNewBook_(a.book) ? 'Pay Upfront & Save' : 'Pay Upfront'); }
/* Plan text recorded on the agreement, built on the server from the price book (never from the page). */
function billPlanText_(book, tier, pay) {
  var B = BILL_BOOKS[book], T = B.tiers[tier];
  if (pay === 'zero') return T.n + ' ($0 Down + ' + usdC_(T.zero).replace('.00', '') + '/mo on the 1st, 12-month minimum: 12 full payments' + (T.after ? ', then ' + usdC_(T.after).replace('.00', '') + '/mo care rate' : '') + ')';
  return T.n + ' (' + usdC_(T.once).replace('.00', '') + ' ' + B.fee + ' + ' + usdC_(T.care).replace('.00', '') + '/mo on the 1st, ' + (B.commit.once ? B.commit.once + '-month minimum: ' + B.commit.once + ' full payments' : 'month-to-month') + ')';
}
var BILL_TZ = 'America/Chicago';
var BILL_HEADERS = ['ID', 'Business', 'Owner', 'Email', 'Phone', 'Package', 'Payment option', 'Setup fee', 'Monthly', 'Status', 'Launch date', 'Next bill', 'Full payments', 'Mode', 'Updated', 'Pay key', 'Data (do not edit)'];
var SQ_VERSION = '2025-01-23';
var BILL_VERSION = '2026-12-29shop3';
// Everything that charges, changes money or payment settings needs an individual owner account.
// The old shared billing password can only view billing until owners turn it off.
var BILL_OWNER_ONLY = { billing_settings: 1, billing_catalog: 1, billing_plans: 1, billing_postest: 1, billing_selftest: 1, billing_paylink: 1, billing_manual: 1, billing_end: 1, billing_setup_inperson: 1,
  billing_launch: 1, billing_retry: 1, billing_cancel: 1, billing_refund: 1, billing_flag: 1, billing_findcard: 1, billing_tick: 1 };
var BILL_CONSENT_V = BILL_BOOKS.v2.consent; // legacy name; use billBook_(a).consent

/* ---------- dates and money ---------- */
function billToday_() { return Utilities.formatDate(new Date(), BILL_TZ, 'yyyy-MM-dd'); }
function ymd_(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; }
function dim_(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }               // m is 1-12
function iso_(y, m, d) { var t = new Date(Date.UTC(y, m - 1, d)); return t.toISOString().slice(0, 10); }
function addDays_(s, n) { var a = ymd_(s); return iso_(a.y, a.m, a.d + n); }
function dayDiff_(a, b) { var x = ymd_(a), y = ymd_(b); return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 864e5); }
function firstNext_(s) { var a = ymd_(s); return iso_(a.y, a.m + 1, 1); }
function period_(s) { return String(s).slice(0, 7); }
function usdC_(c) { c = Math.round(Number(c) || 0); return '$' + (c / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function longDate_(s) { var a = ymd_(s); if (!a) return ''; return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][a.m - 1] + ' ' + a.d + ', ' + a.y; }

/* Prorated launch charge: monthly / days in month x days remaining including launch day,
   rounded to the cent. Launch on the 1st = the full month. Amounts in cents. */
function prorate_(monthlyCents, launch) {
  var a = ymd_(launch), dim = dim_(a.y, a.m), rem = dim - a.d + 1;
  if (a.d === 1) return { amount: monthlyCents, dim: dim, rem: dim, full: true };
  return { amount: Math.round(monthlyCents * rem / dim), dim: dim, rem: rem, full: false };
}
/* Final month for a cancellation: charge days 1 through the effective date. */
function finalMonth_(monthlyCents, effective) {
  var a = ymd_(effective), dim = dim_(a.y, a.m);
  return { amount: a.d === dim ? monthlyCents : Math.round(monthlyCents * a.d / dim), days: a.d, dim: dim };
}

/* ---------- storage ---------- */
function billSheet_() {
  var ss = ss_();
  var sh = ss.getSheetByName('Billing');
  if (!sh) {
    sh = ss.insertSheet('Billing');
    sh.appendRow(BILL_HEADERS); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, BILL_HEADERS.length).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
    sh.hideColumns(16, 2);
  }
  return sh;
}
function billLedger_(acct, ch, note) {
  try {
    var ss = ss_();
    var sh = ss.getSheetByName('Billing Ledger');
    if (!sh) {
      sh = ss.insertSheet('Billing Ledger');
      sh.appendRow(['Time', 'Account', 'Business', 'Type', 'Period', 'Due', 'Amount', 'Status', 'Square payment', 'Attempt', 'Note', 'Mode']);
      sh.setFrozenRows(1); sh.getRange(1, 1, 1, 12).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
    }
    var safe = function (s) { s = String(s == null ? '' : s); return /^[=+\-@]/.test(s) ? "'" + s : s; };
    sh.appendRow([new Date(), acct.id, safe(acct.business), ch.kind, ch.period || '', ch.due, ch.amount / 100, ch.status, ch.paymentId || '', ch.attempts || 0, safe(note || ch.error || ''), acct.env]);
  } catch (e) { console.error(e); }
}
function billAll_() {
  var sh = billSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 17, n - 1, 1).getValues().map(function (r, i) {
    try { var a = JSON.parse(r[0]); a._row = i + 2; return a; } catch (e) { return null; }
  }).filter(Boolean);
}
function billGet_(id) { return billAll_().filter(function (a) { return a.id === id; })[0] || null; }
function billByKey_(key) {
  if (!/^[a-f0-9]{48}$/.test(String(key || ''))) return null;
  var h = sha256Hex_('pay:' + key), sh = billSheet_(), n = sh.getLastRow();
  if (n < 2) return null;
  var keys = sh.getRange(2, 16, n - 1, 1).getValues();
  for (var i = 0; i < keys.length; i++) if (keys[i][0] && sameHex_(String(keys[i][0]), h)) return billGet_(String(sh.getRange(i + 2, 1).getValue()));
  return null;
}
function billSave_(a) {
  var sh = billSheet_();
  a.updated = new Date().toISOString();
  var v = billView_(a);
  var safe = function (s) { s = String(s == null ? '' : s); return /^[=+\-@]/.test(s) ? "'" + s : s; };
  var copy = JSON.parse(JSON.stringify(a)); delete copy._row;
  var row = [a.id, safe(a.business), safe(a.owner), safe(a.email), safe(a.phone), v.packageName, v.optionName, a.setup / 100, a.monthly / 100, v.statusText,
    a.launch || '', v.nextDate || '', billCommit_(a) ? v.fullPaid + ' of ' + billCommit_(a) : String(v.fullPaid), a.env === 'production' ? 'Live' : 'Test', new Date(), a.payHash, JSON.stringify(copy)];
  if (!a._row) {
    var found = billGet_(a.id);
    if (found) a._row = found._row;
  }
  if (a._row) sh.getRange(a._row, 1, 1, row.length).setValues([row]);
  else { sh.appendRow(row); a._row = sh.getLastRow(); }
  return a;
}
function billLog_(a, msg) { a.log = a.log || []; a.log.push({ t: new Date().toISOString(), m: String(msg).slice(0, 300) }); if (a.log.length > 120) a.log = a.log.slice(-120); }

/* ---------- Square ---------- */
function sqEnv_() { return PropertiesService.getScriptProperties().getProperty('SQUARE_ENV') === 'production' ? 'production' : 'sandbox'; }
/* Application IDs are public (they appear in the payment page); access tokens are secret and live only in Script Properties. */
var SQ_APP_IDS = { sandbox: 'sandbox-sq0idb-2tEEA0lrBti3HxT7KjIobg', production: 'sq0idp-44LaryylblBhPEjQ7tjeAg' };
function sqProp_(k, env) { env = env || sqEnv_(); return PropertiesService.getScriptProperties().getProperty('SQUARE_' + k + '_' + env.toUpperCase()) || (k === 'APP' ? SQ_APP_IDS[env] : '') || ''; }
function sqBase_(env) { return (env || sqEnv_()) === 'production' ? 'https://connect.squareup.com' : 'https://connect.squareupsandbox.com'; }
var SQ_FAKE = null; // tests only
function sq_(method, path, body, env, tokOverride) {
  env = env || sqEnv_();
  if (SQ_FAKE) return SQ_FAKE(method, path, body, env, tokOverride);
  var tok = tokOverride || sqProp_('TOKEN', env);
  if (!tok) return { ok: false, status: 0, errors: [{ code: 'NO_TOKEN', detail: 'Square is not connected yet.' }] };
  var opts = { method: method, muteHttpExceptions: true, contentType: 'application/json', headers: { Authorization: 'Bearer ' + tok, 'Square-Version': SQ_VERSION } };
  if (body) opts.payload = JSON.stringify(body);
  var r;
  try { r = UrlFetchApp.fetch(sqBase_(env) + path, opts); }
  catch (e) { return { ok: false, status: 0, network: true, errors: [{ code: 'NETWORK', detail: String(e).slice(0, 200) }] }; }
  var code = r.getResponseCode(), j = {};
  try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) { j = {}; }
  j.ok = code >= 200 && code < 300 && !(j.errors && j.errors.length);
  j.status = code;
  if (code >= 500 || code === 429) j.network = true; // outcome unknown: retry later with the same idempotency key
  return j;
}
function sqErr_(r) { var e = (r && r.errors && r.errors[0]) || {}; return (e.code || 'ERROR') + (e.detail ? ': ' + e.detail : ''); }
function sqLocation_(env) {
  env = env || sqEnv_();
  var loc = sqProp_('LOCATION', env);
  if (loc) return loc;
  var r = sq_('get', '/v2/locations', null, env);
  var l = (r.locations || []).filter(function (x) { return x.status === 'ACTIVE'; })[0];
  if (l) { PropertiesService.getScriptProperties().setProperty('SQUARE_LOCATION_' + env.toUpperCase(), l.id); return l.id; }
  return '';
}

/* ---------- account creation (called when an agreement is signed) ---------- */
function billPlanKey_(k) {
  var m = String(k || '').match(/^(starter|custom|premium)-(zero|once)$/);
  return m ? { tier: m[1], pay: m[2] } : null;
}
function billCreateFromAgreement_(f, signer) {
  var pk = billPlanKey_(unesc_(f['Plan Key'] || ''));
  if (!pk) return null;
  var book = billBookForVersion_(unesc_(f['Agreement Version'] || ''));
  var T = BILL_BOOKS[book].tiers[pk.tier];
  var preview = billNewBook_(book) && !billBookLive_(book); // a new agreement version before owner approval: sandbox test account only
  var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  var a = {
    id: 'rb' + Utilities.getUuid().replace(/-/g, '').slice(0, 10),
    created: new Date().toISOString(), env: preview ? 'sandbox' : sqEnv_(), book: book,
    business: unesc_(f['Business'] || '').slice(0, 120), owner: unesc_(f['Owner'] || '').slice(0, 120),
    email: unesc_(f['Email'] || '').slice(0, 160), phone: unesc_(f['Phone'] || '').slice(0, 40),
    tier: pk.tier, pay: pk.pay, monthly: pk.pay === 'zero' ? T.zero : T.care, setup: pk.pay === 'once' ? T.once : 0, after: pk.pay === 'zero' && T.after ? T.after : 0,
    agreement: { signed: unesc_(f['Signed'] || ''), plan: unesc_(f['Plan'] || '') },
    payHash: sha256Hex_('pay:' + key), payKey: billPayUrl_(key), status: 'awaiting_card', setupPaid: false,
    sq: {}, launch: '', charges: [], cancel: null, flags: {}, log: [], engine: 'sub', rep: signer ? signer.email : ''
  };
  if (preview) a.flags.pricingPreview = true;
  billLog_(a, 'Agreement signed (Version ' + BILL_BOOKS[book].agreement + ').' + (preview ? ' New-pricing PREVIEW: sandbox test account, nothing real is charged.' : '') + ' Waiting for the client to set up payment.');
  billSave_(a);
  return { account: a, key: key };
}
function billPayUrl_(key) { return 'https://' + SITE + '/pay/#' + key; }

/* ---------- charging ---------- */
function billFindCharge_(a, key) { return (a.charges || []).filter(function (c) { return c.key === key; })[0] || null; }
function billDesc_(a, ch) {
  var T = billT_(a);
  var what = { setup: billNewBook_(a.book) ? 'Website development fee' : 'Website setup fee', prorated: 'Prorated launch payment', full: 'Monthly website service', final: 'Final prorated monthly service', balance: 'Balance' }[ch.kind] || 'Payment';
  return 'Riverbend Web Co. ' + T.n + ': ' + what + (ch.period ? ' (' + ch.period + ')' : '');
}
/* Charges the saved card. Returns the charge. Square's idempotency key is tied to the
   account, the charge and the attempt number, so a repeated request can never charge twice. */
function billCharge_(a, ch, opts) {
  opts = opts || {};
  if (ch.status === 'paid' || ch.status === 'pending') return ch;
  if (!a.sq.cardId && !opts.source) { ch.status = 'failed'; ch.error = 'NO_CARD: no saved payment method'; return ch; }
  if (ch.status === 'failed' && !opts.sameAttempt) ch.attempts = (ch.attempts || 0) + 1;
  if (!ch.attempts) ch.attempts = 1;
  var loc = sqLocation_(a.env);
  var body = {
    idempotency_key: ('rb-' + a.id + '-' + ch.key + '-' + ch.attempts).slice(0, 45),
    source_id: opts.source || a.sq.cardId, amount_money: { amount: ch.amount, currency: 'USD' },
    autocomplete: true, reference_id: a.id, note: billDesc_(a, ch).slice(0, 500)
  };
  if (a.sq.customerId) body.customer_id = a.sq.customerId;
  if (loc) body.location_id = loc;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email) && a.env === 'production') body.buyer_email_address = a.email;
  ch.lastTry = new Date().toISOString();
  var r = sq_('post', '/v2/payments', body, a.env);
  var p = r.payment || {};
  if (r.ok && p.status === 'COMPLETED') { ch.status = 'paid'; ch.paymentId = p.id; ch.paidAt = new Date().toISOString(); ch.receipt = p.receipt_url || ''; ch.error = ''; }
  else if (r.ok && (p.status === 'APPROVED' || p.status === 'PENDING')) { ch.status = 'pending'; ch.paymentId = p.id; }
  else if (r.network) { ch.status = 'unknown'; ch.error = 'Square did not answer. Will check again with the same request.'; }
  else { ch.status = 'failed'; ch.paymentId = p.id || ch.paymentId || ''; ch.error = sqErr_(r); }
  billLedger_(a, ch);
  billLog_(a, billDesc_(a, ch) + ' ' + usdC_(ch.amount) + ': ' + ch.status + (ch.error ? ' (' + ch.error + ')' : ''));
  return ch;
}
function billAfterCharge_(a, ch, why) {
  if (ch.status === 'paid') {
    if (!ch.invoiceId) billMailCustomer_(a, 'receipt', ch);
    if (ch.kind === 'setup') a.setupPaid = true;
    var stillOwed = (a.charges || []).filter(function (c) { return c.status === 'failed' && c.kind !== 'setup'; }).length;
    if (!stillOwed && a.flags.suspended) { a.flags.suspended = false; billMailOwner_(a, 'Balance paid: restore services', 'The overdue balance is paid. Restore any suspended services within 1 business day.'); }
    if (!stillOwed) { a.flags.suspendEligible = false; a.flags.termReview = false; }
  } else if (ch.status === 'failed' && ch.kind !== 'setup') {
    ch.notices = ch.notices || {};
    if (!ch.notices.d0) { ch.notices.d0 = 1; billMailCustomer_(a, 'failed', ch); }
    billMailOwner_(a, 'Payment failed: ' + a.business, billDesc_(a, ch) + ' of ' + usdC_(ch.amount) + ' did not go through (' + (ch.error || 'declined') + ').' + (why ? ' ' + why : '') + ' The client was emailed a secure link to update their card.');
  }
}

/* Ownership and counts */
function billCounts_(a) {
  var counted = function (c) { return c.status === 'paid' && !c.refunded && !c.disputed; };
  var full = (a.charges || []).filter(function (c) { return c.kind === 'full' && counted(c); }).length;
  var pro = (a.charges || []).filter(function (c) { return c.kind === 'prorated'; })[0];
  var launchOk = !!a.launch && (!pro || counted(pro));
  return { full: full, launchOk: launchOk };
}
function billOwnership_(a) {
  var c = billCounts_(a);
  if (a.pay === 'once') return a.setupPaid ? { eligible: true, text: 'Eligible (setup fee paid)' } : { eligible: false, text: 'After the setup fee is paid' };
  if (!a.launch) return { eligible: false, text: 'After launch payment + 12 full payments' };
  if (c.full >= 12 && c.launchOk) return { eligible: true, text: 'Eligible (launch payment + 12 full payments paid)' };
  return { eligible: false, text: 'After ' + Math.max(0, 12 - c.full) + ' more full payment' + (12 - c.full === 1 ? '' : 's') + (c.launchOk ? '' : ' and the launch payment') };
}

/* Next bill date and amount */
function billNext_(a, today) {
  today = today || billToday_();
  if (a.status === 'ended' || a.status === 'awaiting_card' || a.status === 'building' || !a.launch) return { date: '', amount: 0, text: a.status === 'ended' ? 'None (billing ended)' : 'Starts when the website goes live' };
  var billed = {};
  (a.charges || []).forEach(function (c) { if ((c.kind === 'full' || c.kind === 'final' || c.kind === 'prorated') && c.period) billed[c.period] = 1; });
  var d = billed[period_(today)] ? firstNext_(today) : (today.slice(8) === '01' ? today : firstNext_(today));
  if (billed[period_(d)]) d = firstNext_(d);
  if (a.cancel && a.cancel.effective && a.cancel.mode === 'notice') {
    if (a.cancel.effective < d) return { date: '', amount: 0, text: 'None (cancellation effective ' + longDate_(a.cancel.effective) + ')' };
    if (period_(a.cancel.effective) === period_(d)) { var f = finalMonth_(billRate_(a, period_(d)), a.cancel.effective); return { date: d, amount: f.amount, text: usdC_(f.amount) + ' on ' + longDate_(d) + ' (final, prorated through ' + longDate_(a.cancel.effective) + ')' }; }
  }
  if (a.flags.paused) return { date: '', amount: 0, text: 'Paused by an owner' };
  var rate = billRate_(a, period_(d));
  return { date: d, amount: rate, text: usdC_(rate) + ' on ' + longDate_(d) + (rate !== a.monthly ? ' (care rate)' : '') };
}

var BILL_STATUS = { awaiting_card: 'Awaiting payment setup', building: 'Building (card on file)', active: 'Active', canceling: 'Canceling (notice given)', ended: 'Ended' };
function billView_(a, today) {
  today = today || billToday_();
  var T = billT_(a), c = billCounts_(a), nx = billNext_(a, today), own = billOwnership_(a), commit = billCommit_(a);
  var failed = (a.charges || []).filter(function (x) { return x.status === 'failed' && x.kind !== 'setup'; });
  var pastDue = failed.reduce(function (s, x) { return s + x.amount; }, 0);
  var oldest = failed.map(function (x) { return x.due; }).sort()[0] || '';
  var late = oldest ? dayDiff_(oldest, today) : 0;
  var payStatus = !failed.length ? ((a.charges || []).some(function (x) { return x.status === 'unknown' || x.status === 'pending'; }) ? 'Waiting on Square' : 'Current')
    : a.flags.termReview ? 'Over 30 days past due: owner review' : a.flags.suspended ? 'Past due: non-essential services suspended' : a.flags.suspendEligible ? 'Past due: suspension needs owner approval'
    : late >= 5 ? 'Past due' : 'Payment failed: grace period (ends ' + longDate_(addDays_(oldest, 4)) + ')';
  var pro = (a.charges || []).filter(function (x) { return x.kind === 'prorated' || (x.kind === 'full' && x.launch); })[0];
  var statusText = BILL_STATUS[a.status] || a.status;
  if (a.flags.paused && a.status !== 'ended') statusText += ' (paused)';
  if (a.cancel && a.cancel.mode === 'review') statusText += ' (cancellation request: owner review)';
  return {
    id: a.id, business: a.business, owner: a.owner, email: a.email, phone: a.phone, env: a.env,
    packageName: T.n, tier: a.tier, pay: a.pay, optionName: billOptName_(a), book: a.book || 'v2', agreementVersion: billBook_(a).agreement, commitment: commit,
    setup: a.setup, setupPaid: !!a.setupPaid, monthly: a.monthly, careRate: a.after || 0, currentRate: a.launch ? billRate_(a, period_(today)) : a.monthly, launch: a.launch,
    firstCharge: pro ? { amount: pro.amount, status: pro.status, kind: pro.kind } : null,
    nextDate: nx.date, nextAmount: nx.amount, nextText: nx.text,
    payStatus: payStatus, pastDue: pastDue, pastDueSince: oldest,
    fullPaid: c.full, remaining: commit ? Math.max(0, commit - c.full) : null,
    agreement: 'Signed' + (a.agreement && a.agreement.signed ? ' ' + a.agreement.signed : ''),
    ownership: own.text, ownershipEligible: own.eligible, status: a.status, statusText: statusText,
    card: a.sq.cardId ? (a.sq.brand || 'Card') + ' ending ' + (a.sq.last4 || '????') : '', flags: a.flags, cancel: a.cancel, refunds: (a.refunds || []).filter(function (r) { return r.status !== 'void'; }).map(function (r) { return { id: r.id, period: r.period, paid: r.paid, owed: r.owed, days: r.days, dim: r.dim, amount: r.amount, effective: r.effective, status: r.status, error: r.error || '', approvedBy: r.approvedBy || '' }; }),
    subscription: a.engine !== 'sub' ? 'Riverbend schedule' : a.sq.subId ? 'Square subscription ' + (a.sq.subStatus || '') + (a.sq.subStart ? ', billing on the 1st from ' + longDate_(a.sq.subStart) : '') + (a.sq.subCanceled ? ' (ending)' : '') : (a.launch ? 'Square subscription not created yet' : 'Created at launch'),
    charges: (a.charges || []).map(function (x) { return { kind: x.kind, period: x.period, due: x.due, amount: x.amount, status: x.status, invoice: !!x.invoiceId, refunded: !!x.refunded, disputed: !!x.disputed, attempts: x.attempts || 0, error: x.error || '', manual: !!x.manual }; }),
    log: (a.log || []).slice(-40), created: a.created
  };
}

/* ---------- client payment page (/pay/) ---------- */
function pay_(d) {
  if (!throttle_()) return { ok: false, error: 'busy' };
  var a = billByKey_(String(d.key || ''));
  if (!a) return { ok: false, error: 'notfound' };
  if (d.action === 'pay_info') return { ok: true, info: payInfo_(a) };
  if (d.action === 'pay_card') return payCard_(a, d);
  if (d.action === 'pay_pos') return payPos_(a);
  if (d.action === 'pay_pos_done') return payPosDone_(a);
  return { ok: false, error: 'unknown' };
}
function payInfo_(a) {
  var v = billView_(a), T = billT_(a), B = billBook_(a), commit = billCommit_(a), Fee = B.fee.charAt(0).toUpperCase() + B.fee.slice(1);
  var lines = [];
  if (a.pay === 'once') lines.push(a.setupPaid ? Fee + ' of ' + usdC_(a.setup) + ': paid' : 'Today: ' + usdC_(a.setup) + ' one-time website ' + B.fee);
  else lines.push('Today: $0. Nothing is charged at signing or checkout; your card is saved for future payments.');
  if (!a.launch) {
    lines.push('When your website launches: a prorated ' + usdC_(a.monthly) + ' monthly charge for the rest of that month (' + usdC_(a.monthly) + ' ÷ days in the month × days remaining, counting launch day). A launch on the 1st is charged the full ' + usdC_(a.monthly) + ' once.');
    lines.push(commit ? 'Then ' + usdC_(a.monthly) + ' on the 1st of each month: ' + commit + ' full monthly payments (a launch on the 1st counts as the first), then month-to-month' + (a.after ? ' at the ' + usdC_(a.after) + ' care rate' : '') + ' until you cancel with 30 days’ written notice.'
      : 'Then ' + usdC_(a.monthly) + ' on the 1st of each month, month-to-month. Cancel anytime with 30 days’ written notice.');
  } else {
    lines.push('Website launched ' + longDate_(a.launch) + '.');
    if (v.nextText) lines.push('Next payment: ' + v.nextText + '.');
    if (commit) lines.push(Math.min(v.fullPaid, commit) + ' of ' + commit + ' full monthly payments made' + (v.fullPaid >= commit ? '; your minimum commitment is complete.' : '.'));
  }
  return {
    business: a.business, packageName: T.n, optionName: v.optionName, monthly: a.monthly, setup: a.setup, setupDue: a.pay === 'once' && !a.setupPaid ? a.setup : 0,
    pastDue: (a.charges || []).filter(function (c) { return c.status === 'failed' && c.kind !== 'setup' && !c.invoiceId; }).reduce(function (t, c) { return t + c.amount; }, 0),
    invoices: (a.charges || []).filter(function (c) { return c.status === 'failed' && c.invoiceUrl; }).map(function (c) { return { amount: c.amount, period: c.period, url: c.invoiceUrl }; }),
    card: v.card, status: a.status, lines: lines, test: a.env !== 'production',
    appId: sqProp_('APP', a.env), locationId: sqLocation_(a.env), consent: payConsent_(a), consentVersion: B.consent, feeName: B.fee
  };
}
function payConsent21_(a) {
  // Recurring Payment Authorization, Version 2.1 (approved; 2.1 = LLC/DBA identification only). Keep in sync with the agreement, Section 7.
  var mo = usdC_(a.monthly), retry = ' If the launch payment or the final prorated payment fails, Riverbend may retry the same amount up to two more times within 5 days of its due date, and stops once it is paid.';
  if (a.pay === 'zero') return 'I authorize Outlaw Nightfall LLC, an Iowa limited liability company doing business as Riverbend Web Co. (“Riverbend”), to save this card securely with Square and to charge it automatically for: the prorated launch payment when my website goes live (or ' + mo + ' if it launches on the 1st); ' + mo + ' on the 1st of each month through Square’s recurring billing, for 12 full monthly payments and then month-to-month; and, if I give notice to cancel after my 12 payments, the final prorated month.' + retry + ' Missed monthly payments, additional work and any early-cancellation balance are not charged automatically; Riverbend will send me an invoice. Automatic payments continue until my service ends under the agreement’s cancellation terms, and I can cancel with 30 days’ written notice as the agreement describes.';
  return 'I authorize Outlaw Nightfall LLC, an Iowa limited liability company doing business as Riverbend Web Co. (“Riverbend”), to save this card securely with Square and to charge it automatically for: ' + (a.setupPaid ? '' : 'the ' + usdC_(a.setup) + ' setup fee today; ') + 'the prorated launch payment when my website goes live (or ' + mo + ' if it launches on the 1st); ' + mo + ' on the 1st of each month through Square’s recurring billing, month-to-month; and, if I give notice to cancel, the final prorated month.' + retry + ' Missed monthly payments and additional work are not charged automatically; Riverbend will send me an invoice. Automatic payments continue until my service ends under the agreement’s cancellation terms, and I can cancel with 30 days’ written notice as the agreement describes.';
}
function payConsent_(a) {
  if (!billNewBook_(a.book)) return payConsent21_(a);
  // Recurring Payment Authorization, Version 3.0 (DRAFT until the owner approves Agreement 3.0). Keep in sync with Agreement 3.0, Section 7.
  var mo = usdC_(a.monthly), n = billCommit_(a), retry = ' If the launch payment or the final prorated payment fails, Riverbend may retry the same amount up to two more times within 5 days of its due date, and stops once it is paid.';
  var who = 'I authorize Outlaw Nightfall LLC, an Iowa limited liability company doing business as Riverbend Web Co. (“Riverbend”), to save this card securely with Square and to charge it automatically for: ';
  var tail = ' Missed monthly payments, additional work and any early-cancellation balance are not charged automatically; Riverbend will send me an invoice. Automatic payments continue until my service ends under the agreement’s cancellation terms, and I can cancel with 30 days’ written notice as the agreement describes.';
  return who + (a.pay === 'once' && !a.setupPaid ? 'the ' + usdC_(a.setup) + ' development fee today; ' : '') + 'the prorated launch payment when my website goes live (or ' + mo + ' if it launches on the 1st); ' + mo + ' on the 1st of each month through Square’s recurring billing, for ' + n + ' full monthly payments (my minimum commitment) and then month-to-month' + (a.after ? ' at the ' + usdC_(a.after) + ' monthly care rate' : '') + '; and, if I give notice to cancel after my ' + n + ' payments, the final prorated month.' + retry + tail;
}
function payCard_(a, d) {
  if (a.status === 'ended') return { ok: false, error: 'ended' };
  if (d.consent !== true) return { ok: false, error: 'consent' };
  var source = String(d.source || '');
  if (!/^[A-Za-z0-9:_\-]{8,400}$/.test(source)) return { ok: false, error: 'card' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    a = billGet_(a.id);
    // 1. Square customer
    if (!a.sq.customerId) {
      var c = sq_('post', '/v2/customers', {
        idempotency_key: ('rb-cust-' + a.id).slice(0, 45), company_name: a.business.slice(0, 100), given_name: a.owner.slice(0, 100),
        email_address: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email) ? a.email : undefined, reference_id: a.id
      }, a.env);
      if (!c.ok || !c.customer) return { ok: false, error: 'square', detail: sqErr_(c) };
      a.sq.customerId = c.customer.id;
    }
    // 2. Save the card (Square stores it; we keep only its ID)
    var body = { idempotency_key: ('rb-card-' + a.id + '-' + Utilities.getUuid().slice(0, 8)), source_id: source, card: { customer_id: a.sq.customerId, reference_id: a.id } };
    if (d.verification && /^[A-Za-z0-9:_\-]{8,800}$/.test(String(d.verification))) body.verification_token = String(d.verification);
    var r = sq_('post', '/v2/cards', body, a.env);
    if (!r.ok || !r.card) { billLog_(a, 'Card was not saved: ' + sqErr_(r)); billSave_(a); return { ok: false, error: 'declined', detail: sqErr_(r) }; }
    var old = a.sq.cardId;
    a.sq.cardId = r.card.id; a.sq.brand = String(r.card.card_brand || '').replace(/_/g, ' '); a.sq.last4 = r.card.last_4 || ''; a.sq.exp = (r.card.exp_month || '') + '/' + (r.card.exp_year || '');
    a.consent = { at: new Date().toISOString(), v: billBook_(a).consent, text: payConsent_(a) };
    if (old && old !== a.sq.cardId) sq_('post', '/v2/cards/' + encodeURIComponent(old) + '/disable', {}, a.env);
    billLog_(a, 'Card saved: ' + a.sq.brand + ' ending ' + a.sq.last4 + '.');
    var results = [];
    // 3. Setup fee (pay upfront)
    if (a.pay === 'once' && !a.setupPaid) {
      var ch = billFindCharge_(a, 'setup');
      if (!ch) { ch = { key: 'setup', kind: 'setup', due: billToday_(), amount: a.setup, status: 'new', attempts: 0 }; a.charges.push(ch); }
      billCharge_(a, ch);
      if (ch.status === 'paid') { a.setupPaid = true; billMailCustomer_(a, 'receipt', ch); }
      results.push({ kind: 'setup', amount: ch.amount, status: ch.status });
      if (ch.status !== 'paid') { billSave_(a); return { ok: false, error: ch.status === 'failed' ? 'declined' : 'pending', detail: ch.error, info: payInfo_(a) }; }
    }
    // 4. Past-due balance (card update after a failure)
    if (a.sq.subId) billSubSetCard_(a);
    (a.charges || []).filter(function (x) { return x.status === 'failed' && x.kind !== 'setup' && !x.invoiceId; }).forEach(function (x) {
      billCharge_(a, x); billAfterCharge_(a, x, 'Charged after the client updated their card.');
      results.push({ kind: x.kind, amount: x.amount, status: x.status });
    });
    if (a.status === 'awaiting_card' && (a.pay === 'zero' || a.setupPaid)) {
      a.status = 'building';
      billMailOwner_(a, 'Payment set up: ' + a.business, (a.pay === 'once' ? 'Setup fee of ' + usdC_(a.setup) + ' paid. ' : 'No charge at signing ($0 down). ') + 'Card on file: ' + a.sq.brand + ' ending ' + a.sq.last4 + '. Development can start. Click "Website Live - Activate Billing" in riverbendwebco.com/billing when the site launches.');
    }
    billSave_(a);
    return { ok: true, results: results, info: payInfo_(a) };
  } finally { lock.releaseLock(); }
}

/* ---------- emails ---------- */
function billTestMode_(a) { return a.env !== 'production'; }
function billMailCustomer_(a, kind, ch) {
  var to = a.email;
  if (a.flags && a.flags.selftest) return;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to || '')) return;
  var T = billT_(a), v = billView_(a), font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  var subj, head, body = [];
  if (kind === 'receipt') {
    subj = 'Receipt: ' + usdC_(ch.amount) + ' to Riverbend Web Co.';
    head = 'Payment received. Thank you!';
    body.push(billDesc_(a, ch).replace('Riverbend Web Co. ', '') + ': <b>' + usdC_(ch.amount) + '</b>');
    body.push('Paid with ' + (a.sq.brand || 'card') + ' ending ' + (a.sq.last4 || '') + ' on ' + longDate_(billToday_()) + '.');
    var cm = billCommit_(a);
    if (ch.kind === 'full' && cm && v.fullPaid <= cm) body.push('Full monthly payment ' + v.fullPaid + ' of ' + cm + (v.fullPaid === cm ? '. Your ' + cm + '-payment minimum commitment is complete, and billing continues month-to-month' + (a.after ? ' at your ' + usdC_(a.after) + ' care rate' : '') + '.' : '.'));
    if (v.nextText && ch.kind !== 'setup') body.push('Next payment: ' + v.nextText + '.');
    if (ch.kind === 'setup') body.push('Next, we build your website. Your monthly service starts when it launches, with a prorated first payment.');
    if (ch.receipt) body.push('<a href="' + ch.receipt + '" style="color:#0052CC">View your Square receipt</a>');
  } else if (kind === 'failed' || kind === 'remind' || kind === 'pastdue' || kind === 'final') {
    var due = longDate_(ch.due), amt = usdC_(v.pastDue || ch.amount);
    subj = { failed: 'Your payment to Riverbend Web Co. did not go through', remind: 'Reminder: payment to Riverbend Web Co. is still due', pastdue: 'Your Riverbend Web Co. account is past due', final: 'Final notice before services are paused' }[kind];
    head = { failed: 'We could not process your payment', remind: 'Friendly reminder', pastdue: 'Your account is past due', final: 'Final notice' }[kind];
    body.push(billDesc_(a, ch).replace('Riverbend Web Co. ', '') + ' of <b>' + usdC_(ch.amount) + '</b> was due ' + due + '.' + (v.pastDue > ch.amount ? ' Total past due: <b>' + amt + '</b>.' : ''));
    if (kind === 'failed') body.push((ch.invoiceUrl ? 'Please pay the open invoice using the secure Square link below.' : 'We will try your card again automatically up to two more times, on ' + longDate_(addDays_(ch.due, 2)) + ' and ' + longDate_(addDays_(ch.due, 4)) + ', and stop as soon as it is paid. You can also update your card now using the secure link below.') + ' You have until ' + longDate_(addDays_(ch.due, 4)) + ' with no interruption.');
    if (ch.invoiceUrl && a.payKey) body.push('To change the card used for future monthly payments: <a href="' + a.payKey + '" style="color:#0052CC">update your card</a>.');
    if (kind === 'remind') body.push('Your grace period ends ' + longDate_(addDays_(ch.due, 4)) + '. Updating your card takes a minute.');
    if (kind === 'pastdue') body.push('Your account is now past due. There is no late fee. If the balance stays unpaid, ongoing maintenance, routine updates and non-emergency support may be suspended. Your website stays online and your domain is always yours.');
    if (kind === 'final') body.push('If the balance is not paid by ' + longDate_(addDays_(ch.due, 14)) + ', Riverbend may suspend non-essential ongoing services (maintenance, routine updates and non-emergency support) until it is paid. Your website is not taken offline automatically and your domain is never withheld.');
    body.push('Need a payment arrangement? Just reply or call (608) 306-0135.');
  } else if (kind === 'care') {
    subj = 'Your Riverbend Web Co. minimum is complete: your monthly rate is going down';
    head = 'Your 12-month minimum is complete';
    body.push('Thank you! You have made all ' + billCommit_(a) + ' full monthly payments' + (billOwnership_(a).eligible ? ', and the custom website deliverables are now yours.' : '.'));
    body.push('Starting with your next monthly payment, your rate drops from ' + usdC_(a.monthly) + ' to your <b>' + usdC_(a.after) + '</b> care rate, billed on the 1st, with the same features and support. Nothing for you to do.');
    body.push('Service continues month-to-month. You can cancel anytime with 30 days’ written notice.');
  } else return;
  var link = kind !== 'receipt' && kind !== 'care' ? ((ch && ch.invoiceUrl) || a.payKey || '') : '';
  var html = '<!doctype html><html><body style="margin:0;background:#F1F5F9"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F1F5F9"><tr><td align="center" style="padding:26px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden">' +
    '<tr><td style="background:#0F172A;padding:16px 28px;' + font + 'color:#fff;font-size:15px;font-weight:800">Riverbend <span style="color:#60A5FA">Web Co.</span></td></tr>' +
    '<tr><td style="padding:26px 28px 8px;' + font + 'font-size:22px;font-weight:800;color:#0F172A">' + head + '</td></tr>' +
    '<tr><td style="padding:0 28px 6px;' + font + 'font-size:14px;color:#64748B">' + esc_(a.business) + ' &middot; ' + T.n + ' (' + v.optionName + ')</td></tr>' +
    body.map(function (p) { return '<tr><td style="padding:10px 28px 0;' + font + 'font-size:15px;line-height:1.55;color:#1E293B">' + p + '</td></tr>'; }).join('') +
    (link ? '<tr><td style="padding:18px 28px 0"><a href="' + link + '" style="' + font + 'display:inline-block;background:#0052CC;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 20px;border-radius:8px">' + (ch && ch.invoiceUrl ? 'Pay this invoice' : 'Update payment method') + '</a></td></tr>' : '') +
    '<tr><td style="padding:22px 28px 26px;' + font + 'font-size:12px;color:#94A3B8">Riverbend Web Co. is a DBA of Outlaw Nightfall LLC, an Iowa limited liability company. Dubuque, Iowa &middot; (608) 306-0135 &middot; riverbendwebco@gmail.com<br>Monthly payments are billed on the 1st as described in your service agreement.</td></tr>' +
    '</table></td></tr></table></body></html>';
  var text = head + '\n\n' + body.map(function (p) { return p.replace(/<[^>]+>/g, ''); }).join('\n') + (link ? '\n\nUpdate payment method: ' + link : '');
  var test = billTestMode_(a);
  try {
    MailApp.sendEmail({ to: test ? OWNER_EMAIL : to, subject: (test ? '[TEST to ' + to + '] ' : '') + subj, htmlBody: html, body: text, name: 'Riverbend Web Co.', replyTo: OWNER_EMAIL });
  } catch (e) { console.error(e); }
}
function billMailOwner_(a, subject, msg) {
  if (a.flags && a.flags.selftest) return;
  try {
    var url = 'https://' + SITE + '/billing/#' + a.id;
    MailApp.sendEmail({ to: OWNER_EMAIL, subject: (billTestMode_(a) ? '[TEST] ' : '') + 'Billing: ' + subject, name: 'Riverbend Billing',
      body: msg + '\n\n' + a.business + ' (' + billT_(a).n + ', ' + billOptName_(a) + (a.flags && a.flags.pricingPreview ? ', NEW-PRICING PREVIEW / sandbox' : '') + ')\nOpen billing: ' + url });
  } catch (e) { console.error(e); }
}

/* ---------- owner actions (/billing/) ---------- */
function billing_(d) {
  switch (d.action) {
    case 'billing_list': return { ok: true, accounts: billAll_().filter(function (a) { return !(a.flags && a.flags.selftest) || d.all; }).map(function (a) { return billView_(a); }), settings: billSettings_(), today: billToday_() };
    case 'billing_get': var g = billGet_(String(d.id || '')); return g ? { ok: true, account: billView_(g) } : { ok: false, error: 'notfound' };
    case 'billing_paylink': return billPaylink_(String(d.id || ''));
    case 'billing_launch': return billLaunch_(String(d.id || ''), String(d.date || ''), d.confirm === true);
    case 'billing_retry': return billRetry_(String(d.id || ''));
    case 'billing_manual': return billManualPaid_(String(d.id || ''), String(d.note || ''));
    case 'billing_cancel': return billCancel_(String(d.id || ''), String(d.date || ''), d.confirm === true);
    case 'billing_refund': return billRefund_(String(d.id || ''), String(d.refundId || ''), d.confirm === true, String(d.confirmText || ''), d._who);
    case 'billing_end': return billEnd_(String(d.id || ''), String(d.confirmText || ''));
    case 'billing_flag': return billFlag_(String(d.id || ''), String(d.flag || ''), !!d.value);
    case 'billing_settings': return billSetSettings_(d);
    case 'billing_tick': return billTick_(d.date && sqEnv_() === 'sandbox' ? String(d.date) : '');
    case 'billing_selftest': return billSelfTest_();
    case 'billing_catalog': return billCatalog_(d.apply === true);
    case 'billing_findcard': return billFindCardAction_(String(d.id || ''));
    case 'billing_postest': return billPosTest_();
    case 'billing_verify': return billVerify_();
    case 'billing_plans': return billPlansCheck_();
    case 'billing_setup_inperson': return billSetupInPerson_(String(d.id || ''), String(d.note || ''));
  }
  return { ok: false, error: 'unknown' };
}
function billSettings_() {
  var env = sqEnv_();
  var s = { env: env };
  ['sandbox', 'production'].forEach(function (e) { s[e] = { token: !!sqProp_('TOKEN', e), appId: sqProp_('APP', e), location: sqProp_('LOCATION', e) }; });
  s.lastTick = PropertiesService.getScriptProperties().getProperty('BILL_LAST_TICK') || '';
  return s;
}
function billSetSettings_(d) {
  var p = PropertiesService.getScriptProperties(), env = d.target === 'production' ? 'production' : 'sandbox', E = env.toUpperCase();
  if (typeof d.sqToken === 'string' && d.sqToken.trim()) {
    var t = d.sqToken.trim();
    if (!/^[A-Za-z0-9_\-]{20,200}$/.test(t)) return { ok: false, error: 'badtoken' };
    var hint = t.slice(0, 4) + '... (' + t.length + ' characters)';
    var r = sq_('get', '/v2/locations', null, env, t);
    var other = env === 'sandbox' ? 'production' : 'sandbox';
    if (!r.ok && r.status === 401) {
      // Pasted in the wrong box? Check the key against the other Square environment.
      var r2 = sq_('get', '/v2/locations', null, other, t);
      if (r2.ok) { env = other; E = env.toUpperCase(); r = r2; }
    }
    if (!r.ok) return { ok: false, error: 'square', detail: sqErr_(r) + ' [key received: ' + hint + ']' };
    p.setProperty('SQUARE_TOKEN_' + E, t);
    p.deleteProperty('SQUARE_LOCATION_' + E); sqLocation_(env);
    if (env !== (d.target === 'production' ? 'production' : 'sandbox')) return { ok: true, moved: env, settings: billSettings_() };
  }
  if (typeof d.appId === 'string' && d.appId.trim()) {
    var app = d.appId.trim();
    if (!/^(sandbox-)?sq0id[a-z]-[A-Za-z0-9_\-]{10,60}$/.test(app)) return { ok: false, error: 'badapp' };
    if ((env === 'sandbox') !== /^sandbox-/.test(app)) return { ok: false, error: 'appenv' };
    p.setProperty('SQUARE_APP_' + E, app);
  }
  if (typeof d.location === 'string' && /^[A-Z0-9]{6,40}$/.test(d.location.trim())) p.setProperty('SQUARE_LOCATION_' + E, d.location.trim());
  if (d.mode === 'production') {
    if (String(d.confirmText || '') !== 'GO LIVE') return { ok: false, error: 'confirm' };
    if (!sqProp_('TOKEN', 'production') || !sqProp_('APP', 'production')) return { ok: false, error: 'notready' };
    p.setProperty('SQUARE_ENV', 'production');
  } else if (d.mode === 'sandbox') p.setProperty('SQUARE_ENV', 'sandbox');
  return { ok: true, settings: billSettings_() };
}
function billPaylink_(id) {
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  a.payHash = sha256Hex_('pay:' + key); a.payKey = billPayUrl_(key);
  billLog_(a, 'New secure payment link created (the old link no longer works).');
  billSave_(a);
  return { ok: true, url: a.payKey };
}
function billLaunch_(id, date, confirm) {
  var today = billToday_();
  date = date || today;
  if (!ymd_(date)) return { ok: false, error: 'date' };
  if (date > today) return { ok: false, error: 'future', detail: 'The launch date cannot be in the future. Click this on the day the site goes live.' };
  if (period_(date) !== period_(today)) return { ok: false, error: 'month', detail: 'The launch date must be in the current month.' };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    var a = billGet_(id);
    if (!a) return { ok: false, error: 'notfound' };
    if (a.launch) return { ok: true, already: true, account: billView_(a), detail: 'Billing was already activated on ' + longDate_(a.launch) + '. Nothing was charged again.' };
    if (a.flags && a.flags.postest) return { ok: false, error: 'test', detail: 'This is the $1 Square app test account. It is never launched.' };
    if (a.status === 'awaiting_card') return { ok: false, error: 'nocard', detail: 'The client has not set up payment yet' + (a.pay === 'once' ? ' or paid the setup fee' : '') + '.' };
    if (a.status !== 'building') return { ok: false, error: 'status' };
    var p = prorate_(a.monthly, date);
    var preview = {
      business: a.business, owner: a.owner, packageName: billT_(a).n, optionName: billOptName_(a), launch: date,
      amount: p.amount, full: p.full, math: p.full ? 'Launch on the 1st: full month' + (billCommit_(a) ? ', counts as full payment 1 of ' + billCommit_(a) : '') : usdC_(a.monthly) + ' ÷ ' + p.dim + ' days × ' + p.rem + ' days',
      firstFull: firstNext_(date), monthly: a.monthly, card: (a.sq.brand || 'Card') + ' ending ' + (a.sq.last4 || '')
    };
    if (!confirm) return { ok: true, preview: preview };
    // Record the launch first, then charge: a second click finds a.launch set and stops above.
    a.launch = date; a.status = 'active';
    if (a.engine === 'sub') {
      // Square subscription bills the 1st. Launch on the 1st: it starts today and Square charges the full month now.
      // Otherwise we charge the exact prorated amount ourselves and the subscription starts on the next 1st.
      billLog_(a, 'Website marked live ' + longDate_(date) + '. Billing activated.');
      var pch = null;
      if (!p.full) { pch = { key: 'prorated', kind: 'prorated', period: period_(date), due: date, amount: p.amount, status: 'new', attempts: 0 }; a.charges.push(pch); }
      billSave_(a);
      if (pch) { billCharge_(a, pch); billAfterCharge_(a, pch, 'This was the launch payment: it was due today (' + longDate_(date) + '), and reminders follow from that date.'); }
      var sr = billSubCreate_(a, p.full ? date : firstNext_(date));
      if (p.full) { Utilities.sleep(2500); billSubSync_(a, billToday_()); }
      billSave_(a);
      var fc = pch || (a.charges || []).filter(function (c) { return c.invoiceId; })[0] || { amount: a.monthly, status: 'pending' };
      return { ok: true, charged: { amount: fc.amount, status: fc.status, error: (fc.error || '') + (sr.ok ? '' : ' Subscription not created yet: ' + sr.detail + ' (the daily check retries).') }, account: billView_(a) };
    }
    var ch = p.full ? { key: 'full-' + period_(date), kind: 'full', launch: true, period: period_(date), due: date, amount: a.monthly, status: 'new', attempts: 0 }
      : { key: 'prorated', kind: 'prorated', period: period_(date), due: date, amount: p.amount, status: 'new', attempts: 0 };
    a.charges.push(ch);
    billLog_(a, 'Website marked live ' + longDate_(date) + '. Billing activated.');
    billSave_(a);
    billCharge_(a, ch);
    billAfterCharge_(a, ch, 'This was the launch payment: it was due today (' + longDate_(date) + '), and reminders follow from that date.');
    billSave_(a);
    return { ok: true, charged: { amount: ch.amount, status: ch.status, error: ch.error || '' }, account: billView_(a) };
  } finally { lock.releaseLock(); }
}
function billRetry_(id) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(25000)) return { ok: false, error: 'busy' };
  try {
    var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
    var out = [];
    (a.charges || []).filter(function (c) { return (c.status === 'failed' || c.status === 'unknown') && !c.invoiceId; }).forEach(function (c) {
      billCharge_(a, c, { sameAttempt: c.status === 'unknown' }); billAfterCharge_(a, c, 'Retried by an owner.'); out.push({ kind: c.kind, amount: c.amount, status: c.status, error: c.error || '' });
    });
    billSave_(a);
    return { ok: true, results: out, account: billView_(a) };
  } finally { lock.releaseLock(); }
}
function billManualPaid_(id, note) {
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  if ((a.charges || []).some(function (x) { return x.status === 'failed' && x.invoiceId; }) && !(a.charges || []).some(function (x) { return x.status === 'failed' && !x.invoiceId && x.kind !== 'setup'; }))
    return { ok: false, error: 'invoice', detail: 'This is a Square subscription invoice. Mark it paid in Square (Dashboard > Invoices > the invoice > Mark as paid) so Square stops collecting it; the dashboard updates on the next check.' };
  var c = (a.charges || []).filter(function (x) { return x.status === 'failed' && x.kind !== 'setup' && !x.invoiceId; }).sort(function (x, y) { return x.due < y.due ? -1 : 1; })[0];
  if (!c) return { ok: false, error: 'nothing' };
  c.status = 'paid'; c.manual = true; c.paidAt = new Date().toISOString(); c.error = '';
  billLedger_(a, c, 'Recorded by an owner as paid outside Square: ' + note.slice(0, 200));
  billLog_(a, 'Owner recorded ' + usdC_(c.amount) + ' (' + c.kind + ' ' + (c.period || '') + ') as paid outside Square. ' + note.slice(0, 200));
  billAfterCharge_(a, c);
  billSave_(a);
  return { ok: true, account: billView_(a) };
}
function billCancel_(id, notice, confirm) {
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  notice = notice || billToday_();
  if (!ymd_(notice)) return { ok: false, error: 'date' };
  var c = billCounts_(a);
  var commit = billCommit_(a), inCommit = commit > 0 && c.full < commit;
  if (inCommit) {
    var left = commit - c.full;
    var res = { mode: 'review', notice: notice, remaining: left, remainingAmount: left * a.monthly, text: 'Early cancellation during the ' + (a.pay === 'zero' ? '$0-down' : 'pay-upfront') + ' ' + commit + '-payment minimum commitment: ' + left + ' full payment' + (left === 1 ? '' : 's') + ' (' + usdC_(left * a.monthly) + ') remain under the agreement. Nothing is charged automatically. Billing keeps running monthly until an owner reviews it and decides (keep monthly billing, agree on a payoff with written notice to the client, or end billing).' };
    if (!confirm) return { ok: true, preview: res };
    a.cancel = { mode: 'review', notice: notice, at: new Date().toISOString() };
    billLog_(a, 'Cancellation request received ' + longDate_(notice) + ' (during commitment). Owner review needed.');
    billMailOwner_(a, 'Cancellation request needs review', res.text);
    billSave_(a); return { ok: true, account: billView_(a) };
  }
  var eff = addDays_(notice, 30), fm = finalMonth_(billRate_(a, period_(eff)), eff);
  var r2 = { mode: 'notice', notice: notice, effective: eff, finalAmount: fm.amount, text: '30 days’ notice: service ends ' + longDate_(eff) + '. Final charge on ' + longDate_(iso_(ymd_(eff).y, ymd_(eff).m, 1)) + ': ' + usdC_(fm.amount) + ' (' + fm.days + ' of ' + fm.dim + ' days). Nothing is charged after that.' };
  if (!confirm) {
    var tmp = JSON.parse(JSON.stringify(a)); tmp.cancel = { mode: 'notice', notice: notice, effective: eff };
    var owed = billRefundDue_(tmp), tot = owed.reduce(function (t, x) { return t + x.amount; }, 0);
    if (tot) { r2.refund = tot; r2.text += ' Square already collected ' + usdC_(tot) + ' for days after ' + longDate_(eff) + '. A refund of ' + usdC_(tot) + ' will be proposed for owner approval; nothing is refunded automatically.'; }
    return { ok: true, preview: r2 };
  }
  a.cancel = { mode: 'notice', notice: notice, effective: eff, at: new Date().toISOString() };
  if (a.launch) a.status = 'canceling';
  billLog_(a, 'Cancellation notice ' + longDate_(notice) + '. Effective ' + longDate_(eff) + '.');
  billRefundCheck_(a);
  billSave_(a); return { ok: true, account: billView_(a) };
}
/* ---------- Cancellation refunds (owner approval required) ----------
   If a payment already collected covers days after the cancellation's effective date (for
   example a notice recorded late, after Square billed the month in full), we work out exactly
   what was overpaid, per payment, and propose a refund. Nothing is refunded until an owner
   approves it. Each payment can have only one refund proposal, and the Square refund uses a
   fixed idempotency key, so the same refund can never be issued twice. */
function billRefundDue_(a) {
  var eff = a.cancel && a.cancel.mode === 'notice' && a.cancel.effective; if (!eff) return [];
  var e = ymd_(eff), pe = period_(eff), out = [];
  (a.charges || []).forEach(function (c) {
    if (c.status !== 'paid' || c.disputed || c.kind === 'setup' || !c.period || c.period < pe) return;
    var y = +c.period.slice(0, 4), m = +c.period.slice(5, 7), dim = dim_(y, m);
    var from = c.kind === 'prorated' && a.launch && period_(a.launch) === c.period ? ymd_(a.launch).d : 1;
    var covered = dim - from + 1, used = c.period > pe ? 0 : Math.max(0, Math.min(e.d, dim) - from + 1);
    if (used >= covered) return; // the payment covers no day after the effective date
    var owed = used ? Math.round(billRate_(a, c.period) * used / dim) : 0;
    var before = typeof c.refunded === 'number' ? c.refunded : 0, ours = (a.refunds || []).filter(function (r) { return r.chargeKey === c.key && r.status === 'done'; })[0];
    if (c.refunded === true && !ours) return; // refunded in Square by hand (amount unknown): owner already handled it
    if (ours) before = Math.max(before, ours.amount);
    var amt = Math.max(0, c.amount - owed - before);
    if (amt > 0) out.push({ key: c.key, paymentId: c.paymentId || '', period: c.period, paid: c.amount, owed: owed, days: used, covered: covered, dim: dim, amount: amt });
  });
  return out;
}
function billRefundCheck_(a) {
  if (!a.cancel || a.cancel.mode !== 'notice') return false;
  a.refunds = a.refunds || [];
  var due = billRefundDue_(a), changed = false, added = [];
  due.forEach(function (d) {
    var id = 'rf-' + d.key, r = a.refunds.filter(function (x) { return x.id === id; })[0];
    if (r && r.status !== 'proposed') return; // approved, sending or done: never proposed again
    if (r) { if (r.amount !== d.amount) { r.amount = d.amount; r.owed = d.owed; r.days = d.days; changed = true; } return; }
    r = { id: id, chargeKey: d.key, paymentId: d.paymentId, period: d.period, paid: d.paid, owed: d.owed, days: d.days, dim: d.dim, amount: d.amount, effective: a.cancel.effective, notice: a.cancel.notice, status: 'proposed', created: new Date().toISOString() };
    a.refunds.push(r); added.push(r); changed = true;
  });
  a.refunds.forEach(function (r) { if (r.status === 'proposed' && !due.some(function (d) { return 'rf-' + d.key === r.id; })) { r.status = 'void'; changed = true; billLog_(a, 'Refund proposal for ' + r.period + ' no longer applies and was withdrawn.'); } });
  if (added.length) {
    var tot = added.reduce(function (t, x) { return t + x.amount; }, 0);
    billLog_(a, 'Refund proposed (owner approval needed): ' + added.map(function (x) { return usdC_(x.amount) + ' of the ' + usdC_(x.paid) + ' ' + x.period + ' payment'; }).join('; ') + '. Service ended ' + longDate_(a.cancel.effective) + '.');
    billMailOwners_(a, 'Refund needs approval: ' + usdC_(tot), billRefundText_(a, added));
  }
  return changed;
}
function billRefundText_(a, list) {
  var paid = (a.charges || []).filter(function (c) { return c.status === 'paid' && c.kind !== 'setup'; }).slice(-4);
  return 'Customer: ' + a.business + ' (' + a.owner + ', ' + a.email + ')\n' +
    'Cancellation notice received: ' + longDate_(a.cancel.notice) + '\nCancellation effective (last day of service): ' + longDate_(a.cancel.effective) + '\n\n' +
    'Payments collected (most recent):\n' + paid.map(function (c) { return '  ' + c.period + '  ' + usdC_(c.amount) + (c.refunded ? ' (refunded ' + (typeof c.refunded === 'number' ? usdC_(c.refunded) : '') + ')' : ''); }).join('\n') + '\n\n' +
    'Proposed refund:\n' + list.map(function (x) { return '  ' + usdC_(x.amount) + ' from the ' + x.period + ' payment of ' + usdC_(x.paid) + ': service used ' + x.days + ' of ' + x.dim + ' days = ' + usdC_(x.owed) + ' owed'; }).join('\n') +
    '\n\nNothing has been refunded. An owner must approve it in /billing (open the account, "Approve refund"). Approved refunds go back to the card through Square.';
}
function billMailOwners_(a, subject, msg) {
  if (a.flags && a.flags.selftest) return;
  var to = [OWNER_EMAIL], u = authUsers_();
  Object.keys(u).forEach(function (k) { var x = u[k]; if (x.role === 'owner' && x.status === 'active' && x.email && to.indexOf(x.email) < 0) to.push(x.email); });
  try {
    MailApp.sendEmail({ to: to.join(','), subject: (billTestMode_(a) ? '[TEST] ' : '') + 'Billing: ' + subject, name: 'Riverbend Billing',
      body: msg + '\n\nOpen billing: https://' + SITE + '/billing/#' + a.id });
  } catch (e) { console.error(e); }
}
function billRefund_(id, rid, confirm, confirmText, who) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(30000)) return { ok: false, error: 'busy' };
  try {
    var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
    var r = (a.refunds || []).filter(function (x) { return x.id === rid; })[0]; if (!r) return { ok: false, error: 'notfound' };
    if (r.status === 'done') return { ok: true, already: true, detail: 'This refund was already issued (' + usdC_(r.amount) + ', Square refund ' + r.sqRefundId + '). Nothing was sent again.', account: billView_(a) };
    if (r.status !== 'proposed' && r.status !== 'sending' && r.status !== 'failed') return { ok: false, error: 'state', detail: 'This refund proposal is ' + r.status + '.' };
    if (r.status === 'proposed') { var cur = billRefundDue_(a).filter(function (d) { return 'rf-' + d.key === r.id; })[0];
      if (!cur || cur.amount !== r.amount) { billRefundCheck_(a); billSave_(a); return { ok: false, error: 'changed', detail: 'The amount owed changed. Review the updated proposal.', account: billView_(a) }; } }
    var c = billFindCharge_(a, r.chargeKey);
    if (!c || !(c.paymentId || r.paymentId)) return { ok: false, error: 'nopayment', detail: 'Square has no payment ID for this charge. Refund it in the Square Dashboard, then record it.' };
    var info = { business: a.business, period: r.period, paid: r.paid, amount: r.amount, effective: r.effective };
    if (!confirm) return { ok: true, preview: info };
    if (confirmText !== 'REFUND') return { ok: false, error: 'confirm' };
    r.status = 'sending'; r.approvedBy = who || ''; r.approvedAt = new Date().toISOString(); r.key = r.key || 'rbrf-' + sha256Hex_(a.id + '|' + r.id).slice(0, 32);
    billSave_(a); // saved before calling Square: a retry reuses the same key, so Square cannot refund twice
    var res = sq_('post', '/v2/refunds', { idempotency_key: r.key, payment_id: c.paymentId || r.paymentId, amount_money: { amount: r.amount, currency: 'USD' }, reason: 'Cancellation effective ' + r.effective + ': service days after that date' }, a.env);
    if (res.ok && res.refund) {
      r.status = 'done'; r.sqRefundId = res.refund.id; r.doneAt = new Date().toISOString();
      c.refunded = (typeof c.refunded === 'number' ? c.refunded : 0) + r.amount;
      billLedger_(a, c, 'Refunded ' + usdC_(r.amount));
      billLog_(a, 'Refund of ' + usdC_(r.amount) + ' on the ' + r.period + ' payment issued through Square (approved by ' + (who || 'an owner') + ').');
      billMailOwners_(a, 'Refund issued: ' + usdC_(r.amount), usdC_(r.amount) + ' was refunded to ' + a.business + "'s card for the days after " + longDate_(r.effective) + ' (approved by ' + (who || 'an owner') + ').');
    } else if (res.network) { r.error = 'No answer from Square. Press Approve again: the same refund request is resent and Square will not refund twice.'; }
    else { r.status = 'failed'; r.error = sqErr_(res); billLog_(a, 'Refund of ' + usdC_(r.amount) + ' failed: ' + r.error); }
    billSave_(a);
    return { ok: r.status === 'done', error: r.status === 'done' ? undefined : 'square', detail: r.status === 'done' ? 'Refunded ' + usdC_(r.amount) + '.' : r.error, account: billView_(a) };
  } finally { lock.releaseLock(); }
}
function billEnd_(id, confirmText) {
  if (confirmText !== 'END BILLING') return { ok: false, error: 'confirm' };
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  a.status = 'ended'; billLog_(a, 'Billing ended by an owner. No further automatic charges.');
  if (a.sq.subId && !a.sq.subCanceled) billSubCancel_(a, 'Billing ended by an owner.');
  billSave_(a); return { ok: true, account: billView_(a) };
}
function billFlag_(id, flag, value) {
  var allowed = { paused: 'Billing paused', suspended: 'Non-essential services suspended (owner approved)', noReminders: 'Reminders paused (payment arrangement)' };
  if (!allowed[flag]) return { ok: false, error: 'flag' };
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  a.flags[flag] = value; billLog_(a, allowed[flag] + ': ' + (value ? 'on' : 'off') + ' (by an owner).');
  if (flag === 'paused' && a.sq.subId && !a.sq.subCanceled) { var pr = sq_('post', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId) + (value ? '/pause' : '/resume'), value ? {} : { resume_change_timing: 'IMMEDIATE' }, a.env); billLog_(a, 'Square subscription ' + (value ? 'pause' : 'resume') + ': ' + (pr.ok ? 'done' : sqErr_(pr))); }
  billSave_(a); return { ok: true, account: billView_(a) };
}

/* ---------- daily job ---------- */
var BILL_STAGES = [[2, 'remind', true], [4, 'grace', true], [5, 'pastdue', false], [9, 'final', false], [14, 'suspend', false], [30, 'term', false]];
function billTick_(asOf, onlyId) {
  var today = asOf && ymd_(asOf) ? asOf : billToday_();
  var lock = LockService.getScriptLock(); if (!lock.tryLock(60000)) return { ok: false, error: 'busy' };
  var sum = { date: today, env: sqEnv_(), charged: 0, paid: 0, failed: 0, reminders: 0, flagged: 0, refunds: 0, errors: 0 };
  try {
    if (!onlyId) billReconcile_(sum);
    billAll_().forEach(function (a) {
      if (a.env !== sqEnv_() || (onlyId && a.id !== onlyId)) return;
      try {
        var changed = billTickOne_(a, today, sum);
        if (changed) billSave_(a);
      } catch (e) { sum.errors++; console.error(e); }
    });
    if (!onlyId) { try { var vf = billVerify_(); var bad = (vf.accounts || []).filter(function (x) { return !x.ok; }); sum.subProblems = bad.length;
      if (bad.length) MailApp.sendEmail({ to: OWNER_EMAIL, subject: 'Billing: check ' + bad.length + ' Square subscription' + (bad.length > 1 ? 's' : ''), name: 'Riverbend Billing', body: bad.map(function (x) { return x.business + ': ' + x.problems.join('; '); }).join('\n') + '\n\nOpen https://' + SITE + '/billing' }); } catch (ev) { console.error(ev); } }
    if (!onlyId) PropertiesService.getScriptProperties().setProperty('BILL_LAST_TICK', new Date().toISOString() + ' ' + JSON.stringify(sum));
  } finally { lock.releaseLock(); }
  return { ok: true, summary: sum };
}
function billTickOne_(a, today, sum) {
  var changed = false;
  if (a.status === 'awaiting_card' && a.env === 'production') { try { if (billFindSquareCard_(a).changed) changed = true; } catch (e) { console.error(e); } }
  // A. Check charges whose result we did not get (network) or that Square is still processing.
  (a.charges || []).forEach(function (c) {
    if (c.status === 'unknown') { billCharge_(a, c, { sameAttempt: true }); billAfterCharge_(a, c); changed = true; }
    else if (c.status === 'pending' && c.paymentId) {
      var r = sq_('get', '/v2/payments/' + encodeURIComponent(c.paymentId), null, a.env);
      var st = r.payment && r.payment.status;
      if (st === 'COMPLETED') { c.status = 'paid'; c.paidAt = new Date().toISOString(); billLedger_(a, c, 'Cleared'); billAfterCharge_(a, c); changed = true; }
      else if (st === 'FAILED' || st === 'CANCELED') { c.status = 'failed'; c.error = st; billLedger_(a, c); billAfterCharge_(a, c); changed = true; }
    }
  });
  // B (subscriptions). Square charges the 1st; we read its invoices, make sure the subscription exists,
  // and end it before a cancellation's final month (that month is charged prorated below).
  if (a.engine === 'sub' && a.launch && a.status !== 'ended') {
    if (!a.sq.subId) { if (billSubCreate_(a, today.slice(8) === '01' ? today : firstNext_(today)).ok) changed = true; }
    if (a.sq.subId && billSubSync_(a, today)) changed = true;
    if (a.cancel && a.cancel.mode === 'notice' && a.cancel.effective && !a.sq.subCanceled && period_(a.cancel.effective) <= period_(firstNext_(today))) { billSubCancel_(a, 'Cancellation notice: subscription ends before the final (prorated) month.'); changed = true; }
  }
  if (a.cancel && a.cancel.mode === 'notice' && billRefundCheck_(a)) changed = true;
  // B. Monthly charge on (or after) the 1st (our own charge; for subscriptions only the final prorated month).
  if ((a.status === 'active' || a.status === 'canceling') && a.launch && !a.flags.paused && !(a.engine === 'sub' && !(a.cancel && a.cancel.mode === 'notice' && a.cancel.effective && period_(a.cancel.effective) === period_(today)))) {
    var per = period_(today);
    var have = (a.charges || []).some(function (c) { return c.period === per && (c.kind === 'full' || c.kind === 'final' || c.kind === 'prorated'); });
    if (!have && a.launch < per + '-01') {
      var ch = null;
      if (a.cancel && a.cancel.mode === 'notice' && a.cancel.effective) {
        if (a.cancel.effective < per + '-01') { a.status = 'ended'; billLog_(a, 'Cancellation took effect ' + longDate_(a.cancel.effective) + '. Billing ended.'); changed = true; }
        else if (period_(a.cancel.effective) === per && a.engine === 'sub' && today === per + '-01' && !(a.sq.subCancelDate && a.sq.subCancelDate <= today)) { /* Square may still bill this month: wait a day, read its invoice, then decide (no double charge). */ }
        else if (period_(a.cancel.effective) === per) { var fm = finalMonth_(billRate_(a, per), a.cancel.effective); ch = { key: 'final-' + per, kind: 'final', period: per, due: per + '-01', amount: fm.amount, status: 'new', attempts: 0 }; }
      }
      if (!ch && a.status !== 'ended' && a.engine !== 'sub') ch = { key: 'full-' + per, kind: 'full', period: per, due: per + '-01', amount: billRate_(a, per), status: 'new', attempts: 0 };
      if (ch) {
        a.charges.push(ch); billSave_(a); // save first so a crash cannot lead to a second charge
        billCharge_(a, ch); billAfterCharge_(a, ch); sum.charged++; if (ch.status === 'paid') sum.paid++; if (ch.status === 'failed') sum.failed++;
        changed = true;
      }
    }
    if (a.status === 'canceling' && a.cancel && a.cancel.effective && today > a.cancel.effective && !(a.charges || []).some(function (c) { return c.status === 'failed'; })) {
      a.status = 'ended'; billLog_(a, 'Cancellation took effect ' + longDate_(a.cancel.effective) + '. Billing ended.'); changed = true;
    }
  }
  // C. Failed payments: retries on day 2 and 4 (the 3rd and 5th), reminders and flags.
  (a.charges || []).filter(function (c) { return c.status === 'failed' && c.kind !== 'setup'; }).forEach(function (c) {
    var days = dayDiff_(c.due, today);
    c.notices = c.notices || {};
    var due = BILL_STAGES.filter(function (s) { return days >= s[0] && !c.notices[s[1]]; });
    if (!due.length) return;
    var top = due[due.length - 1];
    due.forEach(function (s) { c.notices[s[1]] = 1; });
    changed = true;
    if (top[2] && a.sq.cardId && days <= 5 && !c.invoiceId) {
      billCharge_(a, c);
      if (c.status === 'paid') { billAfterCharge_(a, c); sum.paid++; return; }
    }
    if (a.flags.noReminders) return;
    if (top[1] === 'remind' || top[1] === 'grace') { billMailCustomer_(a, 'remind', c); sum.reminders++; }
    else if (top[1] === 'pastdue') { billMailCustomer_(a, 'pastdue', c); billMailOwner_(a, 'Account past due', usdC_(c.amount) + ' due ' + longDate_(c.due) + ' is now past due. No late fee is added.'); sum.reminders++; }
    else if (top[1] === 'final') { billMailCustomer_(a, 'final', c); sum.reminders++; }
    else if (top[1] === 'suspend') { a.flags.suspendEligible = true; sum.flagged++; billMailOwner_(a, 'Eligible for suspension: approval needed', 'Payment due ' + longDate_(c.due) + ' is ' + days + ' days past due. Non-essential services (maintenance, routine updates, non-emergency support) may be suspended, but only if an owner approves it in /billing. Do not take the website offline or touch the domain.'); }
    else if (top[1] === 'term') { a.flags.termReview = true; sum.flagged++; billMailOwner_(a, '30 days past due: review', 'Payment due ' + longDate_(c.due) + ' is 30 days past due. Under the agreement Riverbend may begin termination only after written notice and a chance to resolve the balance. Nothing happens automatically.'); }
  });
  return changed;
}
/* Refunds and disputes: re-read from Square so refunded or disputed payments stop counting. */
function billReconcile_(sum) {
  var props = PropertiesService.getScriptProperties();
  var since = props.getProperty('BILL_REFUND_SYNC_' + sqEnv_().toUpperCase()) || new Date(Date.now() - 40 * 864e5).toISOString();
  var all = billAll_(), byPay = {};
  all.forEach(function (a) { (a.charges || []).forEach(function (c) { if (c.paymentId) byPay[c.paymentId] = { a: a, c: c }; }); });
  var touched = {};
  var r = sq_('get', '/v2/refunds?begin_time=' + encodeURIComponent(since) + '&limit=100');
  (r.refunds || []).forEach(function (f) {
    var hit = byPay[f.payment_id];
    if (hit && (f.status === 'COMPLETED' || f.status === 'PENDING') && !hit.c.refunded) {
      hit.c.refunded = (f.amount_money || {}).amount || true; billLog_(hit.a, 'Refund of ' + usdC_((f.amount_money || {}).amount) + ' on ' + hit.c.kind + ' ' + (hit.c.period || '') + ' (no longer counts toward the 12 payments).');
      billLedger_(hit.a, hit.c, 'Refunded'); touched[hit.a.id] = hit.a; sum.refunds++;
    }
  });
  var dsp = sq_('get', '/v2/disputes');
  (dsp.disputes || []).forEach(function (x) {
    var pid = x.disputed_payment && x.disputed_payment.payment_id, hit = byPay[pid];
    if (hit && x.state !== 'WON' && !hit.c.disputed) { hit.c.disputed = true; billLog_(hit.a, 'Payment disputed (chargeback). It does not count toward the 12 payments.'); billMailOwner_(hit.a, 'Payment disputed', 'A ' + usdC_(hit.c.amount) + ' payment was disputed by the cardholder. Check Square > Disputes.'); touched[hit.a.id] = hit.a; }
    if (hit && x.state === 'WON' && hit.c.disputed) { hit.c.disputed = false; touched[hit.a.id] = hit.a; }
  });
  Object.keys(touched).forEach(function (k) { billSave_(touched[k]); });
  if (r.ok) props.setProperty('BILL_REFUND_SYNC_' + sqEnv_().toUpperCase(), new Date(Date.now() - 864e5).toISOString());
}
/* Square webhooks are only a nudge: we never trust the message itself, we re-read the
   payment from Square. (Apps Script cannot read the signature header.) The daily job
   catches anything a missed webhook would have told us. */
function billWebhook_(data) {
  try {
    var o = (data.data && data.data.object) || {};
    var inv = o.invoice || {}, subId = inv.subscription_id || (o.subscription && o.subscription.id) || '';
    if (subId) {
      billAll_().filter(function (x) { return x.sq && x.sq.subId === subId; }).forEach(function (x) { if (billSubSync_(x, billToday_())) billSave_(x); });
      return { ok: true };
    }
    var pid = (o.payment && o.payment.id) || (o.refund && o.refund.payment_id) || '';
    if (!/^[A-Za-z0-9]{10,64}$/.test(pid)) return { ok: true };
    var all = billAll_();
    for (var i = 0; i < all.length; i++) {
      var a = all[i], c = (a.charges || []).filter(function (x) { return x.paymentId === pid; })[0];
      if (!c) continue;
      var r = sq_('get', '/v2/payments/' + pid, null, a.env), p = r.payment || {};
      var changed = false;
      if (p.status === 'COMPLETED' && c.status === 'pending') { c.status = 'paid'; c.paidAt = new Date().toISOString(); billAfterCharge_(a, c); changed = true; }
      if ((p.status === 'FAILED' || p.status === 'CANCELED') && c.status !== 'failed') { c.status = 'failed'; c.error = p.status; billAfterCharge_(a, c); changed = true; }
      if (p.refunded_money && p.refunded_money.amount > 0 && !c.refunded) { c.refunded = p.refunded_money.amount; billLog_(a, 'Refund recorded from Square.'); changed = true; }
      if (changed) billSave_(a);
    }
  } catch (e) { console.error(e); }
  return { ok: true };
}

/* ---------- sandbox self-test (test mode only, uses Square's test cards) ---------- */
function billSelfTest_() {
  if (sqEnv_() !== 'sandbox') return { ok: false, error: 'live' };
  if (!sqProp_('TOKEN', 'sandbox')) return { ok: false, error: 'notoken' };
  var out = [], ok = function (name, pass, info) { out.push({ test: name, pass: !!pass, info: info || '' }); };
  var mk = function (plan) {
    var r = billCreateFromAgreement_({ 'Plan Key': plan, 'Business': 'Sandbox Test ' + plan, 'Owner': 'Test Owner', 'Email': OWNER_EMAIL, 'Phone': '(608) 306-0135', 'Signed': 'self-test', 'Plan': plan });
    r.account.flags.selftest = true; billSave_(r.account);
    return r;
  };
  // 1. Pay upfront: card + setup fee
  var u = mk('starter-once');
  var r1 = payCard_(u.account, { consent: true, source: 'cnon:card-nonce-ok' });
  var A = billGet_(u.account.id);
  ok('Upfront: card saved through Square', !!A.sq.cardId, A.sq.brand + ' ' + A.sq.last4);
  ok('Upfront: $499.00 setup fee charged at signing', A.setupPaid && billFindCharge_(A, 'setup').status === 'paid', r1.ok ? '' : r1.detail);
  // 2. $0 down: card, nothing charged
  var z = mk('custom-zero');
  payCard_(z.account, { consent: true, source: 'cnon:card-nonce-ok' });
  var Z = billGet_(z.account.id);
  ok('$0 down: card saved, nothing charged at signing', !!Z.sq.cardId && Z.charges.length === 0 && Z.status === 'building');
  // 3. Launch: prorated charge, duplicate click
  var l1 = billLaunch_(Z.id, billToday_(), true), l2 = billLaunch_(Z.id, billToday_(), true);
  Z = billGet_(Z.id);
  var pr = prorate_(Z.monthly, billToday_());
  ok('Launch: one charge of ' + usdC_(pr.amount) + ' for ' + billToday_(), Z.charges.length === 1 && Z.charges[0].amount === pr.amount && Z.charges[0].status === 'paid', l1.charged && l1.charged.status);
  ok('Launch: second click charged nothing', l2.already === true && Z.charges.length === 1);
  // 4. Square subscription created at launch: starts on the next 1st, right price, card on file
  var sub = Z.sq.subId ? sq_('get', '/v2/subscriptions/' + encodeURIComponent(Z.sq.subId)).subscription : null;
  ok('Square subscription created at launch, billed on the 1st from ' + firstNext_(billToday_()), sub && sub.start_date === firstNext_(billToday_()) && sub.card_id === Z.sq.cardId, sub ? sub.status + ' ' + sub.start_date : 'missing');
  var plans = billPlans_('sandbox'), vr = sub ? sq_('get', '/v2/catalog/object/' + encodeURIComponent(sub.plan_variation_id)).object : null;
  var ph = vr && vr.subscription_plan_variation_data && vr.subscription_plan_variation_data.phases[0];
  ok('Subscription plan: $179.00 monthly, billing day 1, no Square proration', ph && ph.cadence === 'MONTHLY' && ((ph.pricing && ph.pricing.price_money) || ph.recurring_price_money || {}).amount === 17900 && vr.subscription_plan_variation_data.monthly_billing_anchor_date === 1, JSON.stringify(ph || {}).slice(0, 160));
  // 5. A subscription that starts today (launch on the 1st): Square charges the full month right away
  var f = mk('premium-zero');
  payCard_(f.account, { consent: true, source: 'cnon:card-nonce-ok' });
  var F = billGet_(f.account.id);
  F.launch = billToday_(); F.status = 'active'; billSubCreate_(F, billToday_()); billSave_(F);
  var paidNow = false;
  for (var w = 0; w < 6 && !paidNow; w++) { Utilities.sleep(4000); billSubSync_(F, billToday_()); paidNow = (F.charges || []).some(function (c) { return c.invoiceId && c.status === 'paid'; }); }
  billSave_(F);
  ok('Square subscription charged the full $349.00 on its start date and it counts as payment 1 of 12', paidNow && billCounts_(F).full === 1, JSON.stringify((F.charges || []).map(function (c) { return [c.amount, c.status]; })));
  // 6. Declined card is recorded as failed (our own charges: setup fee and prorated launch payment)
  var dcl = { key: 'test-decline', kind: 'full', period: 'test', due: billToday_(), amount: 100, status: 'new', attempts: 0 };
  billCharge_(Z, dcl, { source: 'cnon:card-nonce-declined' });
  ok('Declined card is recorded as failed', dcl.status === 'failed', dcl.error);
  // 7. Refund of a subscription payment stops it from counting
  var pc = (F.charges || []).filter(function (c) { return c.invoiceId && c.paymentId; })[0];
  if (pc) {
    var rf = sq_('post', '/v2/refunds', { idempotency_key: 'rb-test-refund-' + F.id, payment_id: pc.paymentId, amount_money: { amount: pc.amount, currency: 'USD' }, reason: 'Sandbox self-test' });
    ok('Refund of the subscription payment sent to Square sandbox', rf.ok, rf.ok ? '' : sqErr_(rf));
    var gone = false;
    for (var w2 = 0; w2 < 5 && !gone; w2++) { Utilities.sleep(3000); billSubSync_(F, billToday_()); billSave_(F); billReconcile_({ refunds: 0 }); F = billGet_(F.id); gone = billCounts_(F).full === 0; }
    ok('Refunded subscription payment no longer counts toward 12', gone);
  } else ok('Refund of the subscription payment sent to Square sandbox', false, 'no payment id on the invoice');
  // 8. Ending billing cancels the Square subscription
  F.status = 'ended'; billSubCancel_(F, 'Self-test.'); billSave_(F);
  ok('Ending billing cancels the Square subscription', F.sq.subCanceled);
  if (Z.sq.subId && !Z.sq.subCanceled) billSubCancel_(Z, 'Self-test.');
  Z.status = 'ended'; billSave_(Z);
  // clean up: end the test accounts
  [A.id, Z.id, f.account.id].forEach(function (id) { var x = billGet_(id); x.status = 'ended'; x.flags.selftest = true; billLog_(x, 'Sandbox self-test account (ended).'); billSave_(x); });
  return { ok: true, results: out };
}

/* ---------- Square item library (for in-person sales in the Square app) ----------
   billing_catalog: preview (apply:false) or apply the item library changes on the LIVE
   Square account: add the 9 current plan items, hide the old plans from every location
   (past sales keep their history), and match add-on prices to the website. */
var CAT_NEW = [
  ['Starter Website ($0 Down) - Monthly', 10900, 'Starter, $0 down: monthly payment ($109). Normally billed automatically on the 1st; use only for a same-day or manual monthly payment.'],
  ['Starter Website (Pay Upfront) - Setup Fee', 49900, 'Starter, pay upfront: one-time website setup fee ($499). Then $50/mo.'],
  ['Starter Website (Pay Upfront) - Monthly', 5000, 'Starter, pay upfront: monthly service ($50). Normally billed automatically on the 1st.'],
  ['Custom Website ($0 Down) - Monthly', 17900, 'Custom, $0 down: monthly payment ($179). Normally billed automatically on the 1st.'],
  ['Custom Website (Pay Upfront) - Setup Fee', 99900, 'Custom, pay upfront: one-time website setup fee ($999). Then $75/mo.'],
  ['Custom Website (Pay Upfront) - Monthly', 7500, 'Custom, pay upfront: monthly service ($75). Normally billed automatically on the 1st.'],
  ['Premium Website ($0 Down) - Monthly', 34900, 'Premium, $0 down: monthly payment ($349). Normally billed automatically on the 1st.'],
  ['Premium Website (Pay Upfront) - Setup Fee', 249900, 'Premium, pay upfront: one-time website setup fee ($2,499). Then $100/mo.'],
  ['Premium Website (Pay Upfront) - Monthly', 10000, 'Premium, pay upfront: monthly service ($100). Normally billed automatically on the 1st.']
];
var CAT_OLD = /^(Essentials Plan|Essentials Website Setup|Growth Plan|Partner Plan)\b/i;
/* Agreement 3.0 items (used once the owner switches new signups to the new pricing, PRICING_V3 = live).
   Different names from the 2.1 items, so the old ones are hidden (never deleted) and past sales keep their history. */
function catNewV3_(book) {
  book = book || 'v3';
  var B = BILL_BOOKS[book], out = [], sfx = function (c) { return book === 'v3' ? '' : ' ' + usdC_(c).replace('.00', ''); };
  ['starter', 'custom', 'premium'].forEach(function (t) {
    var T = B.tiers[t], d = function (c) { return usdC_(c).replace('.00', ''); };
    out.push([T.n + ' Website - $0 Down Monthly' + sfx(T.zero), T.zero, T.n + ', $0 down: monthly payment (' + d(T.zero) + '), 12-month minimum. Normally billed automatically on the 1st; use only for a same-day or manual monthly payment.']);
    if (T.after) out.push([T.n + ' Website - $0 Down Care Rate Monthly', T.after, T.n + ', $0 down after the 12-month minimum: monthly care rate (' + d(T.after) + '). Normally billed automatically on the 1st.']);
    out.push([T.n + ' Website - Pay Upfront & Save Development Fee' + sfx(T.once), T.once, T.n + ', pay upfront & save: one-time development fee (' + d(T.once) + '). Then ' + d(T.care) + '/mo, 6-month minimum.']);
    out.push([T.n + ' Website - Pay Upfront & Save Monthly' + sfx(T.care), T.care, T.n + ', pay upfront & save: monthly service (' + d(T.care) + '). Normally billed automatically on the 1st.']);
  });
  return out;
}
function catNew_() { var b = billActiveBook_(); return billNewBook_(b) ? catNewV3_(b) : CAT_NEW; }
/* 3.1 items carry their price in the name, so the 3.0 items (same wording, no price) are hidden, never deleted. */
var CAT_OLD_V3 = /^(Essentials Plan|Essentials Website Setup|Growth Plan|Partner Plan\b|(Starter|Custom|Premium) Website \((\$0 Down|Pay Upfront)\) - |(Starter|Custom|Premium) Website - (\$0 Down Monthly|\$0 Down Care Rate Monthly|Pay Upfront & Save Development Fee|Pay Upfront & Save Monthly)$)/i;
function catOld_() { if (billActiveBook_() === 'v4') return CAT_OLD_V3; return billActiveBook_() === 'v3' ? /^(Essentials Plan|Essentials Website Setup|Growth Plan|Partner Plan\b|(Starter|Custom|Premium) Website \((\$0 Down|Pay Upfront)\) - )/i : CAT_OLD; }
var CAT_PRICE = [[/^Marketing: QR Menu and Table Tents/i, 7500], [/^Marketing: Email or Text Club/i, 4900], [/^Marketing: Google Business Profile/i, 9900], [/^Marketing: Online Ordering or Reservations Setup/i, 15000]];
function billCatalog_(apply) {
  var env = 'production';
  if (!sqProp_('TOKEN', env)) return { ok: false, error: 'notoken', detail: 'Save the live access token under Live keys first. Saving it does not turn on live payments.' };
  var items = [], cursor = '', guard = 0;
  do {
    var r = sq_('get', '/v2/catalog/list?types=ITEM' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''), null, env);
    if (!r.ok) return { ok: false, error: 'square', detail: sqErr_(r) };
    items = items.concat(r.objects || []); cursor = r.cursor || '';
  } while (cursor && ++guard < 20);
  var names = {}; items.forEach(function (o) { names[(o.item_data && o.item_data.name || '').toLowerCase()] = o; });
  var plan = { add: [], hide: [], price: [] }, upserts = [];
  var CATN = catNew_(), CATO = catOld_();
  CATN.forEach(function (n, i) {
    var have = names[n[0].toLowerCase()];
    if (have && !have.item_data.is_archived && have.present_at_all_locations !== false) return;
    plan.add.push(n[0] + ' ' + usdC_(n[1]));
    if (have) { have.item_data.is_archived = false; have.present_at_all_locations = true; upserts.push(have); return; }
    upserts.push({ type: 'ITEM', id: '#rbnew' + i, present_at_all_locations: true, item_data: { name: n[0], description: n[2], variations: [
      { type: 'ITEM_VARIATION', id: '#rbnewv' + i, present_at_all_locations: true, item_variation_data: { name: 'Regular', pricing_type: 'FIXED_PRICING', price_money: { amount: n[1], currency: 'USD' } } }] } });
  });
  items.forEach(function (o) {
    var d = o.item_data || {}, nm = d.name || '';
    if (CATO.test(nm) && !(d.is_archived) && o.present_at_all_locations !== false) {
      plan.hide.push(nm);
      d.is_archived = true; o.present_at_all_locations = false; o.present_at_location_ids = [];
      (d.variations || []).forEach(function (v) { v.present_at_all_locations = false; v.present_at_location_ids = []; });
      upserts.push(o);
    }
    CAT_PRICE.forEach(function (cp) {
      if (!cp[0].test(nm)) return;
      var changed = false;
      (d.variations || []).forEach(function (v) {
        var vd = v.item_variation_data || {};
        if (vd.price_money && vd.price_money.amount !== cp[1]) { plan.price.push(nm + ': ' + usdC_(vd.price_money.amount) + ' to ' + usdC_(cp[1])); vd.price_money = { amount: cp[1], currency: 'USD' }; changed = true; }
      });
      if (changed && upserts.indexOf(o) < 0) upserts.push(o);
    });
  });
  if (!apply) return { ok: true, plan: plan };
  if (!upserts.length) return { ok: true, plan: plan, done: true };
  upserts.forEach(function (o) { delete o.updated_at; delete o.created_at; (o.item_data && o.item_data.variations || []).forEach(function (v) { delete v.updated_at; delete v.created_at; delete v.item_data; }); });
  var res = sq_('post', '/v2/catalog/batch-upsert', { idempotency_key: Utilities.getUuid(), batches: [{ objects: upserts }] }, env);
  if (!res.ok && /is_archived/i.test(sqErr_(res))) { // older API: hide from all locations without the archive flag
    upserts.forEach(function (o) { if (o.item_data) delete o.item_data.is_archived; });
    res = sq_('post', '/v2/catalog/batch-upsert', { idempotency_key: Utilities.getUuid(), batches: [{ objects: upserts }] }, env);
  }
  if (!res.ok) return { ok: false, error: 'square', detail: sqErr_(res), plan: plan };
  return { ok: true, plan: plan, done: true };
}
/* A setup fee taken in person (Square app, cash, check). The client's /pay page then only
   saves their card for the monthly billing and does not charge the setup fee again. */
function billSetupInPerson_(id, note) {
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  if (a.pay !== 'once') return { ok: false, error: 'nosetup' };
  if (a.setupPaid) return { ok: true, account: billView_(a), detail: 'Already paid.' };
  var ch = billFindCharge_(a, 'setup');
  if (!ch) { ch = { key: 'setup', kind: 'setup', due: billToday_(), amount: a.setup, status: 'new', attempts: 0 }; a.charges.push(ch); }
  ch.status = 'paid'; ch.manual = true; ch.paidAt = new Date().toISOString(); ch.error = '';
  a.setupPaid = true;
  billLedger_(a, ch, 'Setup fee taken in person: ' + note.slice(0, 200));
  billLog_(a, 'Setup fee ' + usdC_(a.setup) + ' recorded as paid in person (' + note.slice(0, 200) + '). The payment link now only saves the card.');
  if (a.status === 'awaiting_card' && a.sq.cardId) a.status = 'building';
  billSave_(a);
  return { ok: true, account: billView_(a) };
}

/* ---------- Cards saved in the Square app (in-person sales) ----------
   If the salesman charges the setup fee in the Square app and taps "Save card on file"
   to a customer with the same email (or phone) as the signed agreement, we find that
   card and use it for the monthly billing, and mark the setup fee paid. Runs daily and
   from the "Find card in Square" button. Live mode only (the Square app is live). */
function billDigits_(p) { return String(p || '').replace(/\D/g, '').slice(-10); }
function billFindSquareCard_(a) {
  if (a.env !== 'production' || a.status === 'ended') return { ok: false, error: 'notlive', detail: 'Only for live accounts (the Square app uses your live Square account).' };
  var found = null, cust = null;
  var tryQuery = function (filter) {
    var r = sq_('post', '/v2/customers/search', { limit: 20, query: { filter: filter } }, a.env);
    return (r.customers || []);
  };
  var list = [];
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) list = tryQuery({ email_address: { exact: a.email } });
  if (!list.length && billDigits_(a.phone).length === 10) list = tryQuery({ phone_number: { exact: '+1' + billDigits_(a.phone) } });
  if (a.sq.customerId && !list.some(function (c) { return c.id === a.sq.customerId; })) list.push({ id: a.sq.customerId });
  list.forEach(function (c) {
    var r = sq_('get', '/v2/cards?customer_id=' + encodeURIComponent(c.id) + '&sort_order=DESC', null, a.env);
    (r.cards || []).filter(function (k) { return k.enabled !== false; }).forEach(function (k) {
      if (!found || (k.created_at || '') > (found.created_at || '')) { found = k; cust = c.id; }
    });
  });
  var changed = false;
  if (found && found.id !== a.sq.cardId) {
    a.sq.customerId = cust; a.sq.cardId = found.id; a.sq.brand = String(found.card_brand || '').replace(/_/g, ' '); a.sq.last4 = found.last_4 || ''; a.sq.exp = (found.exp_month || '') + '/' + (found.exp_year || '');
    a.sq.source = 'square-app';
    billLog_(a, 'Card saved in the Square app found: ' + a.sq.brand + ' ending ' + a.sq.last4 + '. It will be used for monthly billing.');
    changed = true;
  }
  // Setup fee rung up in the Square app: a completed payment of the setup amount from this customer.
  if (a.pay === 'once' && !a.setupPaid && a.sq.customerId) {
    var since = new Date(new Date(a.created).getTime() - 2 * 864e5).toISOString();
    var pr = sq_('get', '/v2/payments?begin_time=' + encodeURIComponent(since) + '&limit=100', null, a.env);
    var hit = (pr.payments || []).filter(function (p) { return p.status === 'COMPLETED' && p.customer_id === a.sq.customerId && p.amount_money && p.amount_money.amount >= a.setup && !(p.refunded_money && p.refunded_money.amount); })[0];
    if (hit) {
      var ch = billFindCharge_(a, 'setup');
      if (!ch) { ch = { key: 'setup', kind: 'setup', due: String(hit.created_at || '').slice(0, 10) || billToday_(), amount: a.setup, status: 'new', attempts: 0 }; a.charges.push(ch); }
      ch.status = 'paid'; ch.paymentId = hit.id; ch.paidAt = hit.created_at || new Date().toISOString(); ch.error = ''; ch.inPerson = true;
      a.setupPaid = true; billLedger_(a, ch, 'Setup fee paid in the Square app'); billLog_(a, 'Setup fee ' + usdC_(a.setup) + ' paid in the Square app.');
      changed = true;
    }
  }
  if (a.status === 'awaiting_card' && a.sq.cardId && (a.pay === 'zero' || a.setupPaid)) {
    a.status = 'building'; changed = true;
    billMailOwner_(a, 'Payment set up in the Square app: ' + a.business, (a.pay === 'once' ? 'Setup fee paid. ' : '') + 'Card on file: ' + a.sq.brand + ' ending ' + a.sq.last4 + '. Development can start. Click "Website Live - Activate Billing" in riverbendwebco.com/billing when the site launches.');
  }
  return { ok: true, changed: changed, found: !!found, setupPaid: !!a.setupPaid };
}
function billFindCardAction_(id) {
  var a = billGet_(id); if (!a) return { ok: false, error: 'notfound' };
  var r = billFindSquareCard_(a);
  if (!r.ok) return r;
  if (r.changed) billSave_(a);
  return { ok: true, found: r.found, setupPaid: r.setupPaid, account: billView_(a), detail: r.found ? 'Found the card saved in the Square app.' : 'No saved card found yet. In the Square app, add the customer with the same email or phone as the agreement and tap Save Card.' };
}

/* ---------- Charge in the Square app (Point of Sale API, phones and tablets) ----------
   The /pay page opens the Square app with the amount, a note and the client's Square
   customer already filled in. After the tap and "Save card", Square returns to
   /pay/done/, which calls pay_pos_done: we find the payment and the saved card for this
   customer (billFindSquareCard_). Live Square account only (no sandbox for this API). */
var POS_CALLBACK = 'https://' + SITE + '/pay/done/';
function billEnsureCustomer_(a) {
  if (a.sq.customerId) return a.sq.customerId;
  var found = [];
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email)) found = sq_('post', '/v2/customers/search', { limit: 5, query: { filter: { email_address: { exact: a.email } } } }, a.env).customers || [];
  if (found.length) { a.sq.customerId = found[0].id; return a.sq.customerId; }
  var c = sq_('post', '/v2/customers', { idempotency_key: ('rb-cust-' + a.id).slice(0, 45), company_name: a.business.slice(0, 100), given_name: a.owner.slice(0, 100),
    email_address: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email) ? a.email : undefined, phone_number: billDigits_(a.phone).length === 10 ? '+1' + billDigits_(a.phone) : undefined, reference_id: a.id }, a.env);
  if (c.ok && c.customer) a.sq.customerId = c.customer.id;
  return a.sq.customerId || '';
}
function payPos_(a) {
  if (a.env !== 'production') return { ok: false, error: 'test', detail: 'The Square app only works in live mode.' };
  if (a.status === 'ended') return { ok: false, error: 'ended' };
  var v = billView_(a), due = (a.pay === 'once' && !a.setupPaid ? a.setup : 0) + v.pastDue;
  if (!due) return { ok: false, error: 'nothingdue', detail: 'Nothing is due today, so there is nothing to charge in the Square app. Use the card form on this page to save the card.' };
  var cust = billEnsureCustomer_(a);
  if (!cust) return { ok: false, error: 'square', detail: 'Could not create the Square customer.' };
  a.posStarted = new Date().toISOString(); billLog_(a, 'Opened the Square app to charge ' + usdC_(due) + '.'); billSave_(a);
  var T = billT_(a);
  return { ok: true, pos: { clientId: SQ_APP_IDS.production, customerId: cust, amount: due, locationId: sqLocation_('production'), callback: POS_CALLBACK,
    note: (a.flags.postest ? 'TEST $1 ' : '') + T.n + ' Website (' + billOptName_(a) + ') - ' + (a.pay === 'once' && !a.setupPaid ? (billNewBook_(a.book) ? 'Development Fee' : 'Setup Fee') : 'Past-due balance') + ' - ' + a.business } };
}
function payPosDone_(a) {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    a = billGet_(a.id);
    var r = billFindSquareCard_(a);
    // a past-due balance paid in the app: mark the oldest failed charges paid up to the amount found
    if (r.changed) billSave_(a);
    return { ok: true, setupPaid: !!a.setupPaid, card: a.sq.cardId ? (a.sq.brand || 'Card') + ' ending ' + (a.sq.last4 || '') : '', info: payInfo_(a) };
  } finally { lock.releaseLock(); }
}
/* $1 live test of the Square app checkout. The account is live but flagged as a test:
   it has a $1.00 "setup fee", is never launched and never billed monthly. */
function billPosTest_() {
  if (!sqProp_('TOKEN', 'production')) return { ok: false, error: 'notoken', detail: 'Save the live access token first.' };
  var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
  var a = {
    id: 'rb' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), created: new Date().toISOString(), env: 'production',
    business: 'TEST Square App $1', owner: 'Kruz Kitelinger', email: OWNER_EMAIL, phone: '(608) 306-0135',
    tier: 'starter', pay: 'once', monthly: 5000, setup: 100, agreement: { signed: 'test', plan: 'Square app $1 test' },
    payHash: sha256Hex_('pay:' + key), payKey: billPayUrl_(key), status: 'awaiting_card', setupPaid: false,
    sq: {}, launch: '', charges: [], cancel: null, flags: { postest: true, paused: true }, log: []
  };
  billLog_(a, '$1 live test of the Square app checkout. Never launched or billed monthly. Refund the $1 in Square afterward.');
  billSave_(a);
  return { ok: true, url: billPayUrl_(key), id: a.id };
}

/* ---------- Square subscriptions (monthly charges on the 1st) ----------
   One Square subscription plan, "Riverbend Website Service", with a variation per package and
   payment option: MONTHLY, STATIC price, billed on the 1st, no Square proration (we charge the
   exact prorated launch amount ourselves and start the subscription on the next 1st). */
var SUB_KEYS = ['starter-zero', 'starter-once', 'custom-zero', 'custom-once', 'premium-zero', 'premium-once',
  'v3:starter-zero', 'v3:starter-once', 'v3:custom-zero', 'v3:custom-once', 'v3:premium-zero', 'v3:premium-once',
  'v4:starter-zero', 'v4:starter-once', 'v4:custom-zero', 'v4:custom-once', 'v4:premium-zero', 'v4:premium-once'];
function subKeyInfo_(key) { var m = String(key).match(/^(?:(v3|v4):)?(starter|custom|premium)-(zero|once)$/), book = (m && m[1]) || 'v2', B = BILL_BOOKS[book], T = B.tiers[m[2]];
  var after = m[3] === 'zero' && T.after ? T.after : 0;
  return { book: book, tier: m[2], pay: m[3], T: T, amount: m[3] === 'zero' ? T.zero : T.care, after: after, periods: after ? B.commit.zero : 0 }; }
/* Square phases: one MONTHLY STATIC phase, or (v3 $0 down) 12 periods at the monthly rate then the care rate. */
function subPhases_(k) {
  var ph = [{ cadence: 'MONTHLY', ordinal: 0, pricing: { type: 'STATIC', price_money: { amount: k.amount, currency: 'USD' } } }];
  if (k.after) { ph[0].periods = k.periods; ph.push({ cadence: 'MONTHLY', ordinal: 1, pricing: { type: 'STATIC', price_money: { amount: k.after, currency: 'USD' } } }); }
  return ph;
}
function subKey_(a) { return (billNewBook_(a.book) ? a.book + ':' : '') + a.tier + '-' + a.pay; }
function billPlans_(env) {
  var P = PropertiesService.getScriptProperties(), k = 'SQUARE_PLANS_' + env.toUpperCase();
  var have = {}; try { have = JSON.parse(P.getProperty(k) || '{}'); } catch (e) { have = {}; }
  if (SUB_KEYS.every(function (x) { return have[x]; })) return have;
  var plan = have._plan;
  if (!plan) {
    var r = sq_('post', '/v2/catalog/object', { idempotency_key: Utilities.getUuid(), object: { type: 'SUBSCRIPTION_PLAN', id: '#rbplan', subscription_plan_data: { name: 'Riverbend Website Service' } } }, env);
    if (!r.ok || !r.catalog_object) return { _error: sqErr_(r) };
    plan = have._plan = r.catalog_object.id; P.setProperty(k, JSON.stringify(have));
  }
  var objs = [];
  SUB_KEYS.forEach(function (key, i) {
    if (have[key]) return;
    var k = subKeyInfo_(key), T = k.T, amt = k.amount;
    objs.push({ type: 'SUBSCRIPTION_PLAN_VARIATION', id: '#rbvar' + i, subscription_plan_variation_data: {
      name: billNewBook_(k.book) ? T.n + ' Website - ' + (k.pay === 'zero' ? '$0 Down' : 'Pay Upfront & Save') + ' Monthly ' + usdC_(amt).replace('.00', '') : T.n + ' Website (' + (k.pay === 'zero' ? '$0 Down' : 'Pay Upfront') + ') - Monthly', subscription_plan_id: plan, monthly_billing_anchor_date: 1, can_prorate: false,
      phases: subPhases_(k) } });
  });
  var b = sq_('post', '/v2/catalog/batch-upsert', { idempotency_key: Utilities.getUuid(), batches: [{ objects: objs }] }, env);
  if (!b.ok) return { _error: sqErr_(b) };
  (b.id_mappings || []).forEach(function (m) { var i = +String(m.client_object_id).replace('#rbvar', ''); var key = SUB_KEYS.filter(function (x, j) { return j === i; })[0]; if (key) have[key] = m.object_id; });
  P.setProperty(k, JSON.stringify(have));
  return have;
}
function billSubCreate_(a, start) {
  if (a.sq.subId) return { ok: true };
  if (!a.sq.cardId || !a.sq.customerId) return { ok: false, detail: 'no saved card' };
  var plans = billPlans_(a.env);
  var varId = plans[subKey_(a)];
  if (!varId) { billLog_(a, 'Square subscription plan missing: ' + (plans._error || '')); return { ok: false, detail: plans._error || 'plan missing' }; }
  a.sq.subTries = (a.sq.subTries || 0) + 1;
  var r = sq_('post', '/v2/subscriptions', { idempotency_key: ('rb-sub-' + a.id + '-' + a.sq.subTries).slice(0, 45), location_id: sqLocation_(a.env), plan_variation_id: varId,
    customer_id: a.sq.customerId, card_id: a.sq.cardId, start_date: start, timezone: BILL_TZ, source: { name: 'Riverbend Billing' } }, a.env);
  if (!r.ok || !r.subscription) {
    if (r.network) a.sq.subTries--; // same key next time: Square returns the first result
    billLog_(a, 'Square subscription not created: ' + sqErr_(r));
    billMailOwner_(a, 'Subscription not created: ' + a.business, 'Square did not create the monthly subscription (' + sqErr_(r) + '). The daily check retries automatically.');
    return { ok: false, detail: sqErr_(r) };
  }
  var sub = r.subscription;
  a.sq.subId = sub.id; a.sq.subStatus = sub.status; a.sq.subStart = sub.start_date || start;
  billLog_(a, 'Square subscription created: ' + usdC_(a.monthly) + ' on the 1st, first charge ' + longDate_(a.sq.subStart) + ' (' + sub.status + ').');
  if (sub.start_date && sub.start_date !== start) billMailOwner_(a, 'Check subscription start date', 'Asked Square to start the subscription on ' + start + ' but Square stored ' + sub.start_date + '. Check it in Square > Subscriptions.');
  return { ok: true };
}
function billSubCancel_(a, why) {
  var r = sq_('post', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId) + '/cancel', {}, a.env);
  if (r.ok || /already/i.test(sqErr_(r))) { a.sq.subCanceled = true; a.sq.subCancelDate = (r.subscription && r.subscription.canceled_date) || ''; }
  billLog_(a, 'Square subscription cancel: ' + (r.ok ? 'done' + (a.sq.subCancelDate ? ', last billed period ends ' + longDate_(a.sq.subCancelDate) : '') : sqErr_(r)) + '. ' + (why || ''));
  return r.ok;
}
function billSubSetCard_(a) {
  var g = sq_('get', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId), null, a.env);
  var r = sq_('put', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId), { subscription: { card_id: a.sq.cardId, version: g.subscription && g.subscription.version } }, a.env);
  billLog_(a, 'Square subscription card updated: ' + (r.ok ? a.sq.brand + ' ending ' + a.sq.last4 : sqErr_(r)) + '. Open invoices are paid from Square\'s invoice link.');
}
/* Read the subscription's invoices from Square and mirror them as charges (paid, failed, refunded). */
function billSubSync_(a, today) {
  var changed = false, loc = sqLocation_(a.env);
  var g = sq_('get', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId), null, a.env);
  if (g.subscription) { if (a.sq.subStatus !== g.subscription.status) { a.sq.subStatus = g.subscription.status; changed = true; } }
  var r = sq_('post', '/v2/invoices/search', { limit: 100, query: { filter: { location_ids: [loc], customer_ids: [a.sq.customerId] }, sort: { field: 'INVOICE_SORT_DATE', order: 'DESC' } } }, a.env);
  (r.invoices || []).filter(function (v) { return v.subscription_id === a.sq.subId; }).forEach(function (v) {
    var pr = (v.payment_requests || [])[0] || {}, due = pr.due_date || String(v.created_at || today).slice(0, 10);
    var amt = (pr.computed_amount_money || {}).amount || billRate_(a, period_(due)), done = (pr.total_completed_amount_money || {}).amount || 0;
    var st = v.status === 'PAID' || v.status === 'REFUNDED' || v.status === 'PARTIALLY_REFUNDED' || (done && done >= amt) ? 'paid'
      : v.status === 'CANCELED' ? 'canceled' : (v.status === 'FAILED' || (v.status === 'UNPAID' && due <= today)) ? 'failed' : 'pending';
    var key = 'inv-' + v.id, c = billFindCharge_(a, key);
    if (!c) { c = { key: key, kind: 'full', period: due.slice(0, 7), due: due, amount: amt, status: 'new', attempts: 1, invoiceId: v.id }; a.charges.push(c); changed = true; }
    c.invoiceUrl = v.public_url || c.invoiceUrl || '';
    var refunded = v.status === 'REFUNDED' || v.status === 'PARTIALLY_REFUNDED';
    if (refunded && !c.refunded) { c.refunded = true; billLog_(a, 'Refund on the ' + c.period + ' payment (no longer counts toward the 12).'); changed = true; }
    if (c.status !== st) {
      var was = c.status; c.status = st; changed = true;
      if (st === 'paid') {
        c.paidAt = new Date().toISOString(); c.error = '';
        if (!c.paymentId && v.order_id) { var o = sq_('get', '/v2/orders/' + encodeURIComponent(v.order_id), null, a.env); var tn = ((o.order || {}).tenders || [])[0]; if (tn) c.paymentId = tn.payment_id || tn.id; }
        billLedger_(a, c, 'Square subscription invoice paid'); billLog_(a, 'Monthly payment ' + usdC_(c.amount) + ' (' + c.period + ') paid through the Square subscription.');
        billAfterCharge_(a, c);
        if (a.after && !a.flags.careNotice && billCounts_(a).full >= billCommit_(a)) { a.flags.careNotice = new Date().toISOString(); billMailCustomer_(a, 'care', c); billLog_(a, 'Minimum complete: care rate ' + usdC_(a.after) + ' from the next monthly payment. Client emailed.'); }
      } else if (st === 'failed') {
        c.error = 'Square could not charge the card; Square emailed the client an invoice to pay.';
        billLedger_(a, c); billLog_(a, 'Monthly payment ' + usdC_(c.amount) + ' (' + c.period + ') failed. Square emailed the invoice.');
        c.notices = c.notices || {}; c.notices.d0 = 1;
        billMailCustomer_(a, 'failed', c); // agreement: client emailed right away (Square also emails its invoice)
        billMailOwner_(a, 'Payment failed: ' + a.business, 'The ' + usdC_(c.amount) + ' monthly payment due ' + longDate_(due) + ' did not go through. Square emailed the client an invoice to pay' + (c.invoiceUrl ? ' (' + c.invoiceUrl + ')' : '') + '. Reminders follow the agreement schedule.');
      } else if (was === 'new') billLedger_(a, c, 'Square subscription invoice ' + v.status);
    }
  });
  return changed;
}

/* ---------- Signed agreement PDF (emailed to the client and to Riverbend) ----------
   The agreement wording lives in apps-script/agreement.html (same text as the website and the
   lawyer PDF). We fill in the client's plan, details, scope and signature and convert to PDF. */
var AGREEMENT_URL = 'https://' + SITE + '/apps-script/agreement.html';           // Version 2.1
var AGREEMENT_URLS = { '2.1': AGREEMENT_URL, '3.0': 'https://' + SITE + '/apps-script/agreement-3.0.html', '3.1': 'https://' + SITE + '/apps-script/agreement-3.1.html' };
function agreementTemplate_(ver) {
  ver = AGREEMENT_URLS[ver] ? ver : '2.1';
  var c = CacheService.getScriptCache(), ck = 'rb_agreement_tpl' + (ver === '2.1' ? '' : '_' + ver), t = c.get(ck);
  if (t) return t;
  var r = UrlFetchApp.fetch(AGREEMENT_URLS[ver] + '?t=' + Date.now(), { muteHttpExceptions: true });
  t = r.getResponseCode() === 200 ? r.getContentText() : '';
  if (t.indexOf('{{SIGNATURES}}') < 0 || t.indexOf('Version ' + ver) < 0) throw new Error('agreement template missing');
  if (t.length < 95000) c.put(ck, t, 3600);
  return t;
}
/* The payment schedule written into the signed PDF, from the server's price book. */
function agreementSchedule_(book, pk) {
  var B = BILL_BOOKS[book], T = B.tiers[pk.tier], mo = pk.pay === 'zero' ? T.zero : T.care, n = B.commit[pk.pay];
  var launch = 'At launch, a prorated charge of ' + usdC_(mo) + ' ÷ days in that month × days remaining (counting launch day); a launch on the 1st is charged ' + usdC_(mo) + ' once.';
  if (pk.pay === 'zero') return '$0 at signing and checkout. ' + launch + ' Then ' + n + ' full monthly payments of ' + usdC_(mo) + ' on the 1st of each month beginning the 1st after launch (a launch on the 1st counts as the first), then month-to-month.';
  return usdC_(T.once) + ' ' + B.fee + ' at checkout, right after signing. ' + launch + (n ? ' Then ' + n + ' full monthly payments of ' + usdC_(mo) + ' on the 1st of each month beginning the 1st after launch (a launch on the 1st counts as the first), then month-to-month.' : ' Then ' + usdC_(mo) + ' on the 1st of each month, month-to-month.');
}
function agreementPdf_(f, file) {
  var e = function (k) { return String(f[k] || ''); }; // already HTML-escaped by clean_
  var row = function (k, v) { return v ? '<tr><td>' + k + '</td><td>' + v + '</td></tr>' : ''; };
  var pk = billPlanKey_(unesc_(e('Plan Key')));
  var book = billBookForVersion_(unesc_(e('Agreement Version'))), ver = BILL_BOOKS[book].agreement;
  var sched = pk ? agreementSchedule_(book, pk) : 'Not selected';
  var scope = Object.keys(f).filter(function (k) { return /^Scope: /.test(k) && f[k]; }).map(function (k) { return row(k.replace(/^Scope: /, ''), e(k)); }).join('');
  var sigImg = file && file.blob && /^image\/(png|jpeg)$/.test(file.blob.getContentType()) ? '<img src="data:' + file.blob.getContentType() + ';base64,' + Utilities.base64Encode(file.blob.getBytes()) + '" alt="Signature">' : '';
  var html = agreementTemplate_(ver)
    .replace('{{DATE}}', e('Signed'))
    .replace('{{PLAN}}', e('Plan'))
    .replace('{{SCHEDULE}}', sched)
    .replace('{{SCOPE}}', scope ? '<table class="kv">' + scope + '</table>' : '<p>No scope details were entered at signing.</p>')
    .replace('{{CLIENT}}', '<table class="kv">' + row('Business', e('Business')) + row('Owner / manager', e('Owner')) + row('Phone', e('Phone')) + row('Email', e('Email')) + '</table>')
    .replace('{{SIGNATURES}}', '<table class="kv sig">' + row('Client signature', (sigImg || '') + '<div>' + e('Signature') + '</div>') + row('Signed by', e('Owner') + ' for ' + e('Business')) + row('Signed electronically', e('Signed') + ' on ' + SITE) + row('Agreement version', 'Client Service Agreement, Version ' + ver) + row('Riverbend Web Co.', 'Kruz Kitelinger and Rayald Ally, Co-Owners') + '</table>');
  var name = 'Riverbend-Web-Co-Client-Service-Agreement-v' + ver + '-' + (unesc_(e('Business')).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'Client') + '.pdf';
  var pdf = Utilities.newBlob(html, 'text/html', 'agreement.html').getAs('application/pdf').setName(name);
  try { folder_('Signed Agreements').createFile(pdf.copyBlob().setName(name)); } catch (e2) { console.error(e2); }
  return pdf;
}
function agreementToClient_(f, pdf) {
  var to = unesc_(String(f['Email'] || '')), biz = unesc_(String(f['Business'] || ''));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(to)) return;
  var agb = billBookForVersion_(unesc_(String(f['Agreement Version'] || ''))), pv = billNewBook_(agb) && !billBookLive_(agb);
  var test = /^test\b/i.test(biz) || pv; // new-pricing preview signatures never reach a client
  MailApp.sendEmail({ to: test ? OWNER_EMAIL : to, subject: (test ? '[TEST' + (pv ? ', NEW-PRICING PREVIEW' : '') + ' to ' + to + '] ' : '') + 'Your signed Riverbend Web Co. Client Service Agreement (Version ' + BILL_BOOKS[agb].agreement + ')', name: 'Riverbend Web Co.', replyTo: OWNER_EMAIL,
    body: 'Hi ' + first_(unesc_(String(f['Owner'] || ''))) + ',\n\nThank you for choosing Riverbend Web Co. Your signed service agreement is attached as a PDF for your records.\n\nPlan: ' + unesc_(String(f['Plan'] || '')) + '\nSigned: ' + unesc_(String(f['Signed'] || '')) + '\n\nQuestions? Call or text (608) 306-0135 or reply to this email.\n\nRiverbend Web Co.\nRiverbend Web Co. is a DBA of Outlaw Nightfall LLC, an Iowa limited liability company.\nDubuque, Iowa',
    attachments: [pdf] });
}

/* ---------- One-off client agreements signed on a private page (/sign/<client>/) ----------
   Owner-approved wording only: each agreement is listed here with its template (built from the same
   body as the page by tools/titzes_agreement.py). The client draws or types a signature; the server
   fills the template, saves the PDF to Drive > Signed Agreements, logs it, emails the client and
   Riverbend, and refuses a second signature. The server never takes prices or wording from the page. */
var CUSTOM_AGREEMENTS = {
  'titzes-2026-12-15': { business: "Titze's", version: '2026-12-15 / Rev. 3', url: 'https://' + SITE + '/apps-script/agreement-titzes.html', needle: 'Agreement version: 2026-12-15 / Rev. 3', riverbend: 'Kruz Kitelinger, Owner, December 15, 2026' },
  /* Website-only agreement with a payment-option choice instead of a marketing choice. Built by tools/custom_agreement.py:
     keep these prices in step with CLIENTS there (the server never takes prices from the page). */
  'bigbills-2026-12-16': { business: "Big Bill's", dba: "Big Bill's Sandwich Shop and Coffee Bar", version: '2026-12-16 / BB Rev. 1', url: 'https://' + SITE + '/apps-script/agreement-bigbills.html', needle: 'Agreement version: 2026-12-16 / BB Rev. 1', riverbend: 'Kruz Kitelinger, Owner, December 16, 2026',
    plans: { zero: '$0 down: $139/month, 12-month minimum', upfront: '$250 development fee at signing, then $109/month, 6-month minimum' },
    next: 'we will send a secure Square link to save a card for the monthly payments' },
  'psychic-chakra-2026-12-18': { business: 'Psychic Chakra Center', dba: 'Psychic Chakra Center', version: '2026-12-18 / PC Rev. 1', url: 'https://' + SITE + '/apps-script/agreement-psychic-chakra-center.html', needle: 'Agreement version: 2026-12-18 / PC Rev. 1', riverbend: 'Kruz Kitelinger, Owner, December 18, 2026',
    plans: { zero: '$0 down: $169/month, 12-month minimum', upfront: '$200 development fee at signing, then $140/month, 6-month minimum' },
    next: 'we will send a secure Square link to save a card for the monthly payments' },
  /* Wausau Homes: $749 design fee, $99/month (hosting, security, unlimited custom updates live within an hour), optional
     $79/month marketing, plus a Riverbend sales representative signature. Built by tools/wausau_agreement.py. */
  'wausau-homes-2026-12-28': { business: 'Wausau Homes', dba: 'Wausau Homes', version: '2026-12-28 / WH Rev. 2', url: 'https://' + SITE + '/apps-script/agreement-wausau-homes.html', needle: 'Agreement version: 2026-12-28 / WH Rev. 2', riverbend: 'Kruz Kitelinger, Owner, December 28, 2026',
    mkPrice: '$79', rep: true, next: 'we will send a secure Square link to pay the $749 design fee and save a card for the monthly payments' }
};
function customAgreementTemplate_(A) {
  var c = CacheService.getScriptCache(), ck = 'rb_cagr_' + A.version.replace(/\W+/g, ''), t = c.get(ck);
  if (t) return t;
  var r = UrlFetchApp.fetch(A.url + '?t=' + Date.now(), { muteHttpExceptions: true });
  t = r.getResponseCode() === 200 ? r.getContentText() : '';
  if (t.indexOf('{{SIGNATURES}}') < 0 || t.indexOf('{{CLIENT}}') < 0 || t.indexOf(A.needle) < 0) throw new Error('custom agreement template missing');
  if (t.length < 95000) c.put(ck, t, 3600);
  return t;
}
function customAgreementStatus_(id) {
  var A = CUSTOM_AGREEMENTS[id]; if (!A) return { ok: false, error: 'unknown' };
  var v = PropertiesService.getScriptProperties().getProperty('CA_' + id);
  if (!v) return { ok: true, signed: false };
  try { var o = JSON.parse(v); return { ok: true, signed: true, at: o.at, signer: o.signer, marketing: o.marketing, rep: o.rep || '', url: o.url || '' }; } catch (e) { return { ok: true, signed: true }; }
}
function customAgreement_(d) {
  var id = String(d.id || ''), A = CUSTOM_AGREEMENTS[id];
  if (!A) return { ok: false, error: 'unknown' };
  var raw = d.fields || {}, f = clean_({ business: raw.business, address: raw.address, email: raw.email, phone: raw.phone, marketing: raw.marketing, plan: raw.plan, signer: raw.signer, title: raw.title, repName: raw.repName, clientTime: raw.clientTime });
  var email = unesc_(f.email), digits = unesc_(f.phone).replace(/\D/g, '');
  var sig = String(d.signature || '');
  if (!f.business || !f.address || !f.signer || !f.title || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || digits.length < 10 || (A.plans ? !Object.prototype.hasOwnProperty.call(A.plans, unesc_(f.plan || '')) : !/^(YES|NO)$/.test(unesc_(f.marketing)))) return { ok: false, error: 'missing' };
  if (!/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(sig) || sig.length > 700000) return { ok: false, error: 'signature' };
  var repSig = String(d.repSignature || '');
  if (A.rep) { // a Riverbend sales representative must name and sign too, so the owner knows who made the pitch
    if (!f.repName || unesc_(f.repName).length < 2) return { ok: false, error: 'missing' };
    if (!/^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(repSig) || repSig.length > 700000) return { ok: false, error: 'signature' };
  }
  var P = PropertiesService.getScriptProperties(), lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (P.getProperty('CA_' + id)) return { ok: false, error: 'signed' };
    var tz = 'America/Chicago', now = new Date();
    var signedAt = Utilities.formatDate(now, tz, 'MMMM d, yyyy h:mm a') + ' Central';
    var mk = A.plans ? unesc_(f.plan) : unesc_(f.marketing);
    var row = function (k, v) { return v ? '<tr><td>' + k + '</td><td>' + v + '</td></tr>' : ''; };
    var client = '<table class="kv">' + row('Client legal business name', f.business + ' (doing business as ' + (A.dba ? esc_(A.dba) : 'Titze&#39;s') + ')') + row('Business address', f.address) + row('Email for notices and invoices', f.email) + row('Phone', f.phone) +
      (A.plans ? row('Payment option', esc_(A.plans[mk])) : row('Marketing election', mk === 'YES' ? 'YES: add marketing (' + (A.mkPrice || '$49') + '/month)' : 'NO: website service only')) + '</table>';
    var sigBytes = Utilities.base64Decode(sig.replace(/^data:image\/png;base64,/, ''));
    var sigs = '<table class="kv sig">' + row('Client signature', '<img src="data:image/png;base64,' + Utilities.base64Encode(sigBytes) + '" alt="Signature">') + row('Client signer', f.signer + ', ' + f.title + ', for ' + f.business) +
      row('Signed electronically', signedAt + (d.sigMode === 'type' ? ' (typed signature)' : ' (drawn signature)')) + row('Client device time', f.clientTime ? f.clientTime : '') +
      (A.rep ? row('Riverbend sales representative', '<img src="data:image/png;base64,' + Utilities.base64Encode(Utilities.base64Decode(repSig.replace(/^data:image\/png;base64,/, ''))) + '" alt="Sales representative signature">') + row('Sales representative', f.repName + ', Riverbend Web Co. (signed electronically ' + (d.repSigMode === 'type' ? 'typed' : 'drawn') + ' signature, ' + signedAt + ')') : '') +
      row('Riverbend Web Co. / Outlaw Nightfall LLC', esc_(A.riverbend) + ' (signed electronically)') + '</table>';
    var html = customAgreementTemplate_(A).replace('{{CLIENT}}', client).replace('{{SIGNATURES}}', sigs);
    var name = 'Riverbend-Web-Co-Service-Agreement-' + (unesc_(f.business).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'Client') + '-' + Utilities.formatDate(now, tz, 'yyyy-MM-dd') + '.pdf';
    var pdf = Utilities.newBlob(html, 'text/html', 'agreement.html').getAs('application/pdf').setName(name);
    var fileUrl = '';
    try { fileUrl = folder_('Signed Agreements').createFile(pdf.copyBlob().setName(name)).getUrl(); } catch (e2) { console.error(e2); }
    P.setProperty('CA_' + id, JSON.stringify({ at: signedAt, signer: unesc_(f.signer), business: unesc_(f.business), email: email, marketing: mk, rep: A.rep ? unesc_(f.repName) : '', url: fileUrl }));
    try {
      var ss = ss_(), sh = ss.getSheetByName('Custom Agreements');
      var safe = function (v) { v = unesc_(String(v || '')); return /^[=+\-@]/.test(v) ? "'" + v : v; };
      if (!sh) { sh = ss.insertSheet('Custom Agreements'); sh.appendRow(['Time', 'Agreement', 'Version', 'Business', 'Address', 'Email', 'Phone', 'Marketing', 'Signer', 'Title', 'Signature', 'Client device time', 'PDF', 'Sales rep']); sh.setFrozenRows(1); sh.getRange(1, 1, 1, 14).setFontWeight('bold'); }
      if (!sh.getRange(1, 14).getValue()) sh.getRange(1, 14).setValue('Sales rep').setFontWeight('bold');
      sh.appendRow([now, id, A.version, safe(f.business), safe(f.address), safe(email), safe(f.phone), (A.plans ? A.plans[mk] : mk), safe(f.signer), safe(f.title), d.sigMode === 'type' ? 'typed' : 'drawn', safe(f.clientTime), fileUrl, A.rep ? safe(f.repName) : '']);
    } catch (e3) { console.error(e3); }
    try {
      MailApp.sendEmail({ to: email, bcc: OWNER_EMAIL, subject: 'Your signed Riverbend Web Co. service agreement (' + unesc_(f.business) + ')', name: 'Riverbend Web Co.',
        body: 'Hi ' + first_(unesc_(f.signer)) + ',\n\nThank you for choosing Riverbend Web Co. Your signed service agreement is attached for your records.\n\n' + (A.plans ? 'Payment option: ' + A.plans[mk] : 'Marketing: ' + (mk === 'YES' ? 'added (' + (A.mkPrice || '$49') + '/month)' : 'not added')) + '\nNext step: ' + (A.next || 'we will send a secure Square link to pay the $200 design fee and save a card for the monthly payments') + '.\n\nQuestions? Reply to this email or call (608) 306-0135.\n\nRiverbend Web Co.', attachments: [pdf] });
    } catch (e4) { console.error(e4); try { MailApp.sendEmail({ to: OWNER_EMAIL, subject: 'Signed agreement saved, client email failed: ' + unesc_(f.business), body: 'The agreement was signed and saved to Drive, but the copy to ' + email + ' could not be sent.\n' + fileUrl, attachments: [pdf] }); } catch (e5) { console.error(e5); } }
    return { ok: true, name: name, pdf: Utilities.base64Encode(pdf.getBytes()) };
  } finally { lock.releaseLock(); }
}

/* ---------- Owner-only billing login (separate from the Studio password) ----------
   The password is generated on the server and emailed only to the owner inbox. Only a salted
   hash is stored (Script Properties). "Email me a new password" on /billing replaces it. */
var BILL_TOKEN_TTL = 2 * 60 * 60;
function billPwReset_() {
  var c = CacheService.getScriptCache();
  if (c.get('rb_bpw_reset')) return { ok: false, error: 'wait', detail: 'A new password was emailed in the last 10 minutes. Check ' + OWNER_EMAIL + '.' };
  c.put('rb_bpw_reset', '1', 600);
  var words = ['river', 'bluff', 'harbor', 'maple', 'cedar', 'granite', 'prairie', 'lantern', 'anchor', 'summit', 'willow', 'copper', 'meadow', 'falcon', 'timber', 'canyon'];
  var b = Utilities.getUuid().replace(/-/g, '');
  var pick = function (i) { return words[parseInt(b.substr(i * 2, 2), 16) % words.length]; };
  var pw = pick(0) + '-' + pick(1) + '-' + pick(2) + '-' + parseInt(b.substr(8, 4), 16) % 9000 + 1000 + '-' + pick(3);
  var salt = Utilities.getUuid().replace(/-/g, '');
  var P = PropertiesService.getScriptProperties();
  P.setProperty('BILLING_PW_SALT', salt); P.setProperty('BILLING_PW_HASH', sha256Hex_(salt + pw));
  P.setProperty('BILLING_PW_GEN', String(Number(P.getProperty('BILLING_PW_GEN') || 0) + 1)); // signs out old sessions
  MailApp.sendEmail({ to: OWNER_EMAIL, subject: 'Your Riverbend billing password', name: 'Riverbend Billing',
    body: 'Billing dashboard password (owners only, not the Studio password):\n\n' + pw + '\n\nLog in at https://' + SITE + '/billing\nKeep it private. To change it, click "Email me a new password" on the login page.' });
  billAudit_({ action: 'billing_password_emailed' }, { ok: true });
  return { ok: true, detail: 'A new billing password was emailed to ' + OWNER_EMAIL + '.' };
}
function billLogin_(pw) {
  var c = CacheService.getScriptCache(), P = PropertiesService.getScriptProperties();
  var fails = Number(c.get('rb_bfail') || 0);
  if (fails >= 6) return { ok: false, error: 'locked' };
  var hash = P.getProperty('BILLING_PW_HASH');
  if (!hash) return { ok: false, error: 'nopassword', detail: 'No billing password yet. Click "Email me a new password".' };
  var ok = !!pw && sameHex_(sha256Hex_(P.getProperty('BILLING_PW_SALT') + pw), hash);
  billAudit_({ action: 'billing_login' }, { ok: ok });
  if (!ok) { c.put('rb_bfail', String(fails + 1), 900); Utilities.sleep(600); return { ok: false, error: 'badpassword' }; }
  c.remove('rb_bfail');
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  c.put('btok_' + token, P.getProperty('BILLING_PW_GEN') || '1', BILL_TOKEN_TTL);
  return { ok: true, token: token };
}
function billAuthed_(token) {
  if (!token || !/^[a-f0-9]{64}$/.test(String(token))) return false;
  var c = CacheService.getScriptCache(), v = c.get('btok_' + token);
  if (!v || v !== (PropertiesService.getScriptProperties().getProperty('BILLING_PW_GEN') || '1')) return false;
  c.put('btok_' + token, v, BILL_TOKEN_TTL);
  return true;
}
/* Activity log: every billing action that changes something, plus logins (never passwords or keys). */
var BILL_READONLY = { billing_list: 1, billing_get: 1, billing_verify: 1, billing_logout: 1 };
function billAudit_(d, res) {
  if (BILL_READONLY[d.action]) return;
  try {
    var ss = ss_(), sh = ss.getSheetByName('Billing Activity');
    if (!sh) { sh = ss.insertSheet('Billing Activity'); sh.appendRow(['Time', 'Action', 'Account', 'Details', 'Result']); sh.setFrozenRows(1); sh.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF'); }
    var det = ['date', 'flag', 'value', 'mode', 'target', 'apply', 'confirm', 'note'].filter(function (k) { return d[k] !== undefined && d[k] !== ''; }).map(function (k) { return k + '=' + String(d[k]).slice(0, 80); });
    if (d.sqToken) det.push('Square key saved (not logged)');
    var who = d.action === 'billing_tick' && d.token && CacheService.getScriptCache().get('bot_' + d.token) ? 'daily job' : '';
    if (d._who && !who) who = d._who;
    sh.appendRow([new Date(), d.action + (who ? ' (' + who + ')' : ''), String(d.id || ''), det.join(', '), res && res.ok ? 'ok' : 'error: ' + ((res && (res.error || res.detail)) || '')]);
  } catch (e) { console.error(e); }
}
/* ---------- Subscription check: price, card, billing day, no extra charges ---------- */
function billVerify_() {
  var out = [], vars = {};
  billAll_().forEach(function (a) {
    if (a.engine !== 'sub' || !a.launch || a.flags.selftest || a.flags.postest) return;
    var probs = [], T = billT_(a), want = a.pay === 'zero' ? T.zero : T.care;
    if (want !== a.monthly) probs.push('account monthly ' + usdC_(a.monthly) + ' does not match the ' + T.n + ' price ' + usdC_(want));
    if (a.status !== 'ended' && !a.sq.subId) probs.push('no Square subscription');
    if (a.sq.subId) {
      var sub = sq_('get', '/v2/subscriptions/' + encodeURIComponent(a.sq.subId), null, a.env).subscription;
      if (!sub) probs.push('Square subscription not found');
      else {
        if (!vars[sub.plan_variation_id]) vars[sub.plan_variation_id] = sq_('get', '/v2/catalog/object/' + encodeURIComponent(sub.plan_variation_id), null, a.env).object || {};
        var vd = vars[sub.plan_variation_id].subscription_plan_variation_data || {}, ph = (vd.phases || [])[0] || {};
        var price = sub.price_override_money ? sub.price_override_money.amount : ((ph.pricing || {}).price_money || (ph.pricing || {}).price || ph.recurring_price_money || {}).amount;
        if (price !== want) probs.push('Square price ' + usdC_(price) + ', expected ' + usdC_(want));
        if (a.after) { var p2 = (vd.phases || [])[1] || {}, care = ((p2.pricing || {}).price_money || {}).amount; if (ph.periods !== billCommit_(a) || care !== a.after) probs.push('care rate phase: expected ' + billCommit_(a) + ' months then ' + usdC_(a.after) + ', Square has ' + (ph.periods || 'no limit') + ' then ' + (care ? usdC_(care) : 'nothing')); }
        if (ph.cadence !== 'MONTHLY') probs.push('not monthly');
        if ((sub.monthly_billing_anchor_date || vd.monthly_billing_anchor_date) !== 1) probs.push('billing day is not the 1st');
        if (String(sub.start_date || '').slice(8) !== '01' && sub.start_date !== a.launch) probs.push('starts ' + sub.start_date + ', not on a 1st');
        if (a.status !== 'ended' && !a.sq.subCanceled && ['ACTIVE', 'PENDING'].indexOf(sub.status) < 0) probs.push('Square status ' + sub.status);
        if (sub.card_id !== a.sq.cardId) probs.push('Square subscription uses a different card than the one on file');
        var card = sub.card_id ? sq_('get', '/v2/cards/' + encodeURIComponent(sub.card_id), null, a.env).card : null;
        if (!card || card.enabled === false) probs.push('saved card missing or disabled');
      }
    }
    var per = {};
    (a.charges || []).forEach(function (c) { if (c.status === 'paid' && !c.refunded && c.kind !== 'setup' && c.period) per[c.period] = (per[c.period] || 0) + 1; });
    Object.keys(per).forEach(function (k) { if (per[k] > 1) probs.push('more than one payment for ' + k); });
    (a.charges || []).forEach(function (c) { if (c.invoiceId && c.amount !== billRate_(a, c.period) && c.status !== 'canceled') probs.push('Square invoice for ' + c.period + ' is ' + usdC_(c.amount)); });
    out.push({ id: a.id, business: a.business, ok: !probs.length, problems: probs });
  });
  return { ok: true, accounts: out };
}

/* =====================================================================
   ACCOUNTS: individual logins with roles (owner, sales)
   - Passwords: the browser stretches the password with PBKDF2-SHA256 (600,000 rounds, WebCrypto)
     using a unique random per-user salt; the server then stores SHA-256(unique server salt +
     that result). The plain password never leaves the device; only salted hashes are stored.
   - Owners must use an authenticator app (TOTP, RFC 6238) plus 8 one-time recovery codes.
   - Sessions: random 256-bit tokens; only their SHA-256 is stored (Script Properties) with an
     expiry (12 hours, or 30 days on a trusted device). Password reset or role change ends them.
   - Setup and reset links: random one-time tokens, stored hashed, 72 h / 1 h expiry.
   - Every action is checked here on the server against the role (AUTH_PERMS).
   - Users live in Script Properties (AUTH_USERS), readable only by the script owner.
   ===================================================================== */
var AUTH_ROLES = { owner: 'Owner', sales: 'Salesperson' };
var AUTH_SESSION_MS = 12 * 3600 * 1000, AUTH_TRUST_MS = 30 * 864e5, AUTH_SETUP_MS = 72 * 3600 * 1000, AUTH_RESET_MS = 3600 * 1000;
/* Emails allowed to self-start setup (stored as SHA-256 so the public file has no addresses).
   auth_bootstrap emails each one a setup link if the account does not exist yet. */
var AUTH_SEED = [
  { h: 'abe61860f06efe26034fedaca85afba9e3341e07ca8d2d90980960ba4ba9d818', n: 'Kruz Kitelinger', r: 'owner' },
  { h: 'd0b3e44b09b0f60236fe183a733e85fa4fbd3fa0c38333314cfdf1ac8fd94665', n: 'Rayald Ally', r: 'owner' },
  { h: 'faa43f33df3c63840f5072e806cb39b91db17dc4984acf0cf7447b08c9ce04dd', n: 'Owen Seffrood', r: 'sales' }
];
var AUTH_SALES_OK = { agent_keys: 1, agent_key_new: 1, agent_key_revoke: 1, list: 1, get: 1, save: 1, delete: 1, status: 1, demo_meta: 1, staff_list: 1, agreement_status: 1, scan: 1, image: 1, logout: 1,
  leads_status: 1, leads_find: 1, leads_verify: 1, leads_saved: 1, leads_save: 1, leads_update: 1, leads_demo: 1, sales_customers: 1, updates_list: 1, updates_add: 1,
  calls_list: 1, calls_add: 1, calls_log: 1, calls_dial: 1, calls_sync: 1, calls_remove: 1, calls_note: 1, calls_query: 1, calls_get: 1, calls_update: 1, calls_follow: 1, calls_dnc: 1, calls_reserve: 1,
  calls_bulk: 1, calls_calendar: 1, studio_chat: 1, studio_chat_key: 1, cal_feed: 1, calls_demo_check: 1, calls_demo_link: 1, calls_perf: 1, calls_goals: 1, calls_goals_set: 1, calls_script: 1, calls_script_set: 1 };

function authProps_() { return PropertiesService.getScriptProperties(); }
function authUsers_() { try { return JSON.parse(authProps_().getProperty('AUTH_USERS') || '{}'); } catch (e) { return {}; } }
function authSaveUsers_(u) { authProps_().setProperty('AUTH_USERS', JSON.stringify(u)); }
function authRand_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function authKey_() { var p = authProps_(), k = p.getProperty('AUTH_KEY'); if (!k) { k = authRand_(); p.setProperty('AUTH_KEY', k); } return k; }
function authEmail_(e) { e = String(e || '').trim().toLowerCase(); return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(e) ? e : ''; }
function authLegacyOn_() { return authProps_().getProperty('AUTH_LEGACY_OFF') !== '1'; }
function authHex_(s) { return /^[a-f0-9]{64}$/.test(String(s || '')); }

/* ---- sessions ---- */
function authNewSession_(u, trusted) {
  var t = authRand_(), now = Date.now();
  authProps_().setProperty('AUTH_S_' + sha256Hex_('s:' + t), JSON.stringify({ e: u.email, x: now + (trusted ? AUTH_TRUST_MS : AUTH_SESSION_MS), g: u.gen || 1, t: !!trusted }));
  authCleanSessions_();
  return t;
}
function authSession_(token) {
  if (!authHex_(token)) return null;
  var k = 'AUTH_S_' + sha256Hex_('s:' + token), raw = authProps_().getProperty(k);
  if (!raw) return null;
  var s; try { s = JSON.parse(raw); } catch (e) { return null; }
  var u = authUsers_()[s.e];
  if (!u || u.status !== 'active' || (u.gen || 1) !== s.g || s.x < Date.now()) { authProps_().deleteProperty(k); return null; }
  return u;
}
function authCleanSessions_() {
  var p = authProps_(), all = p.getProperties(), now = Date.now();
  Object.keys(all).forEach(function (k) { if (k.indexOf('AUTH_S_') === 0) { try { if (JSON.parse(all[k]).x < now) p.deleteProperty(k); } catch (e) { p.deleteProperty(k); } } });
}
function authEndSessions_(u) { u.gen = (u.gen || 1) + 1; }

/* ---- TOTP (RFC 6238, SHA-1, 6 digits, 30 s) ---- */
var B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc_(bytes) { var bits = '', out = ''; bytes.forEach(function (b) { bits += ('00000000' + (b & 255).toString(2)).slice(-8); }); for (var i = 0; i + 5 <= bits.length; i += 5) out += B32[parseInt(bits.substr(i, 5), 2)]; return out; }
function b32dec_(s) { var bits = ''; String(s).replace(/=+$/, '').toUpperCase().split('').forEach(function (c) { var v = B32.indexOf(c); if (v >= 0) bits += ('00000' + v.toString(2)).slice(-5); }); var out = []; for (var i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.substr(i, 8), 2) > 127 ? parseInt(bits.substr(i, 8), 2) - 256 : parseInt(bits.substr(i, 8), 2)); return out; }
function totpAt_(secret, counter) {
  var msg = []; for (var i = 7; i >= 0; i--) { var b = Math.floor(counter / Math.pow(256, i)) % 256; msg.push(b > 127 ? b - 256 : b); }
  var h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg, b32dec_(secret)).map(function (x) { return x & 255; });
  var o = h[19] & 15, n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return ('000000' + (n % 1000000)).slice(-6);
}
function totpCheck_(u, code) {
  code = String(code || '').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code) || !u.totp) return false;
  var now = Math.floor(Date.now() / 30000);
  for (var w = -1; w <= 1; w++) if (now + w > (u.totpLast || 0) && totpAt_(u.totp, now + w) === code) { u.totpLast = now + w; return true; }
  return false;
}

/* ---- public actions ---- */
function auth_(d) {
  var c = CacheService.getScriptCache(), n = Number(c.get('auth_rate') || 0);
  if (n > 120) return { ok: false, error: 'busy' }; c.put('auth_rate', String(n + 1), 60);
  switch (d.action) {
    case 'auth_config': return { ok: true, legacy: authLegacyOn_(), roles: AUTH_ROLES };
    case 'auth_prelogin': return authPrelogin_(d);
    case 'auth_login': return authLogin_(d);
    case 'auth_mfa_enroll': return authMfaEnroll_(d);
    case 'auth_me': var u = authSession_(d.token); return u ? { ok: true, user: authPublic_(u), legacy: authLegacyOn_() } : { ok: false, error: 'auth' };
    case 'auth_logout': if (authHex_(d.token)) authProps_().deleteProperty('AUTH_S_' + sha256Hex_('s:' + d.token)); return { ok: true };
    case 'auth_logout_all': var lu = authSession_(d.token); if (!lu) return { ok: false, error: 'auth' }; var us = authUsers_(); authEndSessions_(us[lu.email]); authSaveUsers_(us); authLog_(lu, 'signed out on all devices'); return { ok: true };
    case 'auth_link_info': return authLinkInfo_(d);
    case 'auth_set_password': return authSetPassword_(d);
    case 'auth_reset_request': return authResetRequest_(d);
    case 'auth_bootstrap': return authBootstrap_(d);
  }
  return { ok: false, error: 'unknown' };
}
function authPublic_(u) { return { email: u.email, name: u.name, role: u.role, roleName: AUTH_ROLES[u.role], mfa: !!u.totpOn }; }
function authPrelogin_(d) {
  var e = authEmail_(d.email), u = e && authUsers_()[e];
  // Unknown emails get a stable fake salt so the answer does not reveal who has an account.
  return { ok: true, salt: u && u.cSalt ? u.cSalt : sha256Hex_('fake:' + authKey_() + ':' + e).slice(0, 32) };
}
function authLogin_(d) {
  var e = authEmail_(d.email), users = authUsers_(), u = users[e];
  var c = CacheService.getScriptCache(), fk = 'auth_fail_' + sha256Hex_(e || 'x').slice(0, 16), fails = Number(c.get(fk) || 0);
  if (fails >= 6) return { ok: false, error: 'locked' };
  var good = u && u.status === 'active' && u.hash && authHex_(d.dk) && sameHex_(sha256Hex_(u.sSalt + d.dk), u.hash);
  if (!good) { c.put(fk, String(fails + 1), 900); Utilities.sleep(500); if (u) authLog_(u, 'failed sign-in (password)'); return { ok: false, error: 'badlogin' }; }
  if (u.role === 'owner') {
    if (!u.totpOn) {
      // First owner sign-in: set up the authenticator before any session is created.
      if (!u.totpPending) { u.totpPending = b32enc_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, authRand_()).slice(0, 20)); authSaveUsers_(users); }
      var pt = authRand_(); c.put('auth_pend_' + sha256Hex_(pt), e, 900);
      return { ok: true, step: 'mfa_enroll', pending: pt, secret: u.totpPending, uri: 'otpauth://totp/' + encodeURIComponent('Riverbend Web Co.:' + u.email) + '?secret=' + u.totpPending + '&issuer=' + encodeURIComponent('Riverbend Web Co.') + '&algorithm=SHA1&digits=6&period=30' };
    }
    var mfaOk = false;
    if (d.code) mfaOk = totpCheck_(u, d.code);
    else if (d.recovery) {
      var rc = String(d.recovery).toLowerCase().replace(/[^a-z0-9]/g, ''), hit = (u.recovery || []).indexOf(sha256Hex_(u.rSalt + 'rc:' + rc));
      if (hit >= 0) { u.recovery.splice(hit, 1); mfaOk = true; authLog_(u, 'used a recovery code (' + u.recovery.length + ' left)'); }
    } else return { ok: true, step: 'mfa' };
    if (!mfaOk) { c.put(fk, String(fails + 1), 900); authSaveUsers_(users); authLog_(u, 'failed sign-in (code)'); return { ok: false, error: 'badcode' }; }
  }
  c.remove(fk);
  u.lastLogin = new Date().toISOString(); authSaveUsers_(users);
  authLog_(u, 'signed in' + (d.trust ? ' (trusted device, 30 days)' : ''));
  return { ok: true, token: authNewSession_(u, !!d.trust), user: authPublic_(u), trusted: !!d.trust };
}
function authMfaEnroll_(d) {
  var c = CacheService.getScriptCache(), pk = 'auth_pend_' + sha256Hex_(String(d.pending || '')), e = c.get(pk);
  if (!e) return { ok: false, error: 'expired' };
  var users = authUsers_(), u = users[e];
  if (!u || !u.totpPending) return { ok: false, error: 'expired' };
  u.totp = u.totpPending;
  if (!totpCheck_(u, d.code)) { delete u.totp; return { ok: false, error: 'badcode' }; }
  u.totpOn = true; delete u.totpPending; c.remove(pk);
  var codes = [], hashes = []; u.rSalt = authRand_().slice(0, 32);
  for (var i = 0; i < 8; i++) { var r = authRand_().slice(0, 10); codes.push(r.slice(0, 5) + '-' + r.slice(5)); hashes.push(sha256Hex_(u.rSalt + 'rc:' + r)); }
  u.recovery = hashes; u.lastLogin = new Date().toISOString(); authSaveUsers_(users);
  authLog_(u, 'set up two-step sign-in');
  return { ok: true, token: authNewSession_(u, !!d.trust), user: authPublic_(u), recovery: codes };
}
function authFindLink_(kind, token) {
  if (!authHex_(token)) return null;
  var h = sha256Hex_(kind + ':' + token), users = authUsers_();
  for (var e in users) { var u = users[e]; if (u[kind + 'Hash'] && sameHex_(u[kind + 'Hash'], h) && u[kind + 'Exp'] > Date.now() && u.status !== 'disabled') return { users: users, u: u }; }
  return null;
}
function authLinkInfo_(d) {
  var kind = d.kind === 'reset' ? 'reset' : 'setup', f = authFindLink_(kind, d.link);
  if (!f) return { ok: false, error: 'expired' };
  return { ok: true, email: f.u.email, name: f.u.name, role: AUTH_ROLES[f.u.role], salt: authRand_().slice(0, 32), owner: f.u.role === 'owner' };
}
function authSetPassword_(d) {
  var kind = d.kind === 'reset' ? 'reset' : 'setup', f = authFindLink_(kind, d.link);
  if (!f) return { ok: false, error: 'expired' };
  if (!authHex_(d.dk) || !/^[a-f0-9]{32}$/.test(String(d.salt || ''))) return { ok: false, error: 'bad' };
  var u = f.u;
  u.cSalt = d.salt; u.sSalt = authRand_().slice(0, 32); u.hash = sha256Hex_(u.sSalt + d.dk);
  delete u[kind + 'Hash']; delete u[kind + 'Exp'];
  u.status = 'active'; authEndSessions_(u);
  authSaveUsers_(f.users);
  authLog_(u, kind === 'reset' ? 'reset password' : 'created password');
  return { ok: true, email: u.email };
}
function authSendLink_(u, kind) {
  var t = authRand_();
  u[kind + 'Hash'] = sha256Hex_(kind + ':' + t); u[kind + 'Exp'] = Date.now() + (kind === 'reset' ? AUTH_RESET_MS : AUTH_SETUP_MS);
  var url = 'https://' + SITE + '/login/#' + kind + '=' + t;
  MailApp.sendEmail({ to: u.email, name: 'Riverbend Web Co.', subject: kind === 'reset' ? 'Reset your Riverbend password' : 'Set up your Riverbend account',
    body: 'Hi ' + first_(u.name) + ',\n\n' + (kind === 'reset' ? 'Use this link to choose a new password. It works once and expires in 1 hour:' : 'You have a Riverbend Web Co. ' + AUTH_ROLES[u.role] + ' account. Use this link to choose your password. It works once and expires in 72 hours:') +
      '\n\n' + url + '\n\n' + (kind === 'reset' ? 'If you did not ask for this, ignore this email. Your password stays the same.' : 'Riverbend will never email you a password.') + '\n\nRiverbend Web Co.' });
}
function authResetRequest_(d) {
  var e = authEmail_(d.email), users = authUsers_(), u = users[e], c = CacheService.getScriptCache();
  if (u && (u.status === 'active' || u.status === 'invited') && !c.get('auth_rr_' + sha256Hex_(e))) {
    c.put('auth_rr_' + sha256Hex_(e), '1', 300);
    // an account that was never set up gets a fresh setup link instead (the old one stops working)
    var kind = u.status === 'invited' ? 'setup' : 'reset';
    authSendLink_(u, kind); authSaveUsers_(users); authLog_(u, kind === 'setup' ? 'new setup link requested' : 'password reset requested');
  }
  return { ok: true }; // same answer whether or not the email has an account
}
/* First-time setup: the caller supplies email addresses; only those whose SHA-256 is listed in
   AUTH_SEED (with the name and role an owner approved) get a setup link, once each. The public
   file never contains the addresses, and nobody can add an unlisted person or change a role. */
function authBootstrap_(d) {
  var users = authUsers_(), sent = 0, keys = authProps_().getProperty('AUTH_SEED_DONE') || '';
  var given = [].concat(d.emails || []).map(authEmail_).filter(String);
  AUTH_SEED.forEach(function (s) {
    if (keys.indexOf(s.h) >= 0) return;
    var e = given.filter(function (x) { return sha256Hex_(x) === s.h; })[0];
    if (!e || users[e]) return;
    users[e] = { email: e, name: s.n, role: s.r, status: 'invited', created: new Date().toISOString(), gen: 1 };
    authSendLink_(users[e], 'setup'); sent++;
    keys += s.h + ',';
  });
  authSaveUsers_(users); authProps_().setProperty('AUTH_SEED_DONE', keys);
  return { ok: true, sent: sent };
}

/* ---- owner-only account management ---- */
function team_(d, me) {
  var users = authUsers_(), e = authEmail_(d.email), u = users[e];
  switch (d.action) {
    case 'team_list': return { ok: true, users: Object.keys(users).map(function (k) { var x = users[k]; return { email: x.email, name: x.name, role: x.role, roleName: AUTH_ROLES[x.role], status: x.status, pay: x.commission || null, mfa: !!x.totpOn, lastLogin: x.lastLogin || '', recoveryLeft: (x.recovery || []).length }; }), commission: authCommission_(), legacy: authLegacyOn_() };
    case 'team_invite':
      if (!e || !AUTH_ROLES[d.role] || !clip_(d.name, 80)) return { ok: false, error: 'bad' };
      if (u) return { ok: false, error: 'exists' };
      users[e] = { email: e, name: clip_(d.name, 80), role: d.role, status: 'invited', created: new Date().toISOString(), gen: 1, invitedBy: me.email };
      authSendLink_(users[e], 'setup'); authSaveUsers_(users); authLog_(me, 'invited ' + e + ' as ' + AUTH_ROLES[d.role]);
      return { ok: true };
    case 'team_resend':
      if (!u || u.status === 'disabled') return { ok: false, error: 'notfound' };
      authSendLink_(u, u.status === 'invited' ? 'setup' : 'reset'); authSaveUsers_(users); authLog_(me, 'sent a ' + (u.status === 'invited' ? 'setup' : 'reset') + ' link to ' + e);
      return { ok: true };
    case 'team_disable':
      if (!u || e === me.email) return { ok: false, error: 'self' };
      u.status = d.on ? 'disabled' : (u.hash ? 'active' : 'invited'); authEndSessions_(u); authSaveUsers_(users); authLog_(me, (d.on ? 'disabled ' : 'enabled ') + e);
      return { ok: true };
    case 'team_mfa_reset':
      if (!u || e === me.email) return { ok: false, error: 'self' };
      u.totpOn = false; delete u.totp; delete u.totpPending; u.recovery = []; authEndSessions_(u); authSaveUsers_(users); authLog_(me, 'reset two-step sign-in for ' + e);
      return { ok: true };
    case 'team_role':
      if (!u || e === me.email || !AUTH_ROLES[d.role]) return { ok: false, error: 'bad' };
      u.role = d.role; authEndSessions_(u); authSaveUsers_(users); authLog_(me, 'changed role of ' + e + ' to ' + AUTH_ROLES[d.role]);
      return { ok: true };
    case 'team_commission':
      var cm = authCmClean_(d);
      authProps_().setProperty('AUTH_COMMISSION', JSON.stringify(cm)); authLog_(me, 'changed commission settings: ' + JSON.stringify(cm));
      return { ok: true, commission: cm };
    case 'team_user_commission': // one person's own pay; useDefault goes back to the standard settings
      if (!u) return { ok: false, error: 'notfound' };
      if (d.useDefault) delete u.commission; else u.commission = authCmClean_(d);
      authSaveUsers_(users); authLog_(me, 'changed commission for ' + e + ': ' + (u.commission ? JSON.stringify(u.commission) : 'standard settings'));
      return { ok: true, commission: u.commission || null };
    case 'team_legacy_off':
      var owners = Object.keys(users).map(function (k) { return users[k]; }).filter(function (x) { return x.role === 'owner' && x.status === 'active' && x.totpOn && x.lastLogin; });
      if (owners.length < 2) return { ok: false, error: 'owners', detail: 'Both owner accounts must be set up (password and authenticator) and signed in once first.' };
      authProps_().setProperty('AUTH_LEGACY_OFF', '1'); authLog_(me, 'turned off the old shared Studio and billing passwords');
      return { ok: true };
  }
  return { ok: false, error: 'unknown' };
}
function authCmClean_(d) {
  var cents = function (v) { return Math.max(0, Math.round(Number(v || 0) * 100)); }, pct = function (v) { var n = Number(v || 0); return isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; };
  return { bonus: { starter: cents(d.bStarter), custom: cents(d.bCustom), premium: cents(d.bPremium) }, setupPct: pct(d.setupPct), monthlyPct: pct(d.monthlyPct), months: Math.max(0, Math.min(120, Math.round(Number(d.months == null || d.months === '' ? 12 : d.months) || 0))) }; // months 0 = every monthly payment while the customer stays
}
/* A person's own pay if an owner set one, else the standard settings. */
function authCommissionFor_(email) { var u = email ? authUsers_()[String(email).toLowerCase()] : null; return (u && u.commission) || authCommission_(); }
function authCommission_() { try { return JSON.parse(authProps_().getProperty('AUTH_COMMISSION') || ''); } catch (e) { return { bonus: { starter: 0, custom: 0, premium: 0 }, setupPct: 0, monthlyPct: 0, months: 12 }; } }
function authLog_(u, what) {
  try {
    var ss = ss_(), sh = ss.getSheetByName('Billing Activity');
    if (!sh) { sh = ss.insertSheet('Billing Activity'); sh.appendRow(['Time', 'Action', 'Account', 'Details', 'Result']); sh.setFrozenRows(1); }
    sh.appendRow([new Date(), 'account', '', (u && u.email ? u.email + ': ' : '') + what, 'ok']);
  } catch (e) { console.error(e); }
}

/* ---- salesperson view: own customers, progress and commission (no company totals) ---- */
function salesCustomers_(me) {
  var std = authCommission_(), users = authUsers_(), mine = (users[me.email] && users[me.email].commission) || std;
  var cmFor = function (a) { var u = a.rep ? users[String(a.rep).toLowerCase()] : null; return me.role === 'owner' ? ((u && u.commission) || std) : mine; };
  var list = billAll_().filter(function (a) { return !(a.flags && (a.flags.selftest || a.flags.postest)) && (me.role === 'owner' || a.rep === me.email); });
  var progress = function (a) {
    if (a.status === 'ended') return 'Ended';
    if (a.status === 'awaiting_card') return 'Signed: waiting for payment setup';
    if (a.status === 'building') return 'Payment set up: website in progress';
    return 'Website live';
  };
  var rows = list.map(function (a) {
    var cm = cmFor(a);
    var counted = function (c) { return c.status === 'paid' && !c.refunded && !c.disputed; };
    var monthly = (a.charges || []).filter(function (c) { return (c.kind === 'full' || c.kind === 'prorated' || c.kind === 'final') && counted(c); });
    var monthsPaid = monthly.filter(function (c) { return c.kind === 'full'; }).length;
    var nFull = 0, monthlySum = monthly.filter(function (c) { if (c.kind !== 'full') return true; nFull++; return !cm.months || nFull <= cm.months; }).reduce(function (s, c) { return s + c.amount; }, 0);
    var bonus = cm.bonus ? (cm.bonus[a.tier] || 0) : (cm.flat || 0);
    var live = monthly.some(function (c) { return c.kind === 'prorated' || c.kind === 'full'; }); // bonus is earned once the first launch payment goes through
    var com = (live ? bonus : 0) + (a.setupPaid ? Math.round(a.setup * cm.setupPct / 100) : 0) + Math.round(monthlySum * cm.monthlyPct / 100);
    return { id: a.id, business: a.business, contact: a.owner, phone: a.phone, email: a.email, packageName: billT_(a).n, optionName: billOptName_(a),
      signed: (a.agreement && a.agreement.signed) || String(a.created || '').slice(0, 10), progress: progress(a), launch: a.launch || '', monthsPaid: monthsPaid, commission: com, rep: me.role === 'owner' ? (a.rep || '') : undefined, test: a.env !== 'production' };
  });
  return { ok: true, customers: rows, commission: me.role === 'owner' ? std : mine, totalCommission: rows.reduce(function (s, r) { return s + r.commission; }, 0) };
}

/* Leads for a salesperson: unassigned leads plus their own; saving or updating a lead assigns it to them. */
function leadsRepCol_(sh) { if (String(sh.getRange(1, 15).getValue()) !== 'Rep') sh.getRange(1, 15).setValue('Rep'); return 15; }
function leadsForRep_(d, me) {
  var sh = leadsSheet_(), col = leadsRepCol_(sh);
  var repOf = function (id) { var r = leadsRow_(sh, id); return r ? String(sh.getRange(r, col).getValue() || '') : null; };
  switch (d.action) {
    case 'leads_saved':
      var n = sh.getLastRow(), reps = {};
      if (n >= 2) sh.getRange(2, 1, n - 1, col).getValues().forEach(function (r) { reps[String(r[1])] = String(r[col - 1] || ''); });
      return { ok: true, leads: leadsSaved_().filter(function (l) { return !reps[l.id] || reps[l.id] === me.email; }) };
    case 'leads_save':
      var res = leadsSave_(d.lead || {}); var row = leadsRow_(sh, clip_((d.lead || {}).id, 200));
      if (row && !String(sh.getRange(row, col).getValue() || '')) sh.getRange(row, col).setValue(me.email);
      return res;
    case 'leads_update':
      var who = repOf(String(d.id || ''));
      if (who === null) return { ok: false, error: 'notfound' };
      if (who && who !== me.email) return { ok: false, error: 'auth' };
      if (!d.remove) sh.getRange(leadsRow_(sh, String(d.id)), col).setValue(me.email);
      return leadsUpdate_(String(d.id || ''), d);
    case 'leads_status': return leadsStatus_();
    case 'leads_find': return leadsFind_(d);
    case 'leads_verify': return leadsVerify_(d);
    case 'leads_demo': return leadsDemo_(d.lead || {});
  }
  return { ok: false, error: 'auth' };
}

/* Live Square check (no charges): makes sure the "Riverbend Website Service" subscription plans exist
   in the current mode's Square account and reads them back: price, monthly, billing day 1, no proration. */
function billPlansCheck_() {
  var env = 'production', out = [];
  if (!sqProp_('TOKEN', env)) return { ok: false, error: 'notoken' };
  var plans = billPlans_(env);
  if (plans._error) return { ok: false, error: 'square', detail: plans._error };
  SUB_KEYS.forEach(function (k) {
    var ki = subKeyInfo_(k), want = ki.amount;
    var o = sq_('get', '/v2/catalog/object/' + encodeURIComponent(plans[k]), null, env).object || {}, vd = o.subscription_plan_variation_data || {}, ph = (vd.phases || [])[0] || {};
    var price = ((ph.pricing || {}).price_money || (ph.pricing || {}).price || ph.recurring_price_money || {}).amount;
    var ph2 = (vd.phases || [])[1] || {}, price2 = ((ph2.pricing || {}).price_money || {}).amount, phaseOk = ki.after ? ph.periods === ki.periods && price2 === ki.after : (vd.phases || []).length <= 1;
    out.push({ plan: vd.name || k, price: price, careRate: price2 || null, ok: price === want && phaseOk && ph.cadence === 'MONTHLY' && vd.monthly_billing_anchor_date === 1 && vd.can_prorate !== true, billingDay: vd.monthly_billing_anchor_date, cadence: ph.cadence, prorate: !!vd.can_prorate });
  });
  var loc = sq_('get', '/v2/locations/' + encodeURIComponent(sqLocation_(env)), null, env).location || {};
  return { ok: true, env: env, location: { id: loc.id, name: loc.name, status: loc.status, currency: loc.currency, country: loc.country, cardProcessing: (loc.capabilities || []).indexOf('CREDIT_CARD_PROCESSING') >= 0 }, plans: out };
}


/* ================= OUTREACH (owner accounts only) =================
   Cold email done by hand, at human volume: the system finds businesses in any
   town, checks their website, builds each a demo of its own site and writes a
   personal email. An owner sends each one from their own inbox (one tap) and marks
   it sent; follow-ups come due on day 3 and day 8. Every email carries the LLC's
   postal address and a one-click unsubscribe (CAN-SPAM). Unsubscribed addresses
   are never shown again. Nothing here sends email by itself. */
var OUT_COLS = ['Id', 'Business', 'Type', 'City', 'Website', 'Email', 'Issue', 'Demo', 'Status', 'Added', 'Sent', 'Step', 'Next', 'Notes', 'Token', 'Phone'];
var OUT_FOLLOW = [3, 5]; // days after email 1 for email 2, then after email 2 for email 3
function outSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('Outreach');
  if (!sh) { sh = ss.insertSheet('Outreach'); sh.appendRow(OUT_COLS); sh.setFrozenRows(1); }
  return sh;
}
function outAll_() {
  var sh = outSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, OUT_COLS.length).getValues().map(function (r, i) {
    var o = { row: i + 2 }; OUT_COLS.forEach(function (c, j) { var v = r[j]; o[c.toLowerCase()] = v instanceof Date ? v.toISOString().slice(0, 10) : v; }); o.step = Number(o.step) || 0; return o;
  });
}
function outSet_(sh, row, field, val) { sh.getRange(row, OUT_COLS.indexOf(field) + 1).setValue(val); }
function outSettings_() { var p = authProps_(); return { address: p.getProperty('OUT_ADDRESS') || '', daily: Number(p.getProperty('OUT_DAILY') || 25), from: p.getProperty('OUT_FROM') || 'Kruz Kitelinger' }; }
function outGeo_(city, state) {
  var key = (city + ',' + state).toLowerCase().replace(/[^a-z, ]/g, ''), p = authProps_(), m = {};
  try { m = JSON.parse(p.getProperty('OUT_GEO') || '{}'); } catch (e) {}
  if (m[key]) return m[key];
  var r = UrlFetchApp.fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&city=' + encodeURIComponent(city) + '&state=' + encodeURIComponent(state),
    { muteHttpExceptions: true, headers: { 'User-Agent': 'RiverbendLeads/1.0 (riverbendwebco.com)' } });
  if (r.getResponseCode() !== 200) return null;
  var a = (JSON.parse(r.getContentText() || '[]') || [])[0];
  if (!a || !a.boundingbox) return null;
  var b = a.boundingbox.map(Number); // [south, north, west, east]
  // keep it to the town itself (cap at about 25 km across)
  var lat = (b[0] + b[1]) / 2, lon = (b[2] + b[3]) / 2, dy = Math.min((b[1] - b[0]) / 2, 0.11), dx = Math.min((b[3] - b[2]) / 2, 0.15);
  var bbox = [(lat - dy).toFixed(3), (lon - dx).toFixed(3), (lat + dy).toFixed(3), (lon + dx).toFixed(3)].join(',');
  m[key] = bbox; try { p.setProperty('OUT_GEO', JSON.stringify(m).slice(0, 8500)); } catch (e2) {}
  return bbox;
}
function outIssue_(l) {
  var t = (l.issues || []).join(' ').toLowerCase();
  if (/phone/.test(t)) return 'it doesn’t adjust to phone screens, and most people look you up on their phone';
  if (/https|secure/.test(t)) return 'it doesn’t load securely (no https), so some browsers show visitors a “Not secure” warning';
  var y = t.match(/not updated since (\d{4})/); if (y) return 'it hasn’t been updated since ' + y[1];
  if (/facebook/.test(t)) return 'right now customers mostly find you through Facebook, which hides your hours behind a login for a lot of people';
  if (/no website/.test(t)) return 'I couldn’t find a website for you when I searched';
  return '';
}
// Which of the 4 sample sites on riverbendwebco.com fits this business (no per-business demo).
var OUT_SAMPLES = { pub: 'a neighborhood bar', lounge: 'a restaurant', trade: 'a local service business', salon: 'a salon and boutique', auto: 'an auto shop', realtor: 'a real estate agent' };
function outStyle_(type) {
  var t = String(type || '').toLowerCase();
  if (/hair|salon|barber|beauty|nail|spa|cosmetic|boutique|cloth|apparel|fashion|jewel|gift|florist|bridal/.test(t)) return 'salon';
  if (/realtor|real estate|realty|broker/.test(t)) return 'realtor';
  if (/\bauto|\bcar (repair|wash|dealer|care)|\bcars?\b|mechanic|collision|body shop|garage|\btires?\b|muffler|transmission|lube|oil change|towing|tow service|dealership|motor/.test(t)) return 'auto';
  if (/bar|pub|tavern|saloon|brew|winer|distill|nightclub|lounge/.test(t)) return 'pub';
  if (/restaurant|cafe|coffee|food|pizza|bbq|barbecue|diner|bakery|grill|juice|ice cream|deli|burger|taco|sandwich/.test(t)) return 'lounge';
  return 'trade';
}
function outSampleKey_(o) { var st = outStyle_(o.type); return st !== 'trade' || !OUT_SAMPLES[o.demo] ? st : o.demo; }
var OUT_DEMO = { pub: 'sample-bar', lounge: 'sample-restaurant', trade: 'sample-trade', auto: 'sample-auto', realtor: 'sample-realtor' };
function outSampleUrl_(o) { var k = outSampleKey_(o); return OUT_DEMO[k] ? 'https://' + SITE + '/demo/?d=' + OUT_DEMO[k] : 'https://' + SITE + '/?preview=' + k; }
function outUnsubUrl_(o) { return 'https://' + SITE + '/unsubscribe/#' + o.token; }
function outDraft_(o, step, cfg) {
  var st = outSampleKey_(o), demo = outSampleUrl_(o), host = hostOf_(o.website || '');
  var custom = 'It’s a sample. Your site would be designed from scratch around ' + o.business + ': your name, photos, colors, ' +
    (st === 'realtor' ? 'listings, areas you serve' : st === 'trade' || st === 'auto' ? 'services' : st === 'salon' ? 'services and prices' : 'menu') + ', and whatever features you want.';
  var sig = '\n\n' + cfg.from + '\nOwner, Riverbend Web Co.\n(608) 306-0135 · riverbendwebco.com';
  var foot = '\n\n---\nBusiness inquiry from Riverbend Web Co. · ' + (cfg.address || '[MAILING ADDRESS NEEDED]') +
    '\nNot interested? Unsubscribe: ' + outUnsubUrl_(o);
  var poss = /s$/i.test(o.business) ? o.business + '\u2019' : o.business + '\u2019s';
  var subj, body;
  if (step === 1) {
    subj = 'Question about ' + poss + ' website';
    body = 'Hi ' + o.business + ' team,\n\nI’m ' + cfg.from.split(' ')[0] + ', owner of Riverbend Web Co., a veteran-owned web design team in Dubuque, Iowa. ' +
      'We combine military cybersecurity experience with modern web development, so the sites we build are secure and professionally done.\n\n' +
      (o.issue ? 'I was looking at ' + (host || 'your website') + ' and noticed ' + o.issue + '.' : 'I was looking for ' + o.business + ' online and thought you could use a stronger website.') +
      '\n\nHere’s an example of a site we build for ' + OUT_SAMPLES[st] + ':\n' + demo + '\n\n' + custom +
      ' It works on phones, and we can have yours live in about a week, starting at $0 down.\n\nWant me to put together a free preview with your own name and info on it?';
  } else if (step === 2) {
    subj = 'Re: Question about ' + poss + ' website';
    body = 'Hi again,\n\nJust making sure this reached you. Here’s the example site again:\n' + demo +
      '\n\nEvery site we build is fully custom, so yours would look and work the way you want. Happy to put together a free preview for ' + o.business + ', or walk you through it in five minutes by phone.';
  } else {
    subj = 'Re: Question about ' + poss + ' website';
    body = 'Last note from me. If a new website isn’t a priority right now, no problem, and I won’t keep emailing. If that changes, just reply and I’ll put together a free preview for ' + o.business + '.\n\nExample site: ' + demo;
  }
  return { subject: subj, body: body + sig + foot };
}
function outView_(o, cfg, today) {
  var step = o.step + 1, d = step <= 3 && o.email ? outDraft_(o, step, cfg) : null;
  return { id: o.id, business: o.business, type: o.type, city: o.city, website: o.website, email: o.email, phone: o.phone, issue: o.issue, demo: outSampleKey_(o), sample: outSampleUrl_(o),
    status: o.status, sent: o.sent, step: o.step, next: o.next, notes: o.notes, due: o.status === 'Ready' || (o.status === 'Waiting' && o.next && o.next <= today),
    draft: d, nextStep: step };
}
function outreach_(d, me) {
  var tz = Session.getScriptTimeZone() || 'America/Chicago', today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), cfg = outSettings_();
  switch (d.action) {
    case 'outreach_find': {
      var city = clip_(d.city, 60), st = String(d.state || '').trim().toUpperCase(), q = clip_(d.q, 60);
      if (!city || !/^[A-Z]{2}$/.test(st) || !q) return { ok: false, error: 'bad', detail: 'Enter a town, a 2-letter state and a type of business.' };
      var bbox = outGeo_(city, st);
      if (!bbox) return { ok: false, error: 'geo', detail: 'Could not find ' + city + ', ' + st + ' on the map.' };
      // noSearch: skip the slow web search for businesses with no website (no email to reach them by)
      var r = leadsFindFree_({ q: q, city: city + ', ' + st, state: st, bbox: bbox, noSearch: true });
      if (!r.ok) return r;
      var have = {}, sup = {};
      outAll_().forEach(function (o) { have[o.id] = o.status; if (o.status === 'Unsubscribed' && o.email) sup[String(o.email).toLowerCase()] = 1; });
      var leads = r.leads.filter(function (l) { return l.kind !== 'chain'; }).map(function (l) {
        return { id: l.id, name: l.name, type: l.type, phone: l.phone, website: l.website, address: l.address, city: l.city, kind: l.kind, issues: l.issues, email: l.email && !sup[l.email.toLowerCase()] ? l.email : '', maps: l.maps, ptype: l.ptype, hours: l.hours, outreach: have[l.id] || '' };
      });
      return { ok: true, query: r.query, leads: leads, counts: r.counts };
    }
    case 'outreach_add': {
      var l = d.lead || {}; if (!l.id || !l.name) return { ok: false, error: 'bad' };
      var all = outAll_(); if (all.some(function (o) { return o.id === l.id; })) return { ok: false, error: 'dup', detail: 'Already in the outreach list.' };
      var email = String(l.email || '').toLowerCase().trim();
      if (!email && l.website && !LEADS_SOCIAL.test(hostOf_(l.website))) { try { var sc = scanSite_(l.website); if (sc.ok && sc.found && sc.found.email) email = String(sc.found.email).toLowerCase().trim(); } catch (es) {} }
      if (email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(email)) email = '';
      if (email && all.some(function (o) { return o.status === 'Unsubscribed' && String(o.email).toLowerCase() === email; })) email = '';
      var row = [l.id, clip_(l.name, 120), clip_(l.type, 60), clip_(l.city, 60), clip_(l.website, 300), email, outIssue_(l), outStyle_(l.type), email ? 'Ready' : 'No email', today, '', 0, '', '', authRand_().slice(0, 24), clip_(l.phone, 30)];
      var lock = LockService.getScriptLock(); lock.waitLock(15000);
      try { outSheet_().appendRow(row.map(function (v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; })); } finally { lock.releaseLock(); }
      return { ok: true, status: row[8], email: email, sample: row[7] };
    }
    case 'outreach_list': {
      var list = outAll_().map(function (o) { return outView_(o, cfg, today); });
      var sentToday = outAll_().filter(function (o) { return String(o.notes).indexOf('sent ' + today) >= 0; }).length;
      var st2 = {}; list.forEach(function (o) { st2[o.status] = (st2[o.status] || 0) + 1; });
      return { ok: true, items: list, today: today, sentToday: sentToday, daily: cfg.daily, addressSet: !!cfg.address, address: cfg.address, from: cfg.from, counts: st2 };
    }
    case 'outreach_sent': {
      if (!cfg.address) return { ok: false, error: 'address', detail: 'Add your mailing address in Settings first. Every cold email must include it.' };
      var sh = outSheet_(), o = outAll_().filter(function (x) { return x.id === String(d.id); })[0];
      if (!o) return { ok: false, error: 'notfound' };
      if (o.status === 'Unsubscribed') return { ok: false, error: 'unsub' };
      var n = o.step + 1; if (n > 3) return { ok: false, error: 'done' };
      var sentNow = outAll_().filter(function (x) { return String(x.notes).indexOf('sent ' + today) >= 0; }).length;
      if (sentNow >= cfg.daily) return { ok: false, error: 'daily', detail: 'Daily limit of ' + cfg.daily + ' reached. Sending more from one inbox can get it blocked. Continue tomorrow.' };
      outSet_(sh, o.row, 'Step', n); outSet_(sh, o.row, 'Sent', today); outSet_(sh, o.row, 'Status', n >= 3 ? 'No reply' : 'Waiting');
      var nx = n < 3 ? addDays_(today, OUT_FOLLOW[n - 1]) : '';
      outSet_(sh, o.row, 'Next', nx);
      outSet_(sh, o.row, 'Notes', String(o.notes || '') + (o.notes ? '; ' : '') + 'email ' + n + ' sent ' + today + ' by ' + me.name);
      return { ok: true };
    }
    case 'outreach_status': {
      var ok = ['Replied', 'Interested', 'Not interested', 'Won', 'Bounced', 'Ready', 'Waiting'];
      if (ok.indexOf(d.status) < 0) return { ok: false, error: 'bad' };
      var sh3 = outSheet_(), o3 = outAll_().filter(function (x) { return x.id === String(d.id); })[0];
      if (!o3) return { ok: false, error: 'notfound' };
      if (o3.status === 'Unsubscribed') return { ok: false, error: 'unsub' };
      outSet_(sh3, o3.row, 'Status', d.status); if (d.status !== 'Waiting') outSet_(sh3, o3.row, 'Next', '');
      if (d.email !== undefined) { var em = String(d.email || '').toLowerCase().trim(); if (em && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(em)) return { ok: false, error: 'email' }; outSet_(sh3, o3.row, 'Email', em); }
      return { ok: true };
    }
    case 'outreach_settings': {
      var p = authProps_();
      if (d.address !== undefined) { var ad = clip_(d.address, 200); if (ad && ad.length < 10) return { ok: false, error: 'bad', detail: 'Enter the full mailing address.' }; p.setProperty('OUT_ADDRESS', ad); }
      if (d.daily !== undefined) p.setProperty('OUT_DAILY', String(Math.max(1, Math.min(50, Math.round(Number(d.daily) || 25)))));
      if (d.from !== undefined && clip_(d.from, 60)) p.setProperty('OUT_FROM', clip_(d.from, 60));
      return { ok: true, settings: outSettings_() };
    }
  }
  return { ok: false, error: 'unknown' };
}
function outUnsub_(t) {
  if (!/^[a-f0-9]{24}$/.test(t)) return { ok: false, error: 'bad' };
  var sh = outSheet_(), all = outAll_(), o = all.filter(function (x) { return x.token === t; })[0];
  if (!o) return { ok: false, error: 'notfound' };
  var em = String(o.email || '').toLowerCase();
  all.forEach(function (x) { if (x.row === o.row || (em && String(x.email).toLowerCase() === em)) { outSet_(sh, x.row, 'Status', 'Unsubscribed'); outSet_(sh, x.row, 'Next', ''); outSet_(sh, x.row, 'Notes', clip_((String(x.notes || '') + ' unsubscribed ' + Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd HH:mm')).trim(), 500)); } });
  return { ok: true, business: o.business };
}

/* ===================== RESTAURANT ONLINE ORDERING (restaurant site -> Square POS, sales, rewards) =====================
   Public actions (rest_*): config, rewards sign-in by phone or email code, place order, order status.
   Owner actions (restaurant_*, owners only): sales dashboard, Square settings, test status buttons.
   Prices, tax, delivery fee and rewards are always computed here, never trusted from the browser.
   Test mode uses Square's sandbox. If the restaurant has not given a sandbox key yet, Riverbend's own
   SANDBOX key is used for testing. The live (production) key is only ever the restaurant's own. */
var REST_V = '2026-12-09a';
var REST_SITES = {
  'test-restaurant-demo': { name: 'Cortelli’s', town: 'Dubuque', tax: 7, prep: 20, menu: [
    ['Starters', 'Garlic Bread', 700], ['Starters', 'Bruschetta', 1000], ['Starters', 'Caesar Salad', 900], ['Starters', 'Fried Calamari', 1300],
    ['Pasta', 'Spaghetti & Meatballs', 1700], ['Pasta', 'Fettuccine Alfredo', 1600], ['Pasta', 'Lasagna', 1800], ['Pasta', 'Penne alla Vodka', 1600],
    ['Pasta', 'Pappardelle Bolognese', 1900], ['Pasta', 'Linguine with Clams', 2100],
    ['Pizza', 'Margherita', 1500], ['Pizza', 'Pepperoni', 1600], ['Pizza', 'Supreme', 1800],
    ['Subs', 'Meatball Sub', 1200], ['Subs', 'Chicken Parm Sub', 1300], ['Subs', 'Italian Sub', 1200],
    ['Desserts', 'Tiramisu', 800], ['Desserts', 'Cannoli', 600],
    ['Drinks', 'Soft Drink', 300], ['Drinks', 'Iced Tea', 300], ['Drinks', 'Italian Soda', 400]] },
  'kabob-boys-ordering': { name: 'Kabob Boys', town: 'Frederick', state: 'MD', tax: 6, prep: 20, pos: 'clover',
    pickup: { name: 'Kabob Boys', addr: '4 McCain Dr, Frederick, MD', phone: '+13019694266' }, menu: [
    ["From The Grill", "#1 Boneless Chicken Kabob", 1575],
    ["From The Grill", "#2 Chicken Tikka", 1575],
    ["From The Grill", "#3 Ground Chicken Seekh Kabob", 1525],
    ["From The Grill", "#4 Chicken Combo Platter", 2275],
    ["From The Grill", "#5 Chicken Chapli Kabob", 1525],
    ["From The Grill", "#6 Beef Seekh Kabob (Kobideh)", 1675],
    ["From The Grill", "#7 Beef Chapli Kabob", 1675],
    ["From The Grill", "#8 Lamb Shish Kabob", 2075],
    ["From The Grill", "#9 Grilled Veggies", 1375],
    ["From The Grill", "#10 Lamb & Chicken Kabob", 2675],
    ["From The Grill", "#11 Lamb & Beef Kabob", 2525],
    ["House Specials", "Chicken Karahi (Boneless)", 2975],
    ["House Specials", "Butter Chicken", 1775],
    ["House Specials", "Kabob Karahi", 2525],
    ["House Specials", "Beef Tawa Qeema", 2425],
    ["House Specials", "Chicken Tawa Qeema", 2025],
    ["House Specials", "Chicken Biryani", 1425],
    ["House Specials", "Lamb Karahi", 3995],
    ["House Specials", "Lamb Biryani", 1775],
    ["House Specials", "Family Platter", 6075],
    ["House Specials", "Boys Family Feast", 8475],
    ["House Specials", "Kabob Wraps", 1200],
    ["Lunch Special", "Make A Plate", 1375],
    ["Lunch Special", "The Boys Chicken Over Rice", 1175],
    ["Lunch Special", "Mediterranean Charred Tikka Salad Platter", 1400],
    ["Sides", "Chana (Chickpeas)", 500],
    ["Sides", "Samosa", 500],
    ["Sides", "Samosa Chaat", 800],
    ["Sides", "Regular Naan", 250],
    ["Sides", "Garlic Naan", 350],
    ["Sides", "Cheese Naan", 600],
    ["Sides", "Sesame Naan", 350],
    ["Sides", "Nutella Naan", 700],
    ["Sides", "Chicken Qeema Naan", 700],
    ["Sides", "Beef Qeema Naan", 850],
    ["Sides", "Boy's House Salad", 699],
    ["Sides", "French Fries", 400],
    ["Sides", "Chicken Tenders & Fries", 1000],
    ["Sides", "Rice", 500],
    ["Add a Skewer", "Chicken Kabob", 800],
    ["Add a Skewer", "Chicken Tikka", 800],
    ["Add a Skewer", "Chicken Seekh Kabob", 400],
    ["Add a Skewer", "Beef Seekh Kabob", 500],
    ["Add a Skewer", "Lamb Shish Kabob", 1200],
    ["Add a Skewer", "Beef Chapli Kabob (EACH)", 500],
    ["Add a Skewer", "Chicken Chapli Kabob", 500],
    ["Add a Skewer", "Chicken Cheese Kabob", 450],
    ["Add a Skewer", "Grilled Veggie Kabob", 800],
    ["Sauces", "Green Sauce (Spicy)", 100],
    ["Sauces", "Taziski Sauce", 100],
    ["Sauces", "Tamarind Sauce", 100],
    ["Sauces", "Harissa (Spicy)", 100],
    ["Desserts", "Baklava", 400],
    ["Desserts", "Gulab Jamun", 400],
    ["Desserts", "Combo (Baklava & Tea)", 700],
    ["Drinks", "Mango Lassi", 500],
    ["Drinks", "Sweet Lassi", 500],
    ["Drinks", "Salted Lassi", 500],
    ["Drinks", "Can Soda", 200],
    ["Drinks", "Water Bottle", 200],
    ["Drinks", "Karak Chai", 350],
    ["Drinks", "Green Tea", 300],
    ["Drinks", "Moroccan Mint Tea", 350],
    ["Drinks", "Juice", 300]],
    rewards: [
      { id: 'naan', pts: 30, label: 'Free garlic naan', names: /^garlic naan$/i },
      { id: 'drink', pts: 40, label: 'Free mango lassi', names: /^mango lassi$/i },
      { id: 'samosa', pts: 60, label: 'Free samosas', names: /^samosa$/i },
      { id: 'grill', pts: 180, label: 'Free grill plate', group: 'From The Grill' }] }
};
var REST_REWARDS = [
  { id: 'drink', pts: 40, label: 'Free soft drink', names: /^(soft drink|iced tea|italian soda)$/i },
  { id: 'dessert', pts: 80, label: 'Free tiramisu', names: /^tiramisu$/i },
  { id: 'sub', pts: 120, label: 'Free sub', group: 'Subs' },
  { id: 'pasta', pts: 180, label: 'Free pasta dinner', group: 'Pasta' }
];
var REST_PROV = { uber: 'Uber' }; // all delivery runs on the Uber network; customers just choose Delivery
var REST_TIPS = [0, 15, 18, 20];
/* Rewards & Text Terms version shown next to the sign-in box. Any wording change on the page needs a new version here too. */
var REST_TERMS_V = 'RT-2026-11-30';
var REST_TEST_CODE = '1111'; // test (sandbox) mode only
var REST_SESSION_SEC = 1800; // a sign-in lasts one visit (30 min) and ends when an order is placed

function restToday_() { return Utilities.formatDate(new Date(), 'America/Chicago', 'yyyy-MM-dd'); }
function restRewards_(site) { var c = REST_SITES[site]; return (c && c.rewards) || REST_REWARDS; }
function restSite_(s) { s = String(s || ''); return REST_SITES[s] ? { id: s, cfg: REST_SITES[s] } : null; }
function restEnv_() { return PropertiesService.getScriptProperties().getProperty('REST_ENV') === 'production' ? 'production' : 'sandbox'; }
function restProp_(k, env) { return PropertiesService.getScriptProperties().getProperty('REST_' + k + '_' + env.toUpperCase()) || ''; }
/* Square connection for the restaurant. Sandbox falls back to Riverbend's sandbox (test only); production never falls back. */
function restConn_(env) {
  env = env || restEnv_();
  var tok = restProp_('TOKEN', env), app = restProp_('APP', env), loc = restProp_('LOC', env), own = !!tok;
  if (env === 'sandbox' && !tok) { tok = sqProp_('TOKEN', 'sandbox'); app = app || sqProp_('APP', 'sandbox'); loc = loc || (tok ? sqLocation_('sandbox') : ''); }
  return { env: env, token: tok, app: app, loc: loc, own: own, ready: !!(tok && app && loc) };
}
function restSq_(c, method, path, body) { return sq_(method, path, body, c.env, c.token); }
function restLimit_(k, max, sec) {
  var c = CacheService.getScriptCache(), key = 'rl_' + sha256Hex_(k).slice(0, 32), n = Number(c.get(key) || 0);
  if (n >= max) return false; c.put(key, String(n + 1), sec); return true;
}
function restContact_(v) {
  v = String(v || '').trim().toLowerCase();
  if (/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/.test(v)) return { kind: 'email', v: v };
  var d = v.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 ? { kind: 'phone', v: d } : null;
}
function restHash_(s) { var x = 2166136261; Array.from(String(s)).forEach(function (c) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); }); return x >>> 0; }
/* Same estimate the page shows in test mode. Live pricing is Uber Direct's real quote for the address. */
function restQuote_(addr) {
  addr = String(addr || '').slice(0, 120);
  if (!/\d[\dA-Za-z\-\/]*\s+\S+/.test(addr)) return null;
  var miles = 1.2 + (restHash_(addr.toLowerCase().replace(/\s+/g, ' ').trim()) % 470) / 100;
  var base = Math.min(10.99, 6.99 + Math.max(0, miles - 1.5) * 0.9);
  var r = function (f) { f = Math.floor(f) + 0.99; return Math.min(10.99, Math.max(6.49, f)); };
  var dd = r(base), ub = dd <= 6.99 ? 7.49 : Math.round((dd - 0.5) * 100) / 100;
  return { miles: Math.round(miles * 10) / 10, uber: { fee: Math.round(ub * 100), eta: 24 + Math.round(miles * 3.4) } };
}

/* ---------- Uber Direct (real courier quote + booking) ----------
   Keys (Customer ID, Client ID, Client secret) are entered by the owner on /restaurant and live only in Script Properties.
   Whether they are test or production keys is decided by Uber (test keys never send a real courier).
   When connected, delivery is Uber only: the fee the customer pays is Uber's real quote for that address, and the courier is
   booked by the owner from /restaurant AFTER the payment is confirmed in Clover (never automatically from a browser redirect). */
function uberProps_() {
  var p = PropertiesService.getScriptProperties();
  return { cust: p.getProperty('UBER_CUSTOMER_ID') || '', id: p.getProperty('UBER_CLIENT_ID') || '', secret: p.getProperty('UBER_CLIENT_SECRET') || '' };
}
function uberReady_(S) { var u = uberProps_(); return !!(u.cust && u.id && u.secret && (!S || (S.cfg.pickup && S.cfg.pickup.addr))); }
function uberToken_(fresh) {
  var cache = CacheService.getScriptCache(), hit = fresh ? '' : cache.get('ub_tok');
  if (hit) return { ok: true, token: hit };
  var u = uberProps_(); if (!(u.id && u.secret)) return { ok: false, error: 'uber', detail: 'No Uber keys saved.' };
  var r = UrlFetchApp.fetch('https://auth.uber.com/oauth/v2/token', { method: 'post', muteHttpExceptions: true,
    payload: { client_id: u.id, client_secret: u.secret, grant_type: 'client_credentials', scope: 'eats.deliveries' } });
  var code = r.getResponseCode(), j = {}; try { j = JSON.parse(r.getContentText()); } catch (e) {}
  if (code !== 200 || !j.access_token) return { ok: false, error: 'uber', detail: 'Uber said ' + code + (j.error ? ' ' + String(j.error).slice(0, 80) : '') };
  cache.put('ub_tok', j.access_token, Math.max(60, Math.min(21000, Number(j.expires_in || 3600) - 300)));
  return { ok: true, token: j.access_token };
}
function uberApi_(method, path, body) {
  var t = uberToken_(); if (!t.ok) return { ok: false, status: 0, data: {}, text: t.detail || 'token' };
  var o = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + t.token, accept: 'application/json' } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch('https://api.uber.com/v1/customers/' + encodeURIComponent(uberProps_().cust) + path, o), code = r.getResponseCode(), txt = r.getContentText(), j = {}; try { j = JSON.parse(txt); } catch (e) {}
  if (code === 401) CacheService.getScriptCache().remove('ub_tok');
  return { ok: code >= 200 && code < 300, status: code, data: j, text: String(txt).slice(0, 300) };
}
/* The drop-off can be anywhere Uber delivers (Maryland and beyond; Uber decides the radius). A bare "123 Main St" is ambiguous, so
   the customer must give a city or a ZIP (needcity). With a ZIP or a state the address is sent exactly as typed; a city with no
   state gets Maryland added. Commas, case and "1814a" style house numbers are all fine. */
var UBER_STATES = 'AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|Maryland|Virginia|West Virginia|Delaware|Pennsylvania|District of Columbia';
var UBER_STATE_END = new RegExp('(?:^|[\\s,])(?:' + UBER_STATES + ')\\s*$', 'i');
function uberCityOk_(addr) {
  if (/\b\d{5}\b/.test(addr)) return true;
  var rest = addr.replace(UBER_STATE_END, '').replace(/[,\s]+$/, ''), parts = rest.split(',');
  return (parts.length >= 2 && parts[1].trim().length > 0) || rest.split(/\s+/).length >= 4;
}
function uberDropoff_(S, addr) {
  addr = String(addr || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!/\d[\dA-Za-z\-\/]*\s+\S+/.test(addr)) return '';
  if (!/\b\d{5}\b/.test(addr) && !UBER_STATE_END.test(addr)) addr += ', ' + (S.cfg.state || 'MD');
  return addr;
}
/* Real Uber Direct quote for the restaurant -> address. Same address = same answer for 5 minutes (page and order agree). */
function uberQuote_(S, addr) {
  var drop = uberDropoff_(S, addr); if (!drop) return { ok: false, error: 'address' };
  if (!uberCityOk_(drop)) return { ok: false, error: 'needcity' };
  var cache = CacheService.getScriptCache(), ck = 'uq_' + sha256Hex_(S.id + '|' + drop.toLowerCase()).slice(0, 32), hit = cache.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var r = uberApi_('post', '/delivery_quotes', { pickup_address: S.cfg.pickup.addr, dropoff_address: drop });
  var out;
  if (r.ok && r.data && r.data.id && Number(r.data.fee) >= 0) {
    out = { ok: true, id: r.data.id, fee: Math.round(Number(r.data.fee)), eta: Math.max(15, Math.round(Number(r.data.duration || 30))), drop: drop };
    cache.put(ck, JSON.stringify(out), 300);
  } else {
    var code = String((r.data && r.data.code) || '');
    out = { ok: false, error: /undeliverable|address|distance|invalid_params/i.test(code + r.text) ? 'undeliverable' : 'courier', detail: r.status + ' ' + r.text };
  }
  return out;
}
/* Owner action: book the Uber courier for one paid (or pay-on-delivery) order. One booking per order. */
function restUberBook_(S, d) {
  if (!uberReady_(S)) return { ok: false, error: 'notready' };
  var no = String(d.no || ''); if (!/^[A-Z0-9]{4,10}$/.test(no)) return { ok: false, error: 'bad' };
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS), n = sh.getLastRow(); if (n < 2) return { ok: false, error: 'notfound' };
    var from = Math.max(2, n - 300), vals = sh.getRange(from, 3, n - from + 1, 20).getValues(), row = -1, rec = null;
    for (var i = vals.length - 1; i >= 0; i--) { if (String(vals[i][0]) === no) { try { rec = JSON.parse(vals[i][19]); } catch (e) {} if (rec && rec.site === S.id) { row = from + i; break; } rec = null; } }
    if (!rec) return { ok: false, error: 'notfound' };
    if (rec.mode !== 'delivery' || rec.prov !== 'uber') return { ok: false, error: 'notuber' };
    if (!rec.paid && !rec.payAt) return { ok: false, error: 'unpaid' };
    if (rec.uber && rec.uber.id) return { ok: true, already: true, uber: rec.uber };
    var pk = S.cfg.pickup, drop = uberDropoff_(S, rec.addr); if (!drop) return { ok: false, error: 'address' };
    var q = uberQuote_(S, rec.addr); if (!q.ok) return { ok: false, error: q.error, detail: q.detail };
    var cn = rec.cn || 'Customer', cp = String(rec.cp || '').replace(/\D/g, '');
    var items = rec.lines.slice(0, 20).map(function (l) { return { name: String(l.name).slice(0, 60), quantity: Math.max(1, Math.min(99, Number(l.qty) || 1)), size: 'small' }; });
    var r = uberApi_('post', '/deliveries', { quote_id: q.id, pickup_name: pk.name, pickup_address: pk.addr, pickup_phone_number: pk.phone,
      dropoff_name: cn, dropoff_address: drop, dropoff_phone_number: cp.length === 10 ? '+1' + cp : '+' + cp,
      manifest_items: items, manifest_reference: 'WEB-' + no, external_id: 'WEB-' + no, idempotency_key: S.id + '-' + no,
      pickup_notes: 'Web order #' + no + '. Ask for the Uber order at the counter.', dropoff_notes: rec.notes ? String(rec.notes).slice(0, 200) : '' });
    if (!r.ok || !r.data.id) return { ok: false, error: 'uber', detail: r.status + ' ' + r.text };
    rec.uber = { id: r.data.id, fee: Math.round(Number(r.data.fee || q.fee)), status: String(r.data.status || 'pending'), url: String(r.data.tracking_url || ''), live: r.data.live_mode !== false, at: new Date().toISOString() };
    sh.getRange(row, 22).setValue(JSON.stringify(rec)); sh.getRange(row, 5).setValue('Uber Direct ' + rec.uber.id);
    return { ok: true, uber: rec.uber };
  } finally { lock.releaseLock(); }
}
function restUberStatus_(S, d) {
  var id = String(d.id || ''); if (!/^del_[A-Za-z0-9_\-]{6,60}$/.test(id)) return { ok: false, error: 'bad' };
  var r = uberApi_('get', '/deliveries/' + id); if (!r.ok) return { ok: false, error: 'uber', detail: r.status + ' ' + r.text };
  var c = r.data.courier || {};
  return { ok: true, status: String(r.data.status || ''), url: String(r.data.tracking_url || ''), courier: c.name ? String(c.name).split(' ')[0] : '', pickupEta: r.data.pickup_eta || '', dropoffEta: r.data.dropoff_eta || '' };
}

/* ---------- Live delivery tracking for the customer ----------
   The customer's page asks for status with its private order key. If an Uber courier was booked for that order, this returns what the
   map needs: the courier's first name, vehicle and live position, plus pickup and drop-off points. Nothing here lets a customer see
   anyone else's order, and no phone numbers or last names are returned. Responses are cached for a few seconds so polling stays cheap. */
function geoPoint_(addr) {
  addr = String(addr || '').trim(); if (!addr) return null;
  var cache = CacheService.getScriptCache(), ck = 'geo_' + sha256Hex_(addr.toLowerCase()).slice(0, 40), hit = cache.get(ck);
  if (hit) { try { var o = JSON.parse(hit); return o.n ? null : o; } catch (e) {} }
  var out = null;
  try {
    var r = UrlFetchApp.fetch('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=' + encodeURIComponent(addr), { muteHttpExceptions: true });
    if (r.getResponseCode() === 200) {
      var m = (((JSON.parse(r.getContentText()) || {}).result || {}).addressMatches || [])[0];
      if (m && m.coordinates && isFinite(m.coordinates.y) && isFinite(m.coordinates.x)) out = { lat: Math.round(m.coordinates.y * 1e6) / 1e6, lng: Math.round(m.coordinates.x * 1e6) / 1e6 };
    }
  } catch (e) {}
  cache.put(ck, JSON.stringify(out || { n: 1 }), out ? 21600 : 600);
  return out;
}
function uberPt_(o) {
  if (!o) return null;
  var l = o.location || o, la = Number(l.latitude != null ? l.latitude : l.lat), ln = Number(l.longitude != null ? l.longitude : (l.lng != null ? l.lng : l.lon));
  return isFinite(la) && isFinite(ln) && (la || ln) ? { lat: Math.round(la * 1e6) / 1e6, lng: Math.round(ln * 1e6) / 1e6 } : null;
}
/* Uber's status words, in the order a delivery moves through them. */
var UBER_STAGE = { pending: 1, pickup: 2, pickup_complete: 3, dropoff: 3, delivered: 4 };
function restDeliveryLive_(S, rec) {
  if (!rec || !rec.uber || !rec.uber.id || !/^del_[A-Za-z0-9_\-]{6,60}$/.test(String(rec.uber.id))) return null;
  var cache = CacheService.getScriptCache(), ck = 'ubt_' + rec.uber.id, hit = cache.get(ck);
  if (hit) { try { return JSON.parse(hit); } catch (e) {} }
  var r = uberApi_('get', '/deliveries/' + rec.uber.id);
  if (!r.ok || !r.data) return { status: String(rec.uber.status || ''), stage: UBER_STAGE[rec.uber.status] || 1, url: '', courier: null, pickup: null, dropoff: null };
  var d = r.data, c = d.courier || {}, st = String(d.status || '').toLowerCase();
  var pk = uberPt_(d.pickup) || geoPoint_(S && S.cfg && S.cfg.pickup && S.cfg.pickup.addr);
  var dp = uberPt_(d.dropoff) || geoPoint_(uberDropoff_(S, rec.addr));
  var out = { status: st, stage: st === 'canceled' || st === 'returned' ? -1 : (UBER_STAGE[st] != null ? UBER_STAGE[st] : 1),
    url: /^https:\/\//.test(String(d.tracking_url || '')) ? String(d.tracking_url) : '',
    courier: c.name ? { name: String(c.name).split(' ')[0].slice(0, 20), vehicle: String(c.vehicle_type || '').slice(0, 20), pos: uberPt_(c.location) } : null,
    pickup: pk, dropoff: dp, pickupEta: d.pickup_eta || '', dropoffEta: d.dropoff_eta || '' };
  cache.put(ck, JSON.stringify(out), st === 'delivered' || st === 'canceled' ? 300 : 8);
  return out;
}

/* ---------- storage ---------- */
var REST_ORDER_HEADERS = ['Time', 'Restaurant', 'Order #', 'Type', 'Courier', 'Customer', 'Phone', 'Email', 'Items', 'Food', 'Reward', 'Tax', 'Delivery fee', 'Tip', 'Total', 'Points', 'Square order', 'Square payment', 'Receipt', 'Mode', 'Status key', 'Data'];
var REST_MEMBER_HEADERS = ['Member', 'Restaurant', 'Phone', 'Email', 'Points', 'Lifetime points', 'Joined', 'Last order', 'Mode', 'Data'];
function restSheet_(name, headers) {
  var ss = ss_(), sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(headers); sh.setFrozenRows(1); sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF'); }
  return sh;
}
function restSafe_(s) { s = String(s == null ? '' : s); return /^[=+\-@]/.test(s) ? "'" + s : s; }
function restMembers_(site, env) {
  var sh = restSheet_('Restaurant Rewards', REST_MEMBER_HEADERS), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, REST_MEMBER_HEADERS.length).getValues().map(function (r, i) {
    var m; try { m = JSON.parse(r[9]); } catch (e) { return null; }
    m._row = i + 2; return m;
  }).filter(function (m) { return m && m.site === site && m.env === env; });
}
function restFindMember_(site, env, ct) {
  // A record merged into another member is skipped, so lookups always land on the member who holds the points.
  return restMembers_(site, env).filter(function (m) { return !m.merged && (ct.kind === 'phone' ? m.phone === ct.v : m.email === ct.v); })[0] || null;
}
function restSaveMember_(m) {
  var sh = restSheet_('Restaurant Rewards', REST_MEMBER_HEADERS);
  var copy = JSON.parse(JSON.stringify(m)); delete copy._row;
  var row = [m.id, m.site, m.phone ? '(' + m.phone.slice(0, 3) + ') ' + m.phone.slice(3, 6) + '-' + m.phone.slice(6) : '', restSafe_(m.email || ''), m.pts, m.life, m.joined, m.last || '', m.env === 'production' ? 'Live' : 'Test', JSON.stringify(copy)];
  if (m._row) sh.getRange(m._row, 1, 1, row.length).setValues([row]); else { sh.appendRow(row); m._row = sh.getLastRow(); }
  return m;
}
function restNewMember_(site, env, ct) {
  var m = { id: 'mem_' + Utilities.getUuid().replace(/-/g, '').slice(0, 12), site: site, env: env, phone: ct.kind === 'phone' ? ct.v : '', email: ct.kind === 'email' ? ct.v : '',
    pts: env === 'sandbox' ? 120 : 0, life: 0, joined: restToday_(), hist: [] };
  if (env === 'sandbox') m.hist.push({ d: m.joined, t: 'Test welcome points', p: 120 });
  return m;
}
function restMemberView_(m) {
  return { pts: m.pts, phone: m.phone ? '(' + m.phone.slice(0, 3) + ') ' + m.phone.slice(3, 6) + '-' + m.phone.slice(6) : '', email: m.email || '',
    hist: (m.hist || []).slice(-5).reverse(), rewards: restRewards_(m.site).map(function (r) { return { id: r.id, pts: r.pts, label: r.label, can: m.pts >= r.pts }; }) };
}
function restSessionMember_(site, env, tok) {
  if (!/^[a-f0-9]{48}$/.test(String(tok || ''))) return null;
  var id = CacheService.getScriptCache().get('rs_' + sha256Hex_('rs:' + tok));
  if (!id) return null;
  var p = id.split('|'); if (p[0] !== site || p[1] !== env) return null;
  return restMembers_(site, env).filter(function (m) { return m.id === p[2]; })[0] || null;
}

/* ---------- public actions ---------- */
function rest_(d) {
  var S = restSite_(d.site); if (!S) return { ok: false, error: 'site' };
  var c = S.cfg.pos === 'clover' ? cloverConn_(S.id) : restConn_();
  try {
    switch (d.action) {
      case 'rest_config': return restConfig_(S, c);
      case 'rest_code': return restCode_(S, c, d);
      case 'rest_verify': return restVerify_(S, c, d);
      case 'rest_member': { var m = restSessionMember_(S.id, c.env, d.mtoken); return m ? { ok: true, member: restMemberView_(m) } : { ok: false, error: 'signin' }; }
      case 'rest_order': return restOrder_(S, c, d);
      case 'rest_status': return restStatus_(S, c, d);
      case 'rest_clover_done': return restCloverDone_(S, c, d);
      case 'rest_quote': return restQuoteApi_(S, d);
    }
  } catch (e) { console.error(e); return { ok: false, error: 'server' }; }
  return { ok: false, error: 'action' };
}
function restConfig_(S, c) {
  if (c.pos === 'clover') return { ok: true, v: REST_V, live: c.ready, test: c.env === 'sandbox', pos: 'clover', payNow: !!c.key, payLater: !!c.restKey, appId: '', locationId: '',
    tax: S.cfg.tax, prep: S.cfg.prep, menu: S.cfg.menu.map(function (m, i) { return { id: 'm' + i, name: m[1], price: m[2] / 100 }; }),
    terms: REST_TERMS_V, delivery: c.env === 'sandbox' || PropertiesService.getScriptProperties().getProperty('REST_COURIER_READY') === 'yes' || (!!c.restKey && cloverDelTest_(S.id)), delTest: !!c.restKey && cloverDelTest_(S.id), uber: uberReady_(S), sms: c.env === 'sandbox' };
  return { ok: true, v: REST_V, live: c.ready, test: c.env === 'sandbox', appId: c.ready ? c.app : '', locationId: c.ready ? c.loc : '',
    tax: S.cfg.tax, prep: S.cfg.prep, menu: S.cfg.menu.map(function (m, i) { return { id: 'm' + i, name: m[1], price: m[2] / 100 }; }),
    terms: REST_TERMS_V, delivery: c.env === 'sandbox' || PropertiesService.getScriptProperties().getProperty('REST_COURIER_READY') === 'yes',
    sms: c.env === 'sandbox' };
}
function restQuoteApi_(S, d) {
  if (!uberReady_(S)) return { ok: false, error: 'none' };
  if (!restLimit_('quoteall', 240, 600)) return { ok: false, error: 'busy' };
  var q = uberQuote_(S, d.addr);
  return q.ok ? { ok: true, fee: q.fee / 100, eta: q.eta } : { ok: false, error: q.error };
}
function restCode_(S, c, d) {
  var ct = restContact_(d.contact); if (!ct) return { ok: false, error: 'contact' };
  if (d.agree !== true || d.terms !== REST_TERMS_V) return { ok: false, error: 'terms' }; // the box must be checked before any code is sent
  if (!restLimit_('code:' + S.id + ct.v, 3, 600) || !restLimit_('codeall', 60, 600)) return { ok: false, error: 'busy' };
  if (ct.kind === 'phone' && c.env !== 'sandbox') return { ok: false, error: 'nosms' }; // texting needs an SMS provider (not connected yet)
  restConsentLog_(S, c, ct);
  // Test mode only: the code is always 1111 and nothing is texted or emailed. Live mode uses a random 6-digit code.
  var code = c.env === 'sandbox' ? REST_TEST_CODE : String(100000 + Math.floor(Math.random() * 900000));
  CacheService.getScriptCache().put('rc_' + sha256Hex_(S.id + '|' + c.env + '|' + ct.v), JSON.stringify({ h: sha256Hex_('rc:' + code + ct.v), t: 0 }), 600);
  var out = { ok: true, kind: ct.kind };
  if (c.env === 'sandbox') out.demoCode = code;
  else if (ct.kind === 'email') {
    MailApp.sendEmail({ to: ct.v, subject: 'Your ' + S.cfg.name + ' rewards code: ' + code, name: S.cfg.name,
      body: 'Your ' + S.cfg.name + ' rewards code is ' + code + '.\n\nIt works for 10 minutes. If you did not ask for this, you can ignore this email.' + (c.env === 'sandbox' ? '\n\n(Test mode)' : ''),
      htmlBody: '<div style="font-family:Arial,sans-serif;font-size:16px;color:#2B1A12"><p>Your ' + S.cfg.name + ' rewards code is</p><p style="font-size:30px;font-weight:bold;letter-spacing:6px">' + code + '</p><p style="color:#6B5A4E">It works for 10 minutes. If you did not ask for this, you can ignore this email.</p></div>' });
  }
  return out;
}
/* Proof of consent: who agreed, how (text or email), to which terms version, and when. */
function restConsentLog_(S, c, ct) {
  var sh = restSheet_('Restaurant Consent', ['Time', 'Restaurant', 'Channel', 'Phone or email', 'Terms version', 'What they agreed to', 'Mode']);
  sh.appendRow([new Date(), S.cfg.name, ct.kind === 'phone' ? 'Text message' : 'Email', ct.kind === 'phone' ? '(' + ct.v.slice(0, 3) + ') ' + ct.v.slice(3, 6) + '-' + ct.v.slice(6) : restSafe_(ct.v), REST_TERMS_V,
    ct.kind === 'phone' ? 'One text with a one-time sign-in code for this request; Rewards & Text Terms' : 'One email with a one-time sign-in code for this request; Rewards & Text Terms', c.env === 'production' ? 'Live' : 'Test']);
}
function restVerify_(S, c, d) {
  var ct = restContact_(d.contact); if (!ct) return { ok: false, error: 'contact' };
  var cache = CacheService.getScriptCache(), k = 'rc_' + sha256Hex_(S.id + '|' + c.env + '|' + ct.v), raw = cache.get(k);
  if (!raw) return { ok: false, error: 'expired' };
  var st = JSON.parse(raw);
  if (!sameHex_(st.h, sha256Hex_('rc:' + String(d.code || '').replace(/\D/g, '') + ct.v))) {
    st.t++; if (st.t >= 3) { cache.remove(k); return { ok: false, error: 'tries' }; }
    cache.put(k, JSON.stringify(st), 600); return { ok: false, error: 'code' };
  }
  cache.remove(k);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var m = restFindMember_(S.id, c.env, ct);
    if (!m) m = restSaveMember_(restNewMember_(S.id, c.env, ct));
    if (m.guest) { m.guest = false; restSaveMember_(m); } // signing in claims the points earned as a guest
    var tok = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
    cache.put('rs_' + sha256Hex_('rs:' + tok), S.id + '|' + c.env + '|' + m.id, REST_SESSION_SEC);
    return { ok: true, mtoken: tok, member: restMemberView_(m) };
  } finally { lock.releaseLock(); }
}
function restTotals_(S, d, member) {
  var menu = S.cfg.menu, lines = [], sub = 0;
  var items = Array.isArray(d.items) ? d.items.slice(0, 40) : [];
  var seen = {};
  items.forEach(function (it) {
    var m = /^m(\d{1,2})$/.exec(String(it && it.id || '')), q = Math.floor(Number(it && it.qty));
    if (!m || !menu[+m[1]] || !(q >= 1 && q <= 20) || seen[m[1]]) return;
    seen[m[1]] = 1; var row = menu[+m[1]];
    lines.push({ id: 'm' + m[1], group: row[0], name: row[1], price: row[2], qty: q }); sub += row[2] * q;
  });
  if (!lines.length) return { error: 'empty' };
  var mode = d.mode === 'delivery' ? 'delivery' : 'pickup', prov = 'uber';
  var uberOn = mode === 'delivery' && uberReady_(S);
  if (uberOn) prov = 'uber';   // only Uber is booked, so only Uber is offered once its keys are saved
  var q = mode === 'delivery' ? restQuote_(d.addr) : null;
  if (mode === 'delivery' && !q) return { error: 'address' };
  if (uberOn) { var uq = uberQuote_(S, d.addr); if (!uq.ok) return { error: uq.error === 'address' || uq.error === 'needcity' || uq.error === 'undeliverable' ? uq.error : 'courier' }; q.uber = { fee: uq.fee, eta: uq.eta }; }
  var disc = 0, rw = null;
  if (d.reward) {
    rw = restRewards_(S.id).filter(function (r) { return r.id === d.reward; })[0];
    if (!rw) return { error: 'reward' };
    if (!member) return { error: 'signin' };
    if (member.pts < rw.pts) return { error: 'points' };
    var hits = lines.filter(function (l) { return rw.group ? l.group === rw.group : rw.names.test(l.name); });
    if (!hits.length) return { error: 'rewarditem' };
    disc = Math.max.apply(null, hits.map(function (l) { return l.price; }));
  }
  var food = Math.max(0, sub - disc), tax = Math.round(food * S.cfg.tax / 100);
  var tipPct = REST_TIPS.indexOf(Number(d.tip)) >= 0 ? Number(d.tip) : 0;
  var del = q ? q[prov].fee : 0, tip = Math.round(food * tipPct / 100);
  return { lines: lines, sub: sub, disc: disc, rw: rw, food: food, tax: tax, del: del, tip: tip, total: food + tax + del + tip, mode: mode, prov: prov, q: q, tipPct: tipPct };
}
function restOrder_(S, c, d) {
  if (c.pos === 'clover') return restOrderClover_(S, c, d);
  if (!c.ready) return { ok: false, error: 'notready' };
  if (!/^[A-Za-z0-9\-]{16,64}$/.test(String(d.idem || ''))) return { ok: false, error: 'bad' };
  if (!/^[A-Za-z0-9:_\-]{8,400}$/.test(String(d.source || ''))) return { ok: false, error: 'card' };
  var name = String(d.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  var phone = restContact_(d.phone), email = d.email ? restContact_(d.email) : null;
  if (!name) return { ok: false, error: 'name' };
  if (!phone || phone.kind !== 'phone') return { ok: false, error: 'phone' };
  if (d.email && (!email || email.kind !== 'email')) return { ok: false, error: 'email' };
  var notes = String(d.notes || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 140);
  if (d.mode === 'delivery' && c.env !== 'sandbox' && PropertiesService.getScriptProperties().getProperty('REST_COURIER_READY') !== 'yes') return { ok: false, error: 'nodelivery' };
  var cache = CacheService.getScriptCache(), done = cache.get('ro_' + d.idem);
  if (done) return JSON.parse(done); // same order sent twice (double tap or retry): same answer, no second charge
  if (!restLimit_('order:' + phone.v, 6, 600) || !restLimit_('orderall', 120, 600)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    done = cache.get('ro_' + d.idem); if (done) return JSON.parse(done);
    // Every order needs a fresh phone or email code, so points only ever go to (or come off) the verified person.
    var member = restSessionMember_(S.id, c.env, d.mtoken);
    if (!member) return { ok: false, error: 'signin' };
    var T = restTotals_(S, d, member);
    if (T.error) return { ok: false, error: T.error };
    var no = (Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 36).toString(36)).toUpperCase();
    var usd = function (a) { return { amount: a, currency: 'USD' }; };
    var who = T.mode === 'delivery' ? 'DELIVERY via ' + REST_PROV[T.prov] + ' to ' + String(d.addr).slice(0, 120) + '. Courier picks up.' : 'PICKUP';
    var order = { location_id: c.loc, reference_id: 'WEB-' + no, source: { name: S.cfg.name + ' website' },
      line_items: T.lines.map(function (l) { return { uid: l.id, name: l.name, quantity: String(l.qty), base_price_money: usd(l.price) }; }),
      taxes: [{ uid: 'tax', name: 'Sales tax', percentage: String(S.cfg.tax), scope: 'ORDER' }],
      fulfillments: [{ type: 'PICKUP', state: 'PROPOSED', pickup_details: { recipient: { display_name: name + (T.mode === 'delivery' ? ' (' + REST_PROV[T.prov] + ')' : ''), phone_number: '+1' + phone.v },
        schedule_type: 'ASAP', prep_time_duration: 'PT' + S.cfg.prep + 'M', note: (who + (notes ? ' | ' + notes : '')).slice(0, 500) } }] };
    if (email) order.fulfillments[0].pickup_details.recipient.email_address = email.v;
    if (T.disc) order.discounts = [{ uid: 'reward', name: 'Reward: ' + T.rw.label, amount_money: usd(T.disc), scope: 'ORDER' }];
    if (T.del) order.service_charges = [{ uid: 'delivery', name: 'Delivery fee (' + REST_PROV[T.prov] + ')', amount_money: usd(T.del), calculation_phase: 'TOTAL_PHASE', taxable: false }];
    var ro = restSq_(c, 'post', '/v2/orders', { idempotency_key: d.idem + '-o', order: order });
    if (!ro.ok || !ro.order) return { ok: false, error: 'square', detail: sqErr_(ro) };
    var sqTotal = Number(ro.order.total_money && ro.order.total_money.amount);
    var ours = T.food + T.tax + T.del;
    if (!(Math.abs(sqTotal - ours) <= 2)) return { ok: false, error: 'mismatch', detail: 'Square ' + sqTotal + ' vs ' + ours };
    var pay = { idempotency_key: d.idem + '-p', source_id: String(d.source), amount_money: usd(sqTotal), order_id: ro.order.id, location_id: c.loc,
      autocomplete: true, reference_id: 'WEB-' + no, note: S.cfg.name + ' online order #' + no };
    if (T.tip) pay.tip_money = usd(T.tip);
    if (email) pay.buyer_email_address = email.v;
    if (d.verification && /^[A-Za-z0-9:_\-]{8,400}$/.test(String(d.verification))) pay.verification_token = String(d.verification);
    var rp = restSq_(c, 'post', '/v2/payments', pay);
    if (!rp.ok || !rp.payment || rp.payment.status !== 'COMPLETED') {
      if (rp.network) return { ok: false, error: 'network' };
      return { ok: false, error: 'declined', detail: ((rp.errors && rp.errors[0] && rp.errors[0].code) || 'DECLINED') };
    }
    var total = sqTotal + T.tip, pts = Math.floor(T.food / 100);
    // Rewards: the signed-in member, otherwise the checkout phone number (enrolled automatically).
    var m = member;
    // A phone or email only joins an account through its own code. Points earned earlier as a guest are claimed by signing in with that phone or email.
    if (T.disc && member) { m.pts = Math.max(0, m.pts - T.rw.pts); }
    m.pts += pts; m.life += pts; m.last = restToday_();
    m.hist = (m.hist || []).concat([{ d: m.last, t: 'Order #' + no + (T.disc ? ' (used ' + T.rw.label.toLowerCase() + ')' : ''), p: pts - (T.disc && member ? T.rw.pts : 0) }]).slice(-30);
    restSaveMember_(m);
    var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
    var rec = { no: no, site: S.id, env: c.env, at: new Date().toISOString(), mode: T.mode, prov: T.prov, addr: T.mode === 'delivery' ? String(d.addr).slice(0, 120) : '',
      lines: T.lines.map(function (l) { return { name: l.name, qty: l.qty, price: l.price }; }), sub: T.sub, disc: T.disc, reward: T.rw && T.disc ? T.rw.label : '',
      tax: Number(ro.order.total_tax_money && ro.order.total_tax_money.amount) || T.tax, del: T.del, tip: T.tip, total: total, pts: pts,
      eta: T.q ? T.q[T.prov].eta : S.cfg.prep, miles: T.q ? T.q.miles : 0, order: ro.order.id, payment: rp.payment.id, receipt: rp.payment.receipt_url || '' };
    var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS);
    sh.appendRow([new Date(), S.cfg.name, rec.no, T.mode === 'delivery' ? 'Delivery' : 'Pickup', T.mode === 'delivery' ? REST_PROV[T.prov] : '', restSafe_(name), '(' + phone.v.slice(0, 3) + ') ' + phone.v.slice(3, 6) + '-' + phone.v.slice(6), restSafe_(email ? email.v : ''),
      restSafe_(rec.lines.map(function (l) { return l.qty + ' ' + l.name; }).join(', ')), rec.sub / 100, rec.disc ? -rec.disc / 100 : '', rec.tax / 100, rec.del / 100, rec.tip / 100, rec.total / 100, pts,
      rec.order, rec.payment, rec.receipt, c.env === 'production' ? 'Live' : 'Test', sha256Hex_('rk:' + key), JSON.stringify(rec)]);
    var out = { ok: true, order: { no: no, key: key, mode: rec.mode, prov: rec.prov, addr: rec.addr, lines: rec.lines, sub: rec.sub / 100, disc: rec.disc / 100, reward: rec.reward,
      tax: rec.tax / 100, del: rec.del / 100, tip: rec.tip / 100, total: rec.total / 100, pts: pts, eta: rec.eta, miles: rec.miles, receipt: rec.receipt, at: Date.now() },
      member: restMemberView_(m) };
    CacheService.getScriptCache().remove('rs_' + sha256Hex_('rs:' + d.mtoken)); // sign-in ends with the order: the next order needs a new code
    cache.put('ro_' + d.idem, JSON.stringify(out), 21600);
    return out;
  } finally { lock.releaseLock(); }
}
/* ---------- Clover restaurants (Hosted Checkout) ----------
   The customer pays on Clover's own secure page (card details never touch our server). We price the order here,
   create a Clover checkout session with the line items, save the order as "awaiting payment", and send the customer
   to Clover. Clover sends them back to the order page, which confirms the order and adds the points.
   Keys are entered by the owner on /restaurant and live in Script Properties (per restaurant, per environment). */
function cloverKey_(id) { return String(id).replace(/[^a-z0-9]/gi, '_').toUpperCase().slice(0, 40); }
function cloverDelTest_(id) { return PropertiesService.getScriptProperties().getProperty('REST_CLOVER_DELTEST_' + cloverKey_(id)) === 'yes'; }
function cloverConn_(id) {
  var p = PropertiesService.getScriptProperties(), K = cloverKey_(id);
  var env = p.getProperty('REST_CLOVER_ENV_' + K) === 'production' ? 'production' : 'sandbox', E = env.toUpperCase();
  var mid = p.getProperty('REST_CLOVER_MID_' + K + '_' + E) || '', key = p.getProperty('REST_CLOVER_KEY_' + K + '_' + E) || '';
  var rk = p.getProperty('REST_CLOVER_REST_' + K + '_' + E) || '';
  return { pos: 'clover', env: env, mid: mid, key: key, restKey: rk, ready: !!(mid && (key || rk)), base: env === 'production' ? 'https://api.clover.com' : 'https://apisandbox.dev.clover.com' };
}
function cloverCheckout_(c, body) {
  var r = UrlFetchApp.fetch(c.base + '/invoicingcheckoutservice/v1/checkouts', { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + c.key, 'X-Clover-Merchant-Id': c.mid, accept: 'application/json' }, payload: JSON.stringify(body) });
  var code = r.getResponseCode(), txt = r.getContentText(), j = {}; try { j = JSON.parse(txt); } catch (e) {}
  return { ok: code >= 200 && code < 300 && !!j.href, status: code, data: j, text: String(txt).slice(0, 300) };
}
function cloverRest_(c, method, path, body) {
  var o = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + c.restKey, accept: 'application/json' } };
  if (body) { o.contentType = 'application/json'; o.payload = JSON.stringify(body); }
  var r = UrlFetchApp.fetch(c.base + '/v3/merchants/' + c.mid + path, o), code = r.getResponseCode(), txt = r.getContentText(), j = {}; try { j = JSON.parse(txt); } catch (e) {}
  return { ok: code >= 200 && code < 300, status: code, data: j, text: String(txt).slice(0, 300) };
}
function restOrderClover_(S, c, d) {
  var later = d.payAt === 'pickup';
  if (!c.ready || (later ? !c.restKey : !c.key)) return { ok: false, error: 'notready' };
  var delTest = later && d.mode === 'delivery' && cloverDelTest_(S.id);
  if (later && d.mode === 'delivery' && !delTest) return { ok: false, error: 'laterpickup' };
  if (!/^[A-Za-z0-9\-]{16,64}$/.test(String(d.idem || ''))) return { ok: false, error: 'bad' };
  var name = String(d.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
  var phone = restContact_(d.phone), email = d.email ? restContact_(d.email) : null;
  if (!name) return { ok: false, error: 'name' };
  if (!phone || phone.kind !== 'phone') return { ok: false, error: 'phone' };
  if (d.email && (!email || email.kind !== 'email')) return { ok: false, error: 'email' };
  var notes = String(d.notes || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 140);
  if (d.mode === 'delivery' && !delTest && c.env !== 'sandbox' && PropertiesService.getScriptProperties().getProperty('REST_COURIER_READY') !== 'yes') return { ok: false, error: 'nodelivery' };
  var cache = CacheService.getScriptCache(), done = cache.get('ro_' + d.idem);
  if (done) return JSON.parse(done);
  if (!restLimit_('order:' + phone.v, 6, 600) || !restLimit_('orderall', 120, 600)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    done = cache.get('ro_' + d.idem); if (done) return JSON.parse(done);
    var member = restSessionMember_(S.id, c.env, d.mtoken);
    if (!member) return { ok: false, error: 'signin' };
    var T = restTotals_(S, d, member);
    if (T.error) return { ok: false, error: T.error };
    var no = (Date.now().toString(36).slice(-4) + Math.floor(Math.random() * 36).toString(36)).toUpperCase();
    var key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 48);
    var tax = [{ name: 'Sales Tax', rate: Math.round(S.cfg.tax * 100000) }];
    var who = T.mode === 'delivery' ? 'DELIVERY' : 'PICKUP';   // short plain note: the address lives in our order record
    var items = T.lines.map(function (l) { return { name: l.name, price: l.price, unitQty: l.qty, taxRates: tax }; });
    if (T.disc) {
      // the reward makes its item free: one unit of that item goes in at no charge
      var hit = items.filter(function (it) { return it.price === T.disc && (T.rw.group ? true : T.rw.names.test(it.name)); })[0];
      if (hit) { if (hit.unitQty > 1) { hit.unitQty -= 1; items.push({ name: hit.name + ' (reward: ' + T.rw.label + ')', price: 0, unitQty: 1 }); } else { hit.price = 0; hit.name += ' (reward: ' + T.rw.label + ')'; } }
    }
    items[0].note = ('Web order #' + no + ' | ' + who + ' | ' + name + ' ' + phone.v + (notes ? ' | ' + notes : '')).slice(0, 255);
    if (T.del) items.push({ name: 'Delivery fee', price: T.del, unitQty: 1 });
    if (T.tip) items.push({ name: 'Tip', price: T.tip, unitQty: 1 });
    if (later) return restCloverLater_(S, c, d, T, member, no, key, name, phone, email, notes, items, cache);
    var back = 'https://riverbendwebco.com/demo/?d=' + encodeURIComponent(S.id);
    var body = { customer: { firstName: name.split(' ')[0].slice(0, 40), lastName: name.split(' ').slice(1).join(' ').slice(0, 40) || name.slice(0, 40), phoneNumber: phone.v },
      shoppingCart: { lineItems: items },
      redirectUrls: { success: back + '&clover=ok&k=' + key, failure: back + '&clover=fail&k=' + key, cancel: back + '&clover=cancel&k=' + key } };
    if (email) body.customer.email = email.v;
    var r = cloverCheckout_(c, body);
    if (!r.ok) return { ok: false, error: 'clover', detail: r.status + ' ' + r.text };
    var rec = { no: no, site: S.id, env: c.env, pos: 'clover', paid: false, at: new Date().toISOString(), mode: T.mode, prov: T.prov, addr: T.mode === 'delivery' ? String(d.addr).slice(0, 120) : '',
      lines: T.lines.map(function (l) { return { name: l.name, qty: l.qty, price: l.price }; }), sub: T.sub, disc: T.disc, reward: T.rw && T.disc ? T.rw.label : '', rwPts: T.rw && T.disc ? T.rw.pts : 0,
      tax: T.tax, del: T.del, tip: T.tip, total: T.total, pts: Math.floor(T.food / 100), member: member.id, cn: restSafe_(name), cp: phone.v, notes: restSafe_(notes),
      eta: T.q ? T.q[T.prov].eta : S.cfg.prep, miles: T.q ? T.q.miles : 0, order: '', payment: '', session: String(r.data.checkoutSessionId || ''), receipt: '' };
    var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS);
    sh.appendRow([new Date(), S.cfg.name, rec.no, T.mode === 'delivery' ? 'Delivery' : 'Pickup', T.mode === 'delivery' ? REST_PROV[T.prov] : '', restSafe_(name), '(' + phone.v.slice(0, 3) + ') ' + phone.v.slice(3, 6) + '-' + phone.v.slice(6), restSafe_(email ? email.v : ''),
      restSafe_(rec.lines.map(function (l) { return l.qty + ' ' + l.name; }).join(', ')), rec.sub / 100, rec.disc ? -rec.disc / 100 : '', rec.tax / 100, rec.del / 100, rec.tip / 100, rec.total / 100, rec.pts,
      'Clover checkout ' + rec.session, 'Awaiting payment', '', c.env === 'production' ? 'Live' : 'Test', sha256Hex_('rk:' + key), JSON.stringify(rec)]);
    CacheService.getScriptCache().remove('rs_' + sha256Hex_('rs:' + d.mtoken));
    var out = { ok: true, redirect: r.data.href, order: { no: no, key: key } };
    cache.put('ro_' + d.idem, JSON.stringify(out), 900);
    return out;
  } finally { lock.releaseLock(); }
}
/* Pay at pickup: the order goes straight onto the restaurant's Clover register (Orders app) as an open order with the
   real items and total; the customer pays at the counter. Needs the restaurant's REST API token with Orders read + write. */
function restCloverLater_(S, c, d, T, member, no, key, name, phone, email, notes, items, cache) {
  var del = T.mode === 'delivery', how = del ? 'DELIVERY - PAY ON DELIVERY' : 'PAY AT PICKUP';
  var title = ('WEB ORDER #' + no + ' - ' + how + ' - ' + name).slice(0, 127);
  var note = ('Web order #' + no + ' | ' + how + (del ? ' to ' + String(d.addr).slice(0, 100) + ' (no driver booked yet)' : '') + ' | ' + name + ' ' + '(' + phone.v.slice(0, 3) + ') ' + phone.v.slice(3, 6) + '-' + phone.v.slice(6) + ' | Total due $' + (T.total / 100).toFixed(2) + (notes ? ' | ' + notes : '')).slice(0, 255);
  var mk = cloverRest_(c, 'post', '/orders', { state: 'open', title: title, note: note, total: T.total });
  if (!mk.ok || !mk.data.id) return { ok: false, error: 'clover', detail: mk.status + ' ' + mk.text };
  var oid = mk.data.id, li = [];
  T.lines.forEach(function (l) { for (var q = 0; q < l.qty; q++) li.push({ name: l.name, price: l.price }); });
  if (T.disc) li.push({ name: 'Reward: ' + T.rw.label, price: -T.disc });
  if (T.tax) li.push({ name: 'Sales tax ' + S.cfg.tax + '%', price: T.tax });
  if (del && T.del) li.push({ name: 'Delivery fee', price: T.del });
  if (T.tip) li.push({ name: 'Tip', price: T.tip });
  var add = cloverRest_(c, 'post', '/orders/' + oid + '/bulk_line_items', { items: li });
  var pr = cloverRest_(c, 'post', '/print_event', { orderRef: { id: oid } });   // ask Clover to print it on their order printer (best effort)
  var rec = { no: no, site: S.id, env: c.env, pos: 'clover', payAt: del ? 'delivery' : 'pickup', paid: false, at: new Date().toISOString(), mode: T.mode, prov: T.prov, addr: del ? String(d.addr).slice(0, 120) : '',
    lines: T.lines.map(function (l) { return { name: l.name, qty: l.qty, price: l.price }; }), sub: T.sub, disc: T.disc, reward: T.rw && T.disc ? T.rw.label : '', rwPts: 0,
    tax: T.tax, del: del ? T.del : 0, tip: T.tip, total: T.total, pts: 0, member: member.id, cn: restSafe_(name), cp: phone.v, notes: restSafe_(notes), eta: del && T.q ? T.q[T.prov].eta : S.cfg.prep, miles: del && T.q ? T.q.miles : 0, order: oid, payment: '', session: '', receipt: '', printed: pr.ok, items: add.ok };
  var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS);
  sh.appendRow([new Date(), S.cfg.name, rec.no, del ? 'Delivery (test, no driver)' : 'Pickup', '', restSafe_(name), '(' + phone.v.slice(0, 3) + ') ' + phone.v.slice(3, 6) + '-' + phone.v.slice(6), restSafe_(email ? email.v : ''),
    restSafe_(rec.lines.map(function (l) { return l.qty + ' ' + l.name; }).join(', ')), rec.sub / 100, rec.disc ? -rec.disc / 100 : '', rec.tax / 100, rec.del / 100, rec.tip / 100, rec.total / 100, 0,
    'Clover order ' + oid, (del ? 'Pay on delivery' : 'Pay at pickup') + (add.ok ? '' : ' (items not added: ' + add.status + ')') + (pr.ok ? '' : ' (not printed)'), '', c.env === 'production' ? 'Live' : 'Test', sha256Hex_('rk:' + key), JSON.stringify(rec)]);
  CacheService.getScriptCache().remove('rs_' + sha256Hex_('rs:' + d.mtoken));
  var out = { ok: true, later: true, order: { no: no, key: key, mode: rec.mode, prov: T.prov, addr: rec.addr, lines: rec.lines, sub: rec.sub / 100, disc: rec.disc / 100, reward: rec.reward,
    tax: rec.tax / 100, del: rec.del / 100, tip: rec.tip / 100, total: rec.total / 100, pts: 0, eta: rec.eta, miles: rec.miles, receipt: '' }, member: restMemberView_(member) };
  cache.put('ro_' + d.idem, JSON.stringify(out), 900);
  return out;
}
/* The customer is back from Clover's page. Clover only sends them to the success address after a payment,
   so the order is marked paid and the points are added once (the order key is single-use for this). */
function restCloverDone_(S, c, d) {
  if (!/^[a-f0-9]{48}$/.test(String(d.key || ''))) return { ok: false, error: 'bad' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS), n = sh.getLastRow(); if (n < 2) return { ok: false, error: 'notfound' };
    var h = sha256Hex_('rk:' + d.key), from = Math.max(2, n - 500), vals = sh.getRange(from, 21, n - from + 1, 2).getValues(), row = -1, rec = null;
    for (var i = vals.length - 1; i >= 0; i--) if (vals[i][0] && sameHex_(String(vals[i][0]), h)) { row = from + i; try { rec = JSON.parse(vals[i][1]); } catch (e) {} break; }
    if (!rec || rec.site !== S.id || rec.pos !== 'clover') return { ok: false, error: 'notfound' };
    var member = null;
    if (d.result === 'ok' && !rec.paid) {
      rec.paid = true; rec.paidAt = new Date().toISOString();
      member = restMembers_(S.id, rec.env).filter(function (m) { return m.id === rec.member; })[0] || null;
      if (member) {
        if (rec.rwPts) member.pts = Math.max(0, member.pts - rec.rwPts);
        member.pts += rec.pts; member.life += rec.pts; member.last = restToday_();
        member.hist = (member.hist || []).concat([{ d: member.last, t: 'Order #' + rec.no + (rec.reward ? ' (used ' + rec.reward.toLowerCase() + ')' : ''), p: rec.pts - (rec.rwPts || 0) }]).slice(-30);
        restSaveMember_(member);
      }
      sh.getRange(row, 18).setValue('Paid on Clover'); sh.getRange(row, 22).setValue(JSON.stringify(rec));
    }
    if (!rec.paid) return { ok: true, paid: false };
    return { ok: true, paid: true, order: { no: rec.no, key: d.key, mode: rec.mode, prov: rec.prov, addr: rec.addr, lines: rec.lines, sub: rec.sub / 100, disc: rec.disc / 100, reward: rec.reward,
      tax: rec.tax / 100, del: rec.del / 100, tip: rec.tip / 100, total: rec.total / 100, pts: rec.pts, eta: rec.eta, miles: rec.miles, receipt: '', at: Date.parse(rec.paidAt || rec.at) },
      member: member ? restMemberView_(member) : null };
  } finally { lock.releaseLock(); }
}
function restFindOrder_(key) {
  if (!/^[a-f0-9]{48}$/.test(String(key || ''))) return null;
  var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS), n = sh.getLastRow(); if (n < 2) return null;
  var h = sha256Hex_('rk:' + key), from = Math.max(2, n - 500), vals = sh.getRange(from, 21, n - from + 1, 2).getValues();
  for (var i = vals.length - 1; i >= 0; i--) if (vals[i][0] && sameHex_(String(vals[i][0]), h)) { try { return JSON.parse(vals[i][1]); } catch (e) { return null; } }
  return null;
}
var REST_STAGE = { PROPOSED: 0, RESERVED: 1, PREPARED: 2, COMPLETED: 3, CANCELED: -1 };
function restStatus_(S, c, d) {
  var rec = restFindOrder_(d.key); if (!rec || rec.site !== S.id) return { ok: false, error: 'notfound' };
  var live = rec.mode === 'delivery' ? restDeliveryLive_(S, rec) : null;
  if (rec.pos === 'clover') return restWithDelivery_({ ok: true, state: rec.paid || rec.payAt ? 'RESERVED' : 'PROPOSED', stage: rec.paid || rec.payAt ? 1 : 0 }, live);
  var cache = CacheService.getScriptCache(), ck = 'rst_' + rec.order, hit = cache.get(ck);
  if (hit) return restWithDelivery_({ ok: true, state: hit, stage: REST_STAGE[hit] }, live);
  var conn = rec.env === c.env ? c : restConn_(rec.env);
  var r = restSq_(conn, 'get', '/v2/orders/' + encodeURIComponent(rec.order));
  if (!r.ok || !r.order) return { ok: false, error: 'square' };
  var f = (r.order.fulfillments || [])[0] || {}, st = r.order.state === 'CANCELED' ? 'CANCELED' : (f.state || 'PROPOSED');
  cache.put(ck, st, 12);
  return restWithDelivery_({ ok: true, state: st, stage: REST_STAGE[st] }, live);
}
/* Delivery orders move on the courier's progress once an Uber courier is booked: confirmed, preparing, courier on the way to the
   restaurant, courier on the way to you, delivered. The kitchen's own state only matters until then. */
function restWithDelivery_(out, live) {
  if (!live) return out;
  out.delivery = live;
  if (live.stage >= 2) out.stage = Math.max(out.stage, live.stage);
  return out;
}

/* ---------- owner actions (riverbendwebco.com/restaurant) ---------- */
function restaurant_(d, me) {
  var site = restSite_(d.site || 'test-restaurant-demo'); if (!site) return { ok: false, error: 'site' };
  try {
    switch (d.action) {
      case 'restaurant_summary': return restSummary_(site, d);
      case 'restaurant_settings': return restSettings_(d, me);
      case 'restaurant_mark': return restMark_(d);
      case 'restaurant_uber': return d.refresh ? restUberStatus_(site, d) : restUberBook_(site, d);
    }
  } catch (e) { console.error(e); return { ok: false, error: 'server', detail: String(e).slice(0, 200) }; }
  return { ok: false, error: 'action' };
}
function restSettingsView_() {
  var out = { env: restEnv_(), courier: PropertiesService.getScriptProperties().getProperty('REST_COURIER_READY') === 'yes' };
  ['sandbox', 'production'].forEach(function (e) {
    var c = restConn_(e); out[e] = { connected: c.ready, own: c.own, app: c.app ? c.app.slice(0, 14) + '...' : '', location: c.loc || '' };
  });
  var pp = PropertiesService.getScriptProperties();
  out.clover = Object.keys(REST_SITES).filter(function (k) { return REST_SITES[k].pos === 'clover'; }).map(function (k) {
    var K = cloverKey_(k), c = cloverConn_(k), mid = function (E) { var m = pp.getProperty('REST_CLOVER_MID_' + K + '_' + E) || ''; return m ? m.slice(0, 4) + '...' + m.slice(-2) : ''; };
    return { site: k, name: REST_SITES[k].name, env: c.env, delTest: cloverDelTest_(k), uber: uberReady_({ cfg: REST_SITES[k] }), sandbox: { connected: !!pp.getProperty('REST_CLOVER_KEY_' + K + '_SANDBOX'), mid: mid('SANDBOX') },
      production: { connected: !!pp.getProperty('REST_CLOVER_KEY_' + K + '_PRODUCTION'), orders: !!pp.getProperty('REST_CLOVER_REST_' + K + '_PRODUCTION'), mid: mid('PRODUCTION') } };
  });
  return out;
}
function restSettings_(d, me) {
  var p = PropertiesService.getScriptProperties();
  if (d.save) {
    var env = d.target === 'production' ? 'production' : 'sandbox', E = env.toUpperCase();
    if (typeof d.sqToken === 'string' && d.sqToken.trim()) {
      var t = d.sqToken.trim();
      if (!/^[A-Za-z0-9_\-]{20,200}$/.test(t)) return { ok: false, error: 'badtoken' };
      var r = sq_('get', '/v2/locations', null, env, t);
      if (!r.ok) return { ok: false, error: 'square', detail: sqErr_(r) + (r.status === 401 ? ' (check that this is the ' + (env === 'production' ? 'Production' : 'Sandbox') + ' key)' : '') };
      var locs = (r.locations || []).filter(function (x) { return x.status === 'ACTIVE'; });
      var want = String(d.location || '').trim();
      var l = want ? locs.filter(function (x) { return x.id === want; })[0] : locs[0];
      if (!l) return { ok: false, error: 'location', detail: 'No active Square location' + (want ? ' with that ID' : '') + '.' };
      p.setProperty('REST_TOKEN_' + E, t); p.setProperty('REST_LOC_' + E, l.id);
    }
    if (typeof d.appId === 'string' && d.appId.trim()) {
      var app = d.appId.trim();
      if (!/^(sandbox-)?sq0id[a-z]-[A-Za-z0-9_\-]{10,60}$/.test(app)) return { ok: false, error: 'badapp' };
      if ((env === 'sandbox') !== /^sandbox-/.test(app)) return { ok: false, error: 'appenv' };
      p.setProperty('REST_APP_' + E, app);
    }
  }
  if (d.mode === 'production') {
    if (String(d.confirmText || '') !== 'GO LIVE') return { ok: false, error: 'confirm' };
    if (!restConn_('production').ready) return { ok: false, error: 'notready' };
    p.setProperty('REST_ENV', 'production');
  } else if (d.mode === 'sandbox') p.setProperty('REST_ENV', 'sandbox');
  if (d.courier === 'yes' || d.courier === 'no') p.setProperty('REST_COURIER_READY', d.courier);
  // Uber Direct keys: checked by asking Uber for a token (nothing is booked or charged), stored only in Script Properties
  if (d.uberSave) {
    var uc = String(d.uberCustomer || '').trim(), ui = String(d.uberClient || '').trim(), us = String(d.uberSecret || '').trim();
    if (!/^[A-Za-z0-9\-_]{16,64}$/.test(uc)) return { ok: false, error: 'ubercustomer' };
    if (!/^[A-Za-z0-9\-_]{10,80}$/.test(ui)) return { ok: false, error: 'uberclient' };
    if (!/^[A-Za-z0-9\-_.~+=]{16,200}$/.test(us)) return { ok: false, error: 'ubersecret' };
    var oldU = uberProps_();
    p.setProperty('UBER_CUSTOMER_ID', uc); p.setProperty('UBER_CLIENT_ID', ui); p.setProperty('UBER_CLIENT_SECRET', us);
    var ut = uberToken_(true);
    if (!ut.ok) { p.setProperty('UBER_CUSTOMER_ID', oldU.cust); p.setProperty('UBER_CLIENT_ID', oldU.id); p.setProperty('UBER_CLIENT_SECRET', oldU.secret); if (!oldU.cust) { p.deleteProperty('UBER_CUSTOMER_ID'); p.deleteProperty('UBER_CLIENT_ID'); p.deleteProperty('UBER_CLIENT_SECRET'); } return { ok: false, error: 'uber', detail: ut.detail }; }
  }
  if (d.uberOff === true) { ['UBER_CUSTOMER_ID', 'UBER_CLIENT_ID', 'UBER_CLIENT_SECRET'].forEach(function (k) { p.deleteProperty(k); }); CacheService.getScriptCache().remove('ub_tok'); }
  // Clover restaurants: Merchant ID + Ecommerce private key (Hosted Checkout), checked by opening a $1 test checkout (nothing is charged)
  if (d.cloverSite) {
    var cs = restSite_(d.cloverSite); if (!cs || cs.cfg.pos !== 'clover') return { ok: false, error: 'site' };
    var K = cloverKey_(cs.id);
    if (d.cloverSave) {
      var cenv = d.cloverTarget === 'production' ? 'production' : 'sandbox', CE = cenv.toUpperCase();
      var mid = String(d.cloverMid || '').trim(), ck = String(d.cloverKey || '').trim();
      if (!/^[A-Z0-9]{10,20}$/.test(mid)) return { ok: false, error: 'cloverid' };
      if (d.cloverKind === 'rest') {
        if (!/^[A-Za-z0-9\-]{20,100}$/.test(ck)) return { ok: false, error: 'cloverkey' };
        var chk = cloverRest_({ base: cenv === 'production' ? 'https://api.clover.com' : 'https://apisandbox.dev.clover.com', mid: mid, restKey: ck }, 'get', '/orders?limit=1');
        if (!chk.ok) return { ok: false, error: 'clover', detail: 'Clover said ' + chk.status + (chk.status === 401 || chk.status === 403 ? ' (the token needs Orders read and write, for this merchant)' : '') + '. ' + chk.text };
        p.setProperty('REST_CLOVER_MID_' + K + '_' + CE, mid); p.setProperty('REST_CLOVER_REST_' + K + '_' + CE, ck);
        return { ok: true, settings: restSettingsView_() };
      }
      if (!/^[A-Za-z0-9\-]{20,100}$/.test(ck)) return { ok: false, error: 'cloverkey' };
      var test = cloverCheckout_({ base: cenv === 'production' ? 'https://api.clover.com' : 'https://apisandbox.dev.clover.com', mid: mid, key: ck },
        { customer: { firstName: 'Setup', lastName: 'Check' }, shoppingCart: { lineItems: [{ name: 'Connection check (not charged)', price: 100, unitQty: 1 }] } });
      if (!test.ok) return { ok: false, error: 'clover', detail: 'Clover said ' + test.status + (test.status === 401 ? ' (check the private key and that it is a Hosted Checkout token for this ' + (cenv === 'production' ? 'live' : 'sandbox') + ' merchant)' : '') + '. ' + test.text };
      p.setProperty('REST_CLOVER_MID_' + K + '_' + CE, mid); p.setProperty('REST_CLOVER_KEY_' + K + '_' + CE, ck);
    }
    if (d.cloverDelTest === 'yes' || d.cloverDelTest === 'no') p.setProperty('REST_CLOVER_DELTEST_' + K, d.cloverDelTest);
    if (d.cloverMode === 'production') {
      if (String(d.confirmText || '') !== 'GO LIVE') return { ok: false, error: 'confirm' };
      if (!p.getProperty('REST_CLOVER_KEY_' + K + '_PRODUCTION') && !p.getProperty('REST_CLOVER_REST_' + K + '_PRODUCTION')) return { ok: false, error: 'notready' };
      p.setProperty('REST_CLOVER_ENV_' + K, 'production');
    } else if (d.cloverMode === 'sandbox') p.setProperty('REST_CLOVER_ENV_' + K, 'sandbox');
  }
  return { ok: true, settings: restSettingsView_() };
}
function restOrders_(site, env) {
  var sh = restSheet_('Restaurant Orders', REST_ORDER_HEADERS), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 22, n - 1, 1).getValues().map(function (r) { try { return JSON.parse(r[0]); } catch (e) { return null; } })
    .filter(function (o) { return o && o.site === site && o.env === env; });
}
function restSummary_(S, d) {
  var env = d.env === 'production' || d.env === 'sandbox' ? d.env : restEnv_();
  var orders = restOrders_(S.id, env), members = restMembers_(S.id, env);
  var tz = 'America/Chicago', day = function (iso) { return Utilities.formatDate(new Date(iso), tz, 'yyyy-MM-dd'); };
  var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), now = Date.now();
  var bucket = function (f) { var os = orders.filter(f); var food = 0, tot = 0, tip = 0, del = 0, tax = 0;
    os.forEach(function (o) { food += o.sub - o.disc; tot += o.total; tip += o.tip; del += o.del; tax += o.tax; });
    return { orders: os.length, food: food / 100, total: tot / 100, tips: tip / 100, delivery: del / 100, tax: tax / 100, avg: os.length ? Math.round(tot / os.length) / 100 : 0 }; };
  var items = {}; orders.filter(function (o) { return now - new Date(o.at).getTime() < 30 * 864e5; }).forEach(function (o) { o.lines.forEach(function (l) { items[l.name] = (items[l.name] || 0) + l.qty; }); });
  var daily = []; for (var i = 13; i >= 0; i--) { var dd = Utilities.formatDate(new Date(now - i * 864e5), tz, 'yyyy-MM-dd'); var b = bucket(function (o) { return day(o.at) === dd; }); daily.push({ day: dd, orders: b.orders, food: b.food }); }
  return { ok: true, env: env, name: S.cfg.name, settings: restSettingsView_(),
    today: bucket(function (o) { return day(o.at) === today; }), week: bucket(function (o) { return now - new Date(o.at).getTime() < 7 * 864e5; }),
    month: bucket(function (o) { return now - new Date(o.at).getTime() < 30 * 864e5; }), daily: daily,
    split: { pickup: orders.filter(function (o) { return o.mode === 'pickup'; }).length, uber: orders.filter(function (o) { return o.mode === 'delivery' && o.prov === 'uber'; }).length },
    top: Object.keys(items).map(function (k) { return { name: k, qty: items[k] }; }).sort(function (a, b) { return b.qty - a.qty; }).slice(0, 8),
    recent: orders.slice(-40).reverse().map(function (o) { return { no: o.no, at: o.at, mode: o.mode, prov: o.prov, items: o.lines.map(function (l) { return l.qty + ' ' + l.name; }).join(', '), total: o.total / 100, reward: o.reward, order: o.order, addr: o.mode === 'delivery' ? o.addr : '', paid: !!(o.paid || o.payAt), uber: o.uber || null }; }),
    members: { count: members.length, points: members.reduce(function (t, m) { return t + m.pts; }, 0),
      top: members.slice().sort(function (a, b) { return b.life - a.life; }).slice(0, 15).map(function (m) { return { phone: m.phone ? '(' + m.phone.slice(0, 3) + ') ' + m.phone.slice(3, 6) + '-' + m.phone.slice(6) : '', email: m.email, pts: m.pts, life: m.life, last: m.last || '' }; }) } };
}
/* Move an order along (Preparing / Ready / Picked up), the same as tapping it in Square POS. Mainly for testing. */
function restMark_(d) {
  var to = { preparing: 'RESERVED', ready: 'PREPARED', done: 'COMPLETED' }[d.to]; if (!to) return { ok: false, error: 'bad' };
  if (!/^[A-Za-z0-9]{4,60}$/.test(String(d.order || ''))) return { ok: false, error: 'bad' };
  var env = d.env === 'production' ? 'production' : 'sandbox', c = restConn_(env);
  var r = restSq_(c, 'get', '/v2/orders/' + d.order); if (!r.ok || !r.order) return { ok: false, error: 'square', detail: sqErr_(r) };
  var f = (r.order.fulfillments || [])[0]; if (!f) return { ok: false, error: 'bad' };
  var order = { location_id: r.order.location_id, version: r.order.version, fulfillments: [{ uid: f.uid, state: to }] };
  if (to === 'COMPLETED') order.state = 'COMPLETED';
  var u = restSq_(c, 'put', '/v2/orders/' + d.order, { idempotency_key: Utilities.getUuid(), order: order });
  if (!u.ok) return { ok: false, error: 'square', detail: sqErr_(u) };
  CacheService.getScriptCache().remove('rst_' + d.order);
  return { ok: true, state: to };
}

/* ===================== BOOKINGS (/book/) =====================
   "Get started" on a plan opens riverbendwebco.com/book/: the visitor picks any date and time
   (open 24/7, 30-minute slots) and leaves a name, business and an email or phone number.
   Saved to the "Bookings" tab of the Riverbend Leads sheet, emailed to the owner with a calendar
   file, and confirmed to the visitor by email when they gave one. A slot is taken once; set a
   row's Status to "Canceled" to free it. No agreement, no charge. */
var BOOK_V = '2026-12-09a';
var BOOK_HEAD = ['Submitted', 'Call time (Central)', 'Name', 'Business', 'Email', 'Phone', 'Plan', 'Their time zone', 'Their local time', 'Status', 'Slot (UTC)'];
var BOOK_PLANS = { starter: 'Starter', custom: 'Custom', premium: 'Premium' };

function bookPlanText_(k) {
  var pk = billPlanKey_(k);
  if (!pk) return 'Not sure yet';
  return BOOK_PLANS[pk.tier] + (pk.pay === 'zero' ? ', $0 down' : ', pay upfront and save');
}
function bookSheet_() {
  var ss = ss_(), sh = ss.getSheetByName('Bookings');
  if (!sh) {
    sh = ss.insertSheet('Bookings'); sh.appendRow(BOOK_HEAD); sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, BOOK_HEAD.length).setFontWeight('bold').setBackground('#0F172A').setFontColor('#FFFFFF');
  }
  return sh;
}
function bookTakenList_() {
  var sh = ss_().getSheetByName('Bookings');
  if (!sh || sh.getLastRow() < 2) return [];
  var now = Date.now();
  return sh.getRange(2, 1, sh.getLastRow() - 1, BOOK_HEAD.length).getValues().filter(function (r) {
    return !/cancel/i.test(String(r[9])) && new Date(String(r[10])).getTime() > now;
  }).map(function (r) { return String(r[10]); });
}
function bookTaken_() {
  var c = CacheService.getScriptCache(), hit = c.get('book_taken');
  if (hit) return { ok: true, taken: JSON.parse(hit) };
  var list = bookTakenList_();
  c.put('book_taken', JSON.stringify(list), 120);
  return { ok: true, taken: list };
}
function bookIcs_(d, title, desc) {
  var f = function (x) { return Utilities.formatDate(x, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); };
  var e = function (t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); };
  var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Riverbend Web Co.//Booking//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + Utilities.getUuid() + '@riverbendwebco.com', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(d), 'DTEND:' + f(new Date(d.getTime() + 30 * 60000)),
    'SUMMARY:' + e(title), 'DESCRIPTION:' + e(desc), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return Utilities.newBlob(ics, 'text/calendar', 'riverbend-booking.ics');
}
function bookCall_(raw) {
  var f = clean_(raw), un = unesc_;
  var name = un(f['Name'] || '').slice(0, 120), biz = un(f['Business'] || '').slice(0, 120), reach = un(f['Email or Phone'] || '').trim();
  if (!name || !biz || !reach) return { ok: false, error: 'missing' };
  var email = /@/.test(reach) ? reach : '', digits = email ? '' : reach.replace(/\D/g, '');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: 'email' };
  if (!email && !(digits.length === 10 || (digits.length === 11 && digits[0] === '1'))) return { ok: false, error: 'phone' };
  var iso = String(raw['Slot'] || ''), d = new Date(iso);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00(\.000)?Z$/.test(iso) || isNaN(d.getTime()) || d.getUTCMinutes() % 30) return { ok: false, error: 'slot' };
  var now = Date.now();
  if (d.getTime() < now + 10 * 60000 || d.getTime() > now + 95 * 86400000) return { ok: false, error: 'slot' };
  iso = d.toISOString();
  var tz = String(raw['Time Zone'] || ''); if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(tz)) tz = '';
  var plan = bookPlanText_(un(f['Plan'] || ''));
  var central = Utilities.formatDate(d, 'America/Chicago', "EEEE, MMMM d, yyyy 'at' h:mm a z");
  var local = central;
  if (tz) { try { local = Utilities.formatDate(d, tz, "EEEE, MMMM d, yyyy 'at' h:mm a z"); } catch (et) { tz = ''; } }
  var safe = function (v) { v = String(v || ''); return /^[=+\-@]/.test(v) ? "'" + v : v; };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, error: 'busy' };
  try {
    if (bookTakenList_().indexOf(iso) >= 0) return { ok: false, error: 'taken' };
    bookSheet_().appendRow([new Date(), central, safe(name), safe(biz), safe(email), digits ? safe(reach) : '', plan, tz || 'Not given', local, 'Booked', iso]);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove('book_taken');
  } finally { lock.releaseLock(); }
  var h = esc_, actions = [];
  if (email) actions.push(btn_('mailto:' + email + '?subject=' + encodeURIComponent('Your Riverbend Web Co. booking'), 'Email ' + h(first_(name)), true));
  if (digits) { var t10 = digits.slice(-10); actions.push(btn_('tel:+1' + t10, 'Call ' + h(first_(name)), true)); actions.push(btn_('sms:+1' + t10, 'Text', false)); }
  actions.push(btn_(ss_().getUrl() + '#gid=' + bookSheet_().getSheetId(), 'Open bookings', false));
  var rows = [['Call time', h(central)], ['Their time', tz && local !== central ? h(local) : ''], ['Name', h(name)], ['Business', h(biz)], [email ? 'Email' : 'Phone', h(reach)], ['Plan', h(plan)]];
  var html = layout_({ label: 'New booking', title: h(biz), sub: h(name) + ' &middot; booked ' + now_(), actions: actions, rows: rows,
    steps: ['Add the attached calendar file so the time is on your calendar.', 'Reach out at the booked time by ' + (email ? 'email or video call' : 'phone') + '.', 'Walk them through the plan, then send the service agreement.'] });
  var ics = bookIcs_(d, 'Riverbend call: ' + biz + ' (' + name + ')', name + '\n' + biz + '\n' + reach + '\nPlan: ' + plan);
  var opts = { to: OWNER_EMAIL, subject: 'New booking: ' + biz + ', ' + Utilities.formatDate(d, 'America/Chicago', "EEE MMM d, h:mm a z"), htmlBody: html,
    body: 'New booking\n\n' + plain_([['Call time', central], ['Their time', tz && local !== central ? local : ''], ['Name', name], ['Business', biz], [email ? 'Email' : 'Phone', reach], ['Plan', plan]]),
    name: 'Riverbend Web Co.', attachments: [ics] };
  if (email) opts.replyTo = email;
  MailApp.sendEmail(opts);
  if (email) {
    try {
      var chtml = '<!doctype html><html><body style="margin:0;padding:24px 12px;background:#FFFFFF;font-family:Georgia,serif;color:#0F172A">' +
        '<div style="max-width:560px;margin:0 auto;border:1px solid #E2E8F0;border-radius:4px">' +
        '<div style="background:#0F172A;color:#FFFFFF;padding:18px 26px;font-size:17px;font-weight:700">Riverbend <span style="color:#60A5FA">Web Co.</span></div>' +
        '<div style="padding:28px 26px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6">' +
        '<p style="margin:0 0 14px">Hi ' + h(first_(name)) + ',</p>' +
        '<p style="margin:0 0 14px">Thanks for booking a time with Riverbend Web Co. You are all set for:</p>' +
        '<p style="margin:0 0 14px;font-size:18px;font-weight:700;color:#0052CC">' + h(local) + '</p>' +
        '<p style="margin:0 0 14px">We will reach out then to go over your plan (' + h(plan) + ') and get the website for ' + h(biz) + ' started. The attached calendar file adds it to your calendar.</p>' +
        '<p style="margin:0 0 14px">Need a different time? Just reply to this email.</p>' +
        '<p style="margin:0">Riverbend Web Co.<br>Dubuque, Iowa</p></div></div></body></html>';
      MailApp.sendEmail({ to: email, subject: 'You are booked with Riverbend Web Co.', htmlBody: chtml,
        body: 'Hi ' + first_(name) + ',\n\nThanks for booking a time with Riverbend Web Co. You are all set for:\n\n' + local + '\n\nWe will reach out then to go over your plan (' + plan + ') and get the website for ' + biz + ' started. The attached calendar file adds it to your calendar.\n\nNeed a different time? Just reply to this email.\n\nRiverbend Web Co.\nDubuque, Iowa',
        name: 'Riverbend Web Co.', replyTo: OWNER_EMAIL, attachments: [bookIcs_(d, 'Riverbend Web Co. call', 'Your call with Riverbend Web Co. about the website for ' + biz + '.')] });
    } catch (ec) { console.error(ec); }
  }
  return { ok: true, when: local };
}

/* ===================== STUDIO ASSISTANT (Demo Studio chat, Google Gemini free tier) =====================
   Owners and salespeople type things like "move Woolly Bear to Jan 12 at 2" or "note on Alpha Pizza: owner is Maria".
   Gemini picks the tool; the tools below run here with the signed-in person's own permissions (the same checks as the
   buttons). The key lives only in Script Property GEMINI_KEY, saved by an owner from the chat panel, never in the repo.
   Model: Script Property GEMINI_MODEL, default gemini-flash-latest. Chat history stays in the page. */
var STUDIO_CHAT_V = '2026-12-16a';
function studioChatKey_(d, me) {
  if (!me || me.role !== 'owner') return { ok: false, error: 'auth', detail: 'Only an owner can save the AI key.' };
  var key = String(d.key || '').trim();
  if (!/^[A-Za-z0-9_.\-]{30,200}$/.test(key)) return { ok: false, error: 'key', detail: 'That does not look like a Gemini API key.' };
  // Quick check: list one model (no AI generation, answers in about a second). AQ. auth keys and AIza keys both use x-goog-api-key.
  var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { method: 'get', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true });
  var code = r.getResponseCode();
  if (code !== 200) {
    var m = ''; try { m = (JSON.parse(r.getContentText() || '{}').error || {}).message || ''; } catch (e) {}
    return { ok: false, error: 'key', detail: code === 401 || code === 403 ? 'Google turned that key down (' + code + (m ? ': ' + m.slice(0, 120) : '') + '). In AI Studio, make sure the key is for the Gemini API, then try a new key.' : 'Google did not answer the check (HTTP ' + code + '). Try again in a minute.' };
  }
  PropertiesService.getScriptProperties().setProperty('GEMINI_KEY', key);
  try { authLog_(me, 'saved the Studio assistant (Gemini) key'); } catch (e) {}
  return { ok: true };
}
function studioGemini_(key, body) {
  // Free-tier quotas are per model and Google's models are sometimes overloaded (503) or retired (404), so on those
  // errors we move to the next model instead of telling the person to try again.
  var pr = PropertiesService.getScriptProperties(), models = [];
  [pr.getProperty('GEMINI_MODEL'), 'gemini-flash-latest', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite'].forEach(function (m) { if (m && models.indexOf(m) < 0) models.push(m); });
  var last = { ok: false, error: 'ai' };
  for (var i = 0; i < models.length; i++) {
    var r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(models[i]) + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    var code = r.getResponseCode(), j = {}; try { j = JSON.parse(r.getContentText() || '{}'); } catch (e) {}
    if (code === 200 && j.candidates && j.candidates.length) return { ok: true, data: j };
    last = { ok: false, error: code === 429 ? 'busy' : code === 400 || code === 403 ? 'key' : 'ai', detail: (j.error && j.error.message || (code === 200 ? 'empty answer' : 'HTTP ' + code)).slice(0, 160) };
    if (code === 400 || code === 401 || code === 403) break; // the key or the request is wrong; another model will not help
  }
  return last;
}
function studioChatTools_() {
  var S = function (props, req) { return { type: 'OBJECT', properties: props, required: req || [] }; };
  var str = function (d) { return { type: 'STRING', description: d }; };
  return [{ functionDeclarations: [
    { name: 'find_business', description: 'Search demos and call leads by business name. Always call this first to get the id before changing anything.', parameters: S({ query: str('Part of the business name') }, ['query']) },
    { name: 'list_followups', description: 'List scheduled follow-ups and callbacks between two dates (inclusive).', parameters: S({ from: str('YYYY-MM-DD'), to: str('YYYY-MM-DD') }, ['from', 'to']) },
    { name: 'set_followup', description: 'Schedule or move the follow-up date for a demo or the callback date for a call lead.', parameters: S({ kind: str('demo or call'), id: str('demo slug or call lead id from find_business'), date: str('YYYY-MM-DD'), time: str('HH:MM 24-hour, optional'), note: str('What to do on the follow-up, optional') }, ['kind', 'id', 'date']) },
    { name: 'clear_followup', description: 'Remove the scheduled follow-up or callback.', parameters: S({ kind: str('demo or call'), id: str('id') }, ['kind', 'id']) },
    { name: 'add_note', description: 'Add a note to a demo (Activity & Notes) or a call lead.', parameters: S({ kind: str('demo or call'), id: str('id'), text: str('The note') }, ['kind', 'id', 'text']) },
    { name: 'set_demo_status', description: 'Change a demo status.', parameters: S({ id: str('demo slug'), status: str('Draft, Ready, Pitched, Won or Lost') }, ['id', 'status']) }
  ] }];
}
function studioChatRun_(name, a, me, ctx) {
  a = a || {};
  var kind = String(a.kind || '').toLowerCase(), id = String(a.id || '');
  if (name === 'find_business') {
    var q = String(a.query || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').trim(); if (!q) return { error: 'empty query' };
    var words = q.split(/\s+/).filter(function (w) { return w.length > 1 && ['the', 'and', 'llc', 'inc', 'co'].indexOf(w) < 0; });
    var hit = function (n) { n = String(n || '').toLowerCase(); return words.length && words.every(function (w) { return n.indexOf(w) >= 0; }); };
    var demos = listDemos_().filter(function (x) { return hit(x.name) || hit(x.slug); }).slice(0, 8).map(function (x) { return { kind: 'demo', id: x.slug, name: x.name, city: x.city, status: x.status, followUp: x.followUp }; });
    var calls = callsAll_(ctx).filter(function (o) { return !o.archived && hit(o.name); }).slice(0, 8).map(function (o) { return { kind: 'call', id: o.id, name: o.name, city: o.city, status: o.status, callback: o.follow, doNotCall: !!o.dnc }; });
    return { demos: demos, calls: calls };
  }
  if (name === 'list_followups') {
    var from = String(a.from || ''), to = String(a.to || ''), out = [];
    listDemos_().forEach(function (x) { var f = x.followUp; if (f && f.date >= from && f.date <= to && x.status !== 'Won' && x.status !== 'Lost') out.push({ kind: 'demo', id: x.slug, name: x.name, date: f.date, time: f.time, note: f.note }); });
    callsAll_(ctx).forEach(function (o) { var f = o.follow; if (!o.archived && !o.dnc && f && f.date >= from && f.date <= to) out.push({ kind: 'call', id: o.id, name: o.name, date: f.date, time: f.time, note: f.note }); });
    return { items: out.sort(function (x, y) { return (x.date + (x.time || '')).localeCompare(y.date + (y.time || '')); }).slice(0, 60) };
  }
  if (name === 'set_followup' || name === 'clear_followup') {
    var fu = name === 'clear_followup' ? null : { date: String(a.date || ''), time: String(a.time || ''), note: String(a.note || '') };
    if (fu && !/^\d{4}-\d{2}-\d{2}$/.test(fu.date)) return { error: 'date must be YYYY-MM-DD' };
    if (kind === 'demo') return setDemoMeta_({ slug: id, followUp: fu }, me);
    if (kind === 'call') return callsFollow_({ id: id, followUp: fu }, me);
    return { error: 'kind must be demo or call' };
  }
  if (name === 'add_note') {
    var text = String(a.text || '').slice(0, 1500);
    if (kind === 'demo') return demoUpdateAdd_(id, text, me);
    if (kind === 'call') return callsLog_({ id: id, note: text, noteOnly: true }, me);
    return { error: 'kind must be demo or call' };
  }
  if (name === 'set_demo_status') return setDemoStatus_(id, String(a.status || ''));
  return { error: 'unknown tool' };
}
function studioChat_(d, me) {
  if (!me) return { ok: false, error: 'account', detail: 'Sign in with your own Riverbend account to use the assistant.' };
  var key = PropertiesService.getScriptProperties().getProperty('GEMINI_KEY');
  if (!key) return { ok: false, error: 'nokey', owner: me.role === 'owner' };
  var c = CacheService.getScriptCache(), rk = 'schat_' + String(me.email || ''), n = Number(c.get(rk) || 0);
  if (n >= 12) return { ok: false, error: 'busy', detail: 'Give it a minute. The free AI plan allows a limited number of messages per minute.' };
  c.put(rk, String(n + 1), 60);
  var ctx = callsCtx_(d), msgs = (Array.isArray(d.messages) ? d.messages : []).slice(-12);
  var contents = msgs.map(function (m) { return { role: m.role === 'bot' ? 'model' : 'user', parts: [{ text: String(m.text || '').slice(0, 2000) }] }; }).filter(function (m) { return m.parts[0].text; });
  if (!contents.length || contents[contents.length - 1].role !== 'user') return { ok: false, error: 'empty' };
  var sys = 'You are the Riverbend Web Co. Demo Studio assistant for ' + (me.name || me.email) + ' (' + me.role + '). Today is ' + ctx.today + ' (' + Utilities.formatDate(new Date(ctx.today + 'T12:00:00'), 'America/Chicago', 'EEEE') + '), time ' + ctx.hm + ', Central Time. '
    + 'You help the sales team keep the calendar, follow-ups, callbacks and notes up to date for demos (websites built for prospects) and call leads. '
    + 'Always use find_business to get the exact id first. If more than one business matches, ask which one; never guess. Turn words like tomorrow, next Tuesday or 1/12 into a YYYY-MM-DD date in the future. '
    + 'Times are 24-hour HH:MM. When the user asks to move or reschedule, use set_followup. After making changes, reply in one or two short sentences saying exactly what you changed. '
    + 'Never invent businesses, dates or facts. Do not send messages to customers; you only change Riverbend\'s own records. No emoji.';
  var changed = [], tools = studioChatTools_();
  for (var round = 0; round < 6; round++) {
    var r = studioGemini_(key, { systemInstruction: { parts: [{ text: sys }] }, contents: contents, tools: tools, generationConfig: { temperature: 0.2 } });
    if (!r.ok) return { ok: false, error: r.error, detail: r.error === 'busy' ? 'The free AI plan is busy. Try again in a minute.' : 'The AI could not answer (' + (r.detail || r.error) + ').', changed: changed };
    var cand = (r.data.candidates || [])[0], parts = cand && cand.content && cand.content.parts || [];
    var calls = parts.filter(function (p) { return p.functionCall; });
    if (!calls.length) {
      var text = parts.map(function (p) { return p.text || ''; }).join('').trim();
      return { ok: true, reply: text || 'Done.', changed: changed };
    }
    contents.push({ role: 'model', parts: parts });
    var resp = calls.map(function (p) {
      var fc = p.functionCall, out;
      try { out = studioChatRun_(fc.name, fc.args, me, ctx); } catch (e) { out = { error: String(e.message || e).slice(0, 200) }; }
      if (/^(set_followup|clear_followup|add_note|set_demo_status)$/.test(fc.name) && out && out.ok) changed.push({ tool: fc.name, kind: (fc.args || {}).kind || 'demo', id: (fc.args || {}).id });
      try { authLog_(me, 'Studio assistant ' + fc.name + ' ' + JSON.stringify(fc.args || {}).slice(0, 300) + (out && out.ok === false ? ' -> ' + (out.error || '') : '')); } catch (e) {}
      return { functionResponse: { name: fc.name, response: { result: out } } };
    });
    contents.push({ role: 'user', parts: resp });
  }
  return { ok: true, reply: 'I made the changes I could. Check the calendar to confirm.', changed: changed };
}


/* ---------- Phone calendar feed (Studio Calendar on iPhone / any calendar app) ----------
   Each signed-in person gets a private link (cal_feed). Their phone subscribes to it and shows every
   calendar item (demo follow-ups, callbacks, dates written in notes) with an alert 30 minutes before.
   Items without a time are all-day with an alert at 8:30 AM that day. Only a hash of the link's key is
   stored (Script Property CAL_FEEDS, email -> hash). "New link" replaces it; disabled accounts get nothing. */
var CAL_TZ = 'America/Chicago';
function calFeedLink_(d, me) {
  var p = PropertiesService.getScriptProperties(), all = {}; try { all = JSON.parse(p.getProperty('CAL_FEEDS') || '{}'); } catch (e) {}
  var key = '', who = me && me.email ? me.email : 'studio'; // 'studio' = signed in with the shared Studio password (works only while that password is on)
  if (d.reset || !all[who]) {
    for (var i = 0; i < 2; i++) key += Utilities.getUuid().replace(/-/g, '');
    all[who] = sha256Hex_('cal:' + key); p.setProperty('CAL_FEEDS', JSON.stringify(all));
    authLog_(me || { email: 'shared Studio password' }, d.reset ? 'made a new phone calendar link' : 'made a phone calendar link');
    return { ok: true, key: key };
  }
  return { ok: true, has: true }; // a link exists; only its hash is kept, so the page asks for a new one to show it again
}
function calFeedUser_(key) {
  if (!/^[a-f0-9]{64}$/.test(key)) return null;
  var all = {}; try { all = JSON.parse(PropertiesService.getScriptProperties().getProperty('CAL_FEEDS') || '{}'); } catch (e) {}
  var h = sha256Hex_('cal:' + key), users = authUsers_();
  for (var em in all) if (all[em] === h) { if (em === 'studio') return authLegacyOn_() ? { email: 'studio', status: 'active' } : null; var u = users[em]; return u && u.status === 'active' ? u : null; }
  return null;
}
function calNoteDates_(m, latestOnly) {
  var txt = String(m && m.text || ''), wrote = m && m.t ? new Date(m.t) : new Date(); if (isNaN(wrote)) return [];
  var pad = function (n) { return (n < 10 ? '0' : '') + n; }, wd = wrote.getFullYear() + '-' + pad(wrote.getMonth() + 1) + '-' + pad(wrote.getDate());
  var tm = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i.exec(txt), time = '';
  if (tm) { var h = (+tm[1]) % 12; if (/pm/i.test(tm[3])) h += 12; time = pad(h) + ':' + (tm[2] || '00'); }
  var re = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/g, x, out = [], best = '';
  while ((x = re.exec(txt))) {
    var mo = +x[1], dd = +x[2], y = x[3] ? +x[3] : wrote.getFullYear(); if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || dd < 1 || dd > 31) continue; var dt = new Date(y, mo - 1, dd); if (dt.getMonth() !== mo - 1) continue;
    var iso = y + '-' + pad(mo) + '-' + pad(dd); if (!x[3] && (wrote - dt) > 60 * 864e5) iso = (y + 1) + iso.slice(4);
    if (out.indexOf(iso) < 0) out.push(iso); if (iso >= wd && iso > best) best = iso;
  }
  if (latestOnly) return best ? [{ date: best, time: time, note: txt.slice(0, 300), fromNote: true }] : [];
  return out.map(function (iso) { return { date: iso, time: time, note: txt.slice(0, 300), fromNote: true }; });
}
/* The same items the Studio Calendar shows, for the feed. */
function calFeedItems_(today) {
  var items = [], staff = {}; var users = authUsers_(); for (var em in users) staff[em] = users[em].name || em;
  var add = function (kind, id, name, f, who, city, extra, noted) { if (f && f.date) items.push({ kind: kind, id: id, name: name, date: f.date, time: f.time || '', note: f.note || '', who: who ? (staff[who] || who) : '', city: city || '', extra: extra || '', noted: !!noted, fromNote: !!f.fromNote }); };
  demoUpdateCounts_(listDemos_()).forEach(function (d) {
    if (/^(won|lost)$/i.test(String(d.status || ''))) return;
    var u = d.updates || {}, notes = (u.dated || u.recent || []).slice(); if (d.pnote) notes.unshift({ t: d.updated || d.created, name: 'Internal notes', text: d.pnote });
    var fu = d.followUp && d.followUp.date ? d.followUp : null;
    if (!fu) for (var i = notes.length - 1; i >= 0 && !fu; i--) fu = calNoteDates_(notes[i], true)[0] || null;
    var who = d.assignee || '';
    if (fu) add('demo', d.slug, d.name, fu, who, d.city, d.status);
    notes.forEach(function (m) { calNoteDates_(m).forEach(function (x) { if (!fu || x.date !== fu.date) add('demo', d.slug, d.name, x, who, d.city, d.status, true); }); });
  });
  (callsCalendar_({ today: today }).leads || []).forEach(function (c) {
    if (c.follow) add('call', c.id, c.name, c.follow, c.assignee, c.city, c.status, false);
    (c.notes || []).forEach(function (m) { calNoteDates_(m).forEach(function (x) { if (!c.follow || x.date !== c.follow.date) add('call', c.id, c.name, x, c.assignee, c.city, c.status, true); }); });
  });
  return items;
}
function calEsc_(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function calFold_(line) { var out = '', s = line; while (s.length > 73) { out += s.slice(0, 73) + '\r\n '; s = s.slice(73); } return out + s; }
function calIcs_(items, today, stamp) {
  var t0 = new Date(today + 'T12:00:00Z'), lo = new Date(t0 - 7 * 864e5).toISOString().slice(0, 10), hi = new Date(+t0 + 365 * 864e5).toISOString().slice(0, 10);
  var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Riverbend Web Co.//Studio Calendar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Riverbend Studio', 'X-WR-TIMEZONE:' + CAL_TZ, 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M',
    'BEGIN:VTIMEZONE', 'TZID:' + CAL_TZ,
    'BEGIN:DAYLIGHT', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0500', 'TZNAME:CDT', 'DTSTART:19700308T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'DTSTART:19701101T020000', 'RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU', 'END:STANDARD',
    'END:VTIMEZONE'];
  var seen = {};
  items.forEach(function (x) {
    if (x.date < lo || x.date > hi) return;
    var uid = 'rb-' + x.kind + '-' + String(x.id).replace(/[^A-Za-z0-9_-]/g, '') + '-' + x.date.replace(/-/g, '') + (x.noted ? '-n' + sha256Hex_(x.note).slice(0, 8) : '-f');
    if (seen[uid]) return; seen[uid] = 1;
    var day = x.date.replace(/-/g, ''), title = (x.kind === 'call' ? 'Call: ' : 'Demo: ') + x.name + (x.noted ? ' (from a note)' : '');
    var desc = [x.who ? 'Assigned: ' + x.who : '', x.city, x.extra ? 'Status: ' + x.extra : '', x.note, 'Open the Studio: https://riverbendwebco.com/studio/#calendar'].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', 'UID:' + uid + '@riverbendwebco.com', 'DTSTAMP:' + stamp);
    if (x.time) {
      L.push('DTSTART;TZID=' + CAL_TZ + ':' + day + 'T' + x.time.replace(':', '') + '00', 'DURATION:PT30M');
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + calEsc_('In 30 minutes: ' + title), 'TRIGGER:-PT30M', 'END:VALARM');
    } else {
      var nx = new Date(Date.UTC(+day.slice(0, 4), +day.slice(4, 6) - 1, +day.slice(6, 8) + 1)).toISOString().slice(0, 10).replace(/-/g, '');
      L.push('DTSTART;VALUE=DATE:' + day, 'DTEND;VALUE=DATE:' + nx, 'TRANSP:TRANSPARENT');
      L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + calEsc_('Today: ' + title), 'TRIGGER:PT8H30M', 'END:VALARM'); // 8:30 AM that day
    }
    L.push(calFold_('SUMMARY:' + calEsc_(title)), calFold_('DESCRIPTION:' + calEsc_(desc)), 'URL:https://riverbendwebco.com/studio/#calendar', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}
function calFeedGet_(key) {
  var u = calFeedUser_(String(key || '').toLowerCase());
  if (!u) return ContentService.createTextOutput('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Riverbend Web Co.//Studio Calendar//EN\r\nX-WR-CALNAME:Riverbend Studio (link turned off)\r\nEND:VCALENDAR\r\n').setMimeType(ContentService.MimeType.ICAL);
  var c = CacheService.getScriptCache(), hit = c.get('calfeed'); // shared for 5 minutes: every phone polls, the sheets are read once
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.ICAL);
  var today = Utilities.formatDate(new Date(), CAL_TZ, 'yyyy-MM-dd'), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  var ics = calIcs_(calFeedItems_(today), today, stamp);
  try { if (ics.length < 95000) c.put('calfeed', ics, 300); } catch (e) {}
  return ContentService.createTextOutput(ics).setMimeType(ContentService.MimeType.ICAL);
}

/* ===================== BACKWATER HAT CO. STORE CHECKOUT (/demo/backwater/checkout/, /store-orders/) =====================
   Public actions (shop_*): shop_quote (prices, shipping, tax for a bag) and shop_order (Square order + card payment).
   Owner actions (store_*, owners only): orders, mark shipped, Square keys, shipping, tax, go live.
   The browser only says which variants and how many. Prices and stock come from the store's own catalog.json, read here.
   Test mode uses Square's sandbox (Riverbend's sandbox key if the store has none). Live only ever uses the store's own key,
   and is refused until shipping, sales tax and the order email are set. Card numbers go straight to Square, never here. */
var SHOP_V = '2026-12-29c';
var SHOP_ROOT = 'https://riverbendwebco.com/demo/backwater/';
var SHOP_NAME = 'Backwater Hat Co.';
var SHOP_NOT_ONLINE = { 'Gift cards': 1, 'Hat Club': 1 }; // gift cards need codes, the club needs a monthly plan
var SHOP_STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
var SHOP_HEADERS = ['Ordered', 'Order', 'Name', 'Email', 'Phone', 'Ship to', 'Items', 'Subtotal', 'Shipping', 'Tax', 'Total', 'Status', 'Carrier', 'Tracking', 'Square order', 'Square payment', 'Receipt', 'Mode', 'Data'];

function shopProps_() { return PropertiesService.getScriptProperties(); }
function shopEnv_() { return shopProps_().getProperty('SHOP_ENV') === 'production' ? 'production' : 'sandbox'; }
function shopConn_(env) {
  env = env || shopEnv_();
  var g = function (k) { return shopProps_().getProperty('SHOP_' + k + '_' + env.toUpperCase()) || ''; };
  var tok = g('TOKEN'), app = g('APP'), loc = g('LOC'), own = !!tok;
  if (env === 'sandbox' && !(tok && app && loc)) { own = false; tok = sqProp_('TOKEN', 'sandbox'); app = sqProp_('APP', 'sandbox'); loc = tok ? sqLocation_('sandbox') : ''; }
  return { env: env, token: tok, app: app, loc: loc, own: own, ready: !!(tok && app && loc) };
}
/* { ship: {flat, free} | null, tax: {IA: 6, ...} | null, email } . null means the owner has not decided yet. */
function shopSet_() { var s = {}; try { s = JSON.parse(shopProps_().getProperty('SHOP_SET') || '{}'); } catch (e) {} return { ship: s.ship || null, tax: s.tax || null, email: s.email || '' }; }
function shopMissing_() {
  var s = shopSet_(), out = [];
  if (!shopConn_('production').ready) out.push('the live Square key and application ID');
  if (!s.ship) out.push('shipping prices');
  if (!s.tax) out.push('sales tax');
  if (!s.email) out.push('the email for new orders');
  return out;
}
/* Only the products in the bag, from the store's published catalog (kept 5 minutes). */
function shopProducts_(handles) {
  var c = CacheService.getScriptCache(), out = {}, miss = [], key = function (h) { return 'shp_' + sha256Hex_(h).slice(0, 24); }; // some names have a cross in them
  handles.forEach(function (h) { var x = c.get(key(h)); if (x) out[h] = JSON.parse(x); else miss.push(h); });
  if (!miss.length) return out;
  var r = UrlFetchApp.fetch(SHOP_ROOT + 'rack/catalog.json', { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var by = {}; JSON.parse(r.getContentText()).products.forEach(function (p) { by[p.h] = p; });
  miss.forEach(function (h) {
    var p = by[h]; if (!p) return;
    out[h] = { t: p.t, type: p.type, c: p.colors.map(function (x) { return x.n; }), s: p.sizes, v: p.v };
    try { c.put(key(h), JSON.stringify(out[h]), 300); } catch (e) {}
  });
  return out;
}
function shopNice_(s) { s = String(s); return /[a-z]/.test(s) ? s : s.toLowerCase().replace(/\b[a-z]/g, function (x) { return x.toUpperCase(); }); }
/* How many of each variant have been sold in this mode, from the saved orders. skip: this order's own number, so a retry never counts itself. */
function shopSold_(skip) {
  var env = shopEnv_(), sh = shopSheet_(), n = sh.getLastRow(), out = {}; if (n < 2) return out;
  sh.getRange(2, SHOP_HEADERS.length, n - 1, 1).getValues().forEach(function (v) {
    var r; try { r = JSON.parse(v[0]); } catch (e) { return; }
    if (r && r.env === env && r.no !== skip && r.status !== 'Canceled') (r.lines || []).forEach(function (l) { out[l.id] = (out[l.id] || 0) + l.q; });
  });
  return out;
}
function shopTotals_(items, state, no) {
  if (!Array.isArray(items) || !items.length) return { error: 'empty' };
  if (items.length > 40) return { error: 'toomany' };
  var ask = [], seen = {};
  for (var i = 0; i < items.length; i++) {
    var it = items[i] || {}, h = String(it.h || ''), id = Number(it.id), q = Number(it.q);
    if (!/^[^\s"'<>\\\/]{1,150}$/.test(h) || !(id > 0) || !(q >= 1 && q <= 99) || q !== Math.floor(q) || seen[id]) return { error: 'item' };
    seen[id] = 1; ask.push({ h: h, id: id, q: q });
  }
  var P = shopProducts_(ask.map(function (a) { return a.h; }).filter(function (h, i, a) { return a.indexOf(h) === i; }));
  if (!P) return { error: 'catalog' };
  var lines = [], sub = 0, sold = null;
  for (var j = 0; j < ask.length; j++) {
    var a = ask[j], p = P[a.h], v = p && p.v.filter(function (x) { return x[0] === a.id; })[0];
    if (!v || !(v[3] > 0)) return { error: 'gone', item: a.id };
    if (SHOP_NOT_ONLINE[p.type]) return { error: 'notonline', item: a.id, name: p.t };
    if (!v[4]) return { error: 'soldout', item: a.id, name: p.t };
    if (v.length > 5) { // this one is counted: v[5] is how many there were to sell
      sold = sold || shopSold_(no); var left = v[5] - (sold[a.id] || 0);
      if (left < 1) return { error: 'soldout', item: a.id, name: p.t };
      if (a.q > left) return { error: 'few', item: a.id, name: p.t, left: left };
    }
    var opt = [p.c[v[1]], p.s[v[2]]].filter(function (x) { return x && x !== 'One color' && x !== 'One size'; });
    if (opt[0] === p.c[v[1]]) opt[0] = shopNice_(opt[0]);
    lines.push({ h: a.h, id: a.id, name: p.t, opt: opt.join(', '), price: v[3], q: a.q, hat: /Snapbacks|Rope hats|Truckers/.test(p.type) }); sub += v[3] * a.q;
  }
  var S = shopSet_(), ship = S.ship ? (S.ship.free && sub >= S.ship.free ? 0 : S.ship.flat) : 0;
  var rate = S.tax && state ? Number(S.tax[state] || 0) : 0, tax = Math.round(sub * rate / 100);
  return { lines: lines, sub: sub, ship: ship, rate: rate, tax: tax, total: sub + ship + tax, shipSet: !!S.ship, taxSet: !!S.tax, free: S.ship ? S.ship.free || 0 : 0 };
}
function shop_(d) {
  try {
    if (d.action === 'shop_quote') return shopQuote_(d);
    if (d.action === 'shop_order') return shopOrder_(d);
    if (d.action === 'shop_code') return shopCode_(d);
    if (d.action === 'shop_login') return shopLogin_(d);
    if (d.action === 'shop_me') return shopMe_(d);
    if (d.action === 'shop_logout') return shopLogout_(d);
  } catch (e) { console.error(e); return { ok: false, error: 'server' }; }
  return { ok: false, error: 'action' };
}
function shopQuote_(d) {
  var c = shopConn_(), live = c.env === 'production';
  if (!c.ready || (live && shopMissing_().length)) return { ok: false, error: 'closed' };
  if (!restLimit_('shopquote', 600, 600)) return { ok: false, error: 'busy' };
  var st = SHOP_STATES.indexOf(String(d.state)) >= 0 ? String(d.state) : '', T = shopTotals_(d.items, st);
  if (T.error) return { ok: false, error: T.error, item: T.item, name: T.name, left: T.left };
  return { ok: true, v: SHOP_V, test: !live, env: c.env, appId: c.app, loc: c.loc, state: st, lines: T.lines, sub: T.sub, ship: T.ship, tax: T.tax, total: T.total, shipSet: T.shipSet, taxSet: T.taxSet, free: T.free };
}
function shopText_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n); }
function shopOrder_(d) {
  var c = shopConn_(), live = c.env === 'production';
  if (!c.ready || (live && shopMissing_().length)) return { ok: false, error: 'closed' };
  if (d.env !== c.env) return { ok: false, error: 'changed' };
  if (!/^[A-Za-z0-9\-]{16,40}$/.test(String(d.idem || ''))) return { ok: false, error: 'bad' };
  if (!/^[A-Za-z0-9:_\-]{8,400}$/.test(String(d.source || ''))) return { ok: false, error: 'card' };
  var a = d.to || {}, to = { name: shopText_(a.name, 60), line1: shopText_(a.line1, 100), line2: shopText_(a.line2, 60), city: shopText_(a.city, 60), state: String(a.state || ''), zip: String(a.zip || '').trim() };
  var email = restContact_(d.email), phone = d.phone ? restContact_(d.phone) : null;
  if (!to.name) return { ok: false, error: 'name' };
  if (!email || email.kind !== 'email') return { ok: false, error: 'email' };
  if (d.phone && (!phone || phone.kind !== 'phone')) return { ok: false, error: 'phone' };
  if (!to.line1 || !to.city || SHOP_STATES.indexOf(to.state) < 0 || !/^\d{5}(-\d{4})?$/.test(to.zip)) return { ok: false, error: 'address' };
  var cache = CacheService.getScriptCache(), ck = 'sho_' + d.idem, done = cache.get(ck);
  if (done) return JSON.parse(done); // same order sent twice: same answer, no second charge
  if (!restLimit_('shop:' + email.v, 8, 600) || !restLimit_('shopall', 60, 600)) return { ok: false, error: 'busy' };
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    done = cache.get(ck); if (done) return JSON.parse(done);
    var cu = null; try { cu = shopCustomer_(d.cust); } catch (e) { console.error(e); }
    if (cu) email = { kind: 'email', v: cu.email };
    // The number comes from the order's own key, so a retry sends Square exactly the same request.
    var no = 'BW-' + sha256Hex_('shop:' + d.idem).slice(0, 7).toUpperCase(), T = shopTotals_(d.items, to.state, no);
    if (T.error) return { ok: false, error: T.error, item: T.item, name: T.name, left: T.left };
    if (T.total !== Number(d.expect) && Math.abs(T.total - Number(d.expect)) > 1) return { ok: false, error: 'total', total: T.total };
    var usd = function (n) { return { amount: n, currency: 'USD' }; };
    var rcpt = { display_name: to.name, email_address: email.v, address: { address_line_1: to.line1, locality: to.city, administrative_district_level_1: to.state, postal_code: to.zip, country: 'US' } };
    if (to.line2) rcpt.address.address_line_2 = to.line2;
    if (phone) rcpt.phone_number = '+1' + phone.v;
    var order = { location_id: c.loc, reference_id: no, source: { name: SHOP_NAME + ' website' },
      line_items: T.lines.map(function (l) { var x = { uid: 'v' + l.id, name: l.name, quantity: String(l.q), base_price_money: usd(l.price) }; if (l.opt) x.variation_name = l.opt; return x; }),
      fulfillments: [{ type: 'SHIPMENT', state: 'PROPOSED', shipment_details: { recipient: rcpt } }] };
    if (T.rate) order.taxes = [{ uid: 'tax', name: 'Sales tax (' + to.state + ')', percentage: String(T.rate), scope: 'ORDER' }];
    if (T.ship) order.service_charges = [{ uid: 'ship', name: 'Shipping', amount_money: usd(T.ship), calculation_phase: 'TOTAL_PHASE', taxable: false }];
    var ro = restSq_(c, 'post', '/v2/orders', { idempotency_key: d.idem + '-o', order: order });
    if (!ro.ok || !ro.order) return { ok: false, error: ro.network ? 'network' : 'square' };
    var total = Number(ro.order.total_money && ro.order.total_money.amount);
    if (!(Math.abs(total - T.total) <= 1)) return { ok: false, error: 'square' };
    // Never charge a cent that was not on the button. A half-cent of tax can round the other way at Square.
    if (total !== Number(d.expect)) return { ok: false, error: 'total', total: total };
    var pay = { idempotency_key: d.idem + '-p', source_id: String(d.source), amount_money: usd(total), order_id: ro.order.id, location_id: c.loc, autocomplete: true, reference_id: no, note: SHOP_NAME + ' order ' + no, buyer_email_address: email.v };
    var rp = restSq_(c, 'post', '/v2/payments', pay);
    if (!rp.ok || !rp.payment || rp.payment.status !== 'COMPLETED') return rp.network ? { ok: false, error: 'network' } : { ok: false, error: 'declined', detail: (rp.errors && rp.errors[0] && rp.errors[0].code) || 'DECLINED' };
    // Paid. Nothing below may turn a paid order into an error.
    var rec = { no: no, env: c.env, at: new Date().toISOString(), to: to, email: email.v, phone: phone ? phone.v : '', lines: T.lines, sub: T.sub, ship: T.ship, tax: total - T.sub - T.ship, total: total,
      status: 'New', order: ro.order.id, payment: rp.payment.id, receipt: rp.payment.receipt_url || '' };
    if (cu) rec.cust = cu.id;
    var out = { ok: true, test: !live, order: { no: no, total: total, email: email.v, receipt: rec.receipt } };
    try { cache.put(ck, JSON.stringify(out), 21600); } catch (e) { console.error(e); }
    var saved = false; try { if (!shopFind_(no, c.env)) shopSheet_().appendRow(shopRow_(rec)); saved = true; } catch (e) { console.error(e); }
    if (cu) { try { cu.to = to; cu.phone = phone ? phone.v : ''; shopSaveCust_(cu); } catch (e) { console.error(e); } }
    try { shopMail_(rec, saved); } catch (e) { console.error(e); }
    return out;
  } finally { lock.releaseLock(); }
}
function shopSheet_() { return restSheet_('Store Orders', SHOP_HEADERS); }
function shopAddr_(t) { return [t.line1, t.line2, t.city + ', ' + t.state + ' ' + t.zip].filter(Boolean).join(', '); }
function shopItems_(r) { return r.lines.map(function (l) { return l.q + ' x ' + l.name + (l.opt ? ' (' + l.opt + ')' : ''); }); }
function shopRow_(r) {
  return [new Date(r.at), r.no, restSafe_(r.to.name), restSafe_(r.email), r.phone, restSafe_(shopAddr_(r.to)), restSafe_(shopItems_(r).join('; ')), r.sub / 100, r.ship / 100, r.tax / 100, r.total / 100, r.status, restSafe_(r.carrier || ''), restSafe_(r.tracking || ''),
    r.order, r.payment, r.receipt, r.env === 'production' ? 'Live' : 'Test', JSON.stringify(r)];
}
function shopAll_(env) {
  var sh = shopSheet_(), n = sh.getLastRow(); if (n < 2) return [];
  var from = Math.max(2, n - 999);
  return sh.getRange(from, SHOP_HEADERS.length, n - from + 1, 1).getValues().map(function (v, i) { try { var r = JSON.parse(v[0]); r._row = from + i; return r; } catch (e) { return null; } }).filter(function (r) { return r && r.env === env; });
}
function shopFind_(no, env) { return shopAll_(env).filter(function (r) { return r.no === no; })[0] || null; }
function shopMail_(r, saved) {
  var S = shopSet_(), live = r.env === 'production', items = shopItems_(r).join('\n');
  var sums = 'Subtotal ' + usdC_(r.sub) + '\nShipping ' + usdC_(r.ship) + '\nSales tax ' + usdC_(r.tax) + '\nTotal ' + usdC_(r.total);
  // Test orders never email the address typed in the form.
  if (S.email && (live || restLimit_('shoptestmail', 10, 3600))) MailApp.sendEmail({ to: S.email, name: SHOP_NAME, replyTo: live ? r.email : S.email, subject: (live ? '' : '[TEST] ') + 'New order ' + r.no + ', ' + usdC_(r.total),
    body: (live ? '' : 'TEST ORDER. No real card was charged. Do not ship.\n\n') + (saved ? '' : 'This order is PAID but could not be saved to the orders list. Keep this email.\n\n') + items + '\n\n' + sums + '\n\nShip to\n' + r.to.name + '\n' + shopAddr_(r.to) + '\n' + r.email + (r.phone ? '\n' + r.phone : '') + '\n\nOrders: https://riverbendwebco.com/store-orders/' });
  if (live) MailApp.sendEmail({ to: r.email, name: SHOP_NAME, replyTo: S.email, subject: 'Your Backwater order ' + r.no,
    body: 'Thanks for your order, ' + r.to.name + '.\n\nOrder ' + r.no + '\n' + items + '\n\n' + sums + '\n\nShipping to\n' + shopAddr_(r.to) + '\n\nPlease allow 2-3 days to process your order before it ships. We will email you when it does.' + (r.receipt ? '\n\nReceipt: ' + r.receipt : '') + '\n\nQuestions? Reply to this email.\n\n' + SHOP_NAME });
}

/* ---------- owner actions (riverbendwebco.com/store-orders) ---------- */
function store_(d) {
  try {
    if (d.action === 'store_summary') return storeSummary_(d);
    if (d.action === 'store_settings') return storeSettings_(d);
    if (d.action === 'store_ship') return storeShip_(d);
  } catch (e) { console.error(e); return { ok: false, error: 'server', detail: String(e).slice(0, 200) }; }
  return { ok: false, error: 'action' };
}
function storeView_() {
  var out = { env: shopEnv_(), set: shopSet_(), missing: shopMissing_() };
  ['sandbox', 'production'].forEach(function (e) { var c = shopConn_(e); out[e] = { connected: c.ready, own: c.own, location: c.loc }; });
  return out;
}
function storeSummary_(d) {
  var env = d.env === 'production' || d.env === 'sandbox' ? d.env : shopEnv_(), all = shopAll_(env), now = Date.now();
  var sum = function (days) { var o = all.filter(function (r) { return now - new Date(r.at).getTime() < days * 864e5; }), t = function (k) { return o.reduce(function (s, r) { return s + r[k]; }, 0); }; return { orders: o.length, total: t('total'), tax: t('tax') }; };
  return { ok: true, env: env, settings: storeView_(), toShip: all.filter(function (r) { return r.status === 'New'; }).length, week: sum(7), month: sum(30),
    orders: all.slice(-100).reverse().map(function (r) { var x = JSON.parse(JSON.stringify(r)); delete x._row; return x; }) };
}
function storeSettings_(d) {
  var p = shopProps_();
  if (d.save === 'key') {
    var env = d.target === 'production' ? 'production' : 'sandbox', E = env.toUpperCase(), t = String(d.sqToken || '').trim(), app = String(d.appId || '').trim();
    if (!/^[A-Za-z0-9_\-]{20,200}$/.test(t)) return { ok: false, error: 'badtoken' };
    if (!/^(sandbox-)?sq0id[a-z]-[A-Za-z0-9_\-]{10,60}$/.test(app)) return { ok: false, error: 'badapp' };
    if ((env === 'sandbox') !== /^sandbox-/.test(app)) return { ok: false, error: 'appenv' };
    var r = sq_('get', '/v2/locations', null, env, t);
    if (!r.ok) return { ok: false, error: 'square', detail: sqErr_(r) };
    var want = String(d.location || '').trim(), locs = (r.locations || []).filter(function (x) { return x.status === 'ACTIVE' && (!want || x.id === want); });
    if (!locs.length) return { ok: false, error: 'location' };
    // Several locations: the owner has to say which one gets the money.
    if (locs.length > 1) return { ok: false, error: 'pick', locations: locs.map(function (x) { return { id: x.id, name: x.name || x.id }; }) };
    p.setProperty('SHOP_TOKEN_' + E, t); p.setProperty('SHOP_APP_' + E, app); p.setProperty('SHOP_LOC_' + E, locs[0].id);
    return { ok: true, settings: storeView_(), business: locs[0].business_name || locs[0].name || '' };
  }
  if (d.save === 'store') {
    var s = shopSet_(), cents = function (v) { v = String(v == null ? '' : v).replace(/[$,\s]/g, ''); return /^\d{1,4}(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : -1; };
    if (String(d.flat || '').trim() === '') s.ship = null;
    else { var flat = cents(d.flat), free = String(d.free || '').trim() === '' ? 0 : cents(d.free); if (flat < 0 || flat > 10000 || free < 0) return { ok: false, error: 'shipping' }; s.ship = { flat: flat, free: free }; }
    if (d.noTax === true) s.tax = {};
    else {
      var tax = {}, bad = false;
      String(d.tax || '').toUpperCase().split(/[\n,;]+/).forEach(function (row) { row = row.trim(); if (!row) return; var m = /^([A-Z]{2})[\s:=]+(\d{1,2}(\.\d{1,4})?)\s*%?$/.exec(row); if (!m || SHOP_STATES.indexOf(m[1]) < 0 || Number(m[2]) > 15) bad = true; else tax[m[1]] = Number(m[2]); });
      if (bad) return { ok: false, error: 'tax' };
      s.tax = Object.keys(tax).length ? tax : null;
    }
    var em = String(d.email || '').trim(), ct = em ? restContact_(em) : null;
    if (em && (!ct || ct.kind !== 'email')) return { ok: false, error: 'email' };
    s.email = em ? ct.v : '';
    if (shopEnv_() === 'production' && !(s.ship && s.tax && s.email)) return { ok: false, error: 'livesettings' };
    p.setProperty('SHOP_SET', JSON.stringify(s));
  }
  if (d.mode === 'production') {
    if (String(d.confirmText || '') !== 'GO LIVE') return { ok: false, error: 'confirm' };
    var miss = shopMissing_(); if (miss.length) return { ok: false, error: 'notready', missing: miss };
    p.setProperty('SHOP_ENV', 'production');
  } else if (d.mode === 'sandbox') p.setProperty('SHOP_ENV', 'sandbox');
  return { ok: true, settings: storeView_() };
}
/* Mark an order shipped: updates Square, the sheet, and (live orders) emails the customer the tracking number. */
function storeShip_(d) {
  var env = d.env === 'production' ? 'production' : 'sandbox', carrier = shopText_(d.carrier, 40), tracking = shopText_(d.tracking, 60);
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var r = shopFind_(String(d.no || ''), env); if (!r) return { ok: false, error: 'notfound' };
    if (r.status === 'Shipped') return { ok: false, error: 'already' };
    var c = shopConn_(env), g = restSq_(c, 'get', '/v2/orders/' + encodeURIComponent(r.order)), f = g.ok && g.order && (g.order.fulfillments || [])[0];
    if (!f) return { ok: false, error: 'square', detail: sqErr_(g) };
    if (f.state !== 'COMPLETED') {
      var det = {}; if (carrier) det.carrier = carrier; if (tracking) det.tracking_number = tracking;
      var u = restSq_(c, 'put', '/v2/orders/' + encodeURIComponent(r.order), { idempotency_key: Utilities.getUuid(), order: { location_id: g.order.location_id, version: g.order.version, fulfillments: [{ uid: f.uid, type: 'SHIPMENT', state: 'COMPLETED', shipment_details: det }] } });
      if (!u.ok) return { ok: false, error: 'square', detail: sqErr_(u) };
    }
    var row = r._row; delete r._row; r.status = 'Shipped'; r.carrier = carrier; r.tracking = tracking; r.shipped = new Date().toISOString();
    shopSheet_().getRange(row, 1, 1, SHOP_HEADERS.length).setValues([shopRow_(r)]);
    var mailed = false;
    if (env === 'production') { try { MailApp.sendEmail({ to: r.email, name: SHOP_NAME, replyTo: shopSet_().email || OWNER_EMAIL, subject: 'Your Backwater order ' + r.no + ' has shipped', body: 'Good news, ' + r.to.name + '. Your order is on its way.\n\n' + shopItems_(r).join('\n') + (carrier || tracking ? '\n\n' + [carrier, tracking].filter(Boolean).join(' ') : '') + '\n\nShipping to\n' + shopAddr_(r.to) + '\n\nQuestions? Reply to this email.\n\n' + SHOP_NAME }); mailed = true; } catch (e) { console.error(e); } }
    return { ok: true, order: r, mailed: mailed };
  } finally { lock.releaseLock(); }
}

/* ---------- store customers: email and one-time code ----------
   shop_code emails a 6-digit code, shop_login checks it, shop_me reads the account, shop_logout ends the session.
   The code is only ever in that email. Sessions: random tokens, only their hash is kept, 60 days, 5 devices. */
var SHOP_CUST_HEADERS = ['Joined', 'Last login', 'Email', 'Name', 'Mode', 'Data'];
var SHOP_MAIL_KEEP = 30; // Google allows a set number of emails a day; this many are kept back for orders, billing and agreements
function shopEmail_(v) { var c = restContact_(v); return c && c.kind === 'email' && !/[,;<>"\\()]/.test(c.v) ? c.v : ''; }
function shopCodeKey_(e) { return 'shc_' + sha256Hex_('shopcode:' + e).slice(0, 32); }
function shopCode_(d) {
  var e = shopEmail_(d.email); if (!e) return { ok: false, error: 'email' };
  if (!restLimit_('shc1:' + e, 3, 600) || !restLimit_('shc6:' + e, 8, 21600) || !restLimit_('shcall', 20, 600)) return { ok: false, error: 'busy' };
  if (MailApp.getRemainingDailyQuota() <= SHOP_MAIL_KEEP) { console.error('Store login: email quota low'); return { ok: false, error: 'mail' }; }
  var n = parseInt(sha256Hex_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000, code = ('00000' + n).slice(-6);
  CacheService.getScriptCache().put(shopCodeKey_(e), sha256Hex_('sc:' + e + ':' + code), 600);
  MailApp.sendEmail({ to: e, name: SHOP_NAME, replyTo: shopSet_().email || OWNER_EMAIL, subject: 'Your Backwater login code: ' + code,
    body: 'Your Backwater login code is ' + code + '.\n\nIt works for 10 minutes. Never share it. If you did not ask for this, you can ignore this email.\n\n' + SHOP_NAME });
  return { ok: true };
}
function shopLogin_(d) {
  var e = shopEmail_(d.email), code = String(d.code || '').replace(/\D/g, ''), env = shopEnv_(), cache = CacheService.getScriptCache();
  if (!e) return { ok: false, error: 'email' };
  if (!/^\d{6}$/.test(code)) return { ok: false, error: 'code' };
  if (!restLimit_('shl:' + e, 5, 600)) return { ok: false, error: 'tries' };
  var k = shopCodeKey_(e), h = cache.get(k); if (!h) return { ok: false, error: 'expired' };
  if (!sameHex_(h, sha256Hex_('sc:' + e + ':' + code))) return { ok: false, error: 'code' };
  cache.remove(k);
  var tok = sha256Hex_(Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var c = shopCusts_(env).filter(function (x) { return x.email === e; })[0] || { id: 'c' + Utilities.getUuid().replace(/-/g, '').slice(0, 16), email: e, env: env, joined: new Date().toISOString(), sess: [] };
    c.last = new Date().toISOString();
    c.sess = c.sess.filter(function (s) { return s.x > Date.now(); }).slice(-4).concat([{ h: sha256Hex_('cs:' + tok), x: Date.now() + 60 * 864e5 }]);
    shopSaveCust_(c);
    return { ok: true, cust: c.id + '.' + tok, me: shopMeView_(c), orders: shopMyOrders_(c) };
  } finally { lock.releaseLock(); }
}
function shopCustSheet_() { return restSheet_('Store Customers', SHOP_CUST_HEADERS); }
function shopCusts_(env) {
  var sh = shopCustSheet_(), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, SHOP_CUST_HEADERS.length, n - 1, 1).getValues().map(function (v, i) { try { var c = JSON.parse(v[0]); c._row = i + 2; return c; } catch (e) { return null; } }).filter(function (c) { return c && c.env === env; });
}
function shopSaveCust_(c) {
  var row = c._row, x = JSON.parse(JSON.stringify(c)); delete x._row;
  var v = [new Date(x.joined), new Date(x.last), restSafe_(x.email), restSafe_(x.to ? x.to.name : ''), x.env === 'production' ? 'Live' : 'Test', JSON.stringify(x)];
  if (row) shopCustSheet_().getRange(row, 1, 1, v.length).setValues([v]); else shopCustSheet_().appendRow(v);
}
function shopCustomer_(tok) {
  var m = /^(c[a-f0-9]{16})\.([a-f0-9]{64})$/.exec(String(tok || '')); if (!m) return null;
  var c = shopCusts_(shopEnv_()).filter(function (x) { return x.id === m[1]; })[0], h = sha256Hex_('cs:' + m[2]);
  return c && c.sess.some(function (s) { return s.x > Date.now() && sameHex_(s.h, h); }) ? c : null;
}
function shopMeView_(c) { return { email: c.email, phone: c.phone || '', to: c.to || null }; }
/* Orders made while logged in, plus guest orders with this email. A guest can mistype an email,
   so a guest order never shows its name, address, phone or receipt here. */
function shopMyOrders_(c) {
  return shopAll_(c.env).filter(function (r) { return r.cust ? r.cust === c.id : r.email === c.email; }).slice(-30).reverse().map(function (r) {
    var o = { no: r.no, at: r.at, items: shopItems_(r), total: r.total, status: r.status, carrier: r.carrier || '', tracking: r.tracking || '' };
    if (r.cust) { o.to = shopAddr_(r.to); o.receipt = r.receipt; }
    return o;
  });
}
function shopMe_(d) { var c = shopCustomer_(d.cust); return c ? { ok: true, me: shopMeView_(c), orders: shopMyOrders_(c) } : { ok: false, error: 'signin' }; }
function shopLogout_(d) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { var c = shopCustomer_(d.cust); if (c) { var h = sha256Hex_('cs:' + String(d.cust).split('.')[1]); c.sess = c.sess.filter(function (s) { return s.h !== h; }); shopSaveCust_(c); } return { ok: true }; } finally { lock.releaseLock(); }
}
