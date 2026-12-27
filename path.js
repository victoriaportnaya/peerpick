// Academic dates and degree years are different. Never infer a year from a course code.
const yearInt=v=>Number.isInteger(+v)&&+v>=2000&&+v<=2099?+v:0;
const studyInt=v=>Number.isInteger(+v)&&+v>=1&&+v<=8?+v:0;
const ySpan=y=>y+'–'+String(y+1).slice(-2);
const yName=i=>i?uiText('Year '+i,i+' рік'):uiText('Year not listed','Рік не вказано');
const yBlock=(year,term)=>yearInt(year)*10+(+term||0);
const byRecent=(a,b)=>yBlock(b.year,b.term)-yBlock(a.year,a.term)||String(a.title).localeCompare(String(b.title));
function byAcademicYear(items,render,options=false){
 const blocks=new Map();
 for(const r of [...items].sort(byRecent)){
  const y=yearInt(r.year);
  if(!blocks.has(y))blocks.set(y,[]);
  blocks.get(y).push(r);
 }
 return [...blocks].map(([y,rows],i)=>{
  const label=y?ySpan(y):yName(0),body=rows.map(render).join('');
  return options?'<optgroup label="'+label+'">'+body+'</optgroup>':'<details class="academicBlock" '+(i?'':'open')+'><summary>'+label+' <small>'+rows.length+'</small>'+ic('down',16)+'</summary>'+body+'</details>';
 }).join('');
}
function pathDates(d,now=new Date()){
 const kyiv=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const parts=Object.fromEntries(kyiv.map(v=>[v.type,v.value]));
 const date=parts.year+'-'+parts.month+'-'+parts.day;
 const exact=arr(d.terms).find(o=>yearInt(o.year)&&(!o.type||/^(?:trimester|term|semester)$/.test(o.type))&&o.start&&o.start<=date&&date<=o.end);
 const today=yearInt(exact?.year)||(+parts.year-(+parts.month<9?1:0));
 const length=d.program?.level==='MA'?2:4;
 const grad=yearInt(d.program?.graduation);
 const first=Math.min(...arr(d.history).filter(x=>!irrelevant(x)&&!onlyPlanned(x)).map(x=>yearInt(x.year)).filter(Boolean),today);
 const start=grad&&grad>=today&&grad<=today+length?grad-length:Math.max(today-length+1,first);
 const pref=access?.pathPrefs||{};
 const n=studyInt(pref.length)||length,base=yearInt(pref.first)||start;
 return {date,today,first:base,length:n,current:Math.min(n+1,Math.max(1,today-base+1))};
}
function courseYear(c,dates){
 const explicit=studyInt(c.studyYear)||(c.track?studyInt(c.year):0);
 if(explicit)return explicit;
 const year=yearInt(c.academicYear);
 if(year)return studyInt(year-dates.first+1);
 return 0;
}
function arrangeYears(items,stats){
 const dates=pathDates(access?.data||{});
 const out=new Map(items.map(c=>[c,courseYear(c,dates)]));
 items.sort((a,b)=>(out.get(a)||99)-(out.get(b)||99)||stats.get(b).rank-stats.get(a).rank||a.title.localeCompare(b.title));
 return out;
}
function courseGrid(items,stats){
 const years=order==='year'?arrangeYears(items,stats):null;
 return items.slice(0,size).map((c,i)=>{
  const year=years?.get(c),header=years&&(!i||year!==years.get(items[i-1]))?'<h3 class="catalogYear">'+yName(year)+'</h3>':'';
  return header+card(c,i);
 }).join('');
}
const pathCatalog=new WeakMap();
const pathProgram=owner=>{
 const code=owner.data.program?.code||'';
 return /^[a-zA-Z0-9._-]{1,24}$/.test(code)?code:'';
};
const planUnits=n=>Number.isFinite(+n)&&+n>0&&+n<=120?+n:0;
const termNo=n=>[1,2,3].includes(+n)?+n:0;
const prepSkills=title=>Object.keys(phrases).filter(k=>k!=='proof'&&phrases[k].test(title));
const pathTitle=c=>canonical(String(c.title||'').replace(/&#39;/g,"'").replace(/&quot;/g,' '));
const isElective=type=>/elective|optional|вибірков/i.test(type||'')&&!/mandatory|required|compulsor|обов[’'ʼ]?язк/i.test(type||'');
const isRequired=type=>/mandatory|required|compulsor|^core$|обов[’'ʼ]?язк/i.test(type||'');
const isRequest=x=>x.wait>0||/request|wait|pending/.test(enrollment(x.selection)+' '+enrollment(x.state))||(+x.priority>0&&!/enroll|granted|confirmed/.test(enrollment(x.selection)));
const pathCount=(prefs,i)=>Number.isInteger(prefs.counts?.[i])&&prefs.counts[i]>=0&&prefs.counts[i]<=12?prefs.counts[i]:3;
const pathKey=(y,slot)=>y+'-'+slot;
const pathLabel=key=>({
 past:uiText('Past term','Минулий триместр'),history:uiText('Enrolled','Зараховано'),record:uiText('Hub record','Запис Hub'),
 planned:uiText('Planned','Заплановано'),registered:uiText('Pre-enrolled','Попередньо зараховано'),
 plan:uiText('Study plan','Навчальний план'),choice:uiText('Selected','Обрано'),pending:uiText('Requested','Заявка'),
 round:uiText('Open round','Відкритий набір'),reference:uiText('Public plan','Відкритий план'),archive:uiText('Past offering','З архіву'),
 catalog:uiText('KSE catalog','Каталог KSE'),file:uiText('Imported','Імпортовано')
})[key];
function degreeRecords(d,dates){
 const terms=new Set(arr(d.terms).filter(o=>o.end&&o.end<dates.date&&termNo(o.term)&&yearInt(o.year)&&(!o.type||/trimester|term|semester/.test(o.type))).map(o=>yBlock(o.year,o.term)));
 const verified=new Set(reviewList().map(x=>[x.code,x.year,x.term].join('/')));
 const found=[],codes=new Map(),names=new Map();
 // Enrollment describes status only. Classify a course with independent evidence
 // about its role in the student's degree, including duplicates across Hub feeds.
 function add(x,kind,round=null){
  if(irrelevant(x)||(!x.title&&!recordCode(x))||/withdraw|reject|cancel|denied/.test(enrollment(x.selection)))return;
  const code=recordCode(x),name=canonical(x.title),existing=(code&&codes.get(code))||(name&&names.get(name));
  const calendar=yearInt(x.year)||yearInt(round?.year);
  const yr=calendar?calendar-dates.first+1:studyInt(x.year);
  const year=yr>=1&&yr<=dates.length?yr:0,term=termNo(x.term)||termNo(round?.term);
  let entry=existing;
  if(!entry){
   entry={id:code,title:escapeText(x.title||code),kind,calendar,year,term,ects:planUnits(x.ects),topics:[],required:false,listed:false,typed:false,selected:false};
   found.push(entry);
  }else{
   if(!entry.year&&year&&!entry.calendar)Object.assign(entry,{year,calendar,term});
   if(!entry.ects)entry.ects=planUnits(x.ects);
   if(round&&['planned','registered','record'].includes(entry.kind))entry.kind=kind;
  }
  if(code)codes.set(code,entry);
  if(name)names.set(name,entry);
  entry.listed||=kind==='plan';
  entry.required||=isRequired(x.kind);
  entry.typed||=isElective(x.kind);
  entry.selected||=!!round;
  entry.elective=!entry.required&&(entry.typed||entry.selected&&!entry.listed);
  const meta=usableTopics(access?.localSyllabi?.[code])||usableTopics(x.study);
  if(meta)entry.topics=[...new Set([...entry.topics,...meta.topics])];
 }
 for(const x of [...arr(d.history)].sort(byRecent)){
  const completed=!onlyPlanned(x)&&(verified.has([recordCode(x),x.year,x.term].join('/'))||/^(completed|passed|finished)$/.test(enrollment(x.state))||prior(x)&&terms.has(yBlock(x.year,x.term)));
  const status=enrollment(x.state);
  const kind=completed?'past':isRequest(x)?'pending':/pre_?enroll|registered_only/.test(status)?'registered':onlyPlanned(x)?'planned':/enrolled|progress|ongoing/.test(status)?'history':'record';
  add(x,kind);
 }
 for(const x of arr(d.electives?.courses).filter(hasPlace)){
  add(x,isRequest(x)?'pending':'choice',d.electives);
 }
 for(const x of arr(d.plan))add(x,'plan');
 return found.sort((a,b)=>a.year-b.year||a.term-b.term||a.title.localeCompare(b.title));
}
function pathPool(d,dates){
 const pool=[],codes=new Set(),names=new Set();
 const block=x=>{if(recordCode(x))codes.add(recordCode(x));if(pathTitle(x))names.add(pathTitle(x))};
 for(const x of arr(d.electives?.courses))if(hasPlace(x)||irrelevant(x)||(picks.active&&unavailableCourse(x)))block(x);
 for(const id of [...p.taken,...arr(state.planned)])block(byId[id]||{id});
 for(const x of [...arr(d.history),...arr(d.plan)])if(!irrelevant(x))block(x);
 for(const x of arr(d.electives?.courses))if(isRequired(x.kind))block(x);
 const level=picks.level==='all'?'BA':picks.level;
 function add(c,source){
  if(!codeOK(c.id)||!c.title||codes.has(recordCode(c))||names.has(pathTitle(c))||picks.excluded(c))return;
  if(c.level&&level!==c.level&&source!=='round'&&source!=='archive')return;
  if(source==='file'&&c.required){block(c);return}
  block(c);
  const e=ev(c),g=e.goal;
  if(g?.disallowed)return;
  const themes=courseThemes(c);
  const fixed=source==='round'?yearInt(c.academicYear)||(studyInt(c.studyYear)?dates.first+c.studyYear-1:dates.today):0;
  const exact=source==='round'?fixed-dates.first+1:0;
  if(source==='round'&&(exact<dates.current||exact>dates.length))return;
  const recommended=studyInt(c.studyYear)||studyInt(c.track&&c.year);
  const stage=recommended||Math.min(dates.length,1+Math.min(2,c.req.length)+(/advanced|capstone|поглиблен/i.test(c.title)?1:0));
  const direct=!!g?.relevant,related=!!g?.supporting;
  const value=e.rank+(p.saved.includes(c.id)?28:0)+(source==='round'?28:source==='catalog'?14:source==='file'?8:0);
  pool.push({c,source,e,stage,exact,recommended,direct,related,value,topics:themes.detailed,teaches:prepSkills(c.title).filter(k=>!c.req.includes(k))});
 }
 if(picks.active)for(const c of picks.items)add(c,'round');
 for(const c of arr(pathCatalog.get(access)?.courses))add(c,'catalog');
 if(!picks.active)for(const c of picks.items)add(c,'archive');
 for(const c of courses.filter(x=>!x.track&&!picks.ids.has(x.id)))add(c,'file');
 for(const c of courses.filter(x=>x.track))add(c,'reference');
 return pool;
}
function buildPath(now){
 if(!inHub()||needsReviews()||!picks)return null;
 const d=access.data,dates=pathDates(d,now),prefs=access.pathPrefs||{};
 const records=degreeRecords(d,dates),pool=pathPool(d,dates),taken=new Set(),seenAreas=new Set();
 const career=careerEvidence(records.filter(x=>x.year||x.kind==='past'));
 for(const item of pool){
  item.alignment=courseAlignment(item,career);
  if(item.alignment.length)item.value+=item.alignment.some(m=>m.named)?30:8;
 }
 const years=Array.from({length:dates.length},(_,i)=>{
  const year=i+1,rows=records.filter(r=>r.year===year);
  const target=pathCount(prefs,year),reserved=rows.filter(r=>r.elective).length;
  return {year,calendar:dates.first+i,rows,target,reserved,slots:year<dates.current?0:Math.max(0,target-reserved),suggestions:[],gaps:[]};
 });
 const known=new Set(Object.keys(p.past)),preparedBy=new Map();
 const needs=new Set(pool.filter(x=>x.direct||(!hasGoal()&&x.value>=25)).flatMap(x=>x.c.req));
 const pins=new Map(),reservedIds=new Set();
 for(const y of years)for(let slot=0;slot<y.slots;slot++){
  const key=pathKey(y.year,slot),id=prefs.pins?.[key];
  const row=id&&pool.find(x=>x.c.id===id&&(!x.exact||x.exact===y.year)&&(x.exact||x.recommended<=y.year));
  if(row&&!reservedIds.has(id)){pins.set(key,row);reservedIds.add(id)}
 }
 const focused=hasGoal()&&(goal.paths.length||goal.focus.length||goal.words.length&&!goal.preferences.length);
 for(const y of years){
  const earlier=new Set(known),priorAreas=new Set(seenAreas);
  const usedAreas=new Map(),filled=new Set();
  const ranked=pool.filter(x=>!taken.has(x.c.id)&&(!x.exact||x.exact===y.year)&&(!x.recommended||x.recommended<=y.year||x.exact)).map(x=>{
   const gaps=x.c.req.filter(k=>!earlier.has(k)),bridges=x.teaches.some(k=>needs.has(k)&&!earlier.has(k));
   const connects=x.topics.find(k=>priorAreas.has(k)||[...priorAreas].some(prev=>adjacent(k,prev)));
   const score=x.value+(bridges?23:0)+(connects?12:0)-Math.abs(x.stage-y.year)*5-18*gaps.length;
   const buildsOn=x.c.req.map(k=>preparedBy.get(k)).find(Boolean);
   return {...x,gaps,bridges,buildsOn,connects,score};
  });
  const canSuggest=x=>!focused||x.direct||x.related||x.bridges||x.alignment.some(m=>m.named)||p.saved.includes(x.c.id);
  y.options=ranked.sort((a,b)=>b.score-a.score||a.c.title.localeCompare(b.c.title));
  for(let slot=0;slot<y.slots;slot++){
   const key=pathKey(y.year,slot),pin=pins.get(key);
   const adjusted=x=>x.score-(usedAreas.get(x.topics[0])||0)*8-(x.alignment.length&&x.alignment.every(m=>filled.has(m.k))?30:0);
   let best=pin&&y.options.find(x=>x.c.id===pin.c.id);
   if(!best)for(const option of y.options){
    if(taken.has(option.c.id)||reservedIds.has(option.c.id)||!canSuggest(option))continue;
    if(!best||adjusted(option)>adjusted(best))best=option;
   }
   if(!best)continue;
   taken.add(best.c.id);
   for(const m of best.alignment)filled.add(m.k);
   if(best.topics[0])usedAreas.set(best.topics[0],1+(usedAreas.get(best.topics[0])||0));
   y.suggestions.push({...best,key,pinned:!!pin});
   y.gaps.push(...best.gaps);
  }
  y.gaps=[...new Set(y.gaps)];
  for(const r of y.rows)if(r.kind!=='pending'&&(y.year>=dates.current||r.kind==='past')){
   for(const k of prepSkills(r.title)){known.add(k);preparedBy.set(k,r.title)}
   for(const k of detectAreas(r.title))seenAreas.add(k);
  }
  for(const s of y.suggestions){
   for(const k of s.teaches){known.add(k);preparedBy.set(k,s.c.title)}
   for(const k of s.topics)seenAreas.add(k);
  }
 }
 const path={dates,years,records,pool,other:records.filter(x=>!x.year),taken,focused};
 path.career=careerMap(path,career);
 return path;
}

function displayECTS(n){return n?+(n.toFixed(2))+' ECTS':'—'}
function pathCredits(rows){return rows.reduce((v,r)=>v+planUnits(r.ects),0)}
function planPrefs(delta){
 if(needsReviews())return;
 access.pathPrefs={...access.pathPrefs,...delta};
 try{sessionStorage.setItem(authRecord,JSON.stringify(access))}catch{msg(uiText('Changes last until reload.','Зміни діють до перезавантаження.'))}
}
function planWhy(x){
 const t=uiText;
 if(x.pinned)return t('Your choice','Ваш вибір');
 if(x.buildsOn)return t('Builds on ','Після курсу «')+x.buildsOn+(goalLocale==='uk'?'»':'');
 if(x.e.goal?.hits.length)return goalLabel(x.e.goal.hits[0].k,goalLocale);
 if(x.connects)return t('Builds on ','Продовжує тему «')+goalLabel(x.connects,goalLocale)+(goalLocale==='uk'?'»':'');
 if(x.bridges)return t('Preparation','Підготовка');
 if(x.e.goal?.supporting)return t('Related topic','Суміжна тема');
 if(x.e.goal?.relevant)return t('Goal match','Ваша ціль');
 if(x.e.content)return t('Like your favorites','Схоже на улюблені');
 return subjectName(mask(x.c));
}
function planCourseRow(r){
 const t=uiText,term=r.term?t('Term ','Триместр ')+r.term:'';
 return '<div class="pathRow record"><span class="pathMark '+r.kind+'">'+ic(r.kind==='past'?'check':r.kind==='pending'?'sort':'book',16)+'</span><div><strong>'+r.title+'</strong><small>'+[pathLabel(r.kind),r.elective?t('Elective','Вибірковий'):'',!r.year&&r.calendar?ySpan(r.calendar):'',term].filter(Boolean).join(' · ')+'</small></div><span class="pathUnits">'+displayECTS(r.ects)+'</span></div>';
}
function planProposal(x){
 const t=uiText,c=x.c;
 return '<div class="pathRow proposal"><span class="pathMark">'+ic(x.pinned?'bookmark':'magic',17,x.pinned)+'</span><div><button class="pathCourse" data-a="pathInfo" data-k="'+x.key+'">'+c.title+'</button><small>'+[pathLabel(x.source),planWhy(x)].filter(Boolean).join(' · ')+'</small></div><span class="pathUnits">'+displayECTS(c.ects)+'</span><button class="pathSwap" data-a="pathSwap" data-k="'+x.key+'" aria-label="'+t('Swap ','Замінити ')+c.title+'">'+ic('swap',17)+'<span>'+t('Swap','Замінити')+'</span></button></div>';
}
function pathYear(y,path){
 const t=uiText,current=y.year===path.dates.current,past=y.year<path.dates.current;
 const chosen=y.suggestions,rows=y.rows;
 const tags=[...new Set(chosen.map(x=>x.e.goal?.hits[0]?.k||x.topics[0]).filter(Boolean))].slice(0,2).map(k=>goalLabel(k,goalLocale));
 const learned=displaySkills(y.learned||[])||displaySkills(y.nextSkills||[]);
 const n=rows.length+chosen.length,done=rows.filter(x=>x.kind==='past').length;
 const list=rows.map(planCourseRow).join('');
 const missing=y.slots-chosen.length;
 const next=!past&&missing>0?path.years[y.year]?.gaps.filter(k=>!y.gaps.includes(k))||[]:[];
 const courseList=rows.length>4&&chosen.length?'<details class="pathRecords"><summary>'+t('Courses in Hub','Курси в Hub')+' · '+rows.length+ic('down',15)+'</summary>'+list+'</details>':list;
 const add=missing>0?'<button class="text pathAdd" data-a="pathSwap" data-k="'+pathKey(y.year,Array.from({length:y.slots},(_,i)=>i).find(i=>!chosen.some(s=>s.key===pathKey(y.year,i))))+'">'+ic('plus',15)+t('Choose another elective','Обрати ще один курс')+'</button>':'';
 const subtotal=pathCredits(rows.filter(r=>r.kind!=='pending'))+pathCredits(chosen.map(x=>x.c));
 const incomplete=rows.some(x=>!x.ects||x.kind==='pending')||chosen.some(x=>!x.c.ects);
 return '<details id="routeYear'+y.year+'" class="pathYear '+(current?'now':past?'before':'later')+'" '+(!past?'open':'')+'><summary>'+
  '<span class="pathNode">'+(past&&done&&done===n?ic('check',21):y.year)+'</span><span class="pathYearTitle"><strong>'+yName(y.year)+'</strong><small>'+ySpan(y.calendar)+'</small>'+(current?'<em>'+t('Now','Зараз')+'</em>':'')+'</span>'+
  '<span class="pathTopic">'+(learned|| (tags.length?tags.join(' · '):done?t(done+' in past terms','З минулих триместрів · '+done):''))+'</span>'+
  '<span class="pathTotal">'+(n?n+t(n===1?' course':' courses',' курс'+(n%10===1&&n!==11?'':n%10>=2&&n%10<=4&&(n<10||n>20)?'и':'ів')):'')+(subtotal?' · '+displayECTS(subtotal)+(incomplete?'*':''):'')+'</span>'+ic('down',18)+'</summary>'+
  '<div class="pathBody">'+
  (!past?'<div class="pathQuotaLine">'+t('Hub electives','Вибіркові в Hub')+' · '+y.reserved+' <span>'+t('Target','Орієнтир')+' · '+y.target+'</span>'+
   (y.target&&y.reserved>=y.target?t('Target reached','Орієнтир досягнуто'):'')+'</div>':'')+
  courseList+
  (chosen.length?'<div class="pathLabel">'+t('Suggested electives','Рекомендовані вибіркові')+'</div>'+chosen.map(planProposal).join(''):'')+
  (y.gaps.length?'<div class="pathPrep">'+ic('book',15)+'<span>'+t('Check your background in ','Перевірте підготовку з тем · ')+y.gaps.map(skillName).join(' · ')+'</span></div>':'')+
  (next.length?'<div class="pathPrep">'+ic('book',15)+'<span>'+t('Prepare for next year','Підготовка до наступного року')+' · '+next.map(skillName).join(' · ')+'</span></div>':'')+
  (!n||missing>0?'<div class="pathGap"><span>'+(past?t('No courses in this import','В імпорті немає курсів'):!y.slots?t('No extra electives planned','Додаткові вибіркові не заплановано'):t('No further matches','Інших збігів немає'))+'</span>'+add+'</div>':'')+'</div></details>';
}
function pathView(){
 if(!picks||!inHub()||needsReviews())return;
 const path=buildPath(),t=uiText;
 const {years,records,dates}=path;
 const inRange=records.filter(x=>x.year);
 const done=inRange.filter(x=>x.kind==='past').length,planned=years.reduce((n,y)=>n+y.suggestions.length,0);
 const total=inRange.length+planned,extras=pathCatalog.get(access),draft=arr(access.data.plan);
 const onFile=Array.isArray(access.data.plan),degree=access.data.program;
 const count=records.filter(x=>x.kind==='pending').length;
 const partial=count||inRange.some(x=>!x.ects)||years.some(y=>y.suggestions.some(x=>!x.c.ects));
 const title=t('My path','Мій шлях');
 const progress=years.map(y=>{
  const n=y.rows.length+y.suggestions.length,old=y.rows.filter(x=>x.kind==='past').length;
  const preview=y.newSkills?.length?y.newSkills:y.nextSkills;
  const intro=preview?.length?(y.newSkills?.length?'':t('Next · ','Далі · '))+displaySkills(preview.slice(0,2)):'';
  return '<button class="pathJump '+(y.year===dates.current?'active':'')+'" data-a="pathYear" data-k="'+y.year+'"><span>'+yName(y.year)+'</span><b>'+(n?old+' / '+n:'—')+'</b><i><i style="width:'+(n?100*old/n:0)+'%"></i></i>'+(intro?'<span class="pathSkill">'+intro+'</span>':'')+'</button>';
 }).join('');
 const tag=degree?.name||degree?.code||levels[picks.level]||'KSE';
 const more=t('Plan sources','Джерела плану');
 const options=path.career?.priorities.length||0;
 const summary=options?t('Career options · ','Варіанти за метою · ')+options:planned?t(planned+' in draft','Додано до чернетки · '+planned):'';
 $('#special').innerHTML='<section class="route" lang="'+goalLocale+'"><div class="routeHero"><div class="routeTop"><div><small>'+escapeText(tag)+' · '+dates.first+'–'+(dates.first+dates.length)+'</small><h1>'+title+'</h1></div>'+
 '<div class="routeActions"><button class="secondary" data-a="pathEdit">'+ic('tune',16)+t('Adjust plan','Налаштувати')+'</button><button class="secondary" data-a="pathPrint">'+ic('file',16)+t('Print / PDF','Друк / PDF')+'</button></div></div>'+
 '<div class="pathSummary">'+(total?'<strong>'+done+' / '+total+'</strong> '+t('courses in past terms','курсів із минулих триместрів'):'')+(summary?'<span>'+ic('magic',15)+summary+'</span>':'')+'</div>'+
 '<div class="pathProgress" style="--years:'+years.length+'">'+progress+'</div></div>'+
 '<div class="pathSource"><span>'+t('Draft only. Enroll in KSE Hub.','Орієнтовний план. Запис у KSE Hub.')+'</span>'+
 (!onFile?'<button class="text" data-a="pathConnect">'+ic('plus',15)+t('Connect study plan','Додати навчальний план')+'</button>':'')+
 '<button class="text" data-a="pathSources">'+ic('info',16)+more+'</button></div>'+
 (extras?.status?'<p class="pathNotice" role="status">'+escapeText(extras.status)+'</p>':'')+
 (!onFile?'':!draft.length?'<small>'+t('Hub returned no study plan courses.','Hub не повернув курсів навчального плану.')+'</small>':'')+
 (path.focused&&!path.pool.some(x=>x.direct)?'<p class="pathNotice">'+t('No direct match for this goal. Try a skill or browse other electives.','Прямих збігів немає. Уточніть навичку або перегляньте інші курси.')+'</p>':'')+
 careerPanel(path)+
 '<div class="pathYears">'+years.map(y=>pathYear(y,path)).join('')+'</div>'+
 (path.other.length?'<details class="pathOther"><summary>'+t('Outside these years or undated','Інші роки або без дати')+' · '+path.other.length+'</summary>'+path.other.map(planCourseRow).join('')+'</details>':'')+
 '<div class="pathBottom"><span>'+t('Year totals include suggested credits.','Суми за рік включають запропоновані кредити.')+(partial?t(' * Excludes requests and unknown credits.',' * Без заявок і невідомих кредитів.'):'')+'</span><button class="text" data-a="pathSources">'+t('More KSE courses','Більше курсів KSE')+ic('plus',16)+'</button></div></section>';
}
function pathSettings(path){
 const {dates}=path,t=uiText;
 const inputs=Array.from({length:8},(_,j)=>'<label '+(j>=dates.length||j+1<dates.current?'hidden':'')+' id="pathQuota'+j+'">'+yName(j+1)+'<input id="pathN'+j+'" type="number" min="0" max="12" step="1" required value="'+pathCount(access.pathPrefs||{},j+1)+'"></label>').join('');
 show(t('Adjust my path','Налаштувати шлях'),'<div id="pathForm"><div class="planFields"><label>'+t('Entry year','Рік вступу')+'<input type="number" min="2000" max="2099" id="pathFirst" value="'+dates.first+'" required></label><label>'+t('Years of study','Тривалість у роках')+'<input id="pathLength" type="number" min="1" max="8" required value="'+dates.length+'"></label></div><h4>'+t('Electives per year','Вибіркових на рік')+'</h4><div class="planFields pathQuotas">'+inputs+'</div></div><p class="hint">'+t('Counts electives and requests only. Career options stay visible when the year is full.','Враховує лише вибіркові та заявки на них. Варіанти за професією видно і з заповненим планом.')+'</p>',
 '<button class="text" data-a="pathReset">'+t('Restore defaults','Початкові значення')+'</button><button class="primary" data-a="pathApply">'+t('Update path','Оновити шлях')+'</button>');
}
function pathSources(path){
 const t=uiText;
 const catalog=pathCatalog.get(access),year=catalog?.year||path.dates.today;
 const options=Array.from({length:4},(_,i)=>path.dates.today+1-i).map(y=>'<option value="'+y+'" '+(year===y?'selected':'')+'>'+ySpan(y)+'</option>').join('');
 show(t('Plan sources','Джерела плану'),'<p>'+t('Hub provides your courses, selections and optional study plan. A past term confirms enrollment, not a passing grade.','Hub надає курси, заявки та, за згодою, навчальний план. Минулий триместр підтверджує зарахування, а не складання іспиту.')+'</p>'+
 '<p>'+t('PeerPick fills open slots using your goal, ratings and preparation. The public catalog draws on KSE Applied Mathematics plans. Future offerings, prerequisites and credits need confirmation in Hub.','PeerPick підбирає решту за метою, оцінками й підготовкою. Відкритий каталог спирається на плани прикладної математики KSE. Звіряйте доступність, вимоги та кредити в Hub.')+'</p>'+
 '<h4>'+t('Add KSE electives','Додати вибіркові KSE')+'</h4><p class="hint">'+t('Use one year of listings as examples for future years. This replaces the previous reference year.','Використати перелік за один рік як орієнтир для наступних. Попередній рік для порівняння буде замінено.')+'</p>'+
 '<label class="select"><select id="pathRefYear" aria-label="'+t('Catalog year','Навчальний рік')+'">'+options+'</select>'+ic('down',16)+'</label>',
 '<button class="secondary" data-a="pathConnect">'+t('Study plan access','Доступ до плану')+'</button><button class="primary" data-a="pathLoad" '+(catalog?.loading?'disabled':'')+'>'+t('Load 3 terms','Додати 3 триместри')+'</button>');
}

// Optional read-only catalog. Keep returned rows in this signed-in tab and discard stale responses.
async function loadPathCatalog(year){
 if(!yearInt(year)||!picks||!inHub()||needsReviews())return;
 const owner=access,t=uiText,last=pathCatalog.get(owner);
 if(last?.loading)return;
 pathCatalog.set(owner,{...last,loading:true,status:t('Loading KSE electives…','Завантажуємо вибіркові KSE…')});
 modal.close();pathView();
 const program=pathProgram(owner);
 const records=new Map();let ok=0,partial=false;
 for(const term of [1,2,3]){
  if(access!==owner||!inHub()||needsReviews())break;
  try{
   const out=await requestAPI('/v1/catalog?year='+year+'&term='+term+(program?'&program='+program:''),null,true);
   if(access!==owner||!inHub()||needsReviews())break;
   if(!Array.isArray(out.courses))throw Error('Unavailable');
   ok++;partial||=!!out.partial;
   for(const r of out.courses){
    const id=recordCode(r),name=typeof r.title==='string'?r.title.trim():'';
    if(!codeOK(id)||!name||irrelevant(r)||records.has(id))continue;
    const relations=arr(r.programs).filter(Array.isArray);
    const row=program&&relations.find(([k])=>k===program);
    if(program&&relations.length&&!row)continue;
    if(!isElective(row?.[1]||r.kind)||(r.level&&r.level!==picks.level&&picks.level!=='all'))continue;
    const known=knownTitle.get(canonical(name));
    records.set(id,{id,title:escapeText(name.slice(0,210)),ects:planUnits(r.ects),tags:inferTags(id,name),study:usableTopics(r.study),
     level:r.level||owner.data.program?.level||'',req:known?.req||[],studyYear:studyInt(known?.year),format:'Check Hub',grade:'Check Hub'});
   }
  }catch{partial=true}
 }
 if(access!==owner||!inHub()||needsReviews()){pathCatalog.delete(owner);return}
 const status=ok?ySpan(year)+' · '+t('KSE electives found','Вибіркових KSE знайдено')+' · '+records.size+(partial?t(' · Partial',' · Неповний список'):''):t('Catalog unavailable. Your previous plan is unchanged.','Каталог недоступний. Попередній план збережено.');
 pathCatalog.set(owner,{...last,...(ok?{year,courses:[...records.values()]}:{}),status,loading:false});
 if(section==='path'){
  // Never change the course behind an open Swap or details dialog.
  const refresh=()=>{if(access===owner&&section==='path'&&!needsReviews())pathView()};
  if(modal.open)modal.addEventListener('close',refresh,{once:true});else refresh();
 }
}
function choosePathOption(path,key){
 const t=uiText,y=path.years.find(x=>x.year===+key.split('-')[0]);
 if(!y)return;
 const slot=+key.split('-')[1];
 if(!Number.isInteger(slot)||slot<0||slot>=y.slots)return;
 const prev=y.suggestions.find(z=>z.key===key);
 const alternatives=y.options.filter(x=>!path.taken.has(x.c.id));
 const choices=alternatives.map(x=>'<option value="'+x.c.id+'">'+x.c.title+' · '+displayECTS(x.c.ects)+' · '+pathLabel(x.source)+'</option>').join('');
 show(yName(y.year)+' · '+(prev?t('Swap course','Замінити курс'):t('Add elective','Додати вибірковий')),
 (prev?'<p>'+prev.c.title+'</p>':'')+(choices?'<label class="select pathChoices"><select id="pathChoice" aria-label="'+t('Other courses','Інші курси')+'">'+choices+'</select>'+ic('down',15)+'</label><p class="hint">'+t('Includes alternatives outside your goal. Check availability in Hub.','Тут є й курси поза вашою ціллю. Перевірте доступність у Hub.')+'</p>':'<p>'+t('No unused options for this year. Try the KSE catalog.','Інших курсів на цей рік немає. Спробуйте каталог KSE.')+'</p>'),
 (prev?.pinned?'<button class="text" data-a="pathUnpin" data-k="'+key+'">'+t('Auto-pick','Автопідбір')+'</button>':'')+
 (choices?'<button class="primary" data-a="pathPick" data-k="'+key+'">'+t('Use this course','Обрати цей курс')+'</button>':'<button class="primary" data-a="pathSources">'+t('KSE catalog','Каталог KSE')+'</button>'));
}
function pathAction(a,key){
 if(!inHub()||needsReviews()||!picks)return;
 if(a==='path'){
  if(section==='discover'&&$('#goalInput').value.trim()&&$('#goalInput').value.trim()!==goal?.text){
   applyGoal($('#goalInput').value);if(!goal)return;
  }
  go('path');
  // Fetch the student's program listings once per Hub session, only on opening My path.
  if(pathProgram(access)&&!pathCatalog.has(access))return loadPathCatalog(pathDates(access.data).today);
  return;
 }
 if(section!=='path')return;
 const t=uiText;
 if(a==='pathYear'){
  const target=$('#routeYear'+key);
  if(target){target.open=true;target.scrollIntoView?.({block:'start'})}
  return;
 }
 if(a==='pathConnect')return showConnection(true,true);
 if(a==='pathLoad')return loadPathCatalog(+$('#pathRefYear').value);
 if(a==='pathPrint'){
  const blocks=[...document.querySelectorAll('.route details')],closed=blocks.filter(x=>!x.open);
  for(const x of closed)x.open=true;
  window.addEventListener('afterprint',()=>{for(const x of closed)x.open=false},{once:true});
  return window.print();
 }
 const path=buildPath();
 if(!path)return;
 if(a==='pathCareer')return showCareerCourse(path,key);
 if(a==='pathSources')return pathSources(path);
 if(a==='pathEdit')return pathSettings(path);
 if(a==='pathReset'){access.pathPrefs={};planPrefs({});modal.close();return render()}
 if(a==='pathApply'){
  const length=studyInt($('#pathLength').value),first=yearInt($('#pathFirst').value),counts={};
  if(!first||!length)return msg(t('Check your entry year and length.','Перевірте рік вступу й тривалість.'));
  for(let i=0;i<length;i++){
   const el=$('#pathN'+i),n=Number(el.value);
   if(!el.value||!Number.isInteger(n)||n<0||n>12)return msg(t('Choose 0 to 12 electives.','Вкажіть від 0 до 12 курсів.'));
   counts[i+1]=n;
  }
  planPrefs({length,first,counts,pins:first===path.dates.first?access.pathPrefs?.pins||{}:{}});
  modal.close();return render();
 }
 if(!/^[1-8]-\d{1,2}$/.test(key))return;
 if(a==='pathSwap')return choosePathOption(path,key);
 const y=path.years[+key.split('-')[0]-1];
 if(!y||+key.split('-')[1]>=y.slots)return;
 const prev=y.suggestions.find(s=>s.key===key);
 if(a==='pathInfo'&&prev){
  const c=prev.c;
  const desc=c.desc?'<p>'+c.desc+'</p>':'';
  return show(c.title,'<div class="pathLabel">'+pathLabel(prev.source)+' · '+displayECTS(c.ects)+'</div>'+desc+reasons(c,prev.e,true)+forecastPanel(c,true)+
   (prev.gaps.length?'<p>'+t('Suggested preparation','Підготовка')+' · '+prev.gaps.map(skillName).join(' · ')+'</p>':'')+
   '<p class="hint">'+t('Confirm availability in KSE Hub.','Перевірте доступність у KSE Hub.')+'</p>',
   (byId[c.id]===c?'<button class="secondary" data-a="detail" data-k="'+c.id+'">'+t('Course details','Про курс')+'</button>':'')+'<button class="primary" data-a="pathSwap" data-k="'+key+'">'+t('Swap','Замінити')+'</button>');
 }
 if(a==='pathPick'||a==='pathUnpin'){
  const pins={...access.pathPrefs?.pins};
  if(a==='pathPick'){
   const id=$('#pathChoice').value;
   if(path.taken.has(id)||!y.options.some(x=>x.c.id===id))return choosePathOption(path,key);
   pins[key]=id;
  }else delete pins[key];
  planPrefs({pins});modal.close();render();
  $('#routeYear'+y.year)?.scrollIntoView?.({block:'nearest'});
 }
}
document.addEventListener('input',e=>{
 if(['pathLength','pathFirst'].includes(e.target.id)&&section==='path'&&!needsReviews()){
  const n=studyInt($('#pathLength').value),first=yearInt($('#pathFirst').value),today=pathDates(access.data).today;
  if(n&&first)for(let j=0;j<8;j++)$('#pathQuota'+j).hidden=j>=n||first+j<today;
 }
});
