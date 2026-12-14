const {load}=require('./harness'); const crypto=require('crypto');
const R=[]; const ok=(n,c,i='')=>R.push({n,c:!!c,i:String(i)});
const {B,H}=load(); H.today='2026-11-23';
const call=b=>{ H.cache.auth_rate='0'; return B.doPost({postData:{contents:JSON.stringify(b)}}); }, J=r=>JSON.parse(r.text);
const A=b=>J(call(b)), S=b=>B.studio_(b);
const dk=(pw,salt)=>crypto.pbkdf2Sync(pw,salt,1000,32,'sha256').toString('hex'); // browser uses 600,000 rounds
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; const b32=s=>{let bits='';for(const c of s) bits+=B32.indexOf(c).toString(2).padStart(5,'0'); const o=[]; for(let i=0;i+8<=bits.length;i+=8) o.push(parseInt(bits.substr(i,8),2)); return Buffer.from(o); };
const totp=(sec,off=0)=>{ const c=Math.floor(Date.now()/30000)+off, m=Buffer.alloc(8); m.writeBigUInt64BE(BigInt(c)); const h=crypto.createHmac('sha1',b32(sec)).update(m).digest(), o=h[19]&15; return String(((h.readUInt32BE(o)&0x7fffffff)%1000000)).padStart(6,'0'); };
// owner invites (bootstrap a first owner directly)
const users={}; users['kruz@x.com']={email:'kruz@x.com',name:'Kruz Kitelinger',role:'owner',status:'invited',gen:1}; H.props.AUTH_USERS=JSON.stringify(users);
// setup link: simulate team invite flow by using the internal sender through a resend after making an owner session later; for the first owner write a setup token like authSendLink_ does
const link=crypto.randomBytes(32).toString('hex'); const u0=JSON.parse(H.props.AUTH_USERS); u0['kruz@x.com'].setupHash=crypto.createHash('sha256').update('setup:'+link).digest('hex'); u0['kruz@x.com'].setupExp=Date.now()+1e6; H.props.AUTH_USERS=JSON.stringify(u0);
let r=A({action:'auth_link_info',kind:'setup',link}); ok('Setup link shows who it is for',r.ok&&r.email==='kruz@x.com'&&r.owner);
const salt=r.salt; r=A({action:'auth_set_password',kind:'setup',link,salt,dk:dk('Correct-Horse-9',salt)});
ok('Owner sets their own password from the setup link',r.ok);
ok('Setup link works only once',!A({action:'auth_set_password',kind:'setup',link,salt,dk:dk('x',salt)}).ok);
const stored=JSON.parse(H.props.AUTH_USERS)['kruz@x.com'];
ok('Stored: unique salts and a hash only (no password, no reversible data)',stored.hash&&stored.sSalt&&stored.cSalt===salt&&!JSON.stringify(stored).includes('Correct-Horse'));
r=A({action:'auth_prelogin',email:'kruz@x.com'}); ok('Prelogin returns the account salt',r.salt===salt);
const fake=A({action:'auth_prelogin',email:'nobody@x.com'}); ok('Unknown email gets a believable salt (does not reveal accounts)',/^[a-f0-9]{32}$/.test(fake.salt)&&fake.salt===A({action:'auth_prelogin',email:'nobody@x.com'}).salt);
ok('Wrong password refused',A({action:'auth_login',email:'kruz@x.com',dk:dk('wrong',salt)}).error==='badlogin');
r=A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt)});
ok('Owner first sign-in must set up the authenticator (no session yet)',r.ok&&r.step==='mfa_enroll'&&!r.token&&/^otpauth:\/\/totp\//.test(r.uri));
ok('Wrong authenticator code refused at setup',A({action:'auth_mfa_enroll',pending:r.pending,code:'000000'}).error==='badcode');
const sec=r.secret; let e=A({action:'auth_mfa_enroll',pending:r.pending,code:totp(sec),trust:true});
ok('Authenticator set up: session created, 8 recovery codes shown once',e.ok&&e.token&&e.recovery.length===8&&e.user.role==='owner');
const kruzTok=e.token, rec=e.recovery;
ok('Recovery codes stored only as hashes',!JSON.stringify(JSON.parse(H.props.AUTH_USERS)).includes(rec[0].replace('-','')));
H.cache={};
r=A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt)}); ok('Later sign-in asks for the code',r.step==='mfa');
ok('Same code cannot be reused (replay blocked)',A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt),code:totp(sec)}).error==='badcode');
ok('Next code works',A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt),code:totp(sec,1)}).ok);
H.cache={}; r=A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt),recovery:rec[0]});
ok('Recovery code works once',r.ok&&r.token&&A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt),recovery:rec[0]}).error==='badcode');
const sess=Object.keys(H.props).filter(k=>k.startsWith('AUTH_S_'));
ok('Sessions stored as hashes of the token, with expiry',sess.length>=1&&!sess.some(k=>k.includes(kruzTok))&&JSON.parse(H.props[sess[0]]).x>Date.now());
ok('Trusted device session lasts about 30 days',sess.map(k=>JSON.parse(H.props[k])).some(x=>x.t&&x.x-Date.now()>29*864e5));
// lockout
H.cache={}; for(let i=0;i<6;i++) A({action:'auth_login',email:'kruz@x.com',dk:dk('bad'+i,salt)});
ok('Account locks for 15 minutes after 6 wrong tries',A({action:'auth_login',email:'kruz@x.com',dk:dk('Correct-Horse-9',salt)}).error==='locked');
H.cache={};
// owner invites Rayald and Owen
ok('Owner invites a second owner',S({action:'team_invite',token:kruzTok,email:'rayald@x.com',name:'Rayald Ally',role:'owner'}).ok);
ok('Owner invites a salesperson',S({action:'team_invite',token:kruzTok,email:'owen@x.com',name:'Owen Seffrood',role:'sales'}).ok);
const inv=H.mails.filter(m=>/Set up your Riverbend account/.test(m.subject));
ok('Invites are setup links, never passwords',inv.length===2&&inv.every(m=>/\/login\/#setup=[a-f0-9]{64}/.test(m.body)&&!/password:/i.test(m.body)));
const owenLink=inv.find(m=>m.to==='owen@x.com').body.match(/setup=([a-f0-9]{64})/)[1];
r=A({action:'auth_link_info',kind:'setup',link:owenLink}); A({action:'auth_set_password',kind:'setup',link:owenLink,salt:r.salt,dk:dk('Owen-Pass-123',r.salt)});
r=A({action:'auth_login',email:'owen@x.com',dk:dk('Owen-Pass-123',r.salt)});
ok('Salesperson signs in with password only',r.ok&&r.token&&r.user.role==='sales');
const owenTok=r.token;
// ---- Call alert: fake salesperson Owen taps a phone number on the Calls list ----
H.cache={};
const added=S({action:'calls_add',token:owenTok,call:{name:'Test Shop WV',phone:'(304) 555-0142',city:'Morgantown, WV',source:'Manual'}});
ok('Owen adds a number to the Calls list',added.ok);
const list=S({action:'calls_list',token:owenTok}); const callId=(list.calls.find(c=>c.name==='Test Shop WV')||{}).id;
ok('Number is on the Calls list',!!callId);
H.mails.length=0;
const t0=S({action:'calls_dial',token:owenTok,id:callId});
ok('Owen taps the number: accepted',t0.ok&&!t0.dup,JSON.stringify(t0));
const m=H.mails.filter(x=>/^Call:/.test(x.subject));
ok('Exactly one alert email is sent',m.length===1,H.mails.map(x=>x.subject).join(' | '));
ok('Email goes only to the owner address',m.length===1&&m[0].to==='riverbendwebco@gmail.com');
ok('Email names who tapped (Owen Seffrood and his email)',m.length&&/Owen Seffrood/.test(m[0].body)&&/owen@x\.com/.test(m[0].body));
ok('Email names the business and the number',m.length&&/Test Shop WV/.test(m[0].body)&&/\(304\) 555-0142/.test(m[0].body));
ok('Email shows the date and time in Central',m.length&&/Central/.test(m[0].body),m[0]&&m[0].body);
const cs=H.sheets['Call Clicks']; ok('Tap saved in the Call Clicks tab',cs&&cs.rows.length===2&&cs.rows[1][1]==='Owen Seffrood'&&cs.rows[1][3]==='Test Shop WV',JSON.stringify(cs&&cs.rows));
const t1=S({action:'calls_dial',token:owenTok,id:callId});
ok('Double tap within 2 minutes does not send a second email',t1.dup&&H.mails.filter(x=>/^Call:/.test(x.subject)).length===1);
H.cache={}; H.mails.length=0;
const t2=S({action:'calls_dial',token:kruzTok,id:callId});
ok('Owner tapping is logged but not emailed',t2.ok&&H.mails.filter(x=>/^Call:/.test(x.subject)).length===0&&H.sheets['Call Clicks'].rows.length===3);
ok('Bad call id is refused',S({action:'calls_dial',token:owenTok,id:'nope'}).error==='notfound');
ok('Not signed in is refused',S({action:'calls_dial',id:callId}).error==='auth');
{ const l2=S({action:'calls_list',token:owenTok}).calls.find(c=>c.id===callId); ok('Calls list shows who tapped last and when',l2&&l2.dialBy==='Kruz Kitelinger'&&!!l2.dialAt,JSON.stringify(l2)); }
{ H.cache={}; const t3=S({action:'calls_dial',token:owenTok,id:callId}); const l3=S({action:'calls_list',token:owenTok}).calls.find(c=>c.id===callId); ok('Owen tap stamps his name and time on the row',t3.dialBy==='Owen Seffrood'&&l3.dialBy==='Owen Seffrood'&&Math.abs(new Date(l3.dialAt)-Date.now())<5000,JSON.stringify(l3)); }
{ const l4=S({action:'calls_list',token:owenTok}).calls.find(c=>c.id===callId); ok('Tap count adds up (Owen, owner, Owen again = 3 taps; double tap not counted)',l4.taps===3,JSON.stringify(l4)); }
{ const l5=S({action:'calls_list',token:owenTok}).calls.find(c=>c.id===callId); const who=(l5.tapLog||[]).map(t=>t.who); ok('Row keeps a time for every caller (Owen and Kruz both listed)',who.includes('Owen Seffrood')&&who.includes('Kruz Kitelinger')&&l5.tapLog.every(t=>!isNaN(new Date(t.at))),JSON.stringify(l5.tapLog)); }
console.log("--- email body ---\n"+m[0].subject+"\n"+m[0].body+"\n---");R.filter(x=>x.c===false).forEach(x=>console.log("FAIL "+x.n));
console.log(R.filter(x=>x.c).length+'/'+R.length+' passed');
