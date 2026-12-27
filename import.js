const synopsis=new Map(courses.map(c=>[c.id,{req:c.req,note:c.note,source:c.source}]));
const verifiedSize=courses.length;
const codeOK=k=>typeof k==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,44}$/.test(k)&&!Object.hasOwn(Object.prototype,k);
function updateNotes(){
 for(const c of courses){
  Object.assign(c,synopsis.get(c.id));
  const tags=arr(state.notes?.[c.id]).filter(k=>Object.hasOwn(skills,k));
  if(Array.isArray(state.notes?.[c.id])){c.req=tags;c.note=(c.note||'')+' You reviewed the topic list.';c.source=c.source||'Your syllabus review'}
 }
}
function analyseSyllabus(id){
 const c=byId[id];
 show('Check a syllabus','<p>'+c.title+'</p><p>Paste the prerequisites or select them below. Matching uses subject keywords in English and Ukrainian. Confirm any suggestions. Only your topic selections are saved in this tab.</p><textarea id="syll" rows="5" maxlength="60000" aria-label="Syllabus text" placeholder="Paste prerequisites here"></textarea><button class="text" data-a="detect">Find topics</button><p role="status" id="detectReport"></p><div class="checks">'+Object.entries(skills).map(([key,title])=>'<label><input type="checkbox" data-prep="'+key+'" '+(c.req.includes(key)?'checked ':'')+'>'+title+'</label>').join('')+'</div>','<button class="secondary" data-a="detail" data-k="'+id+'">Back</button><button class="primary" data-a="setPrep" data-k="'+id+'">Use checked topics</button>')
}
const phrases={prob:/probabil|ймовірн/i,lin:/linear algebra|лінійн\w* алгебр|лінійн[аоїу]* алгебр/i,prog:/programming|python|програмуван/i,analysis:/real analysis|математичн[ийого]* аналіз/i,calc:/\bcalculus\b|диференціальн[ео] числення/i,multi:/multivaria|several variables|багатьох змінних/i,opt:/optimi[sz]ation (i|1)\b|оптимізації 1/i,proof:/proof[- ]based|доведень/i,geo:/analytic(al)? geometry|coordinate geometry|аналітичн[аоуі]* геометр/i,stats:/mathematical statistics|математичн[аіоу]* статистик/i,diff:/differential equations|диференціальн[іих]* рівнян/i,sql:/\bsql\b/i,eng:/data engineering concepts/i,group:/group theory|теорі[яї] груп/i,ring:/ring theory|theory of rings|теорі[яї] кілець/i,micro:/intermediate micro|мікроекономік/i,psy:/intro(duction)? to psychology|загальн[аоїу]* психолог/i};

const arr=x=>Array.isArray(x)?x:[];
const hesc=escapeText;
function requirements(c){
 const missing=ev(c).missing;
 return (missing.length?'<p class="hint">Review '+missing.map(k=>skills[k]).join(', ')+'. You may already know these subjects.</p>':'')+'<button class="text" data-a="syllabus" data-k="'+c.id+'">Check a syllabus</button>';
}
function openImport(){
 show('Course catalog &amp; KSE Hub',
 '<p>Use the public study plans or add your own course list. Files are processed in this tab.</p><h4>Import a catalog</h4><p>Choose your downloaded PeerPick HTML snapshot or a JSON list of courses. For grades, choose Import grades below.</p><input type="file" accept=".html,.json" id="catalogFile" aria-label="Catalog file"><p><button class="primary" data-a="loadFile">Load catalog</button></p><div role="status" id="catalogStatus"></div><details><summary>JSON format</summary><p>Use a list of objects or a Hub response with a courses or result list. Include discipline_code and title. Optional fields include ects, level, tags, n, format, grade_type and syllabus_text. For a syllabus, only recognized topics are kept.</p><code>[{"discipline_code":"DEMO1","title":"Example","ects":4,"level":"BA","tags":["math"]}]</code></details><h4>University services</h4><button class="text" data-a="connectKse">KSE Hub connection</button><p>Confirm registration and availability through the university portal.</p>',
 '<button class="text" data-a="privacy">Privacy</button><button class="secondary" data-a="grades">Import grades</button><button class="primary" data-a="close">Done</button>')
}
function parseCatalog(text){
 let rows;
 const raw=text.match(/const raw\s*=\s*\x60([^\x60]+)\x60/);
 if(raw){
  rows=raw[1].trim().split(/\r?\n/).map(line=>{
   const [discipline_code,ects,n,type,tags,...words]=line.trim().split(/\s+/);
   const level=['MA','PhD'].includes(words.at(-1))?words.pop():'BA';
   return {discipline_code,ects,n,level,title:words.join(' '),tags:tags.split('+'),format:formats[type[1]],grade_type:type[0]==='p'?'Pass/fail':'Exam'};
  })
 }else{
  rows=JSON.parse(text);if(!Array.isArray(rows))rows=rows?.result??rows?.courses??rows?.courseList;
 }
 if(!Array.isArray(rows)||rows.length>1500||!rows.length)throw Error('No course list');
 const keep=new Map();
 for(const x of rows){
  const id=x?.discipline_code||x?.code,title=typeof x?.title==='string'?x.title.trim().slice(0,180):'';
  if(!codeOK(id)||!title||publicRows.some(r=>r[0]===id))continue;
  const known=courses.slice(0,verifiedSize).find(c=>c.title.toLowerCase()===title.toLowerCase());
  const tags=[...new Set(arr(x.tags).filter(k=>typeof k==='string'&&Object.hasOwn(subjects,k)))].slice(0,2);
  const n=x.n!=null&&Number.isInteger(+x.n)&&+x.n>=0&&+x.n<=50000?Number(x.n):null;
  keep.set(id,{id,academicYear:yearInt(x.year),studyYear:studyInt(x.study_year)||studyInt(x.year)||studyInt(known?.year),required:/required|compulsor|mandatory|обов.язк/i.test(x.kind||''),title:escapeText(title),study:documentTopics(x)||usableTopics(x.study),n,ects:x.ects>0&&x.ects<=120?+x.ects:0,level:['MA','PhD','BA'].includes(x.level)?x.level:'BA',format:Object.values(formats).includes(x.format)?x.format:'Check Hub',grade:['Pass/fail','Exam'].includes(x.grade_type)?x.grade_type:'Check Hub',tags:tags.length?tags:known?.tags||['other'],req:known?.req||[],note:'Imported in this tab. Confirm course details with the university.'});
 }
 if(!keep.size)throw Error('Invalid format');
 return [...keep.values()];
}
function restoreCourses(){
 for(const c of [...(picks?.items||[]),...arr(state.items)]){
  if(!codeOK(c.id)||Object.hasOwn(byId,c.id))continue;
  courses.push(c);byId[c.id]=c;synopsis.set(c.id,{req:c.req,note:c.note,source:c.source});
 }
 for(const level of ['BA','MA','PhD']){
   const a=courses.filter(c=>c.level===level&&c.n!=null).map(c=>c.n);
   medians[level]=a.length?median(a):0;
 }
}
function clearLocalExtras(){
 state.items=[];state.notes={};state.onlyMine=false;
 for(const c of courses.splice(verifiedSize)){delete byId[c.id];synopsis.delete(c.id)}
 updateNotes();try{sessionStorage.removeItem(dataKey)}catch{}
}
function hubHeader(home){
 const el=$('#hubStatus');el.hidden=!home||!state.items?.length;
 if(picks){el.hidden=true;return}
 if(!el.hidden)el.innerHTML='<div class="line"><span>'+state.items.length+' courses imported</span><button data-a="toggleList" class="text">'+(state.onlyMine?'Include public catalog':'Imported courses only')+'</button></div>';
}
function privacy(){show('Your data','<p>Study goals are matched in this tab using career phrases, topics and available syllabus vectors. Clear goal removes the prompt. This site processes grades, syllabi and peer files locally. Your profile is kept in this browser tab using session storage. Clear your data in My profile, especially on shared devices.</p><p>Only recognized or selected topics from pasted syllabi are kept. Favorite-based matching uses verified interest scores of 4 or 5 and available subject classifications. It runs in this tab and is never sent to other students. Review exports contain your interests, subjects, course history and votes. Share files only with people you trust.</p><p>Students rate four dimensions from 1 to 5. PeerPick checks enrollment and term dates through KSE. This does not verify exam results. A separate pseudonymous identifier per course allows one editable rating. Averages require three verified ratings. Weekly hours and whether you would take the course again are optional. The average hours and the percentage answering yes each need three answers. Skips do not count. You can add up to three preset course tags. A tag appears after three students choose it. Syllabus links require student sign-in and the document owner controls access. No personal names, grades or notes are published. Remove your ratings in Peer reviews.</p><p>For personal recommendations, PeerPick compares your verified favorites and, if enabled, the interests you select. When you choose to help others, a separate set of protected comparison tags is stored with each of your ratings. You can remove these tags in Peer reviews without deleting your ratings. Other students see only combined results for groups of at least three. Grades and notes stay out of matching.</p><p>Rate five eligible courses, or all of them if you have fewer. If none are eligible, no rating is required. PeerPick then uses your shared Hub records to rank electives. The matching runs in this tab. Signing out removes the automatic match context. Your chosen interests, courses you save and data you explicitly apply stay until cleared. Vercel hosts the public files. External links open other services with their own privacy policies. PeerPick is an independent project.</p>')}
async function hubClick(a,k,btn){
 if(a==='hub')openImport();
 if(a==='grades'){draft=structuredClone(p);profile('import')}
 if(a==='privacy')privacy();
 if(a==='toggleList'){state.onlyMine=!state.onlyMine;save();go('discover');f.level='all';results()}
 if(a==='loadFile'){
  const file=$('#catalogFile').files[0],out=$('#catalogStatus');
  if(!file||file.size>4000000){out.textContent='Select a PeerPick HTML or JSON file smaller than 4 MB.';return}
  try{
   const items=parseCatalog(await file.text());if(!out.isConnected)return;
   const pool=new Map(arr(state.items).map(v=>[v.id,v]));for(const x of items)pool.set(x.id,x);
   if(pool.size>1500)throw Error();
   for(const c of courses.splice(verifiedSize)){delete byId[c.id];synopsis.delete(c.id)}
   state.items=[...pool.values()];state.onlyMine=true;if(picks)roundView=false;restoreCourses();learnFavorites();updateNotes();save();
   go('discover');f.level='all';results();msg(items.length+' courses loaded in this tab');
  }catch{out.textContent='No valid catalog found. Check the file format and course codes.'}
 }
  if(a==='syllabus')analyseSyllabus(k);
 if(a==='detect'){
 const input=$('#syll').value;let n=0;
 for(const x of modal.querySelectorAll('[data-prep]'))if(phrases[x.dataset.prep].test(input)){x.checked=true;n++}
 $('#detectReport').textContent=n+' topics detected. Confirm actual prerequisites below.'
 }
 if(a==='setPrep'){(state.notes??={})[k]=[...modal.querySelectorAll('[data-prep]:checked')].map(x=>x.dataset.prep);updateNotes();save();render();detail(k)}

}
subjects.other='Other subjects';icons.other=icons.book;
restoreCourses();updateNotes();
const returningToHub=typeof window.location!=='undefined'&&window.location.hash.startsWith('#hub=');
if(returningToHub){
 $('#hero').hidden=true;$('#finder').hidden=true;$('#matchPanel').hidden=false;
 $('#matchPanel').innerHTML='<p role="status">Checking your KSE courses and previous ratings…</p>';
}else render();
if(typeof window.location!=="undefined"){
 restoreLogin().then(fresh=>{
  render();
  return checkReviews(!!fresh).then(()=>{if(fresh&&!needsReviews()&&!modal.open)showGuide(true)});
 }).catch(()=>{endPicks();render();msg('The course list could not be prepared. Check My KSE data.');});
}

document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&inHub())checkReviews();
});
if(typeof window.addEventListener==='function')window.addEventListener('pageshow',e=>{
 if(e.persisted){
  clearReviewGate();modal.close();render();checkReviews();
 }
});
