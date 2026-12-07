// Clover restaurants (Kabob Boys): server-side prices, Clover Hosted Checkout session, paid on return, owner-only keys.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load();
const hex=b=>crypto.createHash('sha256').update(b).digest('hex');
H.props.AUTH_USERS=JSON.stringify({'kruz@x.com':{email:'kruz@x.com',name:'Kruz',role:'owner',status:'active',gen:1},'owen@x.com':{email:'owen@x.com',name:'Owen',role:'sales',status:'active',gen:1}});
const tok=e=>{ const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+hex('s:'+t)]=JSON.stringify({e,g:1,x:Date.now()+36e5}); return t; };
const K=tok('kruz@x.com'), O=tok('owen@x.com');
const CL=[], RS=[]; H.fetch=(u,o)=>{ if(!/clover\.com/.test(u)) return null;
  if(/\/v3\/merchants\//.test(u)){ RS.push({u,m:o.method,b:o.payload?JSON.parse(o.payload):null,h:o.headers}); const bad=/^bad/.test(o.headers.Authorization.slice(7)); const j=/\/orders$/.test(u)&&o.method==='post'?{id:'CLVORD1'}:{elements:[]};
    return {getResponseCode:()=>bad?401:200,getContentText:()=>JSON.stringify(j)}; }
  const b=JSON.parse(o.payload); CL.push({u,h:o.headers,b});
  const bad=/^bad/.test(o.headers.Authorization.slice(7)); const j=bad?{message:'Unauthorized'}:{href:'https://checkout.clover.com/pay/X'+CL.length,checkoutSessionId:'SESS'+CL.length};
  return {getResponseCode:()=>bad?401:200,getContentText:()=>JSON.stringify(j)}; };
const site='kabob-boys-ordering';
const P=b=>JSON.parse(B.doPost({postData:{contents:JSON.stringify(Object.assign({site},b))}}).t);
const idem=()=>crypto.randomUUID();
const menu=require('../../demo/data/kabob-boys-ordering.json').items;

ok('Before keys: page stays in demo mode (live false)',(r=>r.ok&&!r.live&&r.pos==='clover')(P({action:'rest_config'})));
ok('Sales account cannot save Clover keys',B.studio_({action:'restaurant_settings',token:O,cloverSite:site,cloverSave:true,cloverMid:'ABCDEFGHJK123',cloverKey:'x'.repeat(36)}).ok!==true);
let s=B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverSave:true,cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'bad'+'x'.repeat(33)});
ok('A wrong key is rejected and not stored',!s.ok&&s.error==='clover'&&!H.props.REST_CLOVER_KEY_KABOB_BOYS_ORDERING_PRODUCTION,JSON.stringify(s));
s=B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverSave:true,cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'goodkey-'+'x'.repeat(30)});
ok('A good key is checked with a $1 checkout (not charged) on api.clover.com and stored',s.ok&&CL.at(-1).u==='https://api.clover.com/invoicingcheckoutservice/v1/checkouts'&&CL.at(-1).h['X-Clover-Merchant-Id']==='ABCDEFGHJK123'&&H.props.REST_CLOVER_KEY_KABOB_BOYS_ORDERING_PRODUCTION,JSON.stringify(s));
ok('Settings never show the key',!JSON.stringify(s).includes('goodkey')&&s.settings.clover[0].production.connected);
ok('Still test mode until GO LIVE (no sandbox key yet, so not live)',!P({action:'rest_config'}).live);
ok('GO LIVE must be typed exactly',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverMode:'production',confirmText:'go live'}).error==='confirm');
ok('GO LIVE switches Kabob Boys to live Clover',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverMode:'production',confirmText:'GO LIVE'}).ok);
let c=P({action:'rest_config'});
ok('Config: live, not test, Clover, 58 items with server prices in order',c.live&&!c.test&&c.pos==='clover'&&c.menu.length===menu.length&&c.menu.every((m,i)=>m.name===menu[i].name&&Math.abs(m.price-menu[i].price)<0.001));
ok('Cortelli\'s is untouched (still Square)',P({action:'rest_config',site:'test-restaurant-demo'}).pos!=='clover');

// live: codes by email (phone codes need SMS)
const T_V=B.restaurant_?'RT-2026-11-30':'';
const clr=()=>Object.keys(H.cache).filter(k=>/^rl_/.test(k)).forEach(k=>delete H.cache[k]);
clr(); const m0=H.mails.length; let r=P({action:'rest_code',contact:'guest@example.com',agree:true,terms:T_V});
const cd=r.ok&&H.mails[m0]&&(H.mails[m0].subject.match(/\d{6}/)||[])[0];
let v=P({action:'rest_verify',contact:'guest@example.com',code:cd});
ok('Live sign-in with an emailed code',v.ok&&v.member.pts===0,JSON.stringify(r)+JSON.stringify(v));
const gi=menu.findIndex(i=>i.group==='From The Grill'), li=menu.findIndex(i=>/^mango lassi$/i.test(i.name));
const base={action:'rest_order',name:'Test Person',phone:'3015550100',email:'guest@example.com',mode:'pickup',tip:15,items:[{id:'m'+gi,qty:2},{id:'m'+li,qty:1,price:0.01}]};
ok('No order without the sign-in',P(Object.assign({idem:idem()},base)).error==='signin');
const oid=idem(); let o=P(Object.assign({idem:oid,mtoken:v.mtoken},base));
const food=Math.round(menu[gi].price*100)*2+Math.round(menu[li].price*100), body=CL.at(-1).b;
ok('Order makes a Clover checkout and sends the customer there',o.ok&&/^https:\/\/checkout\.clover\.com\//.test(o.redirect)&&/^[a-f0-9]{48}$/.test(o.order.key),JSON.stringify(o));
ok('Clover line items use server prices in cents, 6% tax rate, the tip line, order note',body.shoppingCart.lineItems[0].price===Math.round(menu[gi].price*100)&&body.shoppingCart.lineItems[0].unitQty===2&&body.shoppingCart.lineItems[1].price===Math.round(menu[li].price*100)
  &&body.shoppingCart.lineItems[0].taxRates[0].rate===600000&&body.shoppingCart.lineItems.at(-1).name==='Tip'&&body.shoppingCart.lineItems.at(-1).price===Math.round(food*0.15)&&/Web order #.*PICKUP.*Test Person/.test(body.shoppingCart.lineItems[0].note),JSON.stringify(body));
ok('Return addresses come back to the Kabob Boys page with the order key',body.redirectUrls.success==='https://riverbendwebco.com/demo/?d=kabob-boys-ordering&clover=ok&k='+o.order.key&&/clover=cancel/.test(body.redirectUrls.cancel));
const rows=H.sheets['Restaurant Orders'].rows;
ok('Order is logged as awaiting payment',rows.at(-1)[17]==='Awaiting payment'&&rows.at(-1)[19]==='Live');
ok('Same idempotency key does not open a second checkout',(()=>{ const n=CL.length; const again=P(Object.assign({idem:oid,mtoken:v.mtoken},base)); return again.ok&&again.redirect===o.redirect&&CL.length===n; })());
ok('Status before payment: not paid',P({action:'rest_status',key:o.order.key}).stage===0);
ok('A made-up key is refused',P({action:'rest_clover_done',key:'a'.repeat(48),result:'ok'}).error==='notfound');
let d=P({action:'rest_clover_done',key:o.order.key,result:'ok'});
ok('Back from Clover: order marked paid, points added (1 per food dollar)',d.ok&&d.paid&&d.order.pts===Math.floor(food/100)&&d.member.pts===Math.floor(food/100)&&rows.at(-1)[17]==='Paid on Clover',JSON.stringify(d));
let d2=P({action:'rest_clover_done',key:o.order.key,result:'ok'});
ok('Coming back twice does not add points twice',d2.ok&&d2.paid&&d2.member===null);
ok('Status after payment: in the kitchen',P({action:'rest_status',key:o.order.key}).stage===1);
ok('The sign-in ends with the order',P(Object.assign({idem:idem(),mtoken:v.mtoken},base)).error==='signin');
// Pay at pickup: order goes onto the register through the REST API
ok('Without the Orders token, pay at pickup is off',P({action:'rest_config'}).payLater===false);
ok('A bad Orders token is rejected',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverSave:true,cloverKind:'rest',cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'bad'+'y'.repeat(33)}).error==='clover');
ok('A good Orders token is checked with a read and saved',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverSave:true,cloverKind:'rest',cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'resttok-'+'y'.repeat(30)}).ok&&RS.at(-1).m==='get'&&H.props.REST_CLOVER_REST_KABOB_BOYS_ORDERING_PRODUCTION);
ok('Config now offers both',(x=>x.payLater&&x.payNow)(P({action:'rest_config'})));
clr(); const m1=H.mails.length; P({action:'rest_code',contact:'guest@example.com',agree:true,terms:T_V}); const v2=P({action:'rest_verify',contact:'guest@example.com',code:(H.mails[m1].subject.match(/\d{6}/)||[])[0]});
const n0=RS.length, c0=CL.length;
let L=P(Object.assign({idem:idem(),mtoken:v2.mtoken,payAt:'pickup'},base));
const mk=RS[n0], bl=RS[n0+1], pe=RS[n0+2];
ok('Pay at pickup: no Clover payment page, order returned for tracking',L.ok&&L.later&&!L.redirect&&CL.length===c0,JSON.stringify(L));
ok('Open order created on the register with title, note and the full total',mk.m==='post'&&/\/v3\/merchants\/ABCDEFGHJK123\/orders$/.test(mk.u)&&mk.b.state==='open'&&/PAY AT PICKUP/.test(mk.b.title)&&mk.b.total===Math.round(L.order.total*100)&&mk.h.Authorization==='Bearer resttok-'+'y'.repeat(30),JSON.stringify(mk));
ok('Line items: 2 grill plates, 1 lassi, tax, tip (adds up to the total)',/orders\/CLVORD1\/bulk_line_items$/.test(bl.u)&&bl.b.items.length===5&&bl.b.items.reduce((a,x)=>a+x.price,0)===mk.b.total,JSON.stringify(bl.b));
ok('Asks Clover to print it in the kitchen',/print_event$/.test(pe.u)&&pe.b.orderRef.id==='CLVORD1');
ok('Logged as Pay at pickup',H.sheets['Restaurant Orders'].rows.at(-1)[17]==='Pay at pickup');
ok('Pay at pickup is pickup only',(()=>{ clr(); const m2=H.mails.length; P({action:'rest_code',contact:'guest@example.com',agree:true,terms:T_V}); const v3=P({action:'rest_verify',contact:'guest@example.com',code:(H.mails[m2].subject.match(/\d{6}/)||[])[0]});
  return P(Object.assign({},base,{idem:idem(),mtoken:v3.mtoken,payAt:'pickup',mode:'delivery',addr:'1 Main St'})).error==='laterpickup'; })());
ok('Delivery test switch off by default: delivery not offered',P({action:'rest_config'}).delivery===false);
ok('Owner turns on test delivery',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverDelTest:'yes'}).ok&&P({action:'rest_config'}).delivery===true);
{ clr(); const m3=H.mails.length; P({action:'rest_code',contact:'guest@example.com',agree:true,terms:T_V}); const v4=P({action:'rest_verify',contact:'guest@example.com',code:(H.mails[m3].subject.match(/\d{6}/)||[])[0]});
  const n1=RS.length; const D=P(Object.assign({},base,{idem:idem(),mtoken:v4.mtoken,payAt:'pickup',mode:'delivery',provider:'uber',addr:'123 Main St'}));
  const dk=RS[n1], dl=RS[n1+1];
  ok('Delivery test order goes to the register: DELIVERY title, address in note, delivery fee line, totals add up',D.ok&&D.later&&D.order.mode==='delivery'&&/DELIVERY - PAY ON DELIVERY/.test(dk.b.title)&&/123 Main St/.test(dk.b.note)&&dl.b.items.some(i=>i.name==='Delivery fee'&&i.price===Math.round(D.order.del*100))&&dl.b.items.reduce((a,x)=>a+x.price,0)===dk.b.total,JSON.stringify(D)+JSON.stringify(dk.b)); }
ok('Turning it off removes delivery again',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverDelTest:'no'}).ok&&P({action:'rest_config'}).delivery===false);
ok('Back to test mode works',B.studio_({action:'restaurant_settings',token:K,cloverSite:site,cloverMode:'sandbox'}).ok&&!P({action:'rest_config'}).live);

R.forEach(x=>console.log((x.c?'PASS ':'FAIL ')+x.n+(x.c?'':'  '+x.i.slice(0,600))));
console.log(R.filter(x=>x.c).length+'/'+R.length+' passed'); if(R.some(x=>!x.c)) process.exitCode=1;
