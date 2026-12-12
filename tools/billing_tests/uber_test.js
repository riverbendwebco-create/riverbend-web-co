// Uber Direct for Kabob Boys: owner-only keys, real quote as the delivery fee, Uber-only delivery, courier booked once by the owner after payment.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load();
const hex=b=>crypto.createHash('sha256').update(b).digest('hex');
H.props.AUTH_USERS=JSON.stringify({'kruz@x.com':{email:'kruz@x.com',name:'Kruz',role:'owner',status:'active',gen:1},'owen@x.com':{email:'owen@x.com',name:'Owen',role:'sales',status:'active',gen:1}});
const tok=e=>{ const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+hex('s:'+t)]=JSON.stringify({e,g:1,x:Date.now()+36e5}); return t; };
const K=tok('kruz@x.com'), O=tok('owen@x.com');
const CL=[], RS=[], UB=[]; let ubFee=899, ubDur=28, ubUndeliverable=false, ubStatus='pickup';
const res=(code,j)=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(j)});
H.fetch=(u,o)=>{
  if(/auth\.uber\.com/.test(u)){ UB.push({u,p:o.payload}); return o.payload.client_secret.startsWith('bad')?res(401,{error:'invalid_client'}):res(200,{access_token:'UBTOK',expires_in:2592000,scope:'eats.deliveries'}); }
  if(/api\.uber\.com/.test(u)){ const b=o.payload?JSON.parse(o.payload):null; UB.push({u,m:o.method,b,h:o.headers});
    if(/delivery_quotes$/.test(u)) return ubUndeliverable?res(400,{code:'address_undeliverable',message:'x'}):res(200,{id:'dqt_'+UB.length,fee:ubFee,currency:'usd',duration:ubDur});
    if(/deliveries$/.test(u)) return res(200,{id:'del_TEST123456',fee:ubFee,status:'pending',tracking_url:'https://www.ubereats.com/orders/x',live_mode:false});
    if(/deliveries\/del_/.test(u)) return res(200,{status:ubStatus,tracking_url:'https://t',courier:{name:'Sam Rider',vehicle_type:'car',phone_number:'+15550001111',location:{latitude:39.4143,longitude:-77.4105}},pickup:{location:{latitude:39.4296,longitude:-77.4146}},dropoff:{address:'x'}});
    
    return res(404,{}); }
  if(/geocoding\.geo\.census\.gov/.test(u)) return res(200,{result:{addressMatches:[{coordinates:{x:-77.41,y:39.42}}]}});
  if(!/clover\.com/.test(u)) return null;
  if(/\/v3\/merchants\//.test(u)){ RS.push({u,m:o.method,b:o.payload?JSON.parse(o.payload):null}); const j=/\/orders$/.test(u)&&o.method==='post'?{id:'CLVORD1'}:{elements:[]}; return res(200,j); }
  CL.push({u,b:JSON.parse(o.payload)}); return res(200,{href:'https://checkout.clover.com/pay/X'+CL.length,checkoutSessionId:'SESS'+CL.length}); };
const site='kabob-boys-ordering';
const P=b=>JSON.parse(B.doPost({postData:{contents:JSON.stringify(Object.assign({site},b)),type:'application/json'}}).t);
const S=b=>B.studio_(Object.assign({token:K},b));
const idem=()=>crypto.randomUUID();
const menu=require('../../demo/data/kabob-boys-ordering.json').items;
const clr=()=>Object.keys(H.cache).filter(k=>/^rl_/.test(k)).forEach(k=>delete H.cache[k]);
const login=()=>{ clr(); const m=H.mails.length; P({action:'rest_code',contact:'guest@example.com',agree:true,terms:'RT-2026-11-30'}); return P({action:'rest_verify',contact:'guest@example.com',code:(H.mails[m].subject.match(/\d{6}/)||[])[0]}); };

// Kabob Boys live on Clover (hosted checkout + orders token)
S({action:'restaurant_settings',cloverSite:site,cloverSave:true,cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'goodkey-'+'x'.repeat(30)});
S({action:'restaurant_settings',cloverSite:site,cloverSave:true,cloverKind:'rest',cloverTarget:'production',cloverMid:'ABCDEFGHJK123',cloverKey:'resttok-'+'y'.repeat(30)});
ok('Kabob Boys switched to live Clover',S({action:'restaurant_settings',cloverSite:site,cloverMode:'production',confirmText:'GO LIVE'}).ok);

const good={uberSave:true,uberCustomer:'abcd1234-ab12-cd34-ef56-0123456789ab',uberClient:'clientid1234567890',uberSecret:'secret_'+'z'.repeat(24)};
ok('Before keys: Uber is not connected',P({action:'rest_config'}).uber===false);
ok('Sales account cannot save Uber keys',B.studio_(Object.assign({action:'restaurant_settings',token:O},good)).ok!==true&&!H.props.UBER_CLIENT_ID);
ok('Badly shaped keys are refused',S(Object.assign({action:'restaurant_settings'},good,{uberCustomer:'x'})).error==='ubercustomer'&&!H.props.UBER_CLIENT_ID);
let s=S(Object.assign({action:'restaurant_settings'},good,{uberSecret:'bad_'+'z'.repeat(24)}));
ok('Keys Uber rejects are not stored',!s.ok&&s.error==='uber'&&!H.props.UBER_CLIENT_SECRET&&!H.props.UBER_CLIENT_ID,JSON.stringify(s));
s=S(Object.assign({action:'restaurant_settings'},good));
ok('Good keys: token requested from auth.uber.com with the eats.deliveries scope, then stored',s.ok&&/auth\.uber\.com\/oauth\/v2\/token/.test(UB.at(-1).u)&&UB.at(-1).p.scope==='eats.deliveries'&&UB.at(-1).p.grant_type==='client_credentials'&&H.props.UBER_CLIENT_SECRET,JSON.stringify(s));
ok('Settings never show the secret',!JSON.stringify(s).includes('zzzz')&&s.settings.clover[0].uber===true);
ok('Config now says Uber is connected',P({action:'rest_config'}).uber===true);

// delivery stays off until the owner ticks "Courier service connected"
let v=login();
const gi=menu.findIndex(i=>i.group==='From The Grill');
const base={action:'rest_order',name:'Test Person',phone:'3015550100',email:'guest@example.com',mode:'delivery',provider:'uber',addr:'123 Main St, Frederick, MD',tip:15,items:[{id:'m'+gi,qty:2}]};
ok('Delivery refused until courier service is switched on',P(Object.assign({idem:idem(),mtoken:v.mtoken},base)).error==='nodelivery');
ok('Owner switches courier service on',S({action:'restaurant_settings',courier:'yes'}).ok&&P({action:'rest_config'}).delivery===true);

// real quote
ok('A street with no city or ZIP is refused without calling Uber',(n=>P({action:'rest_quote',addr:'123 Main St'}).error==='needcity'&&P({action:'rest_quote',addr:'123 Main St, MD'}).error==='needcity'&&UB.length===n)(UB.length));
let q=P({action:'rest_quote',addr:'123 Main St, Frederick, MD'}), qd=UB.filter(x=>/delivery_quotes$/.test(x.u||''));
ok('Quote API gives Uber\'s real fee in dollars and the drive time',q.ok&&q.fee===8.99&&q.eta===28,JSON.stringify(q));
ok('Quote asks Uber from the restaurant address to the typed drop-off',qd[0].b.pickup_address==='4 McCain Dr, Frederick, MD'&&qd[0].b.dropoff_address==='123 Main St, Frederick, MD'&&qd[0].h.Authorization==='Bearer UBTOK',JSON.stringify(qd[0]));
P({action:'rest_quote',addr:'123 Main St, Frederick, MD'});
ok('Same address is answered from the 5 minute cache (one Uber call)',UB.filter(x=>/delivery_quotes$/.test(x.u||'')).length===1);
P({action:'rest_quote',addr:'1814a Poolside Lane, Frederick md 21701'});
ok('A house number with a letter (1814a) and a lowercase state is accepted and sent as typed',UB.filter(x=>/delivery_quotes$/.test(x.u||'')).at(-1).b.dropoff_address==='1814a Poolside Lane, Frederick md 21701');
for(const [typed,sent] of [['123 Main St Urbana MD','123 Main St Urbana MD'],['4 Oak Ln, Hagerstown, Maryland','4 Oak Ln, Hagerstown, Maryland'],['77 Bay Dr, Ocean City','77 Bay Dr, Ocean City, MD'],['12-B Pine Rd 20877','12-B Pine Rd 20877'],['500 Lee Hwy, Arlington, VA','500 Lee Hwy, Arlington, VA'],['  900   Park   Ave ,  Baltimore ,  md  21201 ','900 Park Ave , Baltimore , md 21201']]){
  P({action:'rest_quote',addr:typed}); ok('Address accepted and sent to Uber: '+typed,UB.filter(x=>/delivery_quotes$/.test(x.u||'')).at(-1).b.dropoff_address===sent,JSON.stringify(UB.filter(x=>/delivery_quotes$/.test(x.u||'')).at(-1).b)); }
ok('No city anywhere is refused: street only, street + state only, street + 3 words',['55 Oak Ave','55 Oak Ave, MD','55 Oak MD'].every(a=>P({action:'rest_quote',addr:a}).error==='needcity'));
P({action:'rest_quote',addr:'9 Elm St, Salisbury'});
ok('A city with no state gets Maryland added',UB.filter(x=>/delivery_quotes$/.test(x.u||'')).at(-1).b.dropoff_address==='9 Elm St, Salisbury, MD');
P({action:'rest_quote',addr:'55 Oak Ave, Urbana, MD 21704'});
ok('An address that already has a city or ZIP is sent as typed',UB.filter(x=>/delivery_quotes$/.test(x.u||'')).at(-1).b.dropoff_address==='55 Oak Ave, Urbana, MD 21704');
ok('Quote with no street number is refused without calling Uber',(n=>P({action:'rest_quote',addr:'Frederick, MD'}).ok===false&&UB.length===n)(UB.length));
ubUndeliverable=true; ok('Undeliverable address says so',P({action:'rest_quote',addr:'9 Far Rd, Nowhere, AK 99999'}).error==='undeliverable'); ubUndeliverable=false;

// order: fee is Uber's quote, provider forced to Uber
const o=P(Object.assign({idem:idem(),mtoken:v.mtoken},base)), cb=CL.at(-1).b.shoppingCart.lineItems;
ok('Order goes to Clover checkout',o.ok&&/checkout\.clover\.com/.test(o.redirect),JSON.stringify(o));
ok('Delivery fee line is Uber\'s real $8.99 (delivery is Uber only)',cb.some(i=>i.name==='Delivery fee'&&i.price===899)&&!cb.some(i=>/DoorDash/.test(i.name)),JSON.stringify(cb));
ok('Order note is short and plain (DELIVERY), no address in the Clover note',/DELIVERY/.test(cb[0].note)&&!/Main St/.test(cb[0].note),cb[0].note);
v=login(); ubUndeliverable=true; clrq();
function clrq(){ Object.keys(H.cache).filter(k=>/^uq_/.test(k)).forEach(k=>delete H.cache[k]); }
ok('An address Uber cannot reach stops the order before payment',P(Object.assign({idem:idem(),mtoken:v.mtoken},base,{addr:'9 Far Rd, Nowhere, AK 99999'})).error==='undeliverable'); ubUndeliverable=false;
ok('The no-delivery-fee estimate is gone: pickup orders carry no fee',(()=>{ v=login(); P(Object.assign({idem:idem(),mtoken:v.mtoken},base,{mode:'pickup'})); return !CL.at(-1).b.shoppingCart.lineItems.some(i=>/Delivery/.test(i.name)); })());

// booking: owner only, after payment, once
const no=o.order.no, key=o.order.key;
const book=b=>S(Object.assign({action:'restaurant_uber',site,no},b));
ok('Cannot book before the order is paid',book({}).error==='unpaid');
ok('Sales account cannot book a courier',B.studio_({action:'restaurant_uber',token:O,site,no}).ok!==true);
P({action:'rest_clover_done',key,result:'ok'});
const nDel=()=>UB.filter(x=>/deliveries$/.test(x.u||'')).length;
let b1=book({}), dv=UB.filter(x=>/deliveries$/.test(x.u||''))[0];
ok('Paid order books an Uber courier',b1.ok&&b1.uber.id==='del_TEST123456'&&b1.uber.fee===899&&nDel()===1,JSON.stringify(b1));
ok('Delivery request: quote id, pickup and dropoff details, phone numbers, items, our order ref',dv&&/^dqt_/.test(dv.b.quote_id)&&dv.b.pickup_name==='Kabob Boys'&&dv.b.pickup_address==='4 McCain Dr, Frederick, MD'&&dv.b.pickup_phone_number==='+13019694266'
  &&dv.b.dropoff_name==='Test Person'&&dv.b.dropoff_address==='123 Main St, Frederick, MD'&&dv.b.dropoff_phone_number==='+13015550100'&&dv.b.external_id==='WEB-'+no&&dv.b.manifest_items[0].quantity===2,JSON.stringify(dv&&dv.b));
let b2=book({}); ok('Booking twice does not book a second courier',b2.ok&&b2.already&&nDel()===1);
ok('Dashboard shows the booking',(r=>r.recent.find(x=>x.no===no).uber.id==='del_TEST123456'&&r.recent.find(x=>x.no===no).paid)(S({action:'restaurant_summary',site,env:'production'})));
ok('Courier status can be refreshed',(r=>r.ok&&r.status==='pickup'&&r.courier==='Sam')(S({action:'restaurant_uber',site,refresh:true,id:'del_TEST123456'})));
// customer live tracking: the order's own key shows the courier on the map; nothing private leaks
{ clrq(); Object.keys(H.cache).filter(k=>/^ubt_/.test(k)).forEach(k=>delete H.cache[k]);
  const t=P({action:'rest_status',key});
  ok('Customer tracking: courier first name, vehicle and live position',t.ok&&t.delivery&&t.delivery.courier.name==='Sam'&&t.delivery.courier.vehicle==='car'&&t.delivery.courier.pos.lat===39.4143&&t.delivery.courier.pos.lng===-77.4105,JSON.stringify(t));
  ok('Customer tracking: restaurant pin from Uber, drop-off pin from the address lookup',t.delivery.pickup.lat===39.4296&&t.delivery.dropoff.lat===39.42&&t.delivery.dropoff.lng===-77.41,JSON.stringify(t.delivery));
  ok('Customer tracking never returns the courier phone or last name',!/5550001111|Rider/.test(JSON.stringify(t)));
  ok('Courier on the way to the restaurant moves the order to stage 2',t.stage===2);
  ubStatus='dropoff'; Object.keys(H.cache).filter(k=>/^ubt_/.test(k)).forEach(k=>delete H.cache[k]);
  ok('Courier heading to the customer is stage 3',P({action:'rest_status',key}).stage===3);
  ubStatus='delivered'; Object.keys(H.cache).filter(k=>/^ubt_/.test(k)).forEach(k=>delete H.cache[k]);
  ok('Delivered is stage 4',P({action:'rest_status',key}).stage===4);
  ok('A wrong order key sees nothing',P({action:'rest_status',key:'a'.repeat(48)}).ok===false);
  ubStatus='pickup'; Object.keys(H.cache).filter(k=>/^ubt_/.test(k)).forEach(k=>delete H.cache[k]); }
ok('Bad delivery ids are refused',S({action:'restaurant_uber',site,refresh:true,id:'../x'}).ok!==true);
ok('Logged in the order sheet',/Uber Direct del_TEST123456/.test(H.sheets['Restaurant Orders'].rows.find(r=>r[2]===no)[4]));

// disconnect
ok('Owner can disconnect Uber',S({action:'restaurant_settings',uberOff:true}).ok&&P({action:'rest_config'}).uber===false&&!H.props.UBER_CLIENT_SECRET);

R.forEach(x=>console.log((x.c?'PASS ':'FAIL ')+x.n+(x.c?'':'  '+x.i.slice(0,600))));
console.log(R.filter(x=>x.c).length+'/'+R.length+' passed'); if(R.some(x=>!x.c)) process.exitCode=1;
