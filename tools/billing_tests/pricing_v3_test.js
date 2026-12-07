// Agreement 3.0 pricing: run with  node tools/billing_tests/pricing_v3_test.js
const {load}=require('./harness');
const R=[]; const ok=(name,pass,info='')=>R.push({name,pass:!!pass,info:String(info)});
const usd=c=>'$'+(c/100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
function sign(B,H,plan,biz,ver,planText){
  H.cache={};
  const f={'Plan Key':plan,'Plan':planText||plan,'Business':biz,'Owner':'Pat Owner','Phone':'(563) 555-0100','Email':'pat@example.com','Signed':'Dec 7, 2026'};
  if(ver) f['Agreement Version']=ver;
  const r=B.doPost({postData:{contents:JSON.stringify({kind:'agreement',fields:f})}});
  const j=JSON.parse(r.text); const acct=B.billAll_().filter(a=>a.business===biz)[0];
  return {resp:j, acct, key:acct&&acct.payKey.split('#')[1]};
}
function payCard(B,H,key){ H.cache={}; return B.pay_({action:'pay_card',key,consent:true,source:'cnon:card-nonce-ok'}); }
const V3={starter:[13900,6900,69900],custom:[22900,9900,139900],premium:[32900,14900,209900]};

/* 1. Price book, savings and agreement JSON agree */
{ const {B}=load(); const T=B.BILL_BOOKS.v3.tiers; const J=require('../agreement_v3.json');
  Object.entries(V3).forEach(([k,[z,c,o]])=>{
    ok(k+': server price book $0 down '+usd(z)+', upfront '+usd(o)+' + '+usd(c)+'/mo',T[k].zero===z&&T[k].care===c&&T[k].once===o);
    ok(k+': agreement/website prices match the server',J.tiers[k].zero*100===z&&J.tiers[k].care*100===c&&J.tiers[k].once*100===o);
    const save=(z*24-(o+c*24))/100; ok(k+': 24-month savings $'+save,J.tiers[k].save===save);
  });
  ok('Commitments: $0 down 12, upfront 6 (v3); 2.1 upfront stays month-to-month',B.BILL_BOOKS.v3.commit.zero===12&&B.BILL_BOOKS.v3.commit.once===6&&B.BILL_BOOKS.v2.commit.once===0);
  ok('2.1 prices unchanged',B.BILL_BOOKS.v2.tiers.starter.zero===10900&&B.BILL_BOOKS.v2.tiers.premium.once===249900);
}

/* 2. Before approval: a 3.0 signature makes a SANDBOX preview account; 2.1 signatures unchanged */
{ const {B,H}=load(); H.today='2026-12-07'; H.props.SQUARE_ENV='production'; H.props.SQUARE_TOKEN_PRODUCTION='live';
  const s=sign(B,H,'custom-zero','Preview Co','3.0','Custom ($0 Down + $1/mo) FAKE');
  ok('3.0 before approval: account is sandbox test even when Square is live',s.acct.env==='sandbox'&&s.acct.book==='v3'&&s.acct.flags.pricingPreview);
  ok('3.0 before approval: client gets no payment link',s.resp.ok&&s.resp.pay==='');
  ok('3.0 before approval: the signed PDF email goes only to Riverbend, never to the client',H.mails.filter(m=>/Your signed Riverbend/.test(m.subject)).every(m=>m.to!=='pat@example.com')&&H.mails.some(m=>/NEW-PRICING PREVIEW/.test(m.subject)));
  ok('Plan text comes from the server, not the page',/Custom \(\$0 Down \+ \$229\/mo/.test(H.sheets['Signed Agreements'].rows.slice(-1)[0][1])&&!/FAKE/.test(JSON.stringify(H.sheets['Signed Agreements'].rows.slice(-1)[0])),H.sheets['Signed Agreements'].rows.slice(-1)[0][1]);
  ok('3.0 account monthly '+usd(22900),s.acct.monthly===22900&&s.acct.setup===0);
  const l=sign(B,H,'custom-zero','Legacy Co','2.1');
  ok('2.1 signature still creates a 2.1 account at the old price on the live mode',l.acct.book==='v2'&&l.acct.monthly===17900&&l.acct.env==='production');
  const n=sign(B,H,'starter-once','No Version Co');
  ok('No version (old cached page) = 2.1 terms',n.acct.book==='v2'&&n.acct.setup===49900&&n.acct.monthly===5000);
  const pdf=H.lastPdfHtml||''; ok('2.1 PDF still uses the 2.1 template',/Version 2\.1/.test(pdf)&&!/Version 3\.0/.test(pdf));
}

/* 3. After approval: six combinations, checkout, launch, commitments */
{ const {B,H}=load(); B.setV3Live(true); H.today='2026-12-07';
  Object.entries(V3).forEach(([t,[z,c,o]])=>['zero','once'].forEach(pay=>{
    const k=t+'-'+pay, s=sign(B,H,k,'V3 '+k,'3.0');
    ok(k+': account at '+(pay==='zero'?usd(z)+'/mo, $0 setup':usd(o)+' + '+usd(c)+'/mo'),s.acct.book==='v3'&&s.acct.monthly===(pay==='zero'?z:c)&&s.acct.setup===(pay==='once'?o:0)&&!s.acct.flags.pricingPreview);
    const pdf=H.lastPdfHtml||'';
    ok(k+': signed PDF is Version 3.0 with the right schedule',/Version 3\.0/.test(pdf)&&!/Version 2\.1/.test(pdf)&&pdf.includes(pay==='zero'?'12 full monthly payments of '+usd(z):'6 full monthly payments of '+usd(c))&&(pay==='zero'||pdf.includes(usd(o)+' development fee')));
    H.cache={}; const info=B.pay_({action:'pay_info',key:s.key}).info;
    ok(k+': payment page: authorization 3.0 states the minimum',info.consentVersion==='Recurring Payment Authorization, Version 3.0'&&info.consent.includes((pay==='zero'?12:6)+' full monthly payments (my minimum commitment)')&&(pay==='zero'||info.consent.includes(usd(o)+' development fee today')),info.consent.slice(0,80));
    const before=Object.keys(H.sq.payments).length; payCard(B,H,s.key); const made=Object.values(H.sq.payments).slice(before);
    ok(k+': checkout charges '+(pay==='once'?usd(o):'$0'),pay==='once'?made.length===1&&made[0].amount_money.amount===o:made.length===0);
  }));
}

/* 4. Launch proration, February and leap year, and the minimum commitment count */
{ const {B}=load();
  const cases=[[22900,'2026-11-16',11450],[6900,'2027-02-15',3450],[6900,'2028-02-15',3569],[32900,'2026-12-31',1061],[14900,'2027-03-01',14900]];
  cases.forEach(([m,d,exp])=>{ const p=B.prorate_(m,d); ok('Prorate '+usd(m)+' launching '+d+' = '+usd(exp),p.amount===exp,usd(p.amount)); });
}
{ const {B,H}=load(); B.setV3Live(true); H.today='2027-03-10';
  const s=sign(B,H,'starter-once','Commit Six','3.0'); payCard(B,H,s.key);
  const L=B.billLaunch_(s.acct.id,'2027-03-10',true);
  ok('Upfront launch Mar 10: prorated '+usd(Math.round(6900*22/31))+' charged',L.ok&&L.charged&&L.charged.amount===Math.round(6900*22/31),JSON.stringify(L).slice(0,120));
  let a=B.billGet_(s.acct.id), v=B.billView_(a);
  ok('Dashboard: 0 of 6 full payments, 6 remaining, next Apr 1 $69',v.commitment===6&&v.remaining===6&&v.nextDate==='2027-04-01'&&v.nextAmount===6900,v.nextText);
  ok('Billing sheet shows "0 of 6"',H.sheets['Billing'].rows.some(r=>r[0]===s.acct.id&&r[12]==='0 of 6'));
  // early cancellation during the 6: owner review, remaining balance, nothing charged
  const pc=B.billCancel_(s.acct.id,'2027-03-12',false);
  ok('Cancel during the 6-month minimum: owner review with 6 payments ('+usd(6*6900)+') remaining, nothing charged',pc.preview&&pc.preview.mode==='review'&&pc.preview.remaining===6&&pc.preview.remainingAmount===41400,pc.preview&&pc.preview.text);
}
{ const {B,H}=load(); B.setV3Live(true); H.today='2027-03-10';
  const s=sign(B,H,'premium-zero','Commit Twelve','3.0'); payCard(B,H,s.key); B.billLaunch_(s.acct.id,'2027-03-10',true);
  const v=B.billView_(B.billGet_(s.acct.id));
  ok('$0 down Premium: 12 remaining, next Apr 1 $329, ownership after 12',v.commitment===12&&v.remaining===12&&v.nextAmount===32900&&/12/.test(v.ownership),v.ownership);
  const pc=B.billCancel_(s.acct.id,'2027-03-12',false);
  ok('Cancel during the 12-month minimum: '+usd(12*32900)+' remaining under review',pc.preview.mode==='review'&&pc.preview.remainingAmount===12*32900);
}
{ const {B,H}=load(); H.today='2026-12-07';
  const s=sign(B,H,'starter-once','Old Upfront','2.1'); payCard(B,H,s.key); B.billLaunch_(s.acct.id,'2026-12-07',true);
  const pc=B.billCancel_(s.acct.id,'2026-12-08',false);
  ok('Existing 2.1 upfront client: still month-to-month, 30-day notice (no new minimum)',pc.preview.mode==='notice'&&B.billView_(B.billGet_(s.acct.id)).commitment===0);
}

/* 5. Square subscription plans: separate variations for 3.0, 2.1 ones untouched */
{ const {B,H}=load(); B.setV3Live(true); H.today='2027-03-01';
  const s=sign(B,H,'custom-once','Sub Co','3.0'); payCard(B,H,s.key); const L=B.billLaunch_(s.acct.id,'2027-03-01',true);
  const a=B.billGet_(s.acct.id), plans=JSON.parse(H.props.SQUARE_PLANS_SANDBOX||'{}');
  ok('3.0 subscription uses the v3:custom-once variation at $99',a.sq.subId&&plans['v3:custom-once']&&H.sq.prices[plans['v3:custom-once']]===9900,JSON.stringify(plans).slice(0,200));
  ok('2.1 variations still at the old prices',H.sq.prices[plans['custom-once']]===7500&&H.sq.prices[plans['starter-zero']]===10900);
  ok('Launch on the 1st counts as payment 1 of 6',B.billView_(a).fullPaid===1&&B.billView_(a).remaining===5,JSON.stringify(B.billView_(a).charges));
}

/* 6. In-person Square items follow the approved pricing only */
{ const {B}=load();
  ok('Before approval the Square item library stays at 2.1',B.catNew_()[0][1]===10900);
  B.setV3Live(true); const n=B.catNew_();
  ok('After approval: 9 new items, $0 down / development fee / monthly',n.length===9&&n[0][1]===13900&&n[1][1]===69900&&n[2][1]===6900&&/Development Fee/.test(n[1][0]));
  ok('After approval the 2.1 plan items are hidden (not deleted)',B.catOld_().test('Starter Website ($0 Down) - Monthly')&&!B.catOld_().test('Starter Website - $0 Down Monthly'));
}

/* 7. Custom technology inquiry: email + sheet, never an agreement or a charge */
{ const {B,H}=load();
  const before=B.billAll_().length, pays=Object.keys(H.sq.payments).length;
  const r=JSON.parse(B.doPost({postData:{contents:JSON.stringify({kind:'custom',fields:{'Business Name':'D&D Towing','Contact Name':'Dana','Phone':'(563) 555-0101','What They Need':'Mobile app, Owner portal or dashboard','Preferred Payment Option':'$0 down','Project Details':'Dispatch app for drivers'}})}}).text);
  ok('Inquiry accepted',r.ok);
  ok('Inquiry emails the owners with the project details',H.mails.some(m=>/Custom tech inquiry: D&(amp;)?D Towing/.test(m.subject)&&/Dispatch app/.test(m.body)));
  ok('Inquiry is saved to the Custom Tech Inquiries sheet',H.sheets['Custom Tech Inquiries']&&H.sheets['Custom Tech Inquiries'].rows.length===2);
  ok('No agreement, billing account or charge is created',B.billAll_().length===before&&Object.keys(H.sq.payments).length===pays&&H.sheets['Signed Agreements'].rows.length===0);
  const bad=JSON.parse(B.doPost({postData:{contents:JSON.stringify({kind:'custom',fields:{'Business Name':'X','Contact Name':'Y'}})}}).text);
  ok('Inquiry without a phone or email is refused',bad.ok===false&&bad.error==='missing');
}

/* 8. Agreement 3.0 template wording */
{ const fs=require('fs'), t=fs.readFileSync(__dirname+'/../../apps-script/agreement-3.0.html','utf8'), old=fs.readFileSync(__dirname+'/../../apps-script/agreement.html','utf8');
  ok('3.0 template has no old prices, update limits or $35 fee',!/\$109|\$179|\$349|\$499|\$999|\$2,499|\$35|per month, completed|roll over/.test(t));
  ok('3.0 template: 6-month upfront minimum and unlimited routine updates',/6-month minimum commitment is 6 full monthly payments/.test(t)&&/unlimited routine updates: there is no monthly limit/.test(t));
  ok('Version 2.1 template is unchanged (existing agreements)',/Version 2\.1/.test(old)&&/\$109\/month/.test(old));
}

const f=R.filter(r=>!r.pass);
R.forEach(r=>console.log((r.pass?'PASS ':'FAIL ')+r.name+(r.pass?'':'  ['+r.info+']')));
console.log(`\n${R.length-f.length}/${R.length} passed`);
process.exit(f.length?1:0);
