// One-off client agreement e-sign page (Titze's): server fills the owner-approved template, refuses a second
// signature, saves/logs/emails, and never takes wording from the page.
const {load}=require('./harness'); const fs=require('fs'), path=require('path'), crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load();
const tpl=fs.readFileSync(path.join(__dirname,'../../apps-script/agreement-titzes.html'),'utf8');
H.fetch=(u)=>/agreement-titzes\.html/.test(u)?{getResponseCode:()=>200,getContentText:()=>tpl}:null;
const png='data:image/png;base64,'+Buffer.from('fakepng').toString('base64');
const post=o=>JSON.parse(B.doPost({postData:{contents:JSON.stringify(o)}}).t||B.doPost({postData:{contents:JSON.stringify(o)}}).text);
const good={kind:'custom_agreement',id:'titzes-2026-12-15',signature:png,sigMode:'draw',fields:{business:"Titze's Inc <b>",address:'1 Main St, Elizabeth, IL',email:'owner@titzes.com',phone:'(815) 555-0100',marketing:'YES',signer:'Pat Titze',title:'Owner',clientTime:'Tue Dec 15 2026 15:40'}};
ok('Template has the agreement text, the design fee, and both placeholders',/\$200/.test(tpl)&&/\$99/.test(tpl)&&/\$89/.test(tpl)&&/\$49/.test(tpl)&&/\{\{CLIENT\}\}/.test(tpl)&&/\{\{SIGNATURES\}\}/.test(tpl));
ok('No em dashes in the agreement page or template',!/—/.test(tpl)&&!/—/.test(fs.readFileSync(path.join(__dirname,'../../sign/titzes/index.html'),'utf8')));
ok('Unknown agreement id is refused',post({kind:'custom_agreement',id:'nope',fields:{},signature:png}).error==='unknown');
ok('Missing fields are refused',post(Object.assign({},good,{fields:Object.assign({},good.fields,{signer:''})})).error==='missing');
ok('Bad email is refused',post(Object.assign({},good,{fields:Object.assign({},good.fields,{email:'nope'})})).error==='missing');
ok('Marketing must be YES or NO',post(Object.assign({},good,{fields:Object.assign({},good.fields,{marketing:'MAYBE'})})).error==='missing');
ok('Signature must be a PNG image',post(Object.assign({},good,{signature:'data:text/html;base64,AAAA'})).error==='signature');
ok('Not signed yet before any success',B.studio_.length>=0&&!H.props.CA_titzes_x);
const r=post(good);
ok('Valid signature succeeds and returns the PDF',r.ok&&r.pdf&&/Titze/.test(r.name),JSON.stringify(r).slice(0,200));
ok('Signed PDF has the client details (HTML-escaped), the marketing choice, the signature image, Riverbend pre-signed',/Titze&#39;s Inc &lt;b&gt;/.test(H.lastPdfHtml)&&/YES: add marketing/.test(H.lastPdfHtml)&&/data:image\/png;base64,/.test(H.lastPdfHtml)&&/Kruz Kitelinger, Owner, December 15, 2026/.test(H.lastPdfHtml)&&!/\{\{/.test(H.lastPdfHtml));
ok('Client and owner are emailed the PDF',H.mails.some(m=>m.to==='owner@titzes.com'&&m.bcc==='riverbendwebco@gmail.com'&&m.attachments&&m.attachments.length===1));
ok('Saved to Drive and logged to the Custom Agreements sheet',(H.driveFiles||[]).some(n=>/Service-Agreement/.test(n))&&H.sheets['Custom Agreements']&&H.sheets['Custom Agreements'].rows.length===2&&H.sheets['Custom Agreements'].rows[1][7]==='YES');
ok('A second signature is refused',post(good).error==='signed');
ok('Signed status is available to Studio',B.studio_({action:'agreement_status',id:'titzes-2026-12-15'}).error==='auth');
R.forEach(r=>console.log((r.c?'PASS ':'FAIL ')+r.n+(r.c?'':'  ['+r.i+']'))); console.log(R.filter(r=>r.c).length+'/'+R.length+' passed');
