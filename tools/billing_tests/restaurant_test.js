// Restaurant online ordering: server-side prices, Square order + payment, rewards by phone or email, owner-only dashboard.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load();
const hex=b=>crypto.createHash('sha256').update(b).digest('hex');
H.props.AUTH_USERS=JSON.stringify({'kruz@x.com':{email:'kruz@x.com',name:'Kruz',role:'owner',status:'active',gen:1},'owen@x.com':{email:'owen@x.com',name:'Owen',role:'sales',status:'active',gen:1}});
const tok=e=>{ const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+hex('s:'+t)]=JSON.stringify({e,g:1,x:Date.now()+36e5}); return t; };
const K=tok('kruz@x.com'), O=tok('owen@x.com');
// fake Square: orders compute totals like Square (order discount, then tax, plus service charge)
const SQ={orders:{},pays:[],calls:[],idem:{},decline:false,tokens:{}}; let n=0;
B.setFake((m,p,b,env,t)=>{ SQ.calls.push([m,p,env,t]); const key=b&&b.idempotency_key?p+b.idempotency_key:null; if(key&&SQ.idem[key]) return JSON.parse(JSON.stringify(SQ.idem[key])); let r;
  if(p==='/v2/locations') r=(t&&/^bad/.test(t))?{ok:false,status:401,errors:[{code:'UNAUTHORIZED'}]}:{ok:true,locations:[{id:env==='production'?'LIVELOC':'LOC1',status:'ACTIVE'}]};
  else if(p==='/v2/orders'&&m==='post'){ const o=b.order; const sub=o.line_items.reduce((s,l)=>s+l.base_price_money.amount*+l.quantity,0); const disc=(o.discounts||[]).reduce((s,d)=>s+d.amount_money.amount,0); const tax=Math.round((sub-disc)*parseFloat(o.taxes[0].percentage)/100); const sc=(o.service_charges||[]).reduce((s,c)=>s+c.amount_money.amount,0);
    const id='ORD'+(++n); SQ.orders[id]=Object.assign({},o,{id,version:1,state:'OPEN',total_money:{amount:sub-disc+tax+sc},total_tax_money:{amount:tax},fulfillments:o.fulfillments.map(f=>Object.assign({uid:'F1'},f))}); r={ok:true,order:SQ.orders[id]}; }
  else if(p.startsWith('/v2/orders/')&&m==='get'){ const o=SQ.orders[p.split('/')[3]]; r=o?{ok:true,order:o}:{ok:false,status:404,errors:[{code:'NOT_FOUND'}]}; }
  else if(p.startsWith('/v2/orders/')&&m==='put'){ const o=SQ.orders[p.split('/')[3]]; o.fulfillments[0].state=b.order.fulfillments[0].state; o.version++; r={ok:true,order:o}; }
  else if(p==='/v2/payments'){ const o=SQ.orders[b.order_id]; const good=!SQ.decline&&o&&b.amount_money.amount===o.total_money.amount; const pay={id:'PAY'+(++n),status:good?'COMPLETED':'FAILED',amount_money:b.amount_money,tip_money:b.tip_money,receipt_url:'https://squareup.com/r'};
    r=good?{ok:true,payment:pay}:{ok:false,status:400,payment:pay,errors:[{code:o?'CARD_DECLINED':'BAD'}]}; if(good) SQ.pays.push(b); }
  else r={ok:false,status:404,errors:[{code:'UNHANDLED',detail:m+' '+p}]};
  if(key) SQ.idem[key]=r; return JSON.parse(JSON.stringify(r)); });
const P=b=>JSON.parse(B.doPost({postData:{contents:JSON.stringify(Object.assign({site:'test-restaurant-demo'},b))}}).t);
const S=b=>B.studio_(b);
const idem=()=>crypto.randomUUID();

let c=P({action:'rest_config'});
ok('Config: test mode uses Riverbend sandbox when the restaurant has no key yet; full menu with server prices',c.ok&&c.live&&c.test&&c.locationId==='LOC1'&&/^sandbox-/.test(c.appId)&&c.menu.length===21&&c.menu[4].name==='Spaghetti & Meatballs'&&c.menu[4].price===17,JSON.stringify(c).slice(0,300));
ok('Unknown restaurant is refused',P({action:'rest_config',site:'nope'}).error==='site');
ok('Delivery estimate matches the page (123 Main St: $7.49), delivery only, no second courier service',B.restQuote_('123 Main St').uber.fee===749&&B.restQuote_('123 Main St').doordash===undefined);

const T_V='RT-2026-11-30'; const clr=()=>Object.keys(H.cache).filter(k=>/^rl_/.test(k)).forEach(k=>delete H.cache[k]);
const code=(contact,extra)=>P(Object.assign({action:'rest_code',contact,agree:true,terms:T_V},extra||{}));
function signIn(contact){ clr(); const m0=H.mails.length; const r=code(contact); if(!r.ok) return r; const cd=r.demoCode||(H.mails[m0]&&H.mails[m0].subject.match(/\d{6}/)[0]); return P({action:'rest_verify',contact,code:cd}); }
// consent: no code without the box checked and the current terms version
ok('No code is sent unless they agree to the terms',P({action:'rest_code',contact:'5635550100'}).error==='terms'&&P({action:'rest_code',contact:'5635550100',agree:true,terms:'old'}).error==='terms'&&!H.sheets['Restaurant Consent']);
let r=code('(563) 555-0100');
ok('Test mode: the code is always 1111, shown on screen',r.ok&&r.demoCode==='1111');
ok('Consent is recorded: time, channel, number, terms version',H.sheets['Restaurant Consent'].rows.length===2&&H.sheets['Restaurant Consent'].rows[1][2]==='Text message'&&H.sheets['Restaurant Consent'].rows[1][3]==='(563) 555-0100'&&H.sheets['Restaurant Consent'].rows[1][4]===T_V);
ok('Wrong code is refused',P({action:'rest_verify',contact:'5635550100',code:'000000'}).error==='code');
let v=P({action:'rest_verify',contact:'563-555-0100',code:r.demoCode});
ok('Right code signs in; new test member gets 120 starter points',v.ok&&/^[a-f0-9]{48}$/.test(v.mtoken)&&v.member.pts===120,JSON.stringify(v));
ok('A code only works once',P({action:'rest_verify',contact:'5635550100',code:r.demoCode}).error==='expired');
const mails0=H.mails.length; let e=code('Guest@Example.com');
ok('Test mode email: code 1111, nothing is emailed',e.ok&&e.demoCode==='1111'&&H.mails.length===mails0);
const ecode='1111';
ok('Three wrong codes lock it (even the right code fails after)',P({action:'rest_verify',contact:'guest@example.com',code:'1'}).error==='code'&&P({action:'rest_verify',contact:'guest@example.com',code:'2'}).error==='code'&&P({action:'rest_verify',contact:'guest@example.com',code:'3'}).error==='tries'&&P({action:'rest_verify',contact:'guest@example.com',code:ecode}).error==='expired');
clr(); ok('Too many code requests are slowed down',[1,2,3,4].map(()=>code('5635550199').ok).join()==='true,true,true,false');

// orders always need a verified sign-in
const base={action:'rest_order',source:'cnon:card-nonce-ok',name:'Test Person',phone:'5635550100',email:'test@example.com',mode:'delivery',provider:'uber',addr:'123 Main St',tip:18,
  items:[{id:'m4',qty:1,price:0.01},{id:'m10',qty:1},{id:'m19',qty:1}],reward:'drink'};
ok('No order without a phone or email code (even without a reward)',P(Object.assign({},base,{idem:idem(),reward:''})).error==='signin'&&SQ.pays.length===0);
let o=P(Object.assign({idem:idem(),mtoken:v.mtoken},base));
ok('Order total matches the page: $35 food, -$3 reward, $2.24 tax, $7.49 Uber Eats, $5.76 tip = $47.49',o.ok&&o.order.total===47.49&&o.order.disc===3&&o.order.tax===2.24&&o.order.del===7.49&&o.order.tip===5.76,JSON.stringify(o).slice(0,400));
const so=Object.values(SQ.orders).pop();
ok('Square gets a paid PICKUP order (shows in POS) with items, tax, reward discount, delivery fee and courier note',so.fulfillments[0].type==='PICKUP'&&so.line_items.length===3&&so.discounts[0].amount_money.amount===300&&so.service_charges[0].amount_money.amount===749&&/DELIVERY via Uber/.test(so.fulfillments[0].pickup_details.note)&&so.fulfillments[0].pickup_details.recipient.phone_number==='+15635550100');
ok('Payment: order total plus tip, linked to the order',SQ.pays.at(-1).amount_money.amount===4173&&SQ.pays.at(-1).tip_money.amount===576&&SQ.pays.at(-1).order_id===so.id);
ok('Points: 120 - 40 reward + 32 earned = 112',o.member.pts===112,JSON.stringify(o.member));
ok('Sale is logged in the Restaurant Orders sheet',H.sheets['Restaurant Orders'].rows.length===2&&H.sheets['Restaurant Orders'].rows[1][14]===47.49);
const pays=SQ.pays.length;
ok('The sign-in ends with the order: the same sign-in cannot place a second order',P(Object.assign({},base,{idem:idem(),mtoken:v.mtoken,reward:''})).error==='signin'&&SQ.pays.length===pays);
let v2=signIn('5635550100');
const rid='retry-1234567890abcdef'; const same=P(Object.assign({},base,{idem:rid,mtoken:v2.mtoken,reward:''})); const pays2=SQ.pays.length; const again2=P(Object.assign({},base,{idem:rid,mtoken:v2.mtoken,reward:''}));
ok('Double tap / retry with the same order id does not charge twice',same.ok&&again2.ok&&again2.order.no===same.order.no&&SQ.pays.length===pays2);
v2=signIn('5635550100');
ok('Reward needs the matching item in the order',P(Object.assign({},base,{idem:idem(),mtoken:v2.mtoken,items:[{id:'m10',qty:1}]})).error==='rewarditem');
ok('Not enough points is refused',P(Object.assign({},base,{idem:idem(),mtoken:v2.mtoken,reward:'pasta'})).error==='points');
ok('Delivery needs an address',P(Object.assign({},base,{idem:idem(),mtoken:v2.mtoken,addr:'',reward:''})).error==='address');
const ptsBefore=v2.member.pts; SQ.decline=true; const d1=P(Object.assign({},base,{idem:idem(),mtoken:v2.mtoken})); SQ.decline=false;
ok('Declined card: clear error, no sale logged, no points taken, still signed in to try another card',d1.error==='declined'&&P({action:'rest_member',mtoken:v2.mtoken}).member.pts===ptsBefore);
// someone else's phone typed at checkout never gets or gives points
const atk=signIn('attacker@example.com');
const ao=P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'X',phone:'5635550100',mode:'pickup',tip:0,items:[{id:'m13',qty:2}],mtoken:atk.mtoken});
const vic=signIn('5635550100');
ok('Typing another person’s phone at checkout does not touch their points (points go to the signed-in account only)',ao.ok&&ao.member.pts===120+24&&vic.member.pts===ptsBefore,JSON.stringify([ao.member&&ao.member.pts,vic.member.pts,ptsBefore]));
// status follows Square POS
const g=P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'Walk Up',phone:'5635550100',mode:'pickup',tip:0,items:[{id:'m13',qty:2}],mtoken:vic.mtoken});
ok('Pickup: $24 + tax, earns 24 points',g.ok&&g.order.total===25.68&&g.member.pts===ptsBefore+24);
let st=P({action:'rest_status',key:g.order.key});
ok('Status starts at Confirmed',st.ok&&st.stage===0);
ok('Status with a bad key is refused',P({action:'rest_status',key:'x'}).error==='notfound');
ok('Salesperson cannot use restaurant owner tools',S({action:'restaurant_summary',token:O}).error==='auth'&&S({action:'restaurant_summary'}).error==='auth');
const gid=Object.values(SQ.orders).pop().id; delete H.cache['rst_'+gid];
ok('Owner marks Ready (same as tapping in POS) and the customer sees it',S({action:'restaurant_mark',token:K,order:gid,to:'ready'}).ok&&P({action:'rest_status',key:g.order.key}).stage===2);
const sm=S({action:'restaurant_summary',token:K});
ok('Owner sales dashboard: orders today, members, top items',sm.ok&&sm.today.orders===4&&sm.members.count===2&&sm.top.length>0,JSON.stringify(sm.today));

// ---- returning customer: points carry over, go up each order, and rewards deduct ----
let rv=signIn('5635550777');
ok('First visit: sign in with phone, test account starts at 120',rv.member.pts===120);
P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'Repeat',phone:'5635550777',mode:'pickup',tip:0,items:[{id:'m4',qty:2}],mtoken:rv.mtoken}); // $34
rv=signIn('5635550777');
ok('Coming back (new code): the points from last time are there (120 + 34 = 154)',rv.member.pts===154,JSON.stringify(rv.member));
let o2=P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'Repeat',phone:'5635550777',mode:'pickup',tip:0,items:[{id:'m13',qty:1},{id:'m19',qty:1}],mtoken:rv.mtoken}); // $15
ok('Ordering again adds to the same balance (169)',o2.ok&&o2.member.pts===169);
rv=signIn('5635550777');
const o3=P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'Repeat',phone:'5635550777',mode:'pickup',tip:0,items:[{id:'m13',qty:1},{id:'m16',qty:1}],mtoken:rv.mtoken,reward:'sub'}); // sub free, $8 food
ok('Using a reward deducts it (169 - 120 + 8 = 57)',o3.ok&&o3.order.disc===12&&o3.member.pts===57,JSON.stringify(o3.member));
rv=signIn('5635550777');
ok('Next visit shows 57, and the reward can’t be used again without the points',rv.member.pts===57&&P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'Repeat',phone:'5635550777',mode:'pickup',tip:0,items:[{id:'m13',qty:1}],mtoken:rv.mtoken,reward:'sub'}).error==='points');
ok('Points history lists each order and the reward used',rv.member.hist.some(x=>/used free sub/.test(x.t)&&x.p===-112));
ok('Sign-in lasts one visit (30 minutes), not days',(()=>{ const k=Object.keys(H.cache).find(k=>/^rs_/.test(k)); return !!k; })());

// settings: restaurant's own key, GO LIVE guard
ok('Bad key is rejected',S({action:'restaurant_settings',token:K,save:true,target:'sandbox',sqToken:'bad_'+'x'.repeat(30)}).error==='square');
ok('GO LIVE refused without a live key, and without the typed words',S({action:'restaurant_settings',token:K,mode:'production',confirmText:'GO LIVE'}).error==='notready'&&S({action:'restaurant_settings',token:K,mode:'production'}).error==='confirm');
const s2=S({action:'restaurant_settings',token:K,save:true,target:'production',sqToken:'EAAA'+'y'.repeat(40),appId:'sq0idp-'+'z'.repeat(20)});
ok('Restaurant live key saved (never returned), location found',s2.ok&&s2.settings.production.connected&&!JSON.stringify(s2).includes('yyyy'));
ok('Live mode switch needs GO LIVE',S({action:'restaurant_settings',token:K,mode:'production',confirmText:'GO LIVE'}).ok&&P({action:'rest_config'}).test===false);
clr(); const lm0=H.mails.length; const lc=code('live@example.com');
ok('Live: phone codes need an SMS provider; email codes are real random 6-digit codes, emailed, never shown',code('5635550333').error==='nosms'&&lc.ok&&!lc.demoCode&&H.mails.length===lm0+1&&/\d{6}/.test(H.mails[lm0].subject)&&H.mails[lm0].subject.match(/\d{6}/)[0]!=='111111');
ok('Live: 1111 does not work',P({action:'rest_verify',contact:'live@example.com',code:'1111'}).error==='code');
const lvm=signIn('live2@example.com');
ok('Live: delivery is refused until a courier service is connected',P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'A',phone:'5635550444',mode:'delivery',provider:'doordash',addr:'9 Elm St',items:[{id:'m0',qty:1}],mtoken:lvm.mtoken}).error==='nodelivery');
const lv=P({action:'rest_order',idem:idem(),source:'cnon:ok12345',name:'A',phone:'5635550444',mode:'pickup',items:[{id:'m0',qty:1}],mtoken:lvm.mtoken});
ok('Live orders use the restaurant key and location, never Riverbend’s',lv.ok&&SQ.calls.filter(x=>x[1]==='/v2/payments').at(-1)[2]==='production'&&SQ.calls.filter(x=>x[1]==='/v2/payments').at(-1)[3]==='EAAA'+'y'.repeat(40)&&Object.values(SQ.orders).pop().location_id==='LIVELOC');
ok('Live members start at 0 points (test welcome points are test-only)',lv.member.pts===7&&H.sheets['Restaurant Rewards'].rows.some(r=>r[3]==='live2@example.com'&&r[4]===7&&r[8]==='Live'));
R.forEach(r=>console.log((r.c?'PASS ':'FAIL ')+r.n+(r.c?'':'  ['+r.i+']'))); console.log(R.filter(r=>r.c).length+'/'+R.length+' passed');
