// Studio assistant (studio_chat): Gemini picks tools, the server runs them with the signed-in person's permissions.
const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load(); const S=b=>B.studio_(b);
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
const users={}, mk=(email,name,role)=>{ users[email]={email,name,role,status:'active',gen:1}; const t=crypto.randomBytes(32).toString('hex'); H.props['AUTH_S_'+sha('s:'+t)]=JSON.stringify({e:email,x:Date.now()+36e5,g:1,t:false}); return t; };
const K=mk('kruz@x.com','Kruz Kitelinger','owner'), O=mk('owen@x.com','Owen Seffrood','sales'), P=mk('pat@x.com','Pat Rep','sales');
H.props.AUTH_USERS=JSON.stringify(users);
const T={today:'2026-12-15',hm:'10:00'};
const q=(tok,o={})=>S(Object.assign({action:'calls_query',token:tok},T,o));
const add=(tok,c)=>S({action:'calls_add',token:tok,call:c});
// seed
const seed=[['Alpha Pizza','5635550101','Dubuque, IA','Restaurant'],['Bravo Barber','5635550102','Madison, WI','Barber'],['Charlie Auto','3045550103','Morgantown, WV','Auto'],['Delta Diner','5635550104','Dubuque, Iowa','Restaurant'],['Echo Salon','5635550105','Somewhere','Salon']];
seed.forEach(s=>add(K,{name:s[0],phone:s[1],city:s[2],type:s[3]}));
let r=q(K); ok('Query returns every lead with server counts',r.ok&&r.total===5&&r.counts.all===5&&r.counts.new===5,JSON.stringify(r.counts));
ok('States are standardized to full names from "City, ST" and full names; unknown stays unknown',r.counts.states['Iowa']===2&&r.counts.states['Wisconsin']===1&&r.counts.states['West Virginia']===1&&r.counts.states['Unknown location']===1,JSON.stringify(r.counts.states));
ok('Row carries no big text (compact), but a preview field',r.rows.every(x=>x.research===undefined&&'preview' in x));
const id=n=>q(K,{filters:{q:n}}).rows[0].id;
const res=(code,j)=>({getResponseCode:()=>code,getContentText:()=>JSON.stringify(j)});
// demo to work on
// Fake Gemini: a scripted series of replies; records what the server sent
let script=[], sent=[];
H.fetch=(u,o)=>{ if(!/generativelanguage/.test(u)) return null; sent.push({u,body:o.payload?JSON.parse(o.payload):{},key:o.headers['x-goog-api-key']}); const nx=script.shift(); return nx||res(200,{candidates:[{content:{role:'model',parts:[{text:'ok'}]}}]}); };
const fc=(name,args)=>res(200,{candidates:[{content:{role:'model',parts:[{functionCall:{name,args}}]}}]});
const txt=t=>res(200,{candidates:[{content:{role:'model',parts:[{text:t}]}}]});
r=S(Object.assign({action:'studio_chat',token:O,messages:[{role:'me',text:'hi'}]},T)); ok('No key yet: tells the user (and that only an owner can add it)',r.error==='nokey'&&r.owner===false);
r=S({action:'studio_chat_key',token:O,key:'A'.repeat(39)}); ok('Salesperson cannot save the AI key',r.error==='auth');
script=[res(400,{error:{message:'API key not valid'}})]; r=S({action:'studio_chat_key',token:K,key:'B'.repeat(39)}); ok('A bad key is refused and not saved',r.error==='key'&&!H.props.GEMINI_KEY);
script=[txt('ok')]; r=S({action:'studio_chat_key',token:K,key:'AIzaGoodKey_'+'x'.repeat(27)}); ok('Owner saves a working key (checked with Google first)',r.ok&&H.props.GEMINI_KEY&&sent[sent.length-1].key===H.props.GEMINI_KEY);
// move a callback by chat
const alpha=id('Alpha');
script=[fc('find_business',{query:'alpha pizza'}),fc('set_followup',{kind:'call',id:alpha,date:'2026-12-18',time:'14:00',note:'Ask for Maria'}),txt('Moved Alpha Pizza to Friday, Dec 18 at 2 PM.')];
r=S(Object.assign({action:'studio_chat',token:O,messages:[{role:'me',text:'move alpha pizza callback to friday at 2, ask for maria'}]},T));
const g=S({action:'calls_get',token:O,id:alpha,today:T.today,hm:T.hm}).call;
ok('Chat moves a callback date (runs the real Calls action)',r.ok&&r.reply.includes('Alpha')&&g.follow&&g.follow.date==='2026-12-18'&&g.follow.time==='14:00',JSON.stringify(r)+JSON.stringify(g&&g.follow));
ok('Reports what it changed so the page can refresh',r.changed.length===1&&r.changed[0].kind==='call');
const fb=sent.find(x=>(x.body.contents||[]).some(c=>(c.parts||[]).some(p=>p.functionResponse&&p.functionResponse.name==='find_business')));
ok('find_business returns the lead to the AI',fb&&JSON.stringify(fb.body).includes('Alpha Pizza'));
ok('The AI is told today\'s date',JSON.stringify(sent[sent.length-1].body.systemInstruction).includes('2026-12-15'));
// a note on a call lead
script=[fc('add_note',{kind:'call',id:alpha,text:'Owner is Maria, prefers texts'}),txt('Added the note.')];
r=S(Object.assign({action:'studio_chat',token:O,messages:[{role:'me',text:'note on alpha: owner is Maria, prefers texts'}]},T));
const h=S({action:'calls_get',token:O,id:alpha,today:T.today,hm:T.hm});
ok('Chat adds a note to a call lead',r.ok&&JSON.stringify(h).includes('prefers texts'));
// permissions still apply: a lead assigned to someone else
const bravo=id('Bravo'); S({action:'calls_bulk',token:K,ids:[bravo],op:'assign',to:'pat@x.com'});
script=[fc('set_followup',{kind:'call',id:bravo,date:'2026-12-20'}),txt('I could not change that one.')];
r=S(Object.assign({action:'studio_chat',token:O,messages:[{role:'me',text:'move bravo to the 20th'}]},T));
const gb=S({action:'calls_get',token:K,id:bravo,today:T.today,hm:T.hm}).call;
ok('Same permission checks as the buttons (lead assigned to Pat is not changed by Owen)',r.ok&&r.changed.length===0&&!(gb.follow&&gb.follow.date==='2026-12-20'));
ok('Not signed in is refused',S(Object.assign({action:'studio_chat',messages:[{role:'me',text:'hi'}]},T)).error==='auth');
script=[1,2,3,4,5].map(()=>res(429,{error:{message:'quota'}})); r=S(Object.assign({action:'studio_chat',token:K,messages:[{role:'me',text:'hi'}]},T)); ok('Free-plan limit hit: friendly message',r.error==='busy');
script=[res(503,{error:{message:'overloaded'}}),txt('Hello there.')]; r=S(Object.assign({action:'studio_chat',token:K,messages:[{role:'me',text:'hi'}]},T)); ok('Overloaded model: falls over to the next model and answers',r.ok&&r.reply==='Hello there.');
const PASS=R.filter(r=>r.c).length; R.forEach(r=>console.log((r.c?'PASS ':'FAIL ')+r.n+(r.c?'':' :: '+r.i))); console.log(PASS+'/'+R.length+' passed'); if(PASS!==R.length) process.exit(1);

