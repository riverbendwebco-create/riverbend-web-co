// Calls v2: server-side queries, history, follow-ups, assignment, reservations, Do Not Call, bulk actions, demo link, performance, goals, script.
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
r=q(K,{filters:{q:'bravo'}}); ok('Search by name',r.total===1&&r.rows[0].name==='Bravo Barber');
r=q(K,{filters:{q:'555-0103'.replace('-','')}}); ok('Search by phone digits',r.total===1&&r.rows[0].name==='Charlie Auto',JSON.stringify(r.rows&&r.rows.map(x=>x.name)));
r=q(K,{filters:{state:'Iowa',type:'Restaurant'}}); ok('Filters combine (state + category)',r.total===2);
r=q(K,{sort:'az',pageSize:10}); ok('Sort A to Z',r.rows[0].name==='Alpha Pizza'&&r.rows[4].name==='Echo Salon');
r=q(K,{sort:'za'}); ok('Sort Z to A',r.rows[0].name==='Echo Salon');
r=q(K,{pageSize:10,page:1}); const ids=q(K,{idsOnly:true}); ok('idsOnly lists id and name for the whole filtered set',ids.ids.length===5&&ids.ids[0].id&&ids.ids[0].name);
r=q(K,{pageSize:10,sort:'state'}); ok('Sort by state',r.rows[0].state==='Iowa');
const idOf=n=>q(K,{filters:{q:n}}).rows[0].id;
const alpha=idOf('Alpha'), bravo=idOf('Bravo'), charlie=idOf('Charlie'), delta=idOf('Delta'), echo=idOf('Echo');
// duplicates
r=add(K,{name:'Alpha Pizza Dubuque',phone:'(563) 555-0101'}); ok('Same phone and similar name is a duplicate (existing named in the answer)',r.already===true&&r.existing.id===alpha&&r.sameBusiness===true);
r=add(K,{name:'Totally Different Shop',phone:'563-555-0101'}); ok('Same phone but a different business is held back until confirmed',r.already===true&&r.sameBusiness===false);
r=add(K,{name:'Totally Different Shop',phone:'563-555-0101',force:true}); ok('Confirmed shared number is added',r.ok&&!r.already&&r.id);
S({action:'calls_remove',token:K,id:r.id});
ok('Bad phone and bad email refused',add(K,{name:'X',phone:'123'}).error==='phone'&&add(K,{name:'X',phone:'5635550999',email:'nope'}).error==='email');
// logging + history
r=S({action:'calls_log',token:O,id:alpha,outcome:'Voicemail',note:'Left a message'}); ok('Owen logs a voicemail',r.ok);
r=S({action:'calls_log',token:O,id:alpha,outcome:'Call back',note:'Wants Friday',followUp:{date:'2026-12-14',time:'09:00',note:'Ask for Maria',contact:'Maria'}}); ok('Second attempt on the same business is recorded',r.ok);
let g=S({action:'calls_get',token:O,id:alpha,today:T.today,hm:T.hm}).call;
ok('History keeps both attempts (never overwritten), newest first',g.history.filter(h=>h.type==='call').length===2&&g.history[0].outcome==='Call back'&&g.history[1].outcome==='Voicemail'&&g.attempts===2,JSON.stringify(g.history));
ok('Follow-up saved and shows as overdue (yesterday)',g.follow&&g.follow.date==='2026-12-14'&&g.followState==='overdue'&&g.status==='Call back');
r=q(K,{filters:{follow:'overdue'}}); ok('Overdue queue finds it',r.total===1&&r.rows[0].id===alpha&&q(K).counts.follow.overdue===1);
// legacy note-date callbacks still show as follow-ups
r=add(K,{name:'Legacy Cafe',phone:'5635550777',city:'Dubuque, IA'}); const legacy=r.id;
S({action:'calls_log',token:K,id:legacy,outcome:'Call back',note:'call back 12/16 at 2pm'});
g=S({action:'calls_get',token:K,id:legacy,today:T.today,hm:T.hm}).call; ok('A date written in a note is read as a follow-up',g.follow&&g.follow.date==='2026-12-16'&&g.follow.time==='14:00'&&g.follow.legacy===true&&g.followState==='upcoming',JSON.stringify(g.follow));
// unrelated edit does not remove a callback
r=S({action:'calls_update',token:K,id:alpha,fields:{email:'maria@alpha.com',website:'alpha.com'}}); g=S({action:'calls_get',token:K,id:alpha,today:T.today,hm:T.hm}).call;
ok('Editing unrelated details keeps the scheduled callback',r.ok&&g.follow&&g.follow.date==='2026-12-14'&&g.email==='maria@alpha.com');
ok('Edit is recorded in history',g.history.some(h=>h.type==='edit'&&/email/.test(h.note)));
r=S({action:'calls_log',token:O,id:alpha,outcome:'Wants demo',note:'Yes please'}); g=S({action:'calls_get',token:O,id:alpha,today:T.today,hm:T.hm}).call;
ok('A new outcome resolves the old callback but keeps all history',g.status==='Wants demo'&&!g.follow&&g.history.filter(h=>h.type==='call').length===3);
ok('Called is an accepted outcome',S({action:'calls_log',token:O,id:bravo,outcome:'Called'}).ok&&q(K).counts.called===1);
ok('Unknown outcome refused',S({action:'calls_log',token:O,id:bravo,outcome:'Nope'}).error==='outcome');
// notes
r=S({action:'calls_note',token:P,id:charlie,text:'Owner is Sam, best after 3'}); g=S({action:'calls_get',token:P,id:charlie,today:T.today,hm:T.hm}).call; ok('Note composer adds a timestamped note without logging a call',r.ok&&g.history.some(h=>h.type==='note'&&/Sam/.test(h.note))&&g.attempts===0);
// assignment + ownership enforced by the backend
r=S({action:'calls_bulk',token:O,ids:[charlie],op:'assign',to:'owen@x.com'}); ok('Salesperson can claim an unassigned lead for themselves',r.done===1);
r=S({action:'calls_bulk',token:O,ids:[delta],op:'assign',to:'pat@x.com'}); ok('Salesperson cannot assign to someone else',r.error==='auth');
r=S({action:'calls_log',token:P,id:charlie,outcome:'Voicemail'}); ok('Another rep cannot log a call on a lead assigned to Owen (backend rule)',r.error==='assigned');
r=S({action:'calls_log',token:K,id:charlie,outcome:'Voicemail'}); ok('An owner can',r.ok);
r=S({action:'calls_bulk',token:K,ids:[charlie,delta],op:'assign',to:'pat@x.com'}); ok('Owner reassigns several leads at once',r.done===2);
r=q(K,{filters:{team:'pat@x.com'}}); ok('Filter by employee',r.total===2);
r=q(P,{filters:{team:'mine'}}); ok('My Leads uses the signed-in account',r.total===2&&q(P).counts.team.mine===2);
ok('Unassigned filter',q(K,{filters:{team:'none'}}).total===q(K).counts.team.none);
ok('Reassign to someone who is not on the team refused',S({action:'calls_bulk',token:K,ids:[delta],op:'assign',to:'ghost@x.com'}).error==='assignee');
// reservations
r=S({action:'calls_reserve',token:P,id:echo}); ok('Reserve a lead',r.ok);
r=S({action:'calls_reserve',token:O,id:echo}); ok('Second person cannot reserve it',r.error==='reserved'&&/Pat Rep|pat@x.com/.test(r.by));
r=S({action:'calls_log',token:O,id:echo,outcome:'Voicemail'}); ok('Logging on a reserved lead is refused for others (backend)',r.error==='reserved');
r=q(O,{eligible:true,filters:{}}); ok('Calling queue skips leads held by others',!r.rows.some(x=>x.id===echo));
H.props.x=1; // expire reservation: edit sheet cell
{ const sh=H.sheets.Calls; const row=sh.rows.findIndex(x=>x[1]===echo); sh.rows[row][30]=new Date(Date.now()-16*60000); }
ok('A reservation expires by itself (closed tab never locks a lead)',S({action:'calls_reserve',token:O,id:echo}).ok);
ok('Release works',S({action:'calls_reserve',token:O,id:echo,release:true}).ok&&S({action:'calls_reserve',token:P,id:echo}).ok);
S({action:'calls_reserve',token:P,id:echo,release:true});
// Do Not Call
r=S({action:'calls_dnc',token:P,id:echo,on:true,note:'Asked us to stop'}); ok('Anyone can record Do Not Call',r.ok);
{ const c=q(K).counts; ok('DNC is separate from Lost and excluded from every queue',c.dnc===1&&q(K,{queue:'dnc'}).total===1&&q(K,{queue:'all'}).rows.every(x=>x.id!==echo),JSON.stringify([c.dnc,c.new,c.all,q(K,{queue:'dnc'}).total])); }
ok('Calling mode / eligible queue never includes DNC',!q(K,{eligible:true}).rows.some(x=>x.id===echo));
ok('A call cannot be logged on a DNC lead',S({action:'calls_log',token:K,id:echo,outcome:'Voicemail'}).error==='dnc');
ok('Salesperson cannot lift DNC',S({action:'calls_dnc',token:P,id:echo,on:false}).error==='auth');
ok('DNC row cannot be deleted (archive instead) and survives re-import of the same number',S({action:'calls_remove',token:K,id:echo}).error==='dnc'&&add(K,{name:'Echo Salon',phone:'5635550105'}).already===true);
ok('Bulk remove skips DNC rows',S({action:'calls_bulk',token:K,ids:[echo],op:'remove'}).skipped===1);
ok('Owner can lift DNC',S({action:'calls_dnc',token:K,id:echo,on:false}).ok&&q(K).counts.dnc===0);
// bulk
ok('Bulk archive is owner-only',S({action:'calls_bulk',token:O,ids:[echo],op:'archive'}).error==='auth');
r=S({action:'calls_bulk',token:K,ids:[echo],op:'archive'}); ok('Owner archives (reversible)',r.done===1&&q(K).counts.all===5&&q(K,{queue:'archived'}).total===1);
ok('Archived leads leave the queues but the same number is still a duplicate',q(K).counts.new===1&&add(K,{name:'Echo Salon',phone:'5635550105'}).already===true);
ok('Restore from archive',S({action:'calls_bulk',token:K,ids:[echo],op:'unarchive'}).done===1);
r=S({action:'calls_bulk',token:O,ids:[bravo,alpha],op:'status',status:'Lost'}); ok('Bulk status change works and is not counted as a call',r.done===2&&S({action:'calls_get',token:O,id:bravo,today:T.today,hm:T.hm}).call.history.some(h=>h.type==='status'));
r=S({action:'calls_bulk',token:O,ids:[delta],op:'status',status:'Lost'}); ok('Bulk status respects assignment (Delta is Pat\'s)',r.skipped===1&&r.done===0);
r=S({action:'calls_bulk',token:K,ids:[delta],op:'followup',followUp:{date:'2026-12-20',time:'10:30',note:'Check in'}}); g=S({action:'calls_get',token:K,id:delta,today:T.today,hm:T.hm}).call; ok('Bulk follow-up sets Call back + date',r.done===1&&g.status==='Call back'&&g.follow.date==='2026-12-20');
r=S({action:'calls_bulk',token:K,ids:[legacy],op:'remove'}); ok('Remove permanently deletes only the Calls row (history stays)',r.done===1&&q(K,{filters:{q:'Legacy'}}).total===0&&H.sheets['Call History'].rows.some(x=>x[1]===legacy));
ok('Salesperson cannot bulk remove',S({action:'calls_bulk',token:O,ids:[delta],op:'remove'}).error==='auth');
ok('Empty bulk refused',S({action:'calls_bulk',token:K,ids:[],op:'status',status:'Lost'}).error==='none');
// demo link
r=S({action:'calls_demo_check',token:O,id:alpha}); ok('Demo check: nothing linked yet',r.ok&&!r.linked);
H.sheets.Demos=H.sheets.Demos||{rows:[]}; 
// permissions on owner-only actions
ok('Goals can be set by owners only',S({action:'calls_goals_set',token:O,goals:{team:{calls:500}}}).error==='auth'&&S({action:'calls_goals_set',token:K,goals:{team:{calls:500,demos:10},people:{'owen@x.com':{calls:120}}}}).ok);
ok('Goals read back',S({action:'calls_goals',token:O}).goals.team.calls===500);
ok('Script can be edited by owners only',S({action:'calls_script_set',token:O,sections:{opening:'x'}}).error==='auth'&&S({action:'calls_script_set',token:K,sections:{opening:'Hi {{business}}',closing:'Thanks'}}).ok);
ok('Script reads back for the team',S({action:'calls_script',token:O}).script.sections.opening==='Hi {{business}}');
// performance
const day0=new Date(Date.now()-864e5).toISOString(), day1=new Date(Date.now()+864e5).toISOString();
r=S({action:'calls_perf',token:K,from:day0,to:day1,buckets:{today:day0,week:day0,month:day0}});
ok('Performance counts recorded call attempts from history (not lead status)',r.ok&&r.totals.attempts===6,JSON.stringify(r.totals));
ok('Unique businesses are separate from attempts',r.totals.unique<r.totals.attempts&&r.totals.unique>=3,JSON.stringify(r.totals));
ok('Voicemail is not a conversation (rates use conversations, with denominators)',r.rates.conversations===r.totals.attempts-r.totals.voicemails&&r.rates.attempts===r.totals.attempts);
ok('Team table lists each employee',r.team.some(t=>t.email==='owen@x.com'&&t.calls>=3));
ok('Won / customer rates are all-time and labelled by data (none yet)',r.allTime.linkedDemos===0&&r.allTime.leadToCustomer===0||r.allTime.leadToCustomer===null||r.allTime.leadToCustomer===0);
ok('Goal progress comes back with this week actuals',r.goals.week.calls===6&&r.goals.team.calls===500);
r=S({action:'calls_perf',token:O,from:day0,to:day1,who:'kruz@x.com',buckets:{}}); ok('A salesperson only ever sees their own numbers (who= is ignored)',r.ok&&r.team.every(t=>t.email==='owen@x.com')&&r.who==='owen@x.com');
ok('Bad range refused',S({action:'calls_perf',token:K,from:day1,to:day0}).error==='range');
// auth
ok('No session is refused',S({action:'calls_query'}).error==='auth'&&S({action:'calls_get',id:alpha}).error==='auth');
{ const before=q(O).total, cb=q(O).counts.all; S({action:'calls_log',token:O,id:echo,outcome:'Lost',note:'no'}); const a=q(O,{queue:'all'}), l=q(O,{queue:'Lost'}); ok('Lost leads leave All Leads and sit only in Lost',a.total===before-1&&a.counts.all===cb-1&&!a.rows.some(r=>r.id===echo)&&l.rows.some(r=>r.id===echo)); }
// sync preview
H.sheets.Prospects=H.sheets.Prospects||{rows:[]};
const lp=B.studio_({action:'calls_sync',token:K,dryRun:true}); ok('Pull from leads preview counts without writing',lp.ok&&lp.dryRun===true&&lp.added===0&&typeof lp.available==='number');
// legacy list shape still works for agents and hides DNC/archived
const ll=S({action:'calls_list',token:K}); ok('Legacy calls_list still works (same shape) for agents and old tools',ll.ok&&Array.isArray(ll.calls)&&ll.calls[0].name&&'dialAt' in ll.calls[0]&&ll.outcomes.includes('Called'));
// existing 17 columns untouched
{ const row=H.sheets.Calls.rows.find(x=>x[1]===alpha); ok('The original 17 columns keep their meaning (status, attempts, last call, called by)',row[7]==='Lost'&&row[10]===3&&row[11]==='Owen Seffrood'&&row[3]==='5635550101',JSON.stringify(row.slice(0,13))); }
R.forEach(r=>console.log((r.c?'PASS ':'FAIL ')+r.n+(r.c?'':'  ['+r.i.slice(0,300)+']'))); console.log(R.filter(r=>r.c).length+'/'+R.length+' passed');
process.exit(R.every(r=>r.c)?0:1);
