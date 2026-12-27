// Run from the site root with node tests/matching.mjs. All records here are synthetic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(path,'utf8');
const elements=new Map(),data=new Map(),events={};
for(const m of read('index.html').matchAll(/id="([^"]+)"/g)){
 elements.set('#'+m[1],{value:'',innerHTML:'',open:false,querySelector(){return {}},showModal(){this.open=true},close(){this.open=false},addEventListener(){},classList:{add(){},remove(){}}});
}
const doc={querySelector:s=>elements.get(s),addEventListener:(k,fn)=>events[k]=fn};
const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const ctx=vm.createContext({assert,console,crypto,atob,btoa,document:doc,sessionStorage:storage,window:{scrollTo(){}},setTimeout(){},clearTimeout(){},structuredClone});
for(const [,name] of read('index.html').matchAll(/<script src="\.\/([\w.-]+)(?:\?v=\d+)?"/g)){
 vm.runInContext(read(name),ctx,{filename:name});
}
const test=script=>vm.runInContext(script,ctx);
ctx.documentHandler=events.click;
elements.set('#connectionStatus',{textContent:''});
await test(`
(async()=>{
 let next='';
 window.location={protocol:'http:',hostname:'peerpick.study',replace(url){next=url}};
 render();
 assert($('#intro').textContent.includes('HTTPS'));
 await assert.rejects(requestAPI('/v1/ratings'),/HTTPS required/);
 showConnection();
 assert.equal(next,'https://peerpick.study/');
 assert(!modal.open);
 window.location.protocol='https:';
 const saved=requestAPI;
 requestAPI=async()=>{throw Error('offline')};
 showConnection();
 assert(modal.innerHTML.includes('Checking the server'));
 await checkReviews();
 assert(modal.innerHTML.includes('Try again'));
 assert(accountActions.has('retryKse'));
 requestAPI=async()=>({enabled:true,verifiedOnly:true,minimum:3,ratings:[]});
 await feedbackClick('retryKse','',{disabled:false});
 assert(modal.innerHTML.includes('data-a="startKse"'));
 assert(!modal.innerHTML.includes('connectionStatus'));
 modal.close();requestAPI=saved;delete window.location;
 console.log('PASS HTTP cannot send Hub data, loading dialog updates and offline retry restores sign-in.');
})()`);
elements.delete('#connectionStatus');
await test(`
(async()=>{
 const oldAPI=requestAPI;
 const fakeHistory=Array.from({length:7},(_,i)=>({title:'Course '+i,discipline_code:'DEMO'+i,state:'enrolled',year:2024,term:1}));
 const source={data:{history:fakeHistory,terms:[{}],scopes:['courses','schedule'],electives:{session:'Test round',open:true,courses:[{title:'Applied Stochastic Processes',discipline_code:'MATH200',state:'open_for_enrollment',ects:4}]}},
 reviewable:fakeHistory.slice(0,6).map(x=>({course:x.discipline_code,year:2024,term:1,proof:'not-a-real-proof',mine:null})),token:'simulated',expires:Date.now()+200000,pendingIndex:'simulated-index'};
 const marks={interest:4,difficulty:2,workload:3,usefulness:4};
 let stored=new Map(),reads=0,offline=false,indexCalls=0,required=5,verified=true;
 const oldQuery=modal.querySelector;
 modal.querySelector=()=>({value:4});
 requestAPI=async (path,body,auth)=>{
  if(path==='/v1/ratings'){
   if(offline)throw Error('offline');
   if(auth)reads++;
   return {minimum:3,verifiedOnly:true,enabled:true,ratings:[],unlocked:stored.size>=required,requiredReviews:required,eligibilityVerified:verified,
    own:[...stored.entries()].map(([course,v])=>({course,...v}))};
  }
  assert(auth);
  if(path==='/v1/index'){
   assert(stored.size>=required);assert.equal(body.pendingIndex,'simulated-index');indexCalls++;
   return {history:fakeHistory.map(()=>({})),electives:[{semantic:{source:'syllabus',v:goalVectors['@quant']}}]};
  }
  if(path==='/v1/personal'){assert(stored.size>=required);return {matches:[],minimum:3,sharing:false}}
  assert.equal(path,'/v1/review');assert.equal(body.proof,'not-a-real-proof');
  if(body.action==='remove')stored.delete(body.course);else stored.set(body.course,body.scores);
  return {mine:stored.get(body.course)||null};
 };
 await checkReviews();
 assert(needsReviews());assert($('#finder').hidden);assert(!$('#cards').innerHTML);
 assert($('#reviewGate').innerHTML.includes('Sign in with KSE Hub'));
 const click=a=>documentHandler({target:{closest(){return {dataset:{a}}}}});
 await click('profile');assert(!modal.open);
 access=structuredClone(source);
 access.reviewable.forEach(r=>r.mine=marks);
 state.myRatings={fake:marks};
 await checkReviews(true);
 assert(needsReviews());assert.equal(gateCount(),0);
 assert(!$('#reviewGate').innerHTML.includes('DEMO6'));assert(!$('#reviewGate').innerHTML.includes('not-a-real-proof'));
 assert(!$('#cards').innerHTML);
 await click('saved');assert($('#finder').hidden);
 applyGoal('I want to become a quant');assert(!hasGoal());
 assert.equal(indexCalls,0);
 access.reviewable=access.reviewable.slice(0,2);render();
 assert(needsReviews());assert($('#reviewGate').innerHTML.includes('Sign in again'));
 access=structuredClone(source);
 for(let i=0;i<3;i++)stored.set('DEMO'+i,marks);
 await checkReviews();assert(needsReviews());assert.equal(gateCount(),3);
 assert($('#reviewGate').innerHTML.includes('3 / 5'));
 await gateAction('accessLang','uk',{});assert($('#reviewGate').innerHTML.includes('Оцінено курсів'));
 reviewDialog('DEMO3',true);assert(modal.innerHTML.includes('Цікавість'));
 assert(modal.innerHTML.includes('name="courseTag"'));
 const options=['reading','coding','practice','projects'].map((value,i)=>({value,checked:i<3}));
 modal.querySelectorAll=()=>options;
 assert.deepEqual(selectedTags(),['reading','coding','practice']);assert(options[3].disabled);
 options[1].checked=false;selectedTags();assert(!options[3].disabled);
 delete modal.querySelectorAll;
 await sendRating('DEMO3','save',{});assert.equal(gateCount(),4);assert(needsReviews());
 await sendRating('DEMO3','save',{});assert.equal(gateCount(),4);assert(needsReviews());
 reviewDialog('DEMO4',true);await sendRating('DEMO4','save',{});
 assert(!needsReviews());assert.equal(gateCount(),5);assert.equal(indexCalls,1);assert(picks);
 assert($('#cards').innerHTML.includes('Applied Stochastic Processes'));assert(!$('#finder').hidden);
 assert(modal.innerHTML.includes('Вітаємо у PeerPick'));modal.close();
 applyGoal('Хочу стати квантом');assert(hasGoal());
 await checkReviews();assert.equal(indexCalls,1);
 await sendRating('DEMO4','remove',{});
 assert(needsReviews());assert.equal(gateCount(),4);assert($('#finder').hidden);assert(!$('#cards').innerHTML);
 offline=true;await checkReviews();assert(needsReviews());assert($('#reviewGate').innerHTML.includes('Не вдалося'));
 offline=false;stored.set('DEMO4',marks);await checkReviews();assert(!needsReviews());
 resetConnection();render();assert(needsReviews());assert.equal(gateCount(),0);assert(!$('#cards').innerHTML);
 sessionStorage.removeItem('peerpick.lang');goalLocale='en';delete state.myRatings;
 // Apply only server-confirmed reductions, including a genuine empty history.
 for(const count of [0,1,2,3,4,5,6]){
  stored.clear();indexCalls=0;
  access=structuredClone(source);
  access.reviewable=access.reviewable.slice(0,count);
  required=Math.min(count,5);
  if(count===0)delete access.pendingIndex;
  for(let i=0;i<required-1;i++)stored.set('DEMO'+i,marks);
  await checkReviews(true);
  assert.equal(reviewTarget(),required);
  if(count){
   assert(needsReviews());
   const ui=$('#reviewGate').innerHTML;
   assert(ui.includes('Rate '+required+(required===1?' course ':' courses ')+'to unlock PeerPick'));
   assert(ui.includes((required-1)+' / '+required));
   assert.equal((ui.match(/<i class="/g)||[]).length,required);
   const last='DEMO'+(required-1);
   reviewDialog(last,true);
   assert(modal.innerHTML.includes('Save &amp; unlock'));
   assert(modal.innerHTML.includes((required-1)+' / '+required));
   modal.close();await gateAction('accessLang','uk',{});
   assert($('#reviewGate').innerHTML.includes('Оцініть '+required+(required===1?' курс,':required<5?' курси,':' курсів,')));
   reviewDialog(last,true);assert(modal.innerHTML.includes('Зберегти й відкрити'));
   await sendRating(last,'save',{});
   assert.equal(indexCalls,1);modal.close();
  }
  assert(!needsReviews());assert(!$('#finder').hidden);assert(picks);
  await checkReviews();assert(!needsReviews());
  if(count){
   await sendRating('DEMO0','remove',{});
   assert(needsReviews());assert($('#finder').hidden);
  }
  resetConnection();modal.close();goalLocale='en';
 }
 access=structuredClone(source);access.reviewable=[];stored.clear();verified=false;required=5;
 await checkReviews();assert(needsReviews());assert($('#reviewGate').innerHTML.includes('Sign in again'));
 for(const invalid of [0,-1,6,1.5,'1',null]){
  required=invalid;await checkReviews();assert(needsReviews());assert.equal(reviewGate.status,'offline');
 }
 resetConnection();render();sessionStorage.removeItem('peerpick.lang');
 console.log('PASS verified thresholds, zero through six courses, both languages, progress, final action, removal and incomplete imports.');
 requestAPI=oldAPI;modal.querySelector=oldQuery;modal.close();
 console.log('PASS verified user access gate, guests, duplicate edits, progress, offline, index release, removal and logout.');
})()
`);
// Exercise the existing independent ranker and form tests in an unlocked UI fixture.
// The preceding integration test exercises the real gate without any overrides.
test('const checkRealGate=needsReviews;needsReviews=()=>false;render()');
test(`
const row=(discipline_code,title,state='open_for_enrollment',extra={})=>({discipline_code,title,state,ects:4,...extra});
const records=[row('MATH100','Probability and Measure','enrolled'),row('MATH101','Real Analysis','completed'),
 row('CS111','Programming concepts','planned'),row('STAT100','Statistics','pre_enrolled'),row('ECON100','Microeconomics','withdrawn')];
const offer=[row('MATH300','Applied Stochastic Processes'),row('CS200','Python programming'),
 row('ECON200','Corporate Finance'),row('ECON201','Financial Derivatives'),row('MATH100','Already studied'),
 row('DIFFID','  Probability AND measure '),row('CS111','Already planned'),row('STAT100','Already reserved'),
 row('MATH199','Placed','auto_enrolled',{selection:'place'}),row('CS199','Queue',undefined,{wait:1}),
 row('CS190','Requested',undefined,{selection:'request'}),row('CS191','Closed','closed_for_enrollment'),
 row('ECON200','Corporate Finance'),row('ECON205','Corporate Finance'),row('MATH194','Cancelled','cancelled')];
const response={program:{level:'BA'},history:records,electives:{session:'Round <test>',open:false,courses:offer}};
access={token:'example-only',expires:Date.now()+60000,data:response};
reviewStatus='ready';startPicks();
assert.equal(picks.count,2);assert.equal(picks.items.length,4);
assert.equal(courses.filter(isCandidate).length,4);
filterBox();assert(modal.open);modal.close();assert($('#matchPanel').innerHTML.includes('Round closed'));assert(!$('#matchPanel').innerHTML.includes('<test>'));
assert(!('prog' in picks.past));assert.equal(picks.past.prob,null);
assert.deepEqual(p.past,{});
const cards=()=>$('#cards').innerHTML;
const first=()=>cards().match(/data-a="detail" data-k="([^"]+)"/)[1];
assert.equal(first(),'MATH300');assert(!cards().includes('Probability and Measure'));detail(first());assert(modal.innerHTML.includes('Probability and Measure'));modal.close();
assert(!cards().includes('Already studied'));assert(!cards().includes('Already reserved'));
assert(!cards().includes('Already planned'));assert(!cards().includes('Requested'));
assert(!cards().includes('Peer ratings'));assert(!cards().includes('undefined'));
assert(picks.excluded(byId['PP-043']));
matchClick('instantTopic','code');assert.equal(first(),'CS200');
assert(!sessionStorage.getItem(dataKey).includes('MATH100'));
assert(!sessionStorage.getItem(dataKey).includes('Applied Stochastic Processes'));
assert(!sessionStorage.getItem(dataKey).includes('example-only'));
matchClick('instantTopic','code');
const positive={overall:5,interest:5,difficulty:3,workload:3,usefulness:5};
const negative={overall:1,interest:1,difficulty:1,workload:1,usefulness:1};
assert(!courseMeta(byId.CS200).includes('Past round'));
const base=ev(byId.CS200).rank;
averages.set('CS200',positive);assert.equal(ev(byId.CS200).rank,base+16);
averages.set('CS200',negative);assert.equal(ev(byId.CS200).rank,base-16);
averages.clear();matchClick('instantTopic','econ');
averages.set('PP-016',positive);averages.set('PP-003',negative);averages.set('PP-001',negative);render();
assert(!scoreOf(byId.ECON200),'never reuse reviews from another discipline with the same title');
averages.set('ECON200',positive);averages.set('MATH300',negative);render();
assert.equal(first(),'ECON200');assert(cards().includes('Peer ratings'));
assert.equal(ev(byId.ECON200).rating.overall,5);
const before=ev(byId.ECON200).rank;
peers.push({topics:['econ'],past:['prob','analysis'],taken:['PP-016'],reviews:{'PP-016':true}});
assert.equal(ev(byId.ECON200).rank,before); // Unverified files cannot alter recommendations.
assert(ratingImpact({...positive,workload:5})<ratingImpact(positive));
assert(ratingImpact({...positive,difficulty:5})<ratingImpact(positive));
p.difficulty=5;p.workload=5;
assert(ratingImpact({...positive,workload:5,difficulty:5})>ratingImpact(positive));
delete p.difficulty;delete p.workload;
detail('ECON200');assert(modal.innerHTML.includes('Why this course?'));modal.close();
p.saved.push('CS200');save();startPicks();assert.equal(courses.filter(c=>c.id==='CS200').length,1);
resetConnection();render();assert(!picks);assert(byId.CS200);assert(!byId.MATH300);assert.deepEqual(p.past,{});
assert.equal(p.topics[0],'econ');assert(!$('#cards').innerHTML.includes('Probability and Measure ·'));
access={token:'example-only',expires:Date.now()+60000,data:{history:records}};
startPicks();assert(!picks.fromRound);assert(!cards().includes('PP-043'));assert($('#matchPanel').innerHTML.includes('Update Hub access'));
access.data={};startPicks();assert(cards().length);assert($('#matchPanel').innerHTML.includes('Course history not shared'));
access.data={history:[],electives:{session:'Future',open:true,courses:[row('ABC10','No available places','closed_for_enrollment')]}};
startPicks();assert.equal(courses.filter(isCandidate).length,0);assert(!cards().includes('PP-001'));
resetConnection();render();
console.log('PASS recommendations, enrollment states, title aliases, interests, ratings, peer votes, privacy, missing permissions, sign-out and reuse.');
`);

elements.set('#verifiedReview',{dataset:{series:'yes'}});
elements.set('#rateMessage',{});
elements.set('#reflection',{value:'Local only'});
elements.set('#weeklyHours',{value:'169',focus(){this.focused=true},setAttribute(){}});
elements.set('#hoursError',{});
await test(`
(async function(){
 const history=[row('SYN401','Course <one>','completed',{year:2024,term:2}),
 row('SYN402','Course two','passed',{year:2024,term:1}),row('SYN403','Current course','enrolled',{year:2026,term:2})];
 const permissions=history.slice(0,2).map(x=>({course:x.discipline_code,year:x.year,term:x.term,proof:'secret-for-'+x.discipline_code,mine:null}));
 const fresh={token:'example-only',expires:Date.now()+60000,data:{history},reviewable:permissions};
 let saved;
 requestAPI=async(path,body,signed)=>{
  if(path==='/v1/redeem')return fresh;
  if(path==='/v1/personal')return {matches:[],minimum:3,sharing:false};
  if(path==='/v1/ratings')return {verifiedOnly:true,minimum:3,enabled:true,ratings:[],unlocked:true,requiredReviews:5,own:[...Array.from({length:5},(_,i)=>({course:'OLD'+i,interest:3,difficulty:3,workload:3,usefulness:3})),...access.reviewable.filter(x=>x.mine).map(x=>({course:x.course,...x.mine}))]};
  assert.equal(path,'/v1/review');assert(signed);
  saved=body;return {mine:body.scores?{...body.scores,weeklyHours:body.weeklyHours,takeAgain:body.takeAgain}:null};
 };
 modal.close();offerReviews(true);assert(!modal.open);
 window.location={hash:'#hub='+'a'.repeat(43),pathname:'/'};
 window.history={replaceState(){window.location.hash=''}};
 sessionStorage.setItem(proofName,'example-verifier');
 assert(await restoreLogin());startPicks();showGuide(true);
 const beforeGuide=cards();
 assert(modal.open&&modal.innerHTML.includes('Welcome to PeerPick'));
 assert(modal.innerHTML.includes('Rate past courses · 2'));
 assert(!modal.innerHTML.includes('secret-for-')&&!modal.innerHTML.includes('SYN403'));
 guideClick('guideLanguage','welcome');
 assert(modal.innerHTML.includes('Вітаємо у PeerPick'));
 assert(modal.innerHTML.includes('Хочу стати квантом'));
 guideClick('guideGoal');assert(!modal.open);assert(!goal);assert.equal(section,'discover');
 guideClick('guide');assert(modal.innerHTML.includes('Як користуватися PeerPick'));
 guideClick('guideLanguage','help');guideClick('guideBrowse');
 assert.equal(beforeGuide,cards());assert(!modal.open);
 showGuide();await feedbackClick('rateNext','',{});
 assert(modal.open);assert(modal.innerHTML.includes('Rate a past course'));
 assert.equal((modal.innerHTML.match(/type="radio" name="(interest|difficulty|workload|usefulness)"/g)||[]).length,20);
 assert.equal((modal.innerHTML.match(/name="takeAgain"/g)||[]).length,3);
 assert(modal.innerHTML.includes('name="takeAgain" value="" checked'));
 assert.equal((modal.innerHTML.match(/checked/g)||[]).length,1);assert(modal.innerHTML.includes('Course &lt;one&gt;'));
 assert(!modal.innerHTML.includes('secret-for-'));assert(!modal.innerHTML.includes('SYN403'));
 assert(!summaryBox({id:'SYN403',title:'Current course'}).includes('<button'));
 await feedbackClick('skipReview','SYN401',{});
 assert(modal.innerHTML.includes('value="SYN402" selected'));
 modal.querySelector=selector=>({value:selector.includes('takeAgain')?'false':4});
 assert.equal(parseHours(' 5,5 '),5.5);assert.equal(parseHours('0'),0);
 assert.equal(parseHours('168'),168);assert.equal(parseHours(''),null);
 for(const v of ['1.25','1e1','-1','169','5a','2.5.4'])assert(Number.isNaN(parseHours(v)));
 $('#reflection').value='Local only';
 modal.querySelectorAll=()=>[{value:'team',checked:true},{value:'exams',checked:true}];
 await sendRating('SYN402','save',{});
 assert(!saved);assert($('#weeklyHours').focused&&$('#hoursError').textContent);
 $('#weeklyHours').value='5,5';
 await sendRating('SYN402','save',{});
 assert.equal(saved.weeklyHours,5.5);assert.equal(saved.takeAgain,false);
 assert.deepEqual(saved.tags,['team','exams']);
 delete modal.querySelectorAll;
 assert(!modal.open);
 assert.deepEqual(saved.scores,{interest:4,difficulty:4,workload:4,usefulness:4});
 assert.equal(saved.proof,'secret-for-SYN402');
 assert(!JSON.stringify(saved).includes('Local only'));
 assert(!descriptors({tags:['team','private note']}).includes('private note'));
 assert(!syllabusUrl({type:'doc',id:'invalid/redirect'}));
 assert(!syllabusUrl({type:'page',id:'https://not-an-approved-host.invalid'}));
 const exported=exportData();
 assert(!JSON.stringify(exported).includes('secret-for-'));assert.deepEqual(exported.myRatings.SYN402,{...saved.scores,weeklyHours:5.5,takeAgain:false});
 assert(exportCSV(exported).includes('"5.5","No"'));
 assert(experience(exported.myRatings.SYN402,true).includes('No'));
 assert.equal(experience(exported.myRatings.SYN402),'');
 assert.equal(exported.privateNotes.SYN402,'Local only');
 assert(!await restoreLogin());assert(!modal.open);
 offerReviews(true);assert(modal.innerHTML.includes('value="SYN401" selected'));
 reviewDialog('SYN403');assert(!modal.innerHTML.includes('publishRating'));
 reviewDialog('SYN402');assert.equal((modal.innerHTML.match(/checked/g)||[]).length,5);
 assert(modal.innerHTML.includes('value="5.5"')&&modal.innerHTML.includes('name="takeAgain" value="false" checked'));
 $('#weeklyHours').value='';modal.querySelector=()=>({value:''});
 assert.deepEqual(reviewAnswers(),{weeklyHours:null,takeAgain:null});
 assert(modal.innerHTML.includes('Remove rating'));
 await sendRating('SYN402','remove',{});
 assert.equal(reviewList()[1].mine,null);
 access.reviewable.forEach(x=>x.mine=positive);modal.close();offerReviews(true);assert(!modal.open);
 access.reviewable=[];showGuide(true);assert(!modal.innerHTML.includes('data-a="rateNext"'));modal.close();offerReviews(true);assert(!modal.open);assert(!ratingBoard().includes('data-a="rate"'));
 resetConnection();assert.equal(reviewList().length,0);
 console.log('PASS new sign-in, eligible courses only, skip, save, privacy, edits, removal and no repeat prompts.');
})()
`);

Object.assign(ctx,{TextEncoder,btoa});
elements.set('#includeWeek',{checked:false});
elements.set('#weekFrom',{value:'2025-02-01'});
elements.set('#authInfo',{});
await test(`
(async()=>{
 hubConnected=true;
 showConnection();
 assert(modal.innerHTML.includes('data-permission="schedule" checked'));
 assert(!modal.innerHTML.includes('id="includeWeek" checked'));
 const requested=[];
 requestAPI=async(_route,options)=>{requested.push(options);throw Error('mock')};
 let permissions=['courses','schedule'];
 modal.querySelectorAll=()=>permissions.map(permission=>({dataset:{permission}}));
 await login();
 assert.equal(requested[0].week,'');
 assert.equal(requested[0].scope,'courses schedule');
 $('#includeWeek').checked=true;await login();assert.equal(requested[1].week,'2025-02-01');
 permissions=['courses'];await login();assert.equal(requested[2].week,'');
 console.log('PASS calendar-only access, voluntary week import and timetable opt-out.');
})();
`);

await test(`
(async()=>{
 p=blank();p.topics=['data'];peers=[];
 access={token:'example-only',expires:Date.now()+60000,useTopics:true,
   data:{history:[],electives:{session:'Synthetic',open:true,courses:[row('DS300','Data A'),row('DS301','Data B')]}},reviewable:[]};
 const publicly={overall:3,interest:3,usefulness:3,difficulty:3,workload:3};
 averages=new Map([['DS300',publicly],['DS301',publicly]]);
 startPicks();assert.equal(first(),'DS300');
 const favorite={course:'DS301',reason:'both',interest:4.8,usefulness:4.2,difficulty:3,workload:3};
 const mock={minimum:3,sharing:false,matches:[favorite]};
 let last;
 requestAPI=async(path,b,signed)=>{last={path,b,signed};return mock};
 assert(await loadSimilar());
 assert.deepEqual(last,{path:'/v1/personal',b:{action:'match',topics:['data']},signed:true});
 assert.equal(first(),'DS301');assert(!cards().includes('Similar interests and shared favorites'));detail(first());assert(modal.innerHTML.includes('Similar interests and shared favorites'));modal.close();
 assert.equal(scoreOf(byId.DS301),publicly);assert.equal(ev(byId.DS301).rating.overall,3);
 const {exportedAt,...withoutTimestamp}=exportData();assert(!JSON.stringify(withoutTimestamp).includes('4.8'));
 detail('DS301');assert(modal.innerHTML.includes('public average'));modal.close();
 tasteSettings();assert(modal.innerHTML.includes('1 course uses reviews'));modal.close();
 await loadSimilar('match',false);assert.deepEqual(last.b.topics,[]);
 requestAPI=async()=>({...mock,minimum:2});
 assert(!await loadSimilar());assert.equal(first(),'DS300');
 requestAPI=async()=>({...mock,matches:[{...favorite,reason:'bad'}]});
 await loadSimilar();assert.equal(similar.size,0);
 let resolveFirst;requestAPI=()=>new Promise(resolve=>resolveFirst=resolve);
 const stale=loadSimilar();requestAPI=async()=>({...mock,matches:[]});
 await loadSimilar();resolveFirst(mock);await stale;assert.equal(similar.size,0);
 requestAPI=async()=>mock;await loadSimilar();assert.equal(first(),'DS301');
 resetConnection();assert.equal(similar.size,0);assert.equal(sharing,false);
 assert(!await loadSimilar());assert(!matchingPanel());
 console.log('PASS personalized order, public score separation, opt-out, invalid data, stale results and sign-out.');
})();
`);

test(`
{
 p=blank();peers=[];averages.clear();reviewStatus='offline';
 const h=row('MSH20','Special topics <one>','enrolled',{year:2025,term:2,study:{source:'reference',topics:['stochastic','probability','optimization']}});
 const candidate=(id,title,more={})=>row(id,title,'open_for_enrollment',more);
 const options=[candidate('FIN10','Asset Pricing'),candidate('QST23','Research lab',{syllabus_text:'Markov chains, probability and Brownian motion. Private text.'}),candidate('MATH21','Optimization II'),candidate('MATH22','Graph Theory'),candidate('MSH20','Already completed'),candidate('MATH29','Markov chains',{wait:1})];
 const grant={course:'MSH20',year:2025,term:2,proof:'private',mine:{interest:5,difficulty:4,workload:3,usefulness:1}};
 access={infer:true,useTopics:true,token:'demo',expires:Date.now()+30000,reviewable:[grant],data:{history:[h],electives:{session:'Sample',open:true,courses:options}}};
 startPicks();
 assert.equal(averages.size,0);assert.equal(first(),'QST23');
 assert(!byId.MSH20&&!byId.MATH29);
 detail('QST23');assert(modal.innerHTML.includes('Matching topics'));assert(modal.innerHTML.includes('Add syllabus text'));editStudy('QST23');assert(modal.innerHTML.includes('Use syllabus'));modal.close();
 assert.equal(picks.learned.syllabi,1);assert.equal(picks.learned.fav.length,1);
 detail('QST23');assert(modal.innerHTML.includes('Special topics &lt;one&gt;'));assert(!modal.innerHTML.includes('Special topics <one>'));modal.close();
 assert(!cards().includes('Private text'));assert(!JSON.stringify(byId.QST23).includes('Private text'));
 assert.equal(ev(byId.QST23).community,0);assert(ev(byId.QST23).content.points>ev(byId.MATH21).content.points);
 assert.deepEqual(chosenTopics(),[]);assert.deepEqual(p.topics,[]);
 const atFive=ev(byId.QST23).rank;assert(ev(byId.QST23).content.points<=32);
 grant.mine.interest=4;learnFavorites();assert(ev(byId.QST23).rank<atFive);
 grant.mine.interest=3;learnFavorites();assert(!ev(byId.QST23).content);
 grant.mine.interest=5;learnFavorites();showLearned();
 assert(modal.innerHTML.includes('Reference syllabus'));assert(!modal.innerHTML.includes('Special topics <one>'));
 inferenceClick('muteArea','optimization');assert(!picks.learned.active.includes('optimization'));
 inferenceClick('toggleInference');assert(!ev(byId.QST23).content);
 inferenceClick('toggleInference');assert(ev(byId.QST23).content);modal.close();
 access.localSyllabi={MSH20:{topics:['finance'],source:'local'}};learnFavorites();render();assert.equal(first(),'FIN10');
 delete access.localSyllabi;delete h.study;h.title='Stochastic Processes';learnFavorites();assert.equal(picks.learned.syllabi,0);
 assert.equal(picks.learned.fav[0].source,'title');assert(ev(byId.QST23).content);
 grant.mine=null;learnFavorites();assert.equal(picks.learned.fav.length,0);
 const unverified=parseCatalog(JSON.stringify([{discipline_code:'X1',title:'Studio',syllabus_text:'Time series forecasting. Hidden text.'}]));
 assert(unverified[0].study.topics.includes('series'));assert(!JSON.stringify(unverified).includes('Hidden text'));
 assert(detectAreas('Випадкові процеси та теорія ймовірностей',true).includes('probability'));
 assert(detectAreas('Теорія графів',true).includes('graphs'));
 assert(!detectAreas('Course aims: Linear algebra.\\nAI policy: Artificial intelligence is not allowed.',true).includes('ai'));
 assert(!detectAreas('Linear algebra',true).includes('algebra'));
 assert.deepEqual(detectAreas('https://example.invalid/machine-learning',true),[]);
 resetConnection();assert(!picks);assert.equal(contentFit(byId['PP-001']),null);
 console.log('PASS favorites and syllabus overlap without peer ratings, local overrides, weaker ratings, exclusions, language support and sign-out.');
}
`);

test(`
{
 p=blank();peers=[];averages.clear();reviewStatus='offline';
 const axes=(x,y,source='syllabus')=>({source,v:btoa(String.fromCharCode(x&255,y&255)+'\\x00'.repeat(382))});
 const h=row('BASE10','Seminar A','enrolled',{year:2025,term:2,semantic:axes(100,-100),study:{source:'syllabus',topics:['logic']}});
 const options=[row('OP100','Seminar B',undefined,{semantic:axes(-100,100)}),row('OP101','Seminar C',undefined,{semantic:axes(97,-75)}),row('OP102','Seminar D',undefined,{semantic:axes(97,-75,'title')}),row('OP103','Seminar E',undefined,{semantic:{source:'syllabus',v:'bad'}})];
 const grant={course:'BASE10',year:2025,term:2,proof:'test',mine:{interest:5,difficulty:3,workload:3,usefulness:3}};
 access={infer:true,token:'demo',expires:Date.now()+30000,reviewable:[grant],data:{history:[h],electives:{session:'Example',open:true,courses:options}}};
 startPicks();
 assert.equal(first(),'OP101');assert.equal(ev(byId.OP101).community,0);
 const best=ev(byId.OP101).content;
 assert(!best.lexical&&best.semantic);assert(best.points>ev(byId.OP102).content.points&&best.points<=32);
 assert(!ev(byId.OP100).content);assert(!ev(byId.OP103).content);
 assert(!cards().includes('Seminar A'));detail(first());assert(modal.innerHTML.includes('Seminar A'));modal.close();
 assert(!JSON.stringify(exportData()).includes(h.semantic.v));
 assert(!JSON.stringify(exportData()).includes('semantic'));
 assert(!readVector(axes(0,0).v));assert(!readVector('A'.repeat(510)+'!!'));
 assert.equal(picks.learned.vectors.length,1);showLearned();assert(modal.innerHTML.includes('indexed syllabus text'));modal.close();
 grant.mine.interest=4;learnFavorites();assert(ev(byId.OP101).content.points<best.points);
 grant.mine.interest=3;learnFavorites();assert(!ev(byId.OP101).content);
 grant.mine.interest=5;access.mutedAreas=['logic'];learnFavorites();assert(!ev(byId.OP101).content);
 access.mutedAreas=[];access.localSyllabi={BASE10:{source:'local',topics:['logic']}};learnFavorites();assert(!ev(byId.OP101).content);
 delete access.localSyllabi;access.infer=false;learnFavorites();assert(!ev(byId.OP101).content);
 access.infer=true;h.semantic={source:'topics',anchors:[axes(20,-20).v]};learnFavorites();assert(ev(byId.OP101).content.points<best.points);
 h.semantic=axes(-100,100);learnFavorites();assert(ev(byId.OP100).content);assert(!ev(byId.OP101).content);
 p.saved=['OP101'];retainSelections();assert(!state.items.find(c=>c.id==='OP101').semantic);
 grant.mine=null;learnFavorites();assert(!ev(byId.OP100).content);resetConnection();
 console.log('PASS semantic similarity without shared terms, sparse ratings, malformed vectors, new preferences, mutes, privacy and opt-out.');
}
`);

test(`
{
 resetConnection();clearLocalExtras();p=blank();state.planned=[];state.onlyMine=false;
 p.topics=['math'];peers=[];averages.clear();reviewStatus='offline';go('discover');
 const baseline=cards();
 const ids=()=>[...cards().matchAll(/data-a="detail" data-k="([^"]+)"/g)].map(m=>m[1]);
 assert(goalPaths.length>=40);assert.equal(Object.keys(goalAreasUK).length,Object.keys(areas).length);
 for(const path of goalPaths){
  assert(path.skills.every(isArea));assert(readVector(goalVectors['@'+path.id]));
 }
 for(const k in areas){assert(goalAreasUK[k]);assert(readVector(goalVectors[k]))}
 const originalIds=ids();
 const english='I want to become a quant. Which electives should I take?';
 const ukrainian='Хочу стати квантом. Які курси варто обрати?';
 applyGoal(english);const ranked=ids();
 assert.equal(goal.lang,'en');
 assert.equal(goal.paths[0].id,'quant');assert(ranked.slice(0,4).includes('PP-003'));
 assert(!ranked.includes('PP-051'));assert(!cards().includes('Model how prices'));detail('PP-001');assert(modal.innerHTML.includes('Model how prices'));modal.close();
 assert.equal(chosenTopics().includes('finance'),false);
 assert(!JSON.stringify(exportData()).includes('want to become'));
 applyGoal(ukrainian);assert.deepEqual(ids(),ranked);
 const testHit={titleRole:{id:'ml',en:'Machine learning',uk:'Машинне навчання'},hits:[{k:'learning'}],words:[]};
 assert.equal((goalReason(testHit).match(/Машинне навчання/g)||[]).length,1);
 assert.equal(goal.lang,'uk');assert(!cards().includes('Моделювати зміни цін'));detail('PP-001');assert(modal.innerHTML.includes('Моделювати зміни цін'));modal.close();assert(!cards().includes('undefined'));
 assert($('#goalReport').innerHTML.includes('Випадкові процеси'));detail(first());assert(modal.innerHTML.includes('Чому цей курс?'));modal.close();
 goalClick('goalToggle');assert(!goalOnly);assert($('#listHead').innerHTML.includes('54'));
 goalClick('goalToggle');assert.deepEqual(ids(),ranked);
 assert(cards().includes('courseRow')&&!cards().includes('Чому цей курс?'));showGuide();assert(modal.innerHTML.includes('Змінити ціль'));
 guideClick('guideGoal');assert.equal(goal.text,ukrainian);assert.deepEqual(ids(),ranked);
 goalClick('goalClear');assert(!sessionStorage.getItem(goalStorage));assert.deepEqual(ids(),originalIds);
 goalClick('goalLanguage','en');assert.equal(cards(),baseline);
 applyGoal('Хочу вивчати квантову фізику');assert.equal(goal.paths[0].id,'phys');assert.equal(first(),'PP-051');
 applyGoal('I want to launch a startup');assert.equal(first(),'PP-030');
 applyGoal('I want to study machine learning');assert.equal(first(),'PP-005');
 applyGoal('Хочу бути квантом без програмування');assert(goal.avoid.has('programming'));
 assert(!ids().some(k=>byId[k].req.includes('prog')));
 assert.equal(extractGoal('I want to be a quant without programming').avoid.has('programming'),true);
 assert.equal(extractGoal('Хочу вступити до аспірантури з машинного навчання').paths.length,2);
 assert.equal(extractGoal('Хочу быть квантом').error,'language');
 applyGoal('');assert(!goal);assert($('#goalReport').innerHTML.includes('Опишіть'));
 applyGoal('I want to study ZzzNonexistent');assert(!cards().includes('<article'));assert($('#goalReport').innerHTML.includes('No matching'));
 applyGoal('I want to become a quant <img src=x onerror=never()>');assert(!cards().includes('onerror'));assert(!$('#goalReport').innerHTML.includes('<img'));
 const qdoc={source:'syllabus',v:goalVectors['@quant']};
 const options=[row('FIN4','Option Pricing'),row('SEM50','Advanced Seminar',undefined,{semantic:qdoc}),row('FIN5','Financial Derivatives',undefined,{wait:1}),row('FIN6','Financial Mathematics','cancelled'),row('ART50','Dance')];
 access={infer:false,token:'mock',expires:Date.now()+30000,reviewable:[],data:{history:[row('FIN4','Option Pricing','enrolled')],electives:{session:'Spring',open:true,courses:options}}};
 applyGoal(english);startPicks();
 assert.deepEqual(ids(),['SEM50']);assert(ev(byId.SEM50).goal.meaning>.1);
 assert.equal(ev(byId.SEM50).content,null);assert(!JSON.stringify(exportData()).includes(english));
 assert(!cards().includes('FIN4'));assert(!cards().includes('FIN5'));assert(!cards().includes('FIN6'));
 resetConnection();assert.equal(goal,null);assert.equal($('#goalInput').value,'');assert(!sessionStorage.getItem(goalStorage));
 console.log('PASS bilingual goals, exclusions, semantic matches, Hub eligibility, reset, no user text in cards or exports.');
}
`);

test(`
{
 resetConnection();clearLocalExtras();p=blank();state.planned=[];state.onlyMine=false;
 peers=[];averages.clear();reviewStatus='offline';go('discover');
 const ids=()=>[...cards().matchAll(/data-a="detail" data-k="([^"]+)"/g)].map(m=>m[1]);
 const engineer='want become an enginner',business='want become a businessman';
 applyGoal(engineer);
 assert.equal(first(),'PP-010');assert.equal(goal.paths[0].id,'engineer');
 assert($('#goalReport').innerHTML.includes('Interpreted as “engineer”'));
 assert.equal($('#goalInput').value,engineer);const engineering=ids();
 for(const q of ['want become an engineer','Хочу стати інженером','engineer']){applyGoal(q);assert.deepEqual(ids(),engineering)}
 applyGoal(business);assert.equal(first(),'PP-030');assert.equal(goal.paths[0].id,'founder');
 const startup=ids();assert(!startup.includes('PP-010'));
 for(const q of ['Хочу стати бізнесменом','I want to be a businesswoman','businessman','хочу відкрити кавʼярню']){applyGoal(q);assert.equal(first(),'PP-030')}
 for(const [prompt,id] of [['software engineer','developer'],['data engineer','de'],['хочу працювати в IT','developer'],['I want to work in HR','hr'],['data scinetist','ds'],['Хочу стати маркетологом','market'],['Хочу покращити навички переговорів','talk']]){
  applyGoal(prompt);assert.equal(goal.paths[0].id,id);assert(ids().length);assert(!cards().includes('undefined'));
 }
 assert(!extractGoal('I want to enjoy it').paths?.some(p=>p.id==='developer'));
 applyGoal('engineer without programming');assert(!ids().includes('PP-010'));
 const history=[row('PRV01','Programming in Python','enrolled',{year:2025,term:1,study:{source:'syllabus',topics:['programming']}})];
 const mine={interest:5,difficulty:2,workload:4,usefulness:4};
 const grant={course:'PRV01',year:2025,term:1,proof:'demo',mine};
 const options=[row('PRV01','Programming in Python'),row('WAIT1','Advanced Engineering',undefined,{wait:1}),row('CLOSE1','Control Theory','cancelled'),row('MOD10','Programming Languages',undefined,{study:{source:'syllabus',topics:['programming']}}),row('MOD20','Academic Writing'),row('MOD30','Sculpture')];
 access={token:'demo',expires:Date.now()+60000,infer:true,reviewable:[grant],data:{history,electives:{session:'Example',open:true,courses:options}}};
 reviewStatus='ready';startPicks();applyGoal('I want to be a lawyer');
 assert($('#goalReport').innerHTML.includes('related skills'));assert(ids().includes('MOD20'));
 applyGoal('I want to study ZzzNonexistent');
 assert($('#goalReport').innerHTML.includes('usual suggestions'));
 assert.deepEqual(ids().sort(),['MOD10','MOD20','MOD30']);
 applyGoal('Хочу вивчати шахи');assert($('#goalReport').innerHTML.includes('Близьких збігів немає'));
 applyGoal('I want an easy course without programming');assert(!ids().includes('MOD10'));
 assert($('#goalReport').innerHTML.includes('Too few ratings'));
 const c=byId.MOD10;
 assert.equal(forecastFor(c),null);
 assert.equal(forecastFor(byId.MOD30),null);
 assert(!cards().includes('%')&&cards().includes('Not enough ratings'));
 mine.interest=1;learnFavorites();assert.equal(forecastFor(c),null);
 access.mutedAreas=['programming'];learnFavorites();assert.equal(forecastFor(c),null);
 access.mutedAreas=[];access.infer=false;learnFavorites();assert.equal(forecastFor(c),null);
 const scores={overall:3.1,interest:3,difficulty:4,usefulness:3.2,workload:2};
 averages.set('MOD10',scores);assert.equal(forecastFor(c),null);
 const high={interest:60,usefulness:45,difficulty:75,workload:20};
 averages.set('MOD10',{...scores,high});
 averages.set('MOD20',{...scores,high:{...high,difficulty:20,workload:70}});
 assert.deepEqual(forecastFor(c).high,high);assert(!forecastFor(c).personal);
 similar.set('MOD10',{...scores,reason:'both',high:{...high,interest:85}});
 assert.equal(forecastFor(c).high.interest,85);assert.equal(scoreOf(c).high.interest,60);
 applyGoal('I want something easy');assert.equal(first(),'MOD20');assert.equal(ids().length,2);
 applyGoal('I want a light workload');assert.equal(first(),'MOD10');
 for(const s of ['Round preview','Your forecast','Your baseline','Chance of 4–5','Limited data','Not yet rated','cardFoot','forecastBasis','matchReasons'])assert(!cards().includes(s),s);
 assert(!cards().includes('%')&&cards().includes('data-a="vs"')&&cards().includes('Difficulty'));
 assert(!$('#selects').innerHTML.includes('id="credits"'));
 filterBox();assert(modal.innerHTML.includes('id="dcredits"')&&modal.innerHTML.includes('id="rated"'));modal.close();
 assert(!$('#matchPanel').innerHTML.includes('data-a="path"')&&!$('#matchPanel').innerHTML.includes('data-a="connectKse"'));
 averages.get('MOD10').tags=['practice','team','<not valid>'];
 detail('MOD10');
 assert(modal.innerHTML.includes('85%')&&modal.innerHTML.includes('Hands-on')&&!modal.innerHTML.includes('not valid'));
 assert(modal.innerHTML.includes('syllabusSlot')&&!modal.innerHTML.includes('Edit profile'));
 assert(modal.innerHTML.includes('data-a="vs"')&&modal.innerHTML.includes('forecastBasis'));assert(modal.innerHTML.includes('4 or 5 out of 5')&&modal.innerHTML.includes('Similar students'));modal.close();
 changeLanguage('uk');
 for(const s of ['Для планування','Ваш прогноз','Шанс 4–5','Мало даних','Ще без оцінок','cardFoot'])assert(!cards().includes(s),s);
 assert(cards().includes('Цікавість')&&cards().includes('Навантаження'));
 p.vs=['MOD10','MOD20'];compareView();assert($('#special').innerHTML.includes('Практика')&&$('#special').innerHTML.includes('Навантаження'));
 assert(!JSON.stringify(exportData()).includes('85%'));
 assert(!$('#special').innerHTML.includes('Обрали б ще раз'));
 Object.assign(averages.get('MOD10'),{avgWeeklyHours:5.5,takeAgainPercent:0});
 compareView();assert($('#special').innerHTML.includes('Обрали б ще раз')&&$('#special').innerHTML.includes('5,5'));
 render();assert(cards().includes('5,5')&&cards().includes('0%'));assert(summaryBox(c).includes('5,5'));
 assert(!JSON.stringify(exportData()).includes('takeAgainPercent'));
 assert.equal(experience({avgWeeklyHours:-1,takeAgainPercent:102}),'');
 assert(experience({avgWeeklyHours:0,takeAgainPercent:100}).includes('100%'));
 console.log('PASS weekly hours and repeat choices, optional answers, edits, export and independent course summaries.');
 resetConnection();assert.equal(forecastFor(c),null);assert(!cards().includes('Similar students'));
 console.log('PASS typo and career searches, narrow rounds, exclusions, bilingual forecasts, source labels, preference ranking, edits and privacy.');
}
`);

await test(`
(async()=>{
 needsReviews=checkRealGate;
 resetConnection();clearLocalExtras();p=blank();state.planned=[];state.onlyMine=false;
 peers=[];averages.clear();goalLocale='en';go('discover');
 assert.equal(buildPath(),null);assert(!$('#special').innerHTML);
 const course=(discipline_code,title,year,term,state='enrolled',kind='mandatory',ects=4)=>({discipline_code,title,year,term,state,kind,ects});
 const history=[course('CM10','Calculus I',2025,1),course('CS100','Introduction to Programming',2025,1),course('ENG10','Academic Writing',2025,2),course('MATH140','Linear Algebra',2025,2),course('BA105','Business Fundamentals',2025,3,'enrolled','elective'),course('MATH200','Probability and Measure',2026,1,'in_progress')];
 const reviewable=history.slice(0,5).map((x,i)=>({course:x.discipline_code,year:x.year,term:x.term,proof:'test',mine:{interest:i<3?4:5,difficulty:3,usefulness:4,workload:2}}));
 const plan=[course('MATH200','Probability and Measure',2026,1),course('STAT210','Mathematical Statistics',2026,2),course('ECO301','Microeconomics',2027,1),course('RES401','Capstone Project',2028,3)];
 const offerings=['Introduction to Digital Business','Startups and Venture Creation','Financial Accounting','Control Theory and System Dynamics','Industrial Automation and Robotics','Data Analysis Fundamentals','Investments','Social Science Research Project'].map((name,i)=>course('CASE'+i,name,2026,2,'open_for_enrollment','elective'));
 access={token:'fixture-only',expires:Date.now()+300000,infer:true,reviewable,data:{history,plan,program:{level:'BA',graduation:2029,name:'Applied Mathematics'},electives:{session:'Spring 2027',year:2026,open:true,courses:offerings}}};
 access.data.terms=[{type:'term',year:2026,term:1,start:'2020-01-01',end:'2099-12-31'}];
 reviewGate={owner:access,status:'open',own:reviewable.map(x=>x.course),required:5};startPicks();applyGoal('I want to start a business');
 const now=new Date('2026-12-27T12:00:00Z');
 const actualVector=materialVector;
 materialVector=()=>{throw Error('Planner must not use vector search')};
 try{assert(buildPath(now).pool.every(x=>!x.e.content?.semantic&&!x.e.goal?.meaning))}finally{materialVector=actualVector}
 const data=access.data;
 const path=()=>buildPath(now),all=()=>path().years.flatMap(y=>y.suggestions);
 assert(!needsReviews());assert.equal(path().dates.current,2);
 assert.equal(path().years.length,4);
 assert.equal(path().records.filter(r=>r.kind==='past').length,5);
 assert.equal(path().records.filter(r=>r.id==='MATH200').length,1);
 assert.equal(path().years[0].slots,0);
 assert.equal(all().length,9);assert.equal(new Set(all().map(x=>pathTitle(x.c))).size,9);
 assert(all().every(x=>!picks.excluded(x.c)));
 for(const y of path().years)for(const s of y.suggestions){
  assert(!s.exact||y.year===s.exact);
  assert(!s.recommended||s.recommended<=y.year);
 }
 assert(path().years[1].suggestions.some(s=>s.c.id==='CASE1'));
 assert.equal(courseYear({id:'CODE400'},path().dates),0);
 assert.equal(courseYear({academicYear:2027},path().dates),0);
 assert.equal(pathDates({program:{level:'MA',graduation:2028}},now).length,2);
 assert.equal(pathDates({history:[]},new Date('2026-08-31T20:00Z')).today,2025);
 assert.equal(pathDates({history:[]},new Date('2026-08-31T22:00Z')).today,2026);
 assert.equal(pathDates({terms:[{type:'term',start:'2026-08-20',end:'2026-09-30',year:2026}]},new Date('2026-08-23T00:00Z')).today,2026);
 const grouped=byAcademicYear([history[1],history[5]],r=>r.title);
 assert(grouped.indexOf('2026–27')<grouped.indexOf('2025–26'));
 assert(!cards().includes('Year 2'),'a calendar date is not a degree-year requirement');
 byId.CASE1.studyYear=2;
 order='year';render();assert(cards().includes('catalogYear">Year 2'));
 f.yearFilter='y3';results();assert(!cards().includes('data-a="detail"'));
 f.yearFilter='y2';results();assert(cards().includes('Startups and Venture Creation'));delete byId.CASE1.studyYear;
 pathAction('path','');assert.equal(section,'path');assert($('#catalogView').hidden);
 const view=()=>$('#special').innerHTML;
 assert(view().includes('5 / 18')&&view().includes('Study plan')&&(view().includes('Career options')||view().includes('9 in draft')));
 planPrefs({pins:{'2-0':'CASE2'},counts:{3:2,4:0}});
 assert.equal(path().years[1].suggestions[0].c.id,'CASE2');
 assert.equal(path().years[2].suggestions.length,2);
 assert.equal(path().years[3].suggestions.length,0);
 assert(!JSON.stringify(exportData()).includes('pathPrefs'));
 applyGoal('Хочу стати квантом');assert.equal(section,'path');
 assert.equal(Object.keys(access.pathPrefs.pins).length,0);
 assert(view().includes('Мій шлях')&&view().includes('Рекомендовані вибіркові'));
 assert(all().some(x=>x.c.title==='Financial Mathematics'));
 assert(all().some(x=>x.buildsOn));
 access.pathPrefs={};
 offerings.push({...course('Q101','Queued course',2026,2,'open_for_enrollment','elective'),wait:2},
  {...course('ASK2','Reserved course',2026,2,'open_for_enrollment',''),selection:'request'},
  {...course('CORE2','Compulsory seminar',2026,2,'open_for_enrollment','mandatory'),wait:1},
  course('CLS1','Closed course',2026,3,'closed_for_enrollment'),
  course('DUP1','   CALCULUS i ',2026,2,'open_for_enrollment'),
  course('DROP1','Not offered',2026,1,'cancelled'));
 data.history.push(course('REJ1','No longer enrolled',2026,1,'withdrawn'));
 data.plan.push(course('UNK1','Undated course',0,0),course('EAR1','Older record',2020,1));
 startPicks();go('path');
 assert.equal(path().years[1].reserved,2);assert.equal(path().years[1].slots,1);
 assert.equal(path().other.length,2);
 assert(!view().includes('No longer enrolled')&&!view().includes('Not offered'));
 assert(!path().pool.some(x=>['DROP1','CLS1','DUP1','Q101','ASK2'].includes(x.c.id)));
 assert.equal(pathCredits([{ects:4},{ects:null},{ects:2.5}]),6.5);
 console.log('PASS multi-year progression, goals, prerequisite links, dates, credits, sorting, limits, swaps, waitlists, duplicates and incomplete years.');

 changeLanguage('en');go('discover');data.program.code='TEST_BA';
 pathCatalog.delete(access);
 const calls=[],api=requestAPI;
 const listing=(id,title,year,term,extra={})=>row(id,title,'closed',{year,term,kind:'elective',...extra});
 let interrupted=true;
 requestAPI=async(url,body,login)=>{
  calls.push({url,body,login});
  const page=Number(url.split('page=')[1]);
  if(page===5&&interrupted)throw Error('Offline');
  if(page===5)return {page,totalPages:5,nextPage:null,courses:[
   listing('AA55','Startup <lab>',2024,2),listing('AA55','Startup <lab>',2024,2),
   listing('AA59','Digital Finance',2023,3),listing('AA59','Digital Finance',2024,1),
   listing('AA60','Digital Finance',2025,1),listing('AA61','New Numerical Methods',2020,2),
   listing('CM10','New Numerical Methods',2019,2),listing('AA62','Calculus I',2022,3)
  ]};
  return {page,totalPages:5,nextPage:5,courses:[
   listing('AA55','Startup <lab>',2021,1,{programs:[['TEST_BA','program_elective']]}),
   listing('AA56','Mandatory course',2022,3,{programs:[['TEST_BA','normative'],['OTHER','elective']]}),
   listing('AA57','Foreign program',2023,2,{kind:'',programs:[['ABC','elective']]}),
   listing('AA58','MA seminar',2022,2,{level:'MA'}),
   listing('BAD1','Future',2099,2),listing('BAD2','Withdrawn',2021,1,{state:'cancelled'}),
   listing('BAD3','Unknown status',2024,3,{kind:''})]};
 };
 await pathAction('path','');let cat=pathCatalog.get(access);
 assert.equal(calls.length,2);
 assert(calls.every((r,i)=>r.url==='/v1/catalog?archive=1&page='+(i?5:1)&&r.login&&!r.body));
 assert(archiveStatus(cat).includes('Partial'));assert(path().pool.some(x=>x.c.id==='AA55'));
 assert(!path().pool.some(x=>['AA56','AA58','BAD1','BAD2','BAD3'].includes(x.c.id)));
 assert(cat.courses.some(c=>c.id==='AA57'&&c.otherProgram));
 interrupted=false;await loadPathCatalog();cat=pathCatalog.get(access);
 assert.equal(calls.length,3);assert.equal(calls[1].url,calls[2].url);
 assert(cat.complete&&!cat.failed);assert.equal(cat.total,5);
 const startup=cat.courses.find(c=>c.id==='AA55');
 assert.equal(startup.title,'Startup &lt;lab&gt;');
 assert.deepEqual(startup.offers.map(o=>o.year),[2024,2021]);
 assert.equal(archiveMatches(cat.courses,'lab',2021,1).length,1);
 assert.equal(archiveMatches(cat.courses,'AA55',2021,2).length,0);
 assert.equal(archiveMatches(cat.courses,'AA59')[0].id,'AA60');
 assert.equal(archiveMatches(cat.courses,'AA59')[0].offers.length,3);
 assert(!path().pool.some(x=>['AA59','AA61','CM10','AA62'].includes(x.c.id)));
 const historical=path().pool.find(x=>x.c.id==='AA60');
 assert(historical&&historical.source==='archive'&&!historical.exact);
 assert(offerLabel(historical).includes('2025–26'));
 assert(path().years.some(y=>y.options.some(x=>x.c===startup)));
 assert(view().includes('Elective archive'));showListing('AA55');assert(modal.innerHTML.includes('2021–22'));modal.close();
 await pathAction('path','');assert.equal(calls.length,3);
 console.log('PASS elective archive, retry, aliases, degrees, program rules, year and term filters, repeated offerings and path candidates.');
 reviewGate.status='locked';render();assert(!path());assert(!view());
 reviewGate.status='open';render();
 const original=access;
 let resolve;
 requestAPI=()=>new Promise(done=>{resolve=done});
 pathCatalog.delete(access);
 const later=loadPathCatalog();
 resetConnection();render();resolve({courses:[row('OLD1','Stale listing')]});await later;
 assert(!view());assert(!pathCatalog.has(original));assert(!sessionStorage.getItem(authRecord));
 requestAPI=api;
 access={token:'fixture-only',expires:Date.now()+100000,data:{history:[],program:{level:'BA'}}};
 reviewGate={owner:access,status:'open',own:[],required:0};startPicks();go('path');
 assert.equal(path().dates.current,1);assert(view().includes('Connect study plan'));
 assert(!path().records.length);assert(path().years.some(y=>y.suggestions.length));
 resetConnection();render();
 console.log('PASS program catalog, partial data, session isolation, rating gate, first-year onboarding, missing scope and sign-out.');
})()
`);

test(`
{
 resetConnection();clearLocalExtras();p=blank();peers=[];state.planned=[];state.onlyMine=false;
 const core=(discipline_code,title,year,term=1,state='enrolled',kind='mandatory')=>({discipline_code,title,year,term,state,kind,ects:4});
 const history=[
  core('CA001','Calculus',2023),core('PY001','Programming',2023),core('MA111','Linear Algebra',2023),
  core('PR222','Probability',2024),core('ST333','Mathematical Statistics',2025),
  core('OP333','Optimization',2025),core('AA441','Machine Learning',2026,1,'enrolled','elective'),
  core('CP442','Capstone project',2026,3,'planned',''),core('IP443','Internship',2026,3,'planned',''),
  core('NU444','Numerical Methods',2026,2,'pre_enrolled',''),core('ST445','Stochastic Processes',2026,2,'pre_enrolled','elective'),
  core('FI446','Financial Markets',2026,2,'enrolled','elective'),core('GE447','Geometry',2026,2,'planned','')
 ];
 const plan=history.filter(x=>!x.kind).map(x=>({...x,kind:'mandatory'}));
 const terms=[{year:2026,term:2,type:'term',start:'2020-01-01',end:'2099-12-31'}];
 const reviewable=history.slice(0,7).map(x=>({course:x.discipline_code,year:x.year,term:x.term,proof:'synthetic',mine:{interest:4,difficulty:3,usefulness:4,workload:2}}));
 const listings=['Financial Derivatives','Financial Markets','Econometrics','Equity Investments','Financial Accounting','Stochastic Processes','Marketing','Geometry','Quantitative Research Methods','Robotics','Data Analysis'].map((name,i)=>core('CSE'+i,name,2026,2,'closed_for_enrollment','elective'));
 access={token:'demo',expires:Date.now()+600000,infer:true,reviewable,data:{history,plan,terms,program:{level:'BA',graduation:2027,name:'Applied Mathematics'},electives:{session:'Round',year:2026,open:false,courses:listings}}};
 reviewGate={owner:access,status:'open',own:reviewable.map(x=>x.course),required:5};
 startPicks();applyGoal('Хочу стати квантом');
 pathCatalog.set(access,{courses:combinedListings(access,[core('ACT999','Actuarial Mathematics',2020,3,'closed','elective')]),complete:true});
 go('path');
 const route=()=>buildPath(new Date('2026-12-27T12:00Z'));
 const finalYear=()=>route().years[3];
 const report=()=>$('#special').innerHTML;
 const currentYear=finalYear();
 assert.equal(currentYear.reserved,3);assert.equal(currentYear.slots,0);
 assert.equal(currentYear.suggestions.length,0);
 assert.deepEqual(currentYear.rows.filter(r=>r.elective).map(r=>r.id).sort(),['AA441','FI446','ST445']);
 assert(currentYear.rows.some(r=>r.id==='NU444'&&r.kind==='registered'&&!r.elective));
 assert(currentYear.rows.some(r=>r.id==='CP442'&&r.kind==='planned'&&!r.elective));
 const journey=route().career;
 assert.equal(journey.priorities.length,3);
 assert.equal(new Set(journey.priorities.map(x=>x.item.c.id)).size,3);
 assert(journey.priorities.every(pick=>!pick.item.key&&!picks.excluded(pick.item.c)));
 assert(journey.priorities.some(x=>x.item.c.title==='Financial Derivatives'&&x.item.source==='archive'));
 assert(journey.priorities.some(x=>x.item.c.title==='Actuarial Mathematics'&&x.item.source==='archive'&&offerLabel(x.item).includes('2020–21')));
 assert(journey.priorities.some(x=>x.item.c.title==='Econometrics'));
 assert(journey.gaps.some(s=>s.k==='series'));
 assert(journey.learned.some(s=>s.k==='probability'));
 assert(journey.planned.some(s=>s.k==='stochastic'));
 assert(!journey.learned.some(s=>s.k==='stochastic'||s.k==='finance'));
 assert.equal(route().years[0].newSkills.length,3);
 assert(report().includes('Варіанти за метою · 3')&&report().includes('Поза чернеткою'));
 pathAction('pathCareer','0');assert(modal.innerHTML.includes(journey.priorities[0].item.c.title));modal.close();
 assert(!JSON.stringify(exportData()).includes('priorities'));
 planPrefs({counts:{4:4}});assert.equal(finalYear().suggestions.length,1);
 assert(route().career.priorities.some(x=>x.item.key));
 planPrefs({counts:{4:0}});assert.equal(finalYear().suggestions.length,0);
 assert.equal(route().career.priorities.length,3);
 history.push(core('GEN1','Selections from history',2026,2,'planned',''));
 history.push(core('GEN2','Student seminar',2026,2,'pre_enrolled',''));
 history.push(core('GEN3','Industrial practice',2026,2,'pre_enrolled','elective'));
 plan.push(core('GEN3','Industrial practice',2026,2,'planned','mandatory'));
 assert.equal(finalYear().reserved,3);
 history[0].study={source:'syllabus',topics:['series']};
 assert(route().career.gaps.some(s=>s.k==='series'&&s.mentions.length));
 assert(!route().career.learned.some(s=>s.k==='series'));
 console.log('PASS required courses, quota independence, past evidence, pre-enrollment, syllabus mentions, archive and career options.');
 applyGoal('I want to become an engineer');assert(report().includes('Engineering'));
 assert(!route().career.skills.some(s=>s.k==='derivatives'));
 applyGoal('want become a businessman');assert(route().career.skills.some(s=>s.k==='venture'));
 applyGoal('Data science without programming');assert(!route().career.skills.some(s=>s.k==='programming'));
 applyGoal('Хочу стати квантом');assert(report().includes('Кількісні фінанси'));
 reviewGate.status='locked';render();assert(!report());assert(!route());
 resetConnection();render();assert(!report());
 console.log('PASS career switching, excluded skills, session cleanup and review lock.');
}
`);

test(`
{
 resetConnection();clearLocalExtras();p=blank();state.planned=[];state.onlyMine=false;peers=[];averages.clear();
 const mlTitles=['Хочу стати ML-інженером','Хочу стати ML інженеркою','ML engineer','I want to be a machine learning engineer','Хочу бути інженеркою з машинного навчання'];
 for(const text of mlTitles){
  const intent=extractGoal(text);
  assert(intent.mlEngineer,text);
  assert.deepEqual(intent.paths.map(x=>x.id),['ml']);
  assert(!intent.focus.includes('industrial'));
  assert(intent.focus.includes('systems')&&intent.focus.includes('engineering'));
 }
 assert(extractGoal('ML engineer and robotics').paths.some(p=>p.id==='robot'));
 assert(!matchingPaths('social engineering').some(x=>x.id==='engineer'));
 const course=(discipline_code,title,year=2025,extra={})=>({discipline_code,title,year,state:'closed',ects:4,term:1,kind:'elective',level:'BA',...extra});
 const plan=['Programming Concepts I','Linear Algebra I','Probability Essentials','Algorithms and Data Structures'].map((name,i)=>course('BASE'+i,name,2026,{kind:'normative',state:'planned'}));
 const catalog=['Introduction to AI','Machine Learning','Deep Learning','Audio Deep Learning','Computer Vision','Natural Language Processing','Data Analysis in Python','Databases','Software Engineering Practices','Distributed Systems I: From Monolith to Microservices','Social Engineering: Psychology for Social Changes','Mechanical Engineering','AI Governance','AI Capstone Seminars','Databases Design','Data Engineering Concepts','Advanced Data Engineering','Distributed Systems II: Fault Tolerance','AI Literacy: From Prompt to Agent','Descriptive Statistics and Data Visualization'].map((name,i)=>course('SIM'+i,name));
 const terms=[{year:2026,term:1,type:'term',start:'2020-01-01',end:'2099-12-31'}];
 access={token:'simulation',expires:Date.now()+500000,data:{history:[],plan,terms,program:{code:'TEST',level:'BA',graduation:2030},electives:{open:false,courses:[],year:2026}}};
 reviewGate={owner:access,status:'open',required:0,own:[]};startPicks();go('discover');
 pathCatalog.set(access,{courses:combinedListings(access,catalog),complete:true});
 const route=()=>buildPath(new Date('2026-12-27T12:00Z'));
 const choices=path=>path.years.map(y=>y.suggestions.map(x=>x.c.id));
 applyGoal(mlTitles[0]);const base=route(),ids=choices(base);
 const when=id=>ids.findIndex(year=>year.includes(id))+1;
 assert.equal(when('SIM0'),1);assert.equal(when('SIM1'),2);assert.equal(when('SIM2'),3);
 assert(when('SIM3')===4||!when('SIM3'));
 assert(!when('SIM9')||when('SIM8')>0&&when('SIM8')<when('SIM9'));
 assert(!when('SIM14')||when('SIM7')>0&&when('SIM7')<when('SIM14'));
 assert(!when('SIM13')||when('SIM13')===4);
 for(const id of ['SIM10','SIM11','SIM12','SIM18'])assert(!when(id));
 for(const year of base.years)for(const item of year.suggestions)assert.equal(item.gaps.length,0);
 const deep=base.years[2].suggestions.find(x=>x.c.id==='SIM2');
 assert(deep.priorCourses.includes('Machine Learning'));
 const rendered=sequenceDetails(base.years[1].suggestions.find(x=>x.c.id==='SIM1'),base);
 assert(rendered.includes('Deep Learning')&&rendered.includes('Linear Algebra I'));
 assert(!base.career.priorities.some(x=>x.item.gaps.length));
 for(const text of mlTitles.slice(1)){applyGoal(text);assert.deepEqual(choices(route()),ids)}
 applyGoal('ML engineer without computer vision');assert(!route().pool.some(x=>x.c.id==='SIM4'));
 applyGoal('ML engineer');planPrefs({pins:{'1-0':'SIM2'}});
 const pinned=route().years[0].suggestions[0];
 assert(pinned.pinned&&pinned.gaps.includes('ml'));assert.equal(prepLabel('ml'),'Machine learning');
 planPrefs({pins:{},counts:{1:0,2:0,3:1,4:1}});
 assert.equal(route().years[0].suggestions.length,0);
 assert.equal(route().years[1].suggestions.length,0);
 assert(!route().years[2].suggestions.some(x=>['SIM2','SIM4','SIM5'].includes(x.c.id)));
 planPrefs({counts:{1:1,2:1,3:1,4:1}});
 const pending=course('PEND1','Machine Learning',2026,{state:'requested',wait:2});
 access.data.history=[pending];startPicks();
 assert(!route().years.some(y=>y.suggestions.some(x=>['SIM2','SIM4','SIM5'].includes(x.c.id))));
 access.data.history=[{...pending,state:'completed',wait:0}];startPicks();
 assert(route().years[1].options.find(x=>x.c.id==='SIM2').priorCourses.includes('Machine Learning'));
 const seq=['Economics I: Markets','Economics II: Portfolios','Statistics 2.1','Statistics 2.2'].map(title=>({c:{title},e:{},direct:true}));
 prepGraph(seq,[]);
 assert(seq[1].node.needs.some(x=>seq[0].node.gives.includes(x)));
 assert(seq[3].node.needs.some(x=>seq[2].node.gives.includes(x)));
 const nested=['Economics I','Economics 2.1'].map(title=>({c:{title},e:{},direct:true}));
 prepGraph(nested,[]);assert(nested[1].node.needs.some(k=>nested[0].node.gives.includes(k)));
 assert(courseNode({title:'Stochastic Calculus'}).needs.includes('stochastic'));
 assert(courseNode({title:'Advanced Data Engineering'}).needs.includes('eng'));
 assert(!courseNode({title:'Linear Programming'}).gives.includes('prog'));
 resetConnection();
 console.log('PASS ML intent parity, course graph, multi-year order, career links, pin warnings, quotas, sequences and pending records.');
}
`);

test(`
{
 resetConnection();clearLocalExtras();p=blank();peers=[];averages.clear();state.planned=[];state.onlyMine=false;
 const fixture=(discipline_code,title,year,term,ects,kind='mandatory',extra={})=>({discipline_code,title,year,term,ects,kind,level:'BA',state:kind==='mandatory'?'planned':'closed',...extra});
 const plan=[fixture('HD1','Foundation A',2026,1,22),fixture('HD2','Foundation B',2026,2,23),fixture('HD3','Foundation C',2026,3,14),
 fixture('HS1','Preparation seminar',2027,1,20),fixture('HS2','Study workshop',2027,2,16),fixture('HS3','Final project',2027,3,15)];
 const rule=(must,nice=[])=>({requirements:{source:'syllabus',must,nice}});
 const catalog=[
  fixture('ZZ1','Data tools',2024,1,4,'elective',rule(['code:HS1'],['deep'])),
  fixture('ZZ1','Data tools',2025,2,4,'elective',rule(['code:HS1'],['deep'])),
  fixture('ZZ2','Data project',2025,3,5,'elective',rule(['code:ZZ1'])),
  fixture('ZZ3','Data research',2025,1,4,'elective',rule(['code:HS1'])),
  fixture('ZZ4','Data report',2025,3,4,'elective',rule(['code:ZZ2'])),
  fixture('ZZ5','Unknown budget',2025,3,0,'elective')];
 access={token:'test',expires:Date.now()+600000,data:{plan,program:{level:'BA',graduation:2028},history:[],electives:{open:false,courses:[]},terms:[{type:'term',year:2026,term:1,start:'2026-09-01',end:'2026-12-10'}]},pathPrefs:{first:2026,length:2}};
 reviewGate={owner:access,status:'open',required:0,own:[]};startPicks();goal=null;picks.excluded=c=>!c.id.startsWith('ZZ');
 pathCatalog.set(access,{courses:combinedListings(access,catalog),complete:true});
 const run=()=>buildPath(new Date('2026-12-27T12:00Z')),result=run(),[full,light]=result.years;
 const viewByTerm=trimesterRows(light);
 assert.equal((viewByTerm.match(/class="studyTerm"/g)||[]).length,3);
 assert(viewByTerm.indexOf('Data tools')<viewByTerm.indexOf('Data project'));
 const different={c:{offers:[{year:2026,term:2,ects:4},{year:2027,term:3,ects:6}]}};
 assert.deepEqual(possibleTerms(different,light).map(s=>[s.planTerm,s.units]),[[3,6]]);
 assert.deepEqual(possibleTerms(different,{...light,calendar:2028}).map(s=>s.planTerm).sort(),[2,3]);
 assert(full.auto&&light.auto);assert.deepEqual(full.termTotals,[22,23,14]);
 assert.equal(full.total,59);assert.equal(full.suggestions.length,0);
 assert.deepEqual(light.termTotals,[20,20,20]);assert.equal(light.total,60);
 assert.deepEqual(light.suggestions.map(x=>[x.c.id,x.planTerm]),[['ZZ1',2],['ZZ2',3]]);
 assert(light.suggestions[1].priorCourses.includes('Data tools'));
 assert(light.options.find(x=>x.c.id==='ZZ3').gaps.includes('code:HS1'));
 assert(!full.options.some(x=>x.c.id==='ZZ3'));
 assert(!light.suggestions.some(x=>x.c.id==='ZZ4'||x.c.id==='ZZ5'));
 assert(loadStrip(light).includes('20'));assert(syllabusDetails(light.suggestions[0].c).includes('HS1'));
 assert.deepEqual(courseNode({title:'Deep Learning',requirements:{source:'syllabus',none:true}}).needs,[]);
 assert.deepEqual(courseNode({title:'Deep Learning',requirements:{source:'syllabus',must:['prob'],nice:['ml']}}).needs,['prob']);
 assert.deepEqual(courseNode({title:'Deep Learning',requirements:{source:'title',none:true}}).needs,['ml']);
 const indexed={history:[],electives:{courses:[{}]}};
 attachIndex(indexed,{history:[],electives:[rule(['prog'])]});assert.deepEqual(indexed.electives.courses[0].requirements.must,['prog']);
 const pending=fixture('Q1','Waiting for a seat',2027,3,10,'elective',{state:'requested',wait:1});
 access.data.history=[pending,{...plan[3],state:'enrolled'}];startPicks();
 assert.equal(run().years[1].base,51);
 planPrefs({auto:true,annual:48});assert.equal(run().years[1].suggestions.length,0);
 planPrefs({pins:{'2-0':'ZZ3'}});const manual=run().years[1].suggestions[0];
 assert(manual.pinned&&manual.gaps.includes('code:HS1'));
 resetConnection();
 console.log('PASS term placement, ECTS, merged fixed courses, waitlist, closed terms, syllabus precedence, pins and same-year chains.');
}
`);
