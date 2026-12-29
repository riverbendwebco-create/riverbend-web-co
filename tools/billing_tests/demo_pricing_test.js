// Pricing notes on a demo: saved privately, kept when the demo is edited, never public.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push([n,!!c,String(i)]);
const {B,H}=load(); const S=b=>B.studio_(b), sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const users={}, mk=(email,name,role)=>{ users[email]={email,name,role,status:'active',gen:1}; const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+sha('s:'+t)]=JSON.stringify({e:email,x:Date.now()+36e5,g:1,t:1}); return t; };
const O=mk('owen@x.com','Owen Seffrood','sales'); H.props.AUTH_USERS=JSON.stringify(users);
const slug=S({action:'save',token:O,demo:{name:'Price Test Nails',style:'lounge',private:{status:'Draft'}}}).slug;
const text='Plan 1: $1 down\nPlan 2: $2 a month';
ok('Refused without signing in',S({action:'demo_meta',slug,pricing:text}).error==='auth');
const r=S({action:'demo_meta',token:O,slug,pricing:text}); ok('A salesperson can save pricing, line breaks kept',r.ok&&r.pricing===text,JSON.stringify(r));
const g=S({action:'get',token:O,slug}).demo; ok('Pricing loads for signed-in team',g.private.pricing===text);
delete g.private.pricing; S({action:'save',token:O,slug,demo:g}); ok('Editing the demo keeps the pricing',S({action:'get',token:O,slug}).demo.private.pricing===text);
S({action:'demo_meta',token:O,slug,followUp:{date:'2026-12-30',note:'x'}}); ok('Setting a follow-up keeps the pricing',S({action:'get',token:O,slug}).demo.private.pricing===text);
const out=B.doGet({parameter:{action:'demo',slug}}); const pub=JSON.parse(out.getContent?out.getContent():typeof out==='string'?out:(out.text||out.t||JSON.stringify(out))); ok('Public demo loads and never includes the pricing',pub.ok&&!JSON.stringify(pub).includes('Plan 1'));
S({action:'demo_meta',token:O,slug,pricing:''}); ok('Pricing can be cleared',!S({action:'get',token:O,slug}).demo.private.pricing);
R.forEach(x=>console.log((x[1]?'PASS ':'FAIL ')+x[0]+(x[1]?'':' '+x[2]))); process.exit(R.every(x=>x[1])?0:1);
