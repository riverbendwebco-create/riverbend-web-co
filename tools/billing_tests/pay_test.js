// Per-person commission (Team > Edit pay): an owner sets one salesperson's pay; others keep the standard settings.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load(); const S=b=>B.studio_(b);
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const users={}, mk=(email,name,role)=>{ users[email]={email,name,role,status:'active',gen:1}; const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+sha('s:'+t)]=JSON.stringify({e:email,x:Date.now()+36e5,g:1,t:false}); return t; };
const K=mk('kruz@x.com','Kruz Kitelinger','owner'), O=mk('owen@x.com','Owen Seffrood','sales'), A=mk('angel@x.com','Angel','sales');
H.props.AUTH_USERS=JSON.stringify(users);
let r=S({action:'team_commission',token:K,bStarter:20,bCustom:45,bPremium:70,setupPct:20,monthlyPct:20,months:0}); ok('Owner sets the standard pay',r.ok&&r.commission.setupPct===20);
r=S({action:'team_user_commission',token:O,email:'owen@x.com',setupPct:90,monthlyPct:90}); ok('A salesperson cannot change pay (not even their own)',r.error==='auth');
r=S({action:'team_user_commission',token:K,email:'owen@x.com',setupPct:30,monthlyPct:30,months:0,bStarter:20,bCustom:45,bPremium:70}); ok('Owner sets Owen\'s own pay',r.ok&&r.commission.setupPct===30&&r.commission.monthlyPct===30&&r.commission.bonus.custom===4500,JSON.stringify(r));
r=S({action:'team_user_commission',token:K,email:'owen@x.com',setupPct:150,monthlyPct:-5,months:0}); ok('Percentages stay between 0 and 100',r.ok&&r.commission.setupPct===100&&r.commission.monthlyPct===0);
S({action:'team_user_commission',token:K,email:'owen@x.com',setupPct:30,monthlyPct:30,months:0,bStarter:20,bCustom:45,bPremium:70});
r=S({action:'team_list',token:K}); const ow=r.users.find(u=>u.email==='owen@x.com'), an=r.users.find(u=>u.email==='angel@x.com');
ok('Team list shows Owen\'s own pay and Angel on standard',ow.pay&&ow.pay.monthlyPct===30&&an.pay===null&&r.commission.monthlyPct===20);
ok('Owen sees his own pay on his sales page',S({action:'sales_customers',token:O}).commission.monthlyPct===30);
ok('Angel sees the standard pay',S({action:'sales_customers',token:A}).commission.monthlyPct===20);
r=S({action:'team_user_commission',token:K,email:'owen@x.com',useDefault:true}); ok('Use standard settings removes Owen\'s own pay',r.ok&&r.commission===null&&S({action:'sales_customers',token:O}).commission.monthlyPct===20);
ok('Unknown person is refused',S({action:'team_user_commission',token:K,email:'nobody@x.com',setupPct:5}).error==='notfound');
// money: Owen's customer earns Owen's rate, Angel's customer earns the standard rate (owner view matches)
S({action:'team_user_commission',token:K,email:'owen@x.com',setupPct:0,monthlyPct:30,months:0,bStarter:20,bCustom:45,bPremium:70});
S({action:'team_commission',token:K,bStarter:20,bCustom:45,bPremium:70,setupPct:0,monthlyPct:20,months:0});
const sign=(tok,biz,ph,em)=>{ H.cache={}; B.doPost({postData:{contents:JSON.stringify({kind:'agreement',token:tok,fields:{'Plan Key':'starter-once','Plan':'x','Business':biz,'Owner':'A','Phone':ph,'Email':em,'Signed':'x'}})}}); const a=B.billAll_().find(x=>x.business===biz); H.cache={}; B.pay_({action:'pay_card',key:a.payKey.split('#')[1],consent:true,source:'cnon:card-nonce-ok'}); H.today='2026-11-18'; B.billLaunch_(a.id,'2026-11-18',true); return B.billGet_(a.id).charges.find(c=>c.kind==='prorated').amount; };
const pO=sign(O,'Owen Shop','5635550111','o1@b.co'), pA=sign(A,'Angel Shop','5635550112','a1@b.co');
const so=S({action:'sales_customers',token:O}).customers.find(c=>c.business==='Owen Shop'), sa=S({action:'sales_customers',token:A}).customers.find(c=>c.business==='Angel Shop');
ok('Owen earns his own 30% on his customer',so&&so.commission===2000+Math.round(pO*0.30),JSON.stringify(so)+' '+pO);
ok('Angel earns the standard 20% on hers',sa&&sa.commission===2000+Math.round(pA*0.20),JSON.stringify(sa)+' '+pA);
const ko=S({action:'sales_customers',token:K}).customers; ok('Owner view shows the same amount for each rep',ko.find(c=>c.business==='Owen Shop').commission===so.commission&&ko.find(c=>c.business==='Angel Shop').commission===sa.commission);
const PASS=R.filter(r=>r.c).length; R.forEach(r=>console.log((r.c?'PASS ':'FAIL ')+r.n+(r.c?'':' :: '+r.i))); console.log(PASS+'/'+R.length+' passed'); if(PASS!==R.length) process.exit(1);
