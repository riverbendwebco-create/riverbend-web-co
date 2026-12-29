const fs=require('fs'), crypto=require('crypto');
function load(){
  const H={today:'2026-11-16', mails:[], props:{}, cache:{}, sheets:{}, sq:{payments:{},cards:{},customers:{},refunds:[],disputes:[],idem:{},declineCards:new Set(),loseNextResponse:false,calls:0}};
  function Range(sh,r,c,nr,nc){ nr=nr||1; nc=nc||1; return {
    getValues(){ const o=[]; for(let i=0;i<nr;i++){const row=[];for(let j=0;j<nc;j++) row.push(((sh.rows[r-1+i]||[])[c-1+j])??''); o.push(row);} return o; },
    getValue(){ return this.getValues()[0][0]; },
    setValues(v){ if(v.length!==nr||v.some(x=>x.length!==nc)) throw new Error('Exception: The number of columns in the data does not match the number of columns in the range. The data has '+(v[0]||[]).length+' but the range has '+nc+'.'); for(let i=0;i<nr;i++){ sh.rows[r-1+i]=sh.rows[r-1+i]||[]; for(let j=0;j<nc;j++) sh.rows[r-1+i][c-1+j]=v[i][j]; } return this; },
    setValue(v){ return this.setValues([[v]]); }, setFontWeight(){return this}, setBackground(){return this}, setFontColor(){return this}, setNumberFormat(){return this} }; }
  function Sheet(name){ const sh={name,rows:[], appendRow(r){sh.rows.push(r.slice())}, deleteRow(i){sh.rows.splice(i-1,1)}, getLastRow(){return sh.rows.length}, getRange(r,c,nr,nc){return Range(sh,r,c,nr,nc)}, setFrozenRows(){}, hideColumns(){}, setName(n){sh.name=n;return sh} }; return sh; }
  const SS={ getSheetByName(n){return H.sheets[n]||null}, insertSheet(n){return H.sheets[n]=Sheet(n)}, getUrl(){return 'https://sheet'}, getSheets(){return Object.values(H.sheets)} };
  ['Signed Agreements','Preview Requests'].forEach(n=>H.sheets[n]=Sheet(n));
  const g={
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>H.props[k]??null,setProperty:(k,v)=>{H.props[k]=String(v)},deleteProperty:k=>{delete H.props[k]},getProperties:()=>Object.assign({},H.props)})},
    CacheService:{getScriptCache:()=>({get:k=>H.cache[k]??null,put:(k,v)=>{H.cache[k]=String(v)},remove:k=>{delete H.cache[k]},removeAll(){}})},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){},waitLock(){}})},
    Utilities:{ getUuid:()=>crypto.randomUUID(), sleep(){},
      formatDate:(d,tz,f)=> f==='yyyy-MM-dd'?H.today: f==='yyyyMMdd'?H.today.replace(/-/g,''):String(d),
      computeDigest:(alg,v)=>Array.from(crypto.createHash(alg===2?'md5':'sha256').update(String(v)).digest()).map(b=>b>127?b-256:b),
      DigestAlgorithm:{SHA_256:1,MD5:2}, Charset:{UTF_8:1}, MacAlgorithm:{HMAC_SHA_1:'sha1'},
      computeHmacSignature:(alg,msg,key)=>Array.from(crypto.createHmac(alg,Buffer.from(key.map(b=>b&255))).update(Buffer.from(msg.map(b=>b&255))).digest()).map(b=>b>127?b-256:b),
      base64Decode:s=>Array.from(Buffer.from(s,'base64')), base64Encode:b=>Buffer.from(b).toString('base64'),
      newBlob:(b,t,n)=>{ const o={b,t,n,getDataAsString:()=>Buffer.from(b).toString(),getContentType:()=>t,getBytes:()=>Array.from(Buffer.from(b)),setName(x){o.n=x;return o},copyBlob(){return o},getName:()=>o.n,
        getAs:(m)=>{ H.lastPdfHtml=String(b); const pdf={pdf:true,n:o.n,setName(x){pdf.n=x;return pdf},copyBlob(){return pdf},getName:()=>pdf.n,getBytes:()=>Array.from(Buffer.from(String(b)))}; return pdf; }}; return o; },
      base64EncodeWebSafe:s=>Buffer.from(String(s)).toString('base64url'), base64DecodeWebSafe:s=>Array.from(Buffer.from(s,'base64url')) },
    MailApp:{sendEmail:o=>H.mails.push(o),getRemainingDailyQuota:()=>H.quota??100},
    ContentService:{createTextOutput:t=>({t,setMimeType(){return this},text:t}),MimeType:{JSON:1}},
    DriveApp:(()=>{ const F={getFoldersByName:()=>({hasNext:()=>false}),createFolder:()=>F,createFile:f=>{ H.driveFiles=(H.driveFiles||[]).concat([f.n]); return {getUrl:()=>'https://drive/x'}; },getId:()=>'F'}; return {getFolderById:()=>F,createFolder:()=>F,getFileById:()=>({moveTo(){}})}; })(), SpreadsheetApp:{},
    Session:{getScriptTimeZone:()=>'America/Chicago'},
    UrlFetchApp:{fetch:(u,o)=>{ if(H.fetch){ const r=H.fetch(u,o); if(r) return r; } if(/agreement(-3\.[01])?\.html/.test(u)) return {getResponseCode:()=>200,getContentText:()=>fs.readFileSync(require('path').join(__dirname,'../../apps-script/'+((u.match(/agreement-3\.[01]\.html/)||['agreement.html'])[0])),'utf8')}; throw new Error('no network in tests'); }}, Logger:{log(){}}, console
  };
  const code=fs.readFileSync(require('path').join(__dirname,'../../apps-script/backend.js'),'utf8')+`
  function ss_(){ return __SS; } function applySeeds_(){}
  return {auth_,team_,authUsers_,AUTH_SEED,doPost,doGet,studio_,pay_,billing_,prorate_,finalMonth_,billTick_,billGet_,billAll_,billView_,billLaunch_,billCancel_,billRefund_,billWebhook_,billCreateFromAgreement_,billCounts_,billByKey_,rest_,restaurant_,restQuote_,outStyle_,outSampleUrl_,outDraft_,setFake:f=>{SQ_FAKE=f}, botAuthed_, BOTS, BILL_BOOKS, billPlanText_, payConsent_, agreementSchedule_, agreementPdf_, billCommit_, billPlans_, subKey_, catNew_, catOld_, billRate_, billVerify_, billSubSync_, setV3Live:v=>{PRICING_V3_LIVE=v}, setV31Live:v=>{PRICING_V31_LIVE=v}, billActiveBook_};`;
  const B=new Function(...Object.keys(g),'__SS',code)(...Object.values(g),SS);
  // fake Square
  const S=H.sq; let n=0; const id=p=>p+(++n).toString().padStart(6,'0');
  B.setFake((method,path,body,env)=>{
    S.calls++;
    if(body&&body.idempotency_key&&S.idem[path+body.idempotency_key]){ return JSON.parse(JSON.stringify(S.idem[path+body.idempotency_key])); }
    let res;
    if(path==='/v2/locations') res={ok:true,locations:[{id:'LOC1',status:'ACTIVE'}]};
    else if(path==='/v2/customers'&&method==='post') res={ok:true,customer:{id:id('CUST')}};
    else if(path==='/v2/cards'&&method==='post'){ if(/declined/.test(body.source_id)) res={ok:false,status:400,errors:[{code:'CARD_DECLINED',detail:'Card declined.'}]}; else { const c={id:id('ccof:'),card_brand:'VISA',last_4:'1111',exp_month:12,exp_year:2030}; S.cards[c.id]=c; res={ok:true,card:c}; } }
    else if(/\/v2\/cards\/.*\/disable/.test(path)) res={ok:true};
    else if(path==='/v2/payments'&&method==='post'){
      const declined=S.declineCards.has(body.source_id)||/declined/.test(body.source_id);
      const p={id:id('PAY'),status:declined?'FAILED':'COMPLETED',amount_money:body.amount_money,source:body.source_id,reference_id:body.reference_id,receipt_url:'https://squareup.com/receipt/x'};
      if(!declined) S.payments[p.id]=p;
      res=declined?{ok:false,status:400,payment:p,errors:[{code:'CARD_DECLINED',detail:'Card declined.'}]}:{ok:true,payment:p};
      if(body.idempotency_key) S.idem[path+body.idempotency_key]=res;
      if(S.loseNextResponse){ S.loseNextResponse=false; return {ok:false,status:0,network:true,errors:[{code:'NETWORK'}]}; }
      return JSON.parse(JSON.stringify(res));
    }
    else if(path.startsWith('/v2/payments/')){ const p=S.payments[path.split('/')[3]]; res=p?{ok:true,payment:p}:{ok:false,status:404,errors:[{code:'NOT_FOUND'}]}; }
    else if(path.startsWith('/v2/refunds')&&method==='get') res={ok:true,refunds:S.refunds};
    else if(path==='/v2/refunds') { const r={id:id('RF'),payment_id:body.payment_id,status:'COMPLETED',amount_money:body.amount_money}; S.refunds.push(r); if(S.payments[body.payment_id]) S.payments[body.payment_id].refunded_money=body.amount_money; res={ok:true,refund:r}; if(body.idempotency_key) S.idem[path+body.idempotency_key]=res; if(S.loseNextResponse){ S.loseNextResponse=false; return {ok:false,status:0,network:true,errors:[{code:'NETWORK'}]}; } }
    else if(path==='/v2/disputes') res={ok:true,disputes:S.disputes};
    else if(path.startsWith('/v2/catalog/object/')){ const v=decodeURIComponent(path.split('/')[4]); res={ok:true,object:{id:v,subscription_plan_variation_data:{monthly_billing_anchor_date:1,phases:S.phases[v]?S.phases[v].map((x,i)=>i?x:Object.assign({},x,{pricing:{type:'STATIC',price_money:{amount:S.prices[v]}}})):[{cadence:'MONTHLY',pricing:{type:'STATIC',price_money:{amount:S.prices[v]}}}]}}}; }
    else if(/^\/v2\/cards\/[^/]+$/.test(path)&&method==='get'){ const c=S.cards[decodeURIComponent(path.split('/')[3])]; res=c?{ok:true,card:Object.assign({enabled:true},c)}:{ok:false,status:404,errors:[{code:'NOT_FOUND'}]}; }
    else if(path==='/v2/catalog/object') res={ok:true,catalog_object:{id:id('PLAN')}};
    else if(path==='/v2/catalog/batch-upsert') res={ok:true,id_mappings:body.batches[0].objects.map(o=>{ const v=id('VAR'); S.prices[v]=o.subscription_plan_variation_data.phases[0].pricing.price_money.amount; S.phases[v]=o.subscription_plan_variation_data.phases; return {client_object_id:o.id,object_id:v}; })};
    else if(path==='/v2/subscriptions'&&method==='post'){ const sub={id:id('SUB'),start_date:body.start_date,status:body.start_date>H.today?'PENDING':'ACTIVE',card_id:body.card_id,customer_id:body.customer_id,version:1,plan:body.plan_variation_id,plan_variation_id:body.plan_variation_id}; S.subs[sub.id]=sub; res={ok:true,subscription:sub}; }
    else if(/^\/v2\/subscriptions\/[^/]+$/.test(path)){ const sub=S.subs[decodeURIComponent(path.split('/')[3])]; if(method==='put'&&sub){ if(body.subscription.card_id) sub.card_id=body.subscription.card_id; sub.version++; } res=sub?{ok:true,subscription:sub}:{ok:false,status:404,errors:[{code:'NOT_FOUND'}]}; }
    else if(/\/v2\/subscriptions\/[^/]+\/cancel$/.test(path)){ const sub=S.subs[decodeURIComponent(path.split('/')[3])]; const t=new Date(H.today+'T12:00:00Z'); const nx=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,1)).toISOString().slice(0,10); sub.canceled_date=sub.start_date>H.today?sub.start_date:nx; res={ok:true,subscription:sub}; }
    else if(/\/v2\/subscriptions\/[^/]+\/(pause|resume)$/.test(path)) res={ok:true};
    else if(path==='/v2/invoices/search'){ S.genInvoices(); res={ok:true,invoices:Object.values(S.invoices).filter(v=>v.customer_id===body.query.filter.customer_ids[0])}; }
    else if(path.startsWith('/v2/orders/')){ const v=Object.values(S.invoices).find(x=>x.order_id===path.split('/')[3]); res={ok:true,order:{tenders:[{payment_id:v&&v.payment_id}]}}; }
    else res={ok:false,status:404,errors:[{code:'UNHANDLED',detail:method+' '+path}]};
    if(body&&body.idempotency_key) S.idem[path+body.idempotency_key]=res;
    return JSON.parse(JSON.stringify(res));
  });
  S.subs={}; S.invoices={};
  S.genInvoices=()=>{ Object.values(S.subs).forEach(sub=>{ let d=sub.start_date; while(d<=H.today&&(!sub.canceled_date||d<sub.canceled_date)){ const k=sub.id+d; if(!S.invoices[k]){ const bad=S.declineCards.has(sub.card_id); const pid=bad?'':id('PAYINV'); const ph=S.phases[sub.plan]||[]; const si=Object.keys(S.invoices).filter(x=>x.startsWith(sub.id)).length; const amt=(ph[0]&&ph[0].periods&&si>=ph[0].periods&&ph[1])?ph[1].pricing.price_money.amount:(S.prices[sub.plan]||0); S.invoices[k]={id:'inv:'+k,subscription_id:sub.id,customer_id:sub.customer_id,order_id:'ORD'+k,payment_id:pid,status:bad?'UNPAID':'PAID',public_url:'https://squareup.com/pay-invoice/'+k,payment_requests:[{due_date:d,computed_amount_money:{amount:amt},total_completed_amount_money:{amount:bad?0:amt}}]}; if(pid) S.payments[pid]={id:pid,status:'COMPLETED',amount_money:{amount:amt}}; } const t=new Date(d+'T12:00:00Z'); d=new Date(Date.UTC(t.getUTCFullYear(),t.getUTCMonth()+1,1)).toISOString().slice(0,10); } if(sub.status==='PENDING'&&sub.start_date<=H.today) sub.status='ACTIVE'; }); };
  S.prices={}; S.phases={};
  H.props.SQUARE_TOKEN_SANDBOX='x'; H.props.SQUARE_APP_SANDBOX='sandbox-sq0idp-test';
  return {B,H};
}
module.exports={load};
