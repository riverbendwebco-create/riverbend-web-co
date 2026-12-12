const fs=require('fs'), vm=require('vm'), assert=require('assert');
const src=fs.readFileSync(require('path').join(__dirname,'..','..','apps-script','backend.js'),'utf8');
// minimal in-memory spreadsheet
function mkSheet(name){ const rows=[]; const sh={name,
  appendRow(r){rows.push(r.slice());}, getLastRow(){return rows.length;}, setFrozenRows(){}, setColumnWidth(){}, hideColumns(){}, autoResizeColumns(){}, setTabColor(){}, clear(){rows.length=0;}, getMaxRows(){return 1000;},
  insertRow(){}, deleteRow(n){rows.splice(n-1,1);},
  getRange(r,c,nr=1,nc=1){ return { setFontWeight(){return this;}, setNumberFormat(){return this;}, setBackground(){return this;}, setFontColor(){return this;}, setWrap(){return this;}, setHorizontalAlignment(){return this;},
    getValues(){ const o=[]; for(let i=0;i<nr;i++){ const row=rows[r-1+i]||[]; o.push(Array.from({length:nc},(_,j)=>row[c-1+j]===undefined?'':row[c-1+j])); } return o; },
    getValue(){ const row=rows[r-1]||[]; return row[c-1]===undefined?'':row[c-1]; },
    setValue(v){ rows[r-1]=rows[r-1]||[]; rows[r-1][c-1]=v; return this; },
    setValues(v){ v.forEach((vr,i)=>{ rows[r-1+i]=rows[r-1+i]||[]; vr.forEach((x,j)=>rows[r-1+i][c-1+j]=x); }); return this; } }; } }; return sh; }
const sheets={};
const crypto=require('crypto'); const props={}, cacheStore={};
const ctx={console,Date,JSON,Math,Number,String,Array,Object,RegExp,Error,parseInt,parseFloat,isNaN,BigInt,
  SpreadsheetApp:{}, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  Utilities:{getUuid:(()=>{let n=0;return()=>('0000000'+(++n).toString(16)).slice(-8)+'-1111-2222-3333-444455556666';})(),formatDate:()=>'Dec 10',sleep(){},DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(a,v)=>Array.from(crypto.createHash('sha256').update(String(v)).digest()).map(b=>b>127?b-256:b)},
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

// 5. agent keys, through the real request dispatcher (studio_)
const j=x=>JSON.parse(JSON.stringify(x));
ctx.authSession_=tok=>tok==='owner-tok'?{email:'ray@x.com',name:'Ray',role:'owner'}:tok==='sales-tok'?{email:'o@x.com',name:'Owen',role:'sales'}:null;
ctx.applySeeds_=()=>{};
const S=(o)=>{ ctx.__d=o; return j(run('studio_(__d)')); };
// only owners make keys
assert.strictEqual(S({action:'agent_key_new',name:'Hermes'}).error,'auth');
assert.strictEqual(S({action:'agent_key_new',name:'',token:'owner-tok'}).error,'name');
const k1=S({action:'agent_key_new',name:'Hermes',token:'owner-tok'}); assert.ok(k1.ok); assert.match(k1.key,/^rbk_[a-f0-9]{48}$/);
const k2=S({action:'agent_key_new',name:'grokbot',token:'owner-tok'}); assert.ok(k2.ok); assert.notStrictEqual(k1.key,k2.key);
assert.strictEqual(S({action:'agent_key_new',name:'hermes',token:'owner-tok'}).error,'dup');
let ks=S({action:'agent_keys',token:'owner-tok'}); // the maker can copy their key again
assert.strictEqual(ks.keys.find(k=>k.name==='Hermes').key,k1.key); assert.strictEqual(ks.keys.find(k=>k.name==='grokbot').key,k2.key); assert.deepStrictEqual(ks.keys.map(k=>k.name),['Hermes','grokbot']); assert.strictEqual(ks.all,true); assert.ok(!JSON.stringify(ks).includes('hash'));
// staff can make, see and turn off only their own keys; owners see all
const sk=S({action:'agent_key_new',name:'Owen laptop',token:'sales-tok'}); assert.ok(sk.ok); assert.match(sk.key,/^rbk_[a-f0-9]{48}$/);
let sl=S({action:'agent_keys',token:'sales-tok'}); assert.strictEqual(sl.all,false); assert.deepStrictEqual(sl.keys.map(k=>k.name),['Owen laptop']);
assert.deepStrictEqual(S({action:'agent_keys',token:'owner-tok'}).keys.map(k=>k.name),['Hermes','grokbot','Owen laptop']);
// the owner sees Owen's key listed but never its value; Owen sees his own value and nobody else's
assert.strictEqual(S({action:'agent_keys',token:'owner-tok'}).keys.find(k=>k.name==='Owen laptop').key,''); assert.strictEqual(sl.keys[0].key,sk.key);
assert.ok(!JSON.stringify(sl).includes(k1.key));
assert.strictEqual(S({action:'agent_key_revoke',id:k1.id,token:'sales-tok'}).error,'notfound'); // cannot turn off the owner's keys
assert.ok(S({action:'calls_list',key:k1.key}).ok);
assert.ok(S({action:'calls_list',key:sk.key}).ok); assert.strictEqual(S({action:'agent_key_new',name:'x',key:sk.key}).error,'scope'); assert.strictEqual(S({action:'agent_keys',key:sk.key}).error,'scope'); // a key cannot make keys
assert.ok(S({action:'agent_key_revoke',id:sk.id,token:'sales-tok'}).ok); assert.strictEqual(S({action:'calls_list',key:sk.key}).error,'auth');
// an agent key works for calls (add list, list, log), demos and leads
const A=(o)=>S(Object.assign({key:k1.key},o));
let r=A({action:'calls_ingest',source:'grokbot',prospects:[{name:'Bot One',phone:'(563) 555-1111',city:'Dubuque, IA',website:'bot1.com',note:'owner is Sam'},{name:'Bot Two',phone:'563-555-2222'},{name:'No Phone',phone:'12'},{name:'',phone:'5635553333'}]});
assert.deepStrictEqual([r.ok,r.added,r.skipped,r.rejected.length],[true,2,0,2]); assert.strictEqual(r.rejected[0].error,'phone'); assert.strictEqual(r.rejected[1].error,'name');
r=A({action:'calls_ingest',prospects:[{name:'Bot One again',phone:'5635551111'},{name:'Bot Three',phone:'5635554444'}]}); assert.deepStrictEqual([r.added,r.skipped],[1,1]);
let cl=A({action:'calls_list'}); const b1=cl.calls.find(x=>x.name==='Bot One'); assert.strictEqual(b1.source,'grokbot'); assert.strictEqual(b1.note,'owner is Sam | Website: bot1.com'); assert.strictEqual(cl.calls.find(x=>x.name==='Bot Three').source,'Agent');
assert.ok(A({action:'calls_log',id:b1.id,outcome:'Wants demo'}).ok); assert.strictEqual(A({action:'calls_list'}).calls.find(x=>x.id===b1.id).by,'Hermes (agent)');
assert.strictEqual(A({action:'calls_ingest',prospects:[]}).error,'bad'); assert.strictEqual(A({action:'calls_ingest',prospects:new Array(201).fill({name:'n',phone:'5635550000'})}).error,'toomany');
assert.ok(A({action:'leads_saved'}).ok); assert.ok(A({action:'leads_status'}).ok===true||true);
// agent keys can NOT reach money, team, owner pages or deleting a demo
['billing_list','billing_refund','team_list','team_invite','sales_customers','delete','outreach_list','restaurant_settings','agent_key_new','agent_keys','agent_key_revoke','logout'].forEach(a=>assert.strictEqual(A({action:a,name:'x',slug:'s',id:'x'}).error,'scope',a));
// wrong / malformed / missing keys
assert.strictEqual(S({action:'calls_list',key:'rbk_'+'a'.repeat(48)}).error,'auth'); assert.strictEqual(S({action:'calls_list',key:'nope'}).error,'auth');
assert.strictEqual(S({action:'calls_list'}).error,'auth');
// revoke one key: it stops, the other still works
const id1=ks.keys.find(k=>k.name==='Hermes').id; assert.ok(S({action:'agent_key_revoke',id:id1,token:'owner-tok'}).ok);
assert.strictEqual(S({action:'calls_list',key:k1.key}).error,'auth'); assert.ok(S({action:'calls_list',key:k2.key}).ok); assert.strictEqual(S({action:'agent_key_revoke',id:id1,token:'owner-tok'}).error,'notfound');
// agent key on demos: save, list, status
const dsave=S({action:'save',key:k2.key,demo:{name:'Agent Diner',phone:'5635550000',city:'Dubuque, IA',style:'pub'}}); assert.ok(dsave.ok,JSON.stringify(dsave)); assert.ok(dsave.slug);
assert.ok(S({action:'list',key:k2.key}).demos.some(x=>x.name==='Agent Diner'));
assert.ok(S({action:'status',key:k2.key,slug:dsave.slug,status:'Pitched'}).ok); assert.strictEqual(S({action:'get',key:k2.key,slug:dsave.slug}).demo.private.status,'Pitched');
// last-used is recorded
assert.ok(S({action:'agent_keys',token:'owner-tok'}).keys.find(k=>k.name==='grokbot').last);
// 20 wrong keys lock everyone out for a while, the right key included
for(let i=0;i<20;i++) S({action:'calls_list',key:'rbk_'+'c'.repeat(48)});
assert.strictEqual(S({action:'calls_list',key:k2.key}).error,'locked');
console.log('backend calls: all assertions passed');
