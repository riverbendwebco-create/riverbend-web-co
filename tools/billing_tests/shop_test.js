// Backwater store checkout: server-side prices, Square order + payment, settings, owner-only actions, going live.
const {load}=require('./harness'); const crypto=require('crypto'), fs=require('fs'), path=require('path');
let bad=0,n=0; const ok=(t,c,i='')=>{ n++; if(!c){ bad++; console.log('FAIL',t,typeof i==='string'?i:JSON.stringify(i)); } };
const {B,H}=load(), hex=b=>crypto.createHash('sha256').update(b).digest('hex');
H.props.AUTH_USERS=JSON.stringify({'ray@x.com':{email:'ray@x.com',name:'Ray',role:'owner',status:'active',gen:1},'owen@x.com':{email:'owen@x.com',name:'Owen',role:'sales',status:'active',gen:1}});
const tok=e=>{ const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+hex('s:'+t)]=JSON.stringify({e,g:1,x:Date.now()+36e5}); return t; }, K=tok('ray@x.com'), O=tok('owen@x.com');
const cat=JSON.parse(fs.readFileSync(path.join(__dirname,'../../demo/backwater/rack/catalog.json')));
H.fetch=u=>/catalog\.json$/.test(u)?{getResponseCode:()=>200,getContentText:()=>JSON.stringify(cat)}:null;
const Q={orders:{},pays:[],idem:{},calls:[],decline:false,lose:false,bump:0,locs:null}; let k=0;
B.setFake((m,p,b,env,t)=>{ Q.calls.push({m,p,b,env,t}); const key=b&&b.idempotency_key?p+b.idempotency_key:null;
  if(key&&Q.idem[key]){ if(Q.idem[key].body!==JSON.stringify(b)) return {ok:false,status:400,errors:[{code:'IDEMPOTENCY_KEY_REUSED'}]}; return JSON.parse(Q.idem[key].res); } let r;
  if(p==='/v2/locations') r=/^bad/.test(t||'')?{ok:false,status:401,errors:[{code:'UNAUTHORIZED'}]}:{ok:true,locations:Q.locs||[{id:env==='production'?'LIVELOC':'LOC1',status:'ACTIVE',name:'Backwater'}]};
  else if(p==='/v2/orders'){ const o=b.order, sub=o.line_items.reduce((s,l)=>s+l.base_price_money.amount*+l.quantity,0), tax=Math.round(sub*(o.taxes?+o.taxes[0].percentage:0)/100)+Q.bump, sc=(o.service_charges||[]).reduce((s,x)=>s+x.amount_money.amount,0), id='ORD'+(++k);
    Q.orders[id]={...o,id,version:1,state:'OPEN',total_money:{amount:sub+tax+sc},fulfillments:o.fulfillments.map(f=>({uid:'F1',...f}))}; r={ok:true,order:Q.orders[id]}; }
  else if(p.startsWith('/v2/orders/')){ const o=Q.orders[p.split('/')[3]]; if(m==='put') { o.fulfillments[0].state=b.order.fulfillments[0].state; Object.assign(o.fulfillments[0].shipment_details,b.order.fulfillments[0].shipment_details); } r=o?{ok:true,order:o}:{ok:false,errors:[{code:'NOT_FOUND'}]}; }
  else if(p==='/v2/payments'){ const o=Q.orders[b.order_id], good=!Q.decline&&o.total_money.amount===b.amount_money.amount; r=good?{ok:true,payment:{id:'PAY'+(++k),status:'COMPLETED',receipt_url:'https://squareup.com/receipt/x'}}:{ok:false,status:400,errors:[{code:'CARD_DECLINED'}]}; if(good) Q.pays.push({...b,env}); }
  if(key) Q.idem[key]={body:JSON.stringify(b),res:JSON.stringify(r)};
  if(Q.lose&&p==='/v2/payments'){ Q.lose=false; return {ok:false,status:0,network:true,errors:[]}; }
  return JSON.parse(JSON.stringify(r)); });
const P=b=>JSON.parse(B.doPost({postData:{contents:JSON.stringify(b)}}).t), S=(b,t=K)=>P({token:t,...b}), clr=()=>Object.keys(H.cache).forEach(x=>/^(rl_|shp_)/.test(x)&&delete H.cache[x]), last=a=>a[a.length-1];
const tee=cat.products.find(p=>p.h==='camo-collection'), hat=cat.products.find(p=>p.type==='Snapbacks'), gift=cat.products.find(p=>p.h==='gift-card'), club=cat.products.find(p=>p.type==='Hat Club');
const bag=[{h:tee.h,id:tee.v[5][0],q:2,price:1},{h:hat.h,id:hat.v[0][0],q:1}], sub=tee.v[5][3]*2+hat.v[0][3], to={name:'Test Person',line1:'1 Main St',line2:'Apt 2',city:'Dubuque',state:'IA',zip:'52001'};
const order=(x={})=>{ clr(); return P({action:'shop_order',env:'sandbox',idem:crypto.randomUUID(),source:'cnon:card-nonce-ok',items:bag,to,email:'buyer@example.com',phone:'563-555-0100',expect:sub,...x}); };

let q=P({action:'shop_quote',items:bag});
ok('Quote: catalog prices, not the browser price',q.ok&&q.sub===sub&&q.total===sub&&q.test&&q.loc==='LOC1',q);
ok('Quote never leaks the token',!/"token"/.test(JSON.stringify(q)));
ok('Every variant in the store can be priced, except gift cards and the club',(()=>{ for(const p of cat.products){ clr(); for(let i=0;i<p.v.length;i+=40){ const it=p.v.slice(i,i+40), r=P({action:'shop_quote',items:it.map(v=>({h:p.h,id:v[0],q:1}))}); clr(); if(['Gift cards','Hat Club'].includes(p.type)){ if(r.error!=='notonline') return false; } else if(!r.ok||r.sub!==it.reduce((s,v)=>s+v[3],0)) return false; } } return true; })());
for(const [t,items,e] of [['empty',[],'empty'],['none',undefined,'empty'],['negative',[{...bag[0],q:-1}],'item'],['fraction',[{...bag[0],q:1.5}],'item'],['100',[{...bag[0],q:100}],'item'],['twice',[bag[0],bag[0]],'item'],['wrong product',[{h:hat.h,id:tee.v[0][0],q:1}],'gone'],['unknown',[{h:'nope',id:1,q:1}],'gone'],['gift card',[{h:gift.h,id:gift.v[0][0],q:1}],'notonline'],['club',[{h:club.h,id:club.v[0][0],q:1}],'notonline']]) ok('Bag refused: '+t,P({action:'shop_quote',items}).error===e&&order({items}).error===e,t);
tee.v[5][4]=0; ok('Sold out is refused at quote and at payment',(clr(),P({action:'shop_quote',items:bag}).error==='soldout')&&order().error==='soldout'); tee.v[5][4]=1;
for(const [t,x,e] of [['name',{to:{...to,name:' '}},'name'],['email',{email:'x'},'email'],['phone',{phone:'12'},'phone'],['zip',{to:{...to,zip:'1'}},'address'],['state',{to:{...to,state:'ZZ'}},'address'],['street',{to:{...to,line1:''}},'address'],['card',{source:''},'card'],['key',{idem:'1'},'bad'],['mode',{env:'production'},'changed'],['price',{expect:100},'total']]) ok('Order refused: '+t,order(x).error===e,order(x));
ok('Nothing was charged by any refused order',Q.pays.length===0);

ok('Owner actions: signed out and sales are refused',['store_summary','store_settings','store_ship'].every(a=>P({action:a}).error==='auth'&&S({action:a},O).error==='auth'));
ok('Public actions cannot reach settings',P({action:'shop_settings',mode:'production',confirmText:'GO LIVE'}).error==='action');
for(const [x,e] of [[{flat:'abc'},'shipping'],[{flat:'-5'},'shipping'],[{flat:'5',tax:'ZZ 5'},'tax'],[{flat:'5',tax:'IA 60'},'tax'],[{flat:'5',email:'no'},'email']]) ok('Settings refused '+JSON.stringify(x),S({action:'store_settings',save:'store',...x}).error===e);
let st=S({action:'store_settings',save:'store',flat:'$6.50',free:'100',tax:'IA 7\nMD: 6%',email:'Shop@Example.com'});
ok('Shipping, tax and email are saved',st.ok&&st.settings.set.ship.flat===650&&st.settings.set.ship.free===10000&&st.settings.set.tax.MD===6&&st.settings.set.email==='shop@example.com',st);
clr(); q=P({action:'shop_quote',items:bag,state:'IA'}); const tax=Math.round(sub*7/100), ship=sub>=10000?0:650, tot=sub+tax+ship;
ok('Quote with shipping and Iowa tax',q.tax===tax&&q.ship===ship&&q.total===tot,q);
ok('No tax in a state that is not listed',P({action:'shop_quote',items:bag,state:'WI'}).tax===0);
ok('Free shipping over the limit',P({action:'shop_quote',items:[{...bag[0],q:20}],state:'WI'}).ship===0);
const id=crypto.randomUUID(); let r=order({expect:tot,idem:id}), o=last(Object.values(Q.orders));
ok('Order is paid for exactly the total shown',r.ok&&r.order.total===tot&&last(Q.pays).amount_money.amount===tot&&Q.pays.length===1,r);
ok('Square gets the items, sizes, shipping address, tax and shipping',o.line_items.length===2&&/3XL|2XL/.test(o.line_items[0].variation_name)&&o.fulfillments[0].type==='SHIPMENT'&&o.fulfillments[0].shipment_details.recipient.address.postal_code==='52001'&&o.taxes[0].percentage==='7'&&(ship?o.service_charges[0].amount_money.amount===650:true),o);
ok('Saved to the sheet',H.sheets['Store Orders'].rows.length===2&&H.sheets['Store Orders'].rows[1].length===19);
ok('Test order: shop gets a [TEST] email, the typed address gets nothing',last(H.mails).to==='shop@example.com'&&/^\[TEST\]/.test(last(H.mails).subject)&&!H.mails.some(m=>m.to==='buyer@example.com'));
ok('Double tap: same answer, one charge',order({expect:tot,idem:id}).order.no===r.order.no&&Q.pays.length===1);
delete H.cache['sho_'+id]; ok('Same order after the cache is gone: still one charge, one row',order({expect:tot,idem:id}).ok&&Q.pays.length===1&&H.sheets['Store Orders'].rows.length===2);
Q.lose=true; const id2=crypto.randomUUID(); r=order({expect:tot,idem:id2}); ok('Lost answer from Square says network',r.error==='network'); r=order({expect:tot,idem:id2}); ok('The retry finds the payment, no second charge',r.ok&&Q.pays.length===2,r);
Q.decline=true; r=order({expect:tot}); ok('Declined card',r.error==='declined'&&Q.pays.length===2); Q.decline=false;
Q.bump=1; r=order({expect:tot}); ok('Square rounds a cent differently: customer is shown the new total first',r.error==='total'&&r.total===tot+1&&Q.pays.length===2,r); r=order({expect:tot+1}); ok('and can then pay it',r.ok&&last(Q.pays).amount_money.amount===tot+1,r); Q.bump=0;
const ar=H.sheets['Store Orders'].appendRow; H.sheets['Store Orders'].appendRow=()=>{throw new Error('sheet down')}; r=order({expect:tot}); ok('Sheet down after payment: customer still gets a yes, shop email says so',r.ok&&/could not be saved/.test(last(H.mails).body)); H.sheets['Store Orders'].appendRow=ar;
r=order({expect:tot,to:{...to,name:'=HYPERLINK("x")'}}); ok('Formula in a name is made safe',last(H.sheets['Store Orders'].rows)[2][0]==="'");
clr(); let busy=0; for(let i=0;i<12;i++) if(P({action:'shop_order',env:'sandbox',idem:crypto.randomUUID(),source:'cnon:card-nonce-ok',items:bag,to,email:'a@b.co',expect:1}).error==='busy') busy++; ok('Card testing is slowed down',busy===4,busy);

let sum=S({action:'store_summary'}); ok('Owner sees the orders',sum.ok&&sum.orders.length===4&&sum.toShip===4&&sum.settings.missing.length===1,sum.settings);
const no=sum.orders[3].no; r=S({action:'store_ship',env:'sandbox',no,carrier:'USPS',tracking:'9400'}); ok('Mark shipped updates Square and the sheet',r.ok&&!r.mailed&&o.fulfillments[0].state==='COMPLETED'&&o.fulfillments[0].shipment_details.tracking_number==='9400'&&H.sheets['Store Orders'].rows[1][11]==='Shipped',r);
ok('Not twice',S({action:'store_ship',env:'sandbox',no}).error==='already');

ok('Go live refused without a live key',S({action:'store_settings',mode:'production',confirmText:'GO LIVE'}).error==='notready');
const T='EAAA'+'x'.repeat(40), key={action:'store_settings',save:'key',target:'production',sqToken:T,appId:'sq0idp-abcdefghijklmnop'};
ok('Bad key, sandbox ID on live key',S({...key,sqToken:'bad'+T}).error==='square'&&S({...key,appId:'sandbox-sq0idb-abcdefghijkl'}).error==='appenv');
Q.locs=[{id:'A',status:'ACTIVE',name:'Riverbend'},{id:'B',status:'ACTIVE',name:'Backwater'}]; r=S(key); ok('Two locations: the owner picks',r.error==='pick'&&r.locations.length===2&&!H.props.SHOP_TOKEN_PRODUCTION); r=S({...key,location:'B'}); ok('Live key saved to the picked location, never shown again',r.ok&&H.props.SHOP_LOC_PRODUCTION==='B'&&!JSON.stringify(r).includes(T)); Q.locs=null;
ok('Go live needs the typed words',S({action:'store_settings',mode:'production',confirmText:'go live'}).error==='confirm'&&S({action:'store_settings',mode:'production',confirmText:'GO LIVE'}).ok);
ok('Live settings cannot be blanked',S({action:'store_settings',save:'store',flat:'',tax:'',email:''}).error==='livesettings');
r=order({expect:tot,env:'production'}); ok('Live order: store key, customer and shop both emailed',r.ok&&!r.test&&last(Q.pays).env==='production'&&last(Q.calls).t===T&&last(H.mails).to==='buyer@example.com'&&!/TEST/.test(last(H.mails).subject),r);
r=S({action:'store_ship',env:'production',no:r.order.no,carrier:'UPS',tracking:'1Z'}); ok('Shipped email with tracking',r.mailed&&/UPS 1Z/.test(last(H.mails).body));
delete H.props.SHOP_TOKEN_PRODUCTION; ok('Live never falls back to another key',P({action:'shop_quote',items:bag}).error==='closed'&&order({expect:tot,env:'production'}).error==='closed');

// ---- customers: email and one-time code
H.props.SHOP_ENV='sandbox'; const wipe=()=>Object.keys(H.cache).forEach(x=>/^rl_/.test(x)&&delete H.cache[x]), ask=e=>{ wipe(); const c=P({action:'shop_code',email:e}); return [c,(last(H.mails).subject.match(/\d{6}$/)||[])[0]]; };
let [c1,code]=ask(' Buyer@Example.com ');
ok('The code goes to that email only, never into the answer',c1.ok&&last(H.mails).to==='buyer@example.com'&&!JSON.stringify(c1).includes(code)&&!JSON.stringify(H.cache).includes(code));
const m0=H.mails.length; for(const x of ['x','5635550100','a@b.co,c@d.co','a@b.co;c@d.co','<a@b.co>','',null]) ok('Email refused: '+x,(wipe(),P({action:'shop_code',email:x}).error==='email')); ok('and nothing was sent',H.mails.length===m0);
ok('Wrong code',P({action:'shop_login',email:'buyer@example.com',code:code==='000000'?'111111':'000000'}).error==='code');
ok('Right code, wrong email',P({action:'shop_login',email:'other@example.com',code}).error==='expired');
let me=P({action:'shop_login',email:'BUYER@example.com',code}); ok('Right code logs in',me.ok&&/^c[a-f0-9]{16}\.[a-f0-9]{64}$/.test(me.cust),me);
ok('The code works once',P({action:'shop_login',email:'buyer@example.com',code}).error==='expired');
ok('Guest orders with this email are listed without address, phone, name or receipt',me.orders.length>0&&me.orders.every(o=>!o.to&&!o.receipt)&&!/5635550100|Main St|Test Person/.test(JSON.stringify(me)),me.orders[0]);
ok('Only a hash of the session is stored',!JSON.stringify(H.sheets['Store Customers'].rows).includes(me.cust.split('.')[1]));
[c1,code]=ask('try@example.com'); wipe(); for(let i=0;i<5;i++) P({action:'shop_login',email:'try@example.com',code:String((+code+1+i)%1e6).padStart(6,'0')}); ok('Five wrong tries lock it, even for the right code',P({action:'shop_login',email:'try@example.com',code}).error==='tries');
wipe(); ok('Too many codes to one email',[1,2,3,4].map(()=>P({action:'shop_code',email:'many@example.com'}).ok).join()==='true,true,true,false');
wipe(); H.quota=30; ok('Codes stop before they use up the emails orders and billing need',P({action:'shop_code',email:'q@example.com'}).error==='mail'); H.quota=100;
r=order({expect:tot,cust:me.cust,email:'someone@else.com'}); const mine=P({action:'shop_me',cust:me.cust}); ok('Order while logged in: account email, full details, address remembered',r.ok&&r.order.email==='buyer@example.com'&&mine.orders[0].no===r.order.no&&/1 Main St/.test(mine.orders[0].to)&&mine.me.to.zip==='52001'&&mine.me.phone==='5635550100',mine);
[c1,code]=ask('other@example.com'); const other=P({action:'shop_login',email:'other@example.com',code}); ok('Another customer sees none of it',other.ok&&other.orders.length===0&&!other.me.to,other);
ok('A made-up or swapped session is refused',[me.cust.split('.')[0]+'.'+other.cust.split('.')[1],me.cust.slice(0,-1)+'x','',null].every(x=>P({action:'shop_me',cust:x}).error==='signin'));
r=order({expect:tot,cust:'c0.bad'}); ok('A dead session still checks out as a guest',r.ok);
P({action:'shop_logout',cust:me.cust}); ok('Log out ends it',P({action:'shop_me',cust:me.cust}).error==='signin'&&P({action:'shop_me',cust:other.cust}).ok);
// ---- counted stock
{ const hv=cat.products.find(p=>p.h==='compass-hat'), v=hv.v[0], n0=v[5], one=q=>[{h:hv.h,id:v[0],q}], qt=q=>(clr(),P({action:'shop_quote',items:one(q),state:'WI'})), buy=(q,x={})=>order({items:one(q),to:{...to,state:'WI'},expect:qt(q).total,...x}); v[5]=3;
  ok('New hats start with 100 to sell',n0===100&&cat.products.filter(p=>p.v.some(x=>x.length>5)).length===5);
  const i3=crypto.randomUUID(), a=buy(2,{idem:i3}), pays=Q.pays.length; ok('Two of three sold',a.ok,a);
  let z=qt(2); ok('More than are left is refused with the number left',z.error==='few'&&z.left===1&&order({items:one(2),expect:1}).error==='few'&&Q.pays.length===pays,z);
  delete H.cache['sho_'+i3]; const b=order({items:one(2),to:{...to,state:'WI'},expect:a.order.total,idem:i3}); ok('A retry does not count itself',b.ok&&b.order.no===a.order.no&&Q.pays.length===pays,b);
  ok('The last one sells, then it is sold out',buy(1).ok&&qt(1).error==='soldout'&&order({items:one(1),expect:1}).error==='soldout');
  H.props.SHOP_ENV='production'; H.props.SHOP_TOKEN_PRODUCTION=T; ok('Test orders do not use up live stock',qt(3).ok,qt(3)); delete H.props.SHOP_TOKEN_PRODUCTION; H.props.SHOP_ENV='sandbox'; v[5]=n0; }
H.props.SHOP_ENV='production'; ok('Test accounts do not carry over to live',P({action:'shop_me',cust:other.cust}).error==='signin'); H.props.SHOP_ENV='sandbox';
console.log(`${n-bad} of ${n} passed`); process.exit(bad?1:0);
