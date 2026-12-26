// All user-entered text stays in this tab. Rating requests only carry validated numbers and an anonymous editing key.
const service='https://peerpick-kse.ikucha.chatgpt.site';
const metrics=[
 ['overall','Overall','Poor','Excellent'],
 ['interest','Interest','Boring','Engaging'],
 ['difficulty','Difficulty','Easy','Very hard'],
 ['workload','Workload','Light','Heavy'],
 ['usefulness','Usefulness','Low','High']
];
const enc64=x=>btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const newKey=()=>enc64(crypto.getRandomValues(new Uint8Array(32)));
let averages=new Map(),reviewStatus='loading',hubConnected=false,contact='',access=null;
let lastLoad=0;
const inHub=()=>!!access?.token&&access.expires>Date.now();
const rateId=c=>!c.track?(courses.slice(0,54).find(x=>x.title.toLowerCase()===c.title.toLowerCase())?.id||c.id):c.id;
const scoreOf=c=>averages.get(rateId(c));
const ownerKey=code=>'peerpick.edit.v1.'+code;
function readEditingKey(id,create=false){
 try{
  const name=ownerKey(id);let key=localStorage.getItem(name);
  if(!key&&create){key=newKey();localStorage.setItem(name,key)}
  return key;
 }catch{return null}
}
async function requestAPI(path,body,withLogin=false){
 const headers={Accept:'application/json'};if(body)headers['Content-Type']='application/json';
 if(withLogin&&inHub())headers.Authorization='Bearer '+access.token;
 const res=await fetch(service+path,{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(14000)});
 const json=await res.json();
 if(!res.ok)throw new Error(json.error||'Request failed.');
 return json
}
async function loadRatings(){
 const seq=++lastLoad;
 try{
  const data=await requestAPI('/v1/ratings');
  if(seq!==lastLoad)return;
  averages=new Map(data.ratings.filter(o=>metrics.every(([k])=>Number.isFinite(o[k])&&o[k]>=1&&o[k]<=5)).map(o=>[o.course,o]));
  reviewStatus='ready';hubConnected=data.enabled===true;contact=data.contact||'';
 }catch{if(seq===lastLoad)reviewStatus='offline'}
 if(seq===lastLoad)render()
}
function rateLink(c){
 const row=scoreOf(c);
 return '<button class="rateLink" data-a="rate" data-k="'+c.id+'" aria-label="Rate '+c.title+'">'+ic('star',16,!!row)+(row?row.overall.toFixed(1)+' / 5':'Rate course')+'</button>';
}
function summaryBox(c){
 const r=scoreOf(c);
 const content=r?'<div class="scaleBars">'+metrics.map(([key,label])=>'<div><span>'+label+'</span><i><b style="width:'+20*r[key]+'%"></b></i><strong>'+r[key].toFixed(1)+'</strong></div>').join('')+'</div>':'<p class="hint">'+(reviewStatus==='offline'?'The ratings service is unavailable. Retry in Peer reviews.':reviewStatus==='loading'?'Checking ratings…':'Averages appear after three independent rating keys. No individual responses are shown.')+'</p>';
 return '<div class="summaryBox"><div class="row"><strong>Course ratings</strong>'+rateLink(c)+'</div>'+content+(r?'<small>Out of 5. Higher difficulty and workload mean harder and heavier.</small>':'')+'</div>'
}
function ratingBoard(){
 const rated=courses.filter(c=>scoreOf(c)).sort((a,b)=>scoreOf(b).overall-scoreOf(a).overall);
 const edited=courses.filter(c=>readEditingKey(rateId(c))||state.myRatings?.[rateId(c)]||state.reflections?.[rateId(c)]);
 return '<section class="panel ratingsPanel"><div class="row"><h2>Anonymous course ratings</h2><button class="text" data-a="reloadRatings">Refresh</button></div><p>A course shows only averages after three ratings. Guest ratings are tied to this browser and are not verified by KSE. Notes stay in your tab.</p><button class="primary" data-a="rate">'+ic('star',18)+'Write a review</button>'+(reviewStatus==='offline'?'<p role="status">Ratings are unavailable. You can still write a private note.</p>':reviewStatus==='loading'?'<p>Loading ratings…</p>':rated.length?'<h4>Rated courses</h4>'+rated.map(c=>'<div class="line"><button data-a="detail" class="text" data-k="'+c.id+'">'+c.title+'</button>'+rateLink(c)+'</div>').join(''):'<p class="hint">No published averages yet.</p>')+(edited.length?'<h4>Your reviews on this device</h4>'+edited.map(c=>'<div class="line"><span>'+c.title+'</span><button class="text" data-a="rate" data-k="'+c.id+'">Manage</button></div>').join(''):'')+'</section>';
}
let revision=0;
async function reviewDialog(id=''){
 const version=++revision;
 const c=byId[id];
 const choose='<label class="select add"><select id="rateWhich" aria-label="Course to rate">'+courseOptions(id)+'</select>'+ic('down')+'</label>';
 if(!c)return show('Write a review','<p>Choose a course you have taken.</p>'+choose);
 const key=rateId(c),editing=readEditingKey(key),useAccount=!editing&&inHub();
 let old=state.myRatings?.[key],problem='';
 if(editing||useAccount){
  show('Your course review','<p>Checking your previous rating…</p>');
  const element=$('#modalTitle');
  try{
   const reply=await requestAPI('/v1/review',{course:key,action:'read',key:editing||undefined},useAccount);
   old=reply.mine;
   if(!old)delete state.myRatings?.[key];else(state.myRatings??={})[key]=old;
   save();
  }catch{problem='Could not check your previous rating. Retry before publishing.'}
  if(!modal.open||revision!==version||element!==$('#modalTitle'))return;
 }
 const scores=metrics.map(([k,n,l,r])=>'<fieldset class="scale"><legend>'+n+'</legend><div>'+[1,2,3,4,5].map(v=>'<label><input type="radio" name="'+k+'" value="'+v+'" '+(old?.[k]===v?'checked':'')+'><span>'+v+'</span></label>').join('')+'</div><div class="scaleHint"><small>'+l+'</small><small>'+r+'</small></div></fieldset>').join('');
 show(old?'Edit your review':'Write a review',choose+'<p class="fine">Only numeric averages become public after three ratings. '+(useAccount?'Your Hub account can update one rating per course.':'Keep this browser’s site data to edit or remove your anonymous rating.')+'</p><div id="scoreForm">'+scores+'</div><label class="privateNote"><b>Private note</b> · this tab only<textarea rows="3" maxlength="1600" id="reflection" placeholder="What would you tell yourself before taking this course?">'+escapeText(state.reflections?.[key]||'')+'</textarea></label><div class="checks"><label><input type="checkbox" id="attended">I took this course and agree to share only my five scores for the course averages.</label></div><p class="warn" role="status" id="rateMessage">'+escapeText(problem)+'</p>',
 (old?'<button class="text danger" data-a="removeRating" data-k="'+id+'">Remove rating</button>':'')+'<button class="secondary" data-a="keepNote" data-k="'+id+'">Save note</button><button class="primary" data-a="publishRating" data-k="'+id+'" '+(problem?'disabled':'')+'>'+(old?'Update scores':'Submit scores')+'</button>');
 $('#scoreForm').dataset.member=useAccount?'yes':'no'
}
function rememberNote(id){
 const value=$('#reflection').value.trim(),key=rateId(byId[id]);
 if(value)(state.reflections??={})[key]=value;
 else delete state.reflections?.[key];
 save();
}
function ratingMessage(value){const t=$('#rateMessage');if(t){t.textContent=value;t.scrollIntoView({block:'nearest'})}}
async function sendRating(id,action,button){
 const course=rateId(byId[id]),member=$('#scoreForm').dataset.member==='yes';
 const scores={};
 if(action==='save'){
  for(const [k,title] of metrics){
   const v=modal.querySelector('input[name="'+k+'"]:checked');
   if(!v){ratingMessage('Choose a score for '+title.toLowerCase()+'.');modal.querySelector('input[name="'+k+'"]').focus();return}
   scores[k]=+v.value;
  }
  if(!$('#attended').checked)return ratingMessage('Confirm you took this course and consent to sharing the scores.');
 }
 if(member&&!inHub())return ratingMessage('Your sign-in expired. Sign in again to edit your rating.');
 const key=member?undefined:readEditingKey(course,action==='save');
 if(!member&&!key)return ratingMessage('Local storage is unavailable. Enable it to manage your anonymous rating.');
 button.disabled=true;
 const original=$('#rateMessage');
 try{
  const out=await requestAPI('/v1/review',{action,course,key,scores:action==='save'?scores:undefined},member);
  if(action==='save'){
   (state.myRatings??={})[course]=out.mine;
   if(original===$('#rateMessage'))rememberNote(id)
  }else{
   delete state.myRatings?.[course];
   if(!member)try{localStorage.removeItem(ownerKey(course))}catch{}
  }
  save();if(original===$('#rateMessage'))modal.close();render();
  msg(action==='save'?'Scores saved. Your note stays private.':'Rating removed. Your private note is unchanged.');
  await loadRatings()
 }catch(error){
  if(original===$('#rateMessage'))ratingMessage(error.message?.startsWith('This course')?error.message:'Could not confirm the change. Check your connection and reopen the review to retry.');
 }finally{button.disabled=false}
}

const authRecord='peerpick.hub.tab.1',proofName='peerpick.hub.proof',stateName='peerpick.hub.state';
function resetConnection(){
 access=null;
 try{sessionStorage.removeItem(authRecord);sessionStorage.removeItem(proofName);sessionStorage.removeItem(stateName)}catch{}
}
function showConnection(){
 if(inHub())return importPreview();
 const fields=[['courses','My courses','Identify familiar subjects and courses already taken.'],['program','Program','Suggest the appropriate degree level.'],['study_plan','Study plan & minors','See program requirements.'],['electives','Elective round','Import current offerings, choices and waiting lists.'],['schedule','Timetable','Download your classes for one week and term dates.']];
 const consent='<p>PeerPick is an independent project by <a target="_blank" rel="noopener noreferrer" href="https://github.com/victoriaportnaya">victoriaportnaya</a>. '+(contact?'For deletion or support, contact '+escapeText(contact)+'.':'')+'</p><p class="outcome">After sign-in, KSE Hub returns you to <b>victoriaportnaya.github.io</b>. The PeerPick server at <b>peerpick-kse.ikucha.chatgpt.site</b> exchanges the one-time code and processes the records you select.</p><details><summary>How PeerPick handles your data</summary><p>Hub shares basic profile data to verify student status. PeerPick discards names and emails. A course-specific identifier allows one editable rating per student. You can delete ratings in Peer reviews.</p><p>Sign-in and selected records stay in this tab for up to one hour. A single-use encrypted transfer expires after two minutes. Applied profile fields stay in this tab until cleared.</p></details>';
 const status=reviewStatus==='loading'?'Checking the server…':reviewStatus==='offline'?'Could not reach PeerPick. Try again later.':'Automatic import is waiting for the KSE app credentials. You can still use files, rate courses and export your data.';
 show('KSE Hub',hubConnected?consent+'<p class="fine"><b>Choose what to import before signing in.</b> All boxes are optional. These permissions exclude grades.</p><div class="checks">'+fields.map(([key,title,desc])=>'<label><input type="checkbox" data-permission="'+key+'"><span><b>'+title+'</b><br><small>'+desc+'</small></span></label>').join('')+'</div><label id="weekKse" hidden>Week starting <input type="date" id="weekFrom" value="'+new Date().toISOString().slice(0,10)+'"></label><p id="authInfo" role="status"></p>':'<p class="outcome">'+status+'</p><p>Never enter a KSE password or app key here. Sign in on the university portal to check your current courses.</p><a href="https://hub.kse.today/electives" target="_blank" rel="noopener noreferrer">Open KSE Hub</a>','<button class="secondary" data-a="hub">Import from file</button>'+(hubConnected?'<button data-a="startKse" class="hubLogin">Login with KSE Hub</button>':'<button class="primary" data-a="exports">Export my data</button>'));
 if(hubConnected)modal.querySelector('[data-permission="schedule"]').onchange=e=>$('#weekKse').hidden=!e.target.checked;
}
async function login(){
 if(!hubConnected)return;
 const scopes=[...modal.querySelectorAll('[data-permission]:checked')].map(x=>x.dataset.permission);
 const start=$('#weekFrom').value;
 if(scopes.includes('schedule')&&!start){$('#authInfo').textContent='Choose a date.';return}
 const button=modal.querySelector('[data-a="startKse"]'),hint=$('#authInfo');
 if(button.disabled)return;
 button.disabled=true;hint.textContent='Opening KSE Hub…';
 try{
  const verifier=newKey();
  const proof=enc64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const {authorize}=await requestAPI('/v1/login',{scope:scopes.join(' '),proof,week:scopes.includes('schedule')?start:''});
  if(!button.isConnected||!modal.open)return;
  const auth=new URL(authorize),state=auth.searchParams.get('state');
  if(auth.origin!=='https://api.kse.today'||auth.pathname!=='/apps/oauth/authorize'||
     auth.searchParams.get('redirect_uri')!=='https://victoriaportnaya.github.io/peerpick/kse.html'||
     auth.searchParams.get('code_challenge_method')!=='S256'||!/^[\w-]{43}$/.test(state||''))throw Error('Invalid sign-in response');
  sessionStorage.setItem(proofName,verifier);
  sessionStorage.setItem(stateName,state);
  window.location.assign(auth.href);
 }catch{
  hint.textContent='Could not open KSE Hub. Check your connection and allow session storage, then try again.';
  button.disabled=false;
 }
}
async function restoreLogin(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(authRecord));
  if(saved?.expires>Date.now()){access=saved;expireAccess()}else sessionStorage.removeItem(authRecord);
  if(!window.location.hash.startsWith('#hub='))return;
  const ticket=window.location.hash.slice(5);
  window.history.replaceState({},'',window.location.pathname);
  const verifier=sessionStorage.getItem(proofName);sessionStorage.removeItem(proofName);sessionStorage.removeItem(stateName);
  if(!/^[\w-]{43}$/.test(ticket)||!verifier){
   const reasons={failed:'Hub could not finish the import. Sign in again to retry.',declined:'Hub sign-in was declined.',ineligible:'A KSE student record is required.',busy:'Hub is busy. Please wait before trying again.',unavailable:'KSE login is not configured yet.'};
   show('KSE Hub','<p>'+escapeText(reasons[ticket]||'This sign-in expired or was interrupted.')+'</p>');return;
  }
  access=await requestAPI('/v1/redeem',{ticket,verifier});sessionStorage.setItem(authRecord,JSON.stringify(access));expireAccess();importPreview()
 }catch{msg('The import could not be completed. Retry in KSE Hub.')}
}
function importPreview(){
 if(!inHub()){resetConnection();return showConnection()}
 const d=access.data,pr=d.program,r=d.electives;
 const chunk=(t,a,fn)=>Array.isArray(a)?'<details><summary>'+t+' · '+a.length+'</summary>'+a.map(x=>'<div class="line">'+escapeText(fn(x))+'</div>').join('')+'</details>':'';
 const cname=x=>[x.discipline_code,x.title,x.state].filter(Boolean).join(' · ');
 const unavailable=[...arr(d.errors).map(x=>x.name),...arr(d.missing)];
 show('Your KSE data','<p class="outcome">Student status verified. '+(pr?escapeText(pr.name||pr.code):'')+'</p>'+(access.warning?'<p>Check Connected apps in KSE Hub to revoke any remaining access.</p>':'')+(unavailable.length?'<p>Unavailable · '+unavailable.map(escapeText).join(', ')+'</p>':'')+
 chunk('My courses',d.history,cname)+chunk('Study plan',d.plan,cname)+chunk('Minors',d.minors,x=>x.title+' · '+x.codes.join(', '))+
 (r?'<h4>'+escapeText(r.session||'Electives')+' · '+(r.open?'Open':'Closed')+'</h4>'+chunk('Electives',r.courses,x=>cname(x)+' · '+(x.selection||'No selection')+(x.wait?' #'+x.wait:'')):'')+
 chunk('Academic calendar',d.terms,x=>[x.name,x.start,x.end].join(' · '))+chunk('Timetable',d.week,x=>[x.day,x.start+'–'+x.end,x.title].join(' · '))+
 '<button data-a="catalogHub" class="text">Browse course catalog</button><p>Apply recognized subjects and past courses, degree level and available electives to this tab. Review these in My profile. Signing out clears the Hub session. Applied profile edits stay until cleared.</p><button class="text" data-a="signOut">Sign out</button>',
 '<button class="secondary" data-a="exports">Export my data</button><button class="primary" data-a="applyKse">Apply to profile</button>')
}
function useHubRecords(){
 if(!inHub())return showConnection();
 const d=access.data;
 if(d.program?.level)p.level=d.program.level;
 const selected=arr(d.electives?.courses).filter(x=>!['granted','place','enrolled'].includes(x.selection));
 if(selected.length){
  try{
   const items=parseCatalog(JSON.stringify(selected.map(x=>({...x,level:p.level}))));
   const pool=new Map(arr(state.items).map(v=>[v.id,v]));for(const x of items)pool.set(x.id,x);
   state.items=[...pool.values()];state.onlyMine=true;restoreCourses();updateNotes();
  }catch{}
 }
 const parsed=parseProfile(JSON.stringify(arr(d.history)),false);
 p.past={...parsed.past,...p.past};p.taken=[...new Set([...p.taken,...parsed.taken])];
 state.planned=[...new Set([...arr(d.plan),...arr(d.electives?.courses).filter(x=>['granted','place','enrolled'].includes(x.selection))].map(x=>x.discipline_code).filter(codeOK))];
 save();go('discover');msg('Profile updated. Check your background in My profile.')
}
function exportData(){
 const d={version:1,exportedAt:new Date().toISOString(),profile:{topics:p.topics,level:p.level,subjects:p.past,taken:p.taken,shortlist:p.saved,comparison:p.vs,retake:p.reviews},courseList:courses.filter(c=>!c.track||[...p.saved,...p.taken,...p.vs].includes(c.id)).map(c=>({discipline_code:c.id,title:c.title,ects:c.ects,level:c.level,tags:c.tags})),preparation:state.notes||{},myRatings:state.myRatings||{},privateNotes:state.reflections||{}};
 if(inHub())d.hub=access.data;
 return d;
}
function exportCSV(d){
 const rows=[['Section','Course or topic','Title','Value','ECTS','Overall','Interest','Difficulty','Workload','Usefulness','Private note']];
 const row=(type,key,title,value,ects)=>rows.push([type,key,title,value,ects]);
 for(const [id,g] of Object.entries(d.profile.subjects))row('Background',id,skills[id],g);
 for(const t of d.profile.topics)row('Interest',t,subjects[t]);
 row('Degree','','',d.profile.level);
 for(const k of ['taken','shortlist','comparison'])for(const id of d.profile[k])row(k,id,byId[id]?.title,'',byId[id]?.ects);
 for(const [id,val] of Object.entries(d.profile.retake))row('Retake',id,byId[id]?.title,val?'Yes':'No');
 for(const c of d.courseList)row('Catalog',c.discipline_code,c.title,c.level,c.ects);
 for(const [id,t] of Object.entries(d.preparation))row('Preparation',id,byId[id]?.title,t.map(x=>skills[x]).join(', '));
 for(const id of new Set([...Object.keys(d.myRatings),...Object.keys(d.privateNotes)]))rows.push(['My review',id,byId[id]?.title,'','',...metrics.map(([k])=>d.myRatings[id]?.[k]),d.privateNotes[id]]);
 if(d.hub){
  for(const [name,records] of Object.entries(d.hub)){
   if(name==='electives'){for(const course of arr(records?.courses))row('Hub electives',course.discipline_code,course.title,course.selection,course.ects);continue}
   const values=Array.isArray(records)?records:[records];
   for(const v of values)row('Hub '+name,v?.discipline_code||v?.id,v?.title||v?.name,typeof v==='object'?JSON.stringify(v):v,v?.ects);
  }
 }
 const quoted=x=>{let str=String(x??'');if(/^\s*[=+@-]/.test(str))str="'"+str;return '"'+str.replace(/"/g,'""')+'"'};
 return '\ufeff'+rows.map(r=>Array.from({length:11},(_,i)=>quoted(r[i])).join(',')).join('\r\n');
}
function exportModal(){
 show('Export my data','<p>Your download includes your current profile, subject scores, course lists, ratings loaded in this tab and private notes.'+(inHub()?' Your selected Hub records will be included.':' No live Hub records are connected.')+'</p><p>Other students’ files and editing keys are excluded. Keep your download private.</p><p class="outcome">Choose CSV for spreadsheets or JSON for the full structured file.</p>','<button class="secondary" data-a="asCSV">Download CSV</button><button class="primary" data-a="asJSON">Download JSON</button>')
}
function downloadData(csv){
 const d=exportData(),content=csv?exportCSV(d):JSON.stringify(d,null,2);
 const url=URL.createObjectURL(new Blob([content],{type:csv?'text/csv;charset=utf-8':'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='PeerPick-'+new Date().toISOString().slice(0,10)+(csv?'.csv':'.json');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3500)
}
async function feedbackClick(a,k,btn){
 if(a==='rate')return reviewDialog(k);
 if(a==='keepNote'){rememberNote(k);modal.close();render();msg('Private note saved in this tab')}
 if(a==='publishRating')await sendRating(k,'save',btn);
 if(a==='removeRating')show('Remove this rating?','<p>Your five scores will stop contributing to the public averages. Your note stays in this tab.</p><div id="scoreForm" data-member="'+($('#scoreForm').dataset.member)+'"></div><p id="rateMessage" role="status"></p>','<button class="secondary" data-a="rate" data-k="'+k+'">Cancel</button><button class="primary" data-a="confirmRemove" data-k="'+k+'">Remove rating</button>');
 if(a==='confirmRemove')await sendRating(k,'remove',btn);
 if(a==='asCSV'||a==='asJSON')downloadData(a==='asCSV');
 if(a==='exports')exportModal();
 if(a==='reloadRatings')await loadRatings();
 if(a==='connectKse')showConnection();
 if(a==='startKse')await login();
 if(a==='applyKse')useHubRecords();
 if(a==='catalogHub')browseCatalog();
 if(a==='loadHub')await loadHubCatalog(btn);
 if(a==='signOut'){resetConnection();modal.close();render();msg('Signed out of PeerPick')}
 if(a==='erase'){resetConnection();state.reflections={};state.myRatings={};state.planned=[]}
}


function expireAccess(){
 const current=access;
 setTimeout(()=>{
  if(current!==access)return;
  resetConnection();modal.close();render();msg('Your KSE session expired. Applied profile data stays in this tab.')
 },Math.max(0,current.expires-Date.now()))
}
function browseCatalog(){
 if(!inHub())return showConnection();
 const year=new Date().getFullYear();
 show('KSE course catalog','<p>Load courses by academic year and term. The catalog also includes mandatory subjects. Verify eligibility in Hub.</p><div class="catalogFilters">'+select('catalogYear','Year',Object.fromEntries([year-2,year-1,year,year+1].map(x=>[x,x+'–'+(x+1)])),String(year))+select('catalogTerm','Term',{'1':'Term 1','2':'Term 2','3':'Term 3'},'2')+'</div><p id="catalogNote" role="status">Courses will be added to the current tab.</p>','<button class="secondary" data-a="connectKse">Back</button><button class="primary" data-a="loadHub">Load courses</button>')
}
async function loadHubCatalog(btn){
 if(!inHub())return showConnection();
 const dest=$('#catalogNote');btn.disabled=true;dest.textContent='Loading from Hub…';
 try{
  const data=await requestAPI('/v1/catalog?year='+$('#catalogYear').value+'&term='+$('#catalogTerm').value,null,true);
  if(!dest.isConnected||!inHub())return;
  if(!data.courses?.length){dest.textContent='No courses in this term.';return}
  const items=parseCatalog(JSON.stringify(data.courses.slice(0,1500)));
  const pool=new Map(arr(state.items).map(x=>[x.id,x]));for(const c of items)pool.set(c.id,c);
  state.items=[...pool.values()];state.onlyMine=true;restoreCourses();updateNotes();save();go('discover');f.level='all';results();
  msg(items.length+' courses loaded'+(data.partial||data.courses.length>1500?' · Partial list':''));
 }catch{dest.textContent='Could not load these courses. Please try again.'}finally{btn.disabled=false}
}
