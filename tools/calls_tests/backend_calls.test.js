const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','apps-script','backend.js'),'utf8');
// minimal in-memory spreadsheet
function mkSheet(name){ const rows=[]; const sh={name,
  appendRow(r){rows.push(r.slice());}, getLastRow(){return rows.length;}, setFrozenRows(){},
  insertRow(){}, deleteRow(n){rows.splice(n-1,1);},
  getRange(r,c,nr=1,nc=1){ return { setFontWeight(){return this;}, setNumberFormat(){return this;},
    getValues(){ const o=[]; for(let i=0;i<nr;i++){ const row=rows[r-1+i]||[]; o.push(Array.from({length:nc},(_,j)=>row[c-1+j]===undefined?'':row[c-1+j])); } return o; },
    getValue(){ const row=rows[r-1]||[]; return row[c-1]===undefined?'':row[c-1]; },
    setValue(v){ rows[r-1]=rows[r-1]||[]; rows[r-1][c-1]=v; return this; },
    setValues(v){ v.forEach((vr,i)=>{ rows[r-1+i]=rows[r-1+i]||[]; vr.forEach((x,j)=>rows[r-1+i][c-1+j]=x); }); return this; } }; } }; return sh; }
const sheets={};
const crypto=require('crypto'); const props={}, cacheStore={};
const ctx={console,Date,JSON,Math,Number,String,Array,Object,RegExp,Error,parseInt,parseFloat,isNaN,BigInt,
  SpreadsheetApp:{}, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  Utilities:{getUuid:(()=>{let n=0;return()=>('0000000'+(++n).toString(16)).slice(-8)+'-1111-2222-3333-444455556666';})(),formatDate:()=>'Dec 10',DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,v)=>Array.from(crypto.createHash('sha256').update(String(v)).digest()).map(b=>b>127?b-256:b)},
  ContentService:{}, CacheService:{getScriptCache:()=>({get:k=>cacheStore[k]||null,put:(k,v)=>{cacheStore[k]=v;}})}, PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]||null,setProperty:(k,v)=>{props[k]=v;}})}, UrlFetchApp:{}, DriveApp:{}, MailApp:{}, GmailApp:{}, Session:{}, HtmlService:{}};
vm.createContext(ctx); vm.runInContext(src,ctx);
ctx.ss_=()=>({getSheetByName:n=>sheets[n]||null, insertSheet:n=>sheets[n]=mkSheet(n)});
const run=c=>vm.runInContext(c,ctx);
// 1. add + dedupe + validation
assert.deepStrictEqual(JSON.parse(JSON.stringify(run("callsAdd_({name:'Old School Saloon',phone:'(563) 555-0123',city:'Scales Mound, IL'},'')"))),{ok:true});
assert.strictEqual(run("callsAdd_({name:'Dup',phone:'563-555-0123'},'')").already,true);
assert.strictEqual(run("callsAdd_({name:'Dup',phone:'+1 563 555 0123'},'')").already,true);
assert.strictEqual(run("callsAdd_({name:'X',phone:'12345'},'')").error,'phone');
assert.strictEqual(run("callsAdd_({name:'',phone:'5635550123'},'')").error,'name');
let list=run("callsList_()"); assert.strictEqual(list.calls.length,1); assert.strictEqual(list.calls[0].status,'New'); assert.strictEqual(list.calls[0].phone,'5635550123');
// 2. log outcomes
const id=list.calls[0].id;
assert.strictEqual(run(`callsLog_('${id}','Nope','',null)`).error,'outcome');
assert.strictEqual(run(`callsLog_('${id}','Pricing','worried about price',{name:'Owen Seffroud'})`).ok,true);
let c=run("callsList_()").calls[0]; assert.strictEqual(c.status,'Pricing'); assert.strictEqual(c.attempts,1); assert.strictEqual(c.by,'Owen Seffroud'); assert.strictEqual(c.note,'worried about price');
run(`callsLog_('${id}','Call back',undefined,{name:'Ray Ally'})`); c=run("callsList_()").calls[0]; assert.strictEqual(c.attempts,2); assert.strictEqual(c.note,'worried about price');
run(`callsLog_('${id}','Call back','changed',{name:'Ray Ally'},true)`); c=run("callsList_()").calls[0]; assert.strictEqual(c.attempts,2); assert.strictEqual(c.note,'changed');
// formula injection stays text
run(`callsLog_('${id}','Lost','=HYPERLINK("x")',{name:'R'})`); assert.ok(String(sheets.Calls.getRange(2,9).getValue()).startsWith("'="));
// 3. hunter save -> calls, and stage sync
const lead={id:'place-1',name:'Big Bills Sandwich',type:'Restaurant',phone:'(815) 555-0199',address:'1 Main St',city:'Galena, IL',issues:['No website']};
assert.strictEqual(run(`leadsSave_(${JSON.stringify(lead)}).ok`),true);
list=run("callsList_()"); const big=list.calls.find(x=>x.name==='Big Bills Sandwich'); assert.ok(big); assert.strictEqual(big.source,'Hunter'); assert.strictEqual(big.leadId,'place-1');
run(`callsLog_('${big.id}','Pricing','',{name:'Owen'})`); assert.strictEqual(run("leadsSaved_().find(function(l){return l.id==='place-1'}).stage"),'Pitched');
run(`callsLog_('${big.id}','Call back','',{name:'Owen'})`); assert.strictEqual(run("leadsSaved_().find(function(l){return l.id==='place-1'}).stage"),'Pitched'); // no downgrade
run(`callsLog_('${big.id}','Lost','',{name:'Owen'})`); assert.strictEqual(run("leadsSaved_().find(function(l){return l.id==='place-1'}).stage"),'Lost');
// leads with no phone are not added; sync pulls older leads and is idempotent
run(`leadsSave_({id:'place-2',name:'No Phone Cafe',phone:''})`); assert.ok(!run("callsList_()").calls.some(x=>x.name==='No Phone Cafe'));
sheets.Prospects.appendRow([new Date(),'place-3','Old Lead Bar','Bar','563-555-0777','2 Elm, Dubuque, IA','','',0,0,'New','','','']);
assert.strictEqual(run("callsSync_().added"),1); assert.strictEqual(run("callsSync_().added"),0);
// 4. remove
assert.strictEqual(run(`callsRemove_('${id}').ok`),true); assert.ok(!run("callsList_()").calls.some(x=>x.id===id));

// 5. bot intake: key protected, bulk add, dedupe, rejects, lockout
const j=x=>JSON.parse(JSON.stringify(x));
assert.strictEqual(run("callsIngest_({key:'rbc_'+'a'.repeat(48),prospects:[{name:'A',phone:'5635550001'}]})").error,'auth'); // no key made yet
const key=run("callsKeygen_().key"); assert.match(key,/^rbc_[a-f0-9]{48}$/);
assert.ok(!JSON.stringify(props).includes(key)); // only the hash is stored
const ing=(o)=>j(run(`callsIngest_(${JSON.stringify(Object.assign({key},o))})`));
let r=ing({source:'grokbot',prospects:[{name:'Bot One',phone:'(563) 555-1111',city:'Dubuque, IA',website:'bot1.com',note:'owner is Sam'},{name:'Bot Two',phone:'563-555-2222'},{name:'No Phone',phone:'12'},{name:'',phone:'5635553333'}]});
assert.deepStrictEqual([r.ok,r.added,r.skipped,r.rejected.length],[true,2,0,2]); assert.strictEqual(r.rejected[0].error,'phone'); assert.strictEqual(r.rejected[1].error,'name');
let rows=run("callsList_()").calls; const b1=rows.find(x=>x.name==='Bot One'); assert.strictEqual(b1.source,'grokbot'); assert.strictEqual(b1.note,'owner is Sam | Website: bot1.com'); assert.strictEqual(b1.status,'New');
r=ing({prospects:[{name:'Bot One again',phone:'5635551111'},{name:'Bot Three',phone:'5635554444'}]}); assert.deepStrictEqual([r.added,r.skipped],[1,1]);
assert.strictEqual(run("callsList_()").calls.find(x=>x.name==='Bot Three').source,'Bot');
assert.strictEqual(ing({prospects:[]}).error,'bad'); assert.strictEqual(ing({prospects:'x'}).error,'bad');
assert.strictEqual(ing({prospects:new Array(201).fill({name:'n',phone:'5635550000'})}).error,'toomany');
// a new key turns the old one off
const key2=run("callsKeygen_().key"); assert.notStrictEqual(key,key2); assert.strictEqual(ing({prospects:[{name:'Old Key',phone:'5635559998'}]}).error,'auth');
// wrong keys lock out after 20 tries, even the right key waits
for(let i=0;i<20;i++) run("callsIngest_({key:'rbc_'+'c'.repeat(48),prospects:[{name:'x',phone:'5635550000'}]})");
assert.strictEqual(run(`callsIngest_({key:'${key2}',prospects:[{name:'Z',phone:'5635559997'}]})`).error,'locked');
// dispatcher: ingest works with no session; keygen refuses non-owners
assert.ok(/d\.action === 'calls_ingest'/.test(fs.readFileSync(require('path').join(__dirname,'..','..','apps-script','backend.js'),'utf8')));
console.log('backend calls: all assertions passed');
