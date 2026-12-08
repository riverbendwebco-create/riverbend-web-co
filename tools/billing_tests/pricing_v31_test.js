// Agreement 3.1 pricing (BILL_BOOKS.v4): run with  node tools/billing_tests/pricing_v31_test.js
const {load}=require('./harness');
const R=[]; const ok=(name,pass,info='')=>R.push({name,pass:!!pass,info:String(info)});
const usd=c=>'$'+(c/100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
function sign(B,H,plan,biz,ver){
  H.cache={};
  const f={'Plan Key':plan,'Plan':'FAKE plan text','Business':biz,'Owner':'Pat Owner','Phone':'(563) 555-0100','Email':'pat@example.com','Signed':'Dec 8, 2026','Agreement Version':ver};
  const j=JSON.parse(B.doPost({postData:{contents:JSON.stringify({kind:'agreement',fields:f})}}).text);
  const acct=B.billAll_().filter(a=>a.business===biz)[0];
  return {resp:j, acct, key:acct&&acct.payKey.split('#')[1]};
}
function payCard(B,H,key){ H.cache={}; return B.pay_({action:'pay_card',key,consent:true,source:'cnon:card-nonce-ok'}); }
const V4={starter:[24900,14900,99900],custom:[39900,24900,149900],premium:[49900,29900,199900]};

/* 1. Price book, savings and agreement JSON agree; 3.0 and 2.1 untouched */
{ const {B}=load(); const T=B.BILL_BOOKS.v4.tiers, J=require('../agreement_v31.json');
  Object.entries(V4).forEach(([k,[z,c,o]])=>{
    ok(k+': server 3.1 price $0 down '+usd(z)+', upfront '+usd(o)+' + '+usd(c)+'/mo, no care rate',T[k].zero===z&&T[k].care===c&&T[k].once===o&&!T[k].after);
    ok(k+': agreement/website prices match the server',J.tiers[k].zero*100===z&&J.tiers[k].care*100===c&&J.tiers[k].once*100===o&&!J.tiers[k].after);
    ok(k+': savings '+usd((z-c)*12)+' a year, and upfront also cheaper in year one',J.tiers[k].save*100===(z-c)*12&&z*12>o+c*12);
  });
  ok('3.1 commitments: $0 down 12, upfront 6',B.BILL_BOOKS.v4.commit.zero===12&&B.BILL_BOOKS.v4.commit.once===6);
  ok('3.0 and 2.1 prices unchanged',B.BILL_BOOKS.v3.tiers.starter.zero===14900&&B.BILL_BOOKS.v3.tiers.starter.after===10900&&B.BILL_BOOKS.v2.tiers.starter.zero===10900);
}
/* 2. Before approval: 3.1 signatures are sandbox previews; 3.0 stays the live book */
{ const {B,H}=load(); B.setV31Live(false); H.today='2026-12-08'; H.props.SQUARE_ENV='production'; H.props.SQUARE_TOKEN_PRODUCTION='live';
  ok('Before approval the active book is 3.0',B.billActiveBook_()==='v3');
  const s=sign(B,H,'starter-zero','Preview31 Co','3.1');
  ok('3.1 before approval: sandbox preview account, no pay link',s.acct.book==='v4'&&s.acct.env==='sandbox'&&s.acct.flags.pricingPreview&&s.resp.pay==='');
  ok('3.1 before approval: signed PDF email only to Riverbend',H.mails.filter(m=>/Your signed Riverbend/.test(m.subject)).every(m=>m.to!=='pat@example.com'));
  const t=sign(B,H,'starter-zero','Still30 Co','3.0');
  ok('3.0 signature still a normal live account at $149',t.acct.book==='v3'&&t.acct.env==='production'&&t.acct.monthly===14900&&!t.acct.flags.pricingPreview);
}
/* 3. After approval: six combinations */
{ const {B,H}=load(); B.setV31Live(true); H.today='2026-12-08';
  ok('After approval the active book is 3.1',B.billActiveBook_()==='v4');
  Object.entries(V4).forEach(([t,[z,c,o]])=>['zero','once'].forEach(pay=>{
    const k=t+'-'+pay, s=sign(B,H,k,'V31 '+k,'3.1');
    ok(k+': account at '+(pay==='zero'?usd(z)+'/mo':usd(o)+' + '+usd(c)+'/mo')+', no care rate',s.acct.book==='v4'&&s.acct.monthly===(pay==='zero'?z:c)&&s.acct.setup===(pay==='once'?o:0)&&!s.acct.after&&!s.acct.flags.pricingPreview);
    const row=H.sheets['Signed Agreements'].rows.slice(-1)[0].join(' ');
    ok(k+': plan text written by the server (no care rate)',!/FAKE/.test(row)&&!/care rate/.test(row)&&row.includes(usd(pay==='zero'?z:o).replace('.00','')),row.slice(0,160));
    const pdf=H.lastPdfHtml||'';
    ok(k+': signed PDF is Version 3.1',/Version 3\.1/.test(pdf)&&!/Version 3\.0/.test(pdf)&&!/care rate/.test(pdf));
    H.cache={}; const info=B.pay_({action:'pay_info',key:s.key}).info;
    ok(k+': payment authorization 3.1, minimum stated, no care rate',info.consentVersion==='Recurring Payment Authorization, Version 3.1'&&info.consent.includes((pay==='zero'?12:6)+' full monthly payments (my minimum commitment)')&&!/care rate/.test(info.consent),info.consent.slice(0,200));
    const before=Object.keys(H.sq.payments).length; payCard(B,H,s.key); const made=Object.values(H.sq.payments).slice(before);
    ok(k+': checkout charges '+(pay==='once'?usd(o):'$0'),pay==='once'?made.length===1&&made[0].amount_money.amount===o:made.length===0);
  }));
}
/* 4. Subscription: one phase at the same rate forever; v3 variations untouched */
{ const {B,H}=load(); B.setV31Live(true); H.today='2027-03-01';
  const s=sign(B,H,'starter-zero','Sub31 Co','3.1'); payCard(B,H,s.key); const L=B.billLaunch_(s.acct.id,'2027-03-01',true);
  const a=B.billGet_(s.acct.id), plans=JSON.parse(H.props.SQUARE_PLANS_SANDBOX||'{}'), ph=H.sq.phases[plans['v4:starter-zero']];
  ok('3.1 subscription uses v4:starter-zero at $249, one phase (no care-rate step)',L.ok&&a.sq.subId&&ph&&ph.length===1&&ph[0].pricing.price_money.amount===24900,JSON.stringify(ph));
  ok('3.0 variation still steps to the care rate',(H.sq.phases[plans['v3:starter-zero']]||[]).length===2);
  ok('Rate never drops: period 13 still $249',B.billRate_(a,'2028-03')===24900&&B.billRate_(a,'2029-01')===24900);
  H.today='2028-03-02'; H.cache={}; B.billTick_('',null);
  ok('No "rate is going down" email for 3.1 clients',!H.mails.some(m=>/minimum is complete/.test(m.subject)));
  const vf=B.billVerify_().accounts.filter(x=>x.id===s.acct.id)[0]; ok('Daily Square check passes',vf&&vf.ok,vf&&vf.problems.join('; '));
}
/* 5. In-person Square items */
{ const {B}=load(); B.setV31Live(true); const n=B.catNew_();
  ok('After approval: 9 items with the price in the name, no care-rate item',n.length===9&&n[0][0]==='Starter Website - $0 Down Monthly $249'&&n[0][1]===24900&&n[1][1]===99900&&n[2][1]===14900&&!n.some(x=>/Care Rate/.test(x[0])),JSON.stringify(n.map(x=>x[0])));
  ok('3.0 items (no price in name) and 2.1 items are hidden, 3.1 items are not',B.catOld_().test('Starter Website - $0 Down Monthly')&&B.catOld_().test('Custom Website - $0 Down Care Rate Monthly')&&B.catOld_().test('Starter Website ($0 Down) - Monthly')&&!B.catOld_().test('Starter Website - $0 Down Monthly $249'));
}
const f=R.filter(r=>!r.pass); R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.pass?'':'  ['+r.info+']')));
console.log((R.length-f.length)+'/'+R.length+' passed'); process.exit(f.length?1:0);
