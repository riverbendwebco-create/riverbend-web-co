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
const ctx={console,Date,JSON,Math,Number,String,Array,Object,RegExp,Error,parseInt,parseFloat,isNaN,BigInt,
  SpreadsheetApp:{}, LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  Utilities:{getUuid:(()=>{let n=0;return()=>('0000000'+(++n).toString(16)).slice(-8)+'-1111-2222-3333-444455556666';})(),formatDate:()=>'Dec 10'},
  ContentService:{}, CacheService:{}, PropertiesService:{}, UrlFetchApp:{}, DriveApp:{}, MailApp:{}, GmailApp:{}, Session:{}, HtmlService:{}};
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
console.log('backend calls: all assertions passed');
