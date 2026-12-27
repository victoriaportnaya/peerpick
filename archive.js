// Catalog dates describe offerings, never a student's year of study.
const listingLabel=slot=>ySpan(slot.year)+' · '+uiText('T','Т')+slot.term;
const archiveTitle=()=>uiText('Elective archive','Архів вибіркових');
const archiveEligible=owner=>owner===access&&inHub()&&picks&&!needsReviews();
function offerLabel(item){
 const c=item.c,slot=item.offer||c.offers?.[0];
 if(!slot)return pathLabel(item.source);
 return [slot.past?pathLabel('archive'):pathLabel('catalog'),listingLabel(slot),c.otherProgram?uiText('Other program','Інша програма'):''].filter(Boolean).join(' · ');
}
function earlierOffering(d,dates,year,term){
 if(year!==dates.today)return year<dates.today;
 const entry=arr(d.terms).find(v=>v.year===year&&+v.term===term&&/trimester|term|semester/.test(v.type));
 return !!entry?.end&&entry.end<dates.date;
}
function combinedListings(owner,rows){
 const program=pathProgram(owner).toUpperCase(),d=owner.data,dates=pathDates(d);
 const listings=[],mandatory=new Set(),blockedNames=new Set();
 const round=d.electives;
 // The student's own round is additional evidence for electives that lack
 // program classifications. Keep it entirely in this signed-in tab.
 const offered=arr(round?.courses).filter(c=>!isRequired(c.kind)).map(c=>({...c,
  year:yearInt(c.year)||yearInt(round.year),term:termNo(c.term)||termNo(round.term),
  kind:'elective',closedRound:!picks.active,fromRound:true
 }));
 const enrolled=arr(d.history).filter(c=>prior(c)&&isElective(c.kind)&&yearInt(c.year)<dates.today);
 for(const r of [...offered,...rows,...enrolled].sort(byRecent)){
  const id=recordCode(r),name=typeof r.title==='string'?r.title.trim():'',norm=canonical(name);
  const year=yearInt(r.year),term=termNo(r.term);
  if(!year||!term||!codeOK(id)||!norm||irrelevant(r)||/draft|deleted|not_offered|planned/i.test(r.state))continue;
  const links=arr(r.programs).filter(Array.isArray);
  const own=links.filter(([k])=>program&&String(k).toUpperCase()===program).map(a=>a[1]);
  const types=own.length?own:[r.kind,...links.map(a=>a[1])];
  if(own.some(isRequired)||(!links.length&&isRequired(r.kind))){
   mandatory.add(id);blockedNames.add(norm);continue;
  }
  if(!types.some(isElective))continue;
  const otherProgram=!!(program&&links.length&&!own.length&&!isElective(r.kind));
  const past=!!r.closedRound||earlierOffering(d,dates,year,term);
  if(year>dates.today)continue;
  listings.push({id,name,norm,r,otherProgram,slot:{year,term,past}});
 }
 // Connect renamings and code changes across offerings. An old alias must
 // not reintroduce a student's completed course under a new catalog ID.
 const codes=new Map(),names=new Map(),groups=new Set();
 for(const x of listings){
  const a=codes.get(x.id),b=names.get(x.norm),group=a||b||[];
  if(a&&b&&a!==b){
   for(const item of b){codes.set(item.id,a);names.set(item.norm,a);a.push(item)}
   groups.delete(b);
  }
  group.push(x);groups.add(group);codes.set(x.id,group);names.set(x.norm,group);
 }
 const courses=[];
 for(const group of groups){
  const inLevel=x=>!x.r.level||picks.level==='all'||x.r.level===picks.level;
  const matches=group.filter(inLevel);
  if(group.some(x=>mandatory.has(x.id)||blockedNames.has(x.norm)))continue;
  const sorted=(matches.length?matches:group).sort((a,b)=>byRecent(a.slot,b.slot)||Number(a.otherProgram)-Number(b.otherProgram));
  const {id,name,norm,r,otherProgram}=sorted[0],known=knownTitle.get(norm);
  const slots=new Map();
  for(const x of sorted){
   const key=yBlock(x.slot.year,x.slot.term);
   if(!slots.has(key)||x.r.fromRound)slots.set(key,{...x.slot,ects:planUnits(x.r.ects),otherProgram:x.otherProgram});
  }
  const offers=[...slots.values()].sort(byRecent);
  courses.push({id,title:escapeText(name.slice(0,210)),ects:planUnits(r.ects),tags:inferTags(id,name),study:usableTopics(r.study)||documentTopics(r),
   requirements:sorted.find(x=>x.id===id&&x.norm===norm&&x.r.requirements)?.r.requirements,semantic:r.semantic,level:r.level||d.program?.level||'',req:known?.req||[],hintYear:studyInt(known?.year),
   format:'Check Hub',grade:'Check Hub',offers,otherProgram,aliases:group.map(x=>({id:x.id,name:x.norm}))});
 }
 return courses.sort((a,b)=>byRecent(a.offers[0],b.offers[0])||a.title.localeCompare(b.title));
}

function archiveStatus(cat){
 const t=uiText;
 if(cat?.loading)return (cat.wait?t('Waiting for KSE','Очікуємо на KSE'):t('Loading archive','Завантажуємо архів'))+
  (cat.total?' · '+cat.done+' / '+cat.total:'…');
 if(cat?.failed)return cat.failed===401?t('Sign in again to load the archive.','Увійдіть знову, щоб завантажити архів.'):
  (cat.done?t('Partial archive','Неповний архів'):t('Archive unavailable','Архів недоступний'));
 return '';
}
function archiveProgress(cat){
 const status=archiveStatus(cat),retry=cat?.failed&&cat.failed!==401;
 return status?'<span role="status">'+status+'</span>'+(retry?' <button class="text" data-a="pathRetry">'+uiText('Retry','Повторити')+'</button>':''):'';
}
function archiveButton(){
 const n=pathCatalog.get(access)?.courses?.length;
 return '<button class="text" data-a="pathArchive">'+ic('book',16)+archiveTitle()+(n?' · '+n:'')+'</button>';
}
function refreshArchive(owner,cat){
 if(!archiveEligible(owner))return;
 if(modal.open&&$('#archiveQuery'))renderArchive();
 if(section!=='path')return;
 const status=$('#archiveStatus');if(status)status.innerHTML=archiveProgress(cat);
 if(!cat.loading){
  const redraw=()=>{if(archiveEligible(owner)&&section==='path')pathView()};
  if(modal.open)modal.addEventListener('close',redraw,{once:true});else redraw();
 }
}
// A single signed-in tab owns the cursor. Never persist a student's catalog,
// path or access token in a public file, or restart from zero on a rate limit.
async function loadPathCatalog(){
 const owner=access;
 if(!archiveEligible(owner))return;
 const last=pathCatalog.get(owner);
 if(last?.loading||last?.complete)return;
 const cat={done:0,total:0,rows:[],courses:[],...last,failed:0,loading:true};
 pathCatalog.set(owner,cat);refreshArchive(owner,cat);
 let retries=0;
 const wait=async seconds=>{
  cat.wait=true;refreshArchive(owner,cat);
  await new Promise(done=>setTimeout(done,1000*seconds));cat.wait=false;
 };
 try{
  while(archiveEligible(owner)){
   const page=cat.done+1;
   let packet;
   try{packet=await requestAPI('/v1/catalog?archive=1&page='+page,null,true)}
   catch(e){
    if(e.status===429&&retries++<2&&e.retryAfter>0&&e.retryAfter<=120){await wait(e.retryAfter);continue}
    throw e;
   }
   if(!archiveEligible(owner))return;
   const {totalPages:total,nextPage:next,courses:rows}=packet;
   if(!Array.isArray(rows)||packet.page!==page||!Number.isSafeInteger(total)||total<page||
      (next!==null&&(!Number.isSafeInteger(next)||next<=page||next>total)))throw Error('Invalid catalog page');
   cat.total=total;cat.done=next===null?total:next-1;retries=0;
   cat.rows.push(...rows);
   if(next===null){cat.complete=true;break}
   if(packet.retryAfter>120)throw Error('Paused');
   if(packet.retryAfter>0)await wait(packet.retryAfter);
   else refreshArchive(owner,cat);
  }
 }catch(e){cat.failed=e.status||502}
 finally{
  if(!archiveEligible(owner))pathCatalog.delete(owner);
  else{
   cat.loading=false;
   cat.courses=combinedListings(owner,cat.rows);
   if(cat.complete)delete cat.rows;
   refreshArchive(owner,cat);
  }
 }
}

function archiveMatches(courses,q='',year=0,term=0){
 const words=canonical(q).split(' ').filter(Boolean);
 return courses.filter(c=>c.offers.some(o=>(!year||+year===o.year)&&(!term||+term===o.term))&&
  words.every(w=>canonical(c.id+' '+c.title+' '+c.aliases.map(x=>x.name+' '+x.id).join(' ')).includes(w)));
}
function renderArchive(){
 if(!archiveEligible(access)||!$('#archiveQuery'))return;
 const cat=pathCatalog.get(access),t=uiText,courses=cat?.courses||[];
 const years=[...new Set(courses.flatMap(c=>c.offers.map(s=>s.year)))].sort((a,b)=>b-a);
 const yearBox=$('#archiveYear'),yr=+yearBox.value,term=+$('#archiveTerm').value;
 const options='<option value="0">'+t('All years','Усі роки')+'</option>'+years.map(y=>'<option value="'+y+'">'+ySpan(y)+'</option>').join('');
 if(yearBox.innerHTML!==options){yearBox.innerHTML=options;yearBox.value=String(years.includes(yr)?yr:0)}
 const matched=archiveMatches(courses,$('#archiveQuery').value,+yearBox.value,term);
 $('#archiveState').innerHTML=archiveProgress(cat)||'<span>'+t('Courses','Курсів')+' · '+matched.length+'</span>';
 $('#archiveResults').innerHTML=matched.map(c=>{
  const when=c.offers.filter(s=>(!yr||yr===s.year)&&(!term||s.term===term));
  return '<button class="archiveItem" data-a="pathListing" data-k="'+c.id+'"><span><b>'+c.title+'</b><small>'+
   [c.id,c.level?escapeText(c.level):'',listingLabel(when[0]||c.offers[0]),when.length>1?'+'+(when.length-1):'',c.otherProgram?t('Other program','Інша програма'):''].filter(Boolean).join(' · ')+'</small></span><span>'+displayECTS(c.ects)+'</span></button>';
 }).join('')||(!cat?.loading&&!cat?.failed?'<p>'+t('No courses found.','Курсів не знайдено.')+'</p>':'');
}
function showArchive(){
 const t=uiText;
 show(archiveTitle(),'<p class="hint">'+t('Used in My path. Future availability may change.','Враховано в «Моєму шляху». Наступний набір може змінитися.')+'</p>'+
  '<div class="archiveFilters"><input id="archiveQuery" type="search" autocomplete="off" aria-label="'+t('Course or code','Курс або код')+'" placeholder="'+t('Course or code','Курс або код')+'">'+
  '<select id="archiveYear" aria-label="'+t('Year','Рік')+'"></select>'+
  '<select id="archiveTerm" aria-label="'+t('Term','Триместр')+'"><option value="0">'+t('All terms','Усі триместри')+'</option>'+[1,2,3].map(n=>'<option value="'+n+'">'+t('Term ','Триместр ')+n+'</option>').join('')+'</select></div>'+
  '<div id="archiveState"></div><div id="archiveResults"></div>',section==='path'?'':'<button class="primary" data-a="path">'+t('My path','Мій шлях')+'</button>');
 const query=$('#archiveQuery');
 if(query){
  query.oninput=$('#archiveYear').onchange=$('#archiveTerm').onchange=renderArchive;
  const prior=pathCatalog.get(access)?.filters;
  renderArchive();
  if(prior){query.value=prior.q;$('#archiveYear').value=prior.year;$('#archiveTerm').value=prior.term;renderArchive()}
 }
 if(!pathCatalog.has(access))return loadPathCatalog();
}
function showListing(id){
 const cat=pathCatalog.get(access),c=cat?.courses.find(x=>x.id===id);
 if(!c)return;
 const t=uiText,q=$('#archiveQuery');
 if(q)cat.filters={q:q.value,year:$('#archiveYear').value,term:$('#archiveTerm').value};
 const path=buildPath(),index=path.pool.find(x=>x.c.id===id||pathTitle(x.c)===pathTitle(c));
 const inDraft=path.years.some(y=>y.suggestions.some(x=>x.c===index?.c));
 const years=path.years.filter(y=>!inDraft&&y.slots&&y.options.some(x=>x.c===index?.c));
 const label=inDraft?t('In your path','У вашому плані'):!index?t('Outside your options','Поза доступними варіантами'):!years.length?t('No open slots','Немає вільних місць у плані'):'';
 const choices=years.flatMap(y=>Array.from({length:y.slots},(_,i)=>{
  const key=pathKey(y.year,i),prev=y.suggestions.find(z=>z.key===key);
  const needs=y.options.find(x=>x.c===index.c)?.gaps||[];
  const check=needs.length?' · '+t('Needs ','Потрібно ')+needs.map(prepLabel).join(', '):'';
  return {occupied:!!prev,html:'<option value="'+key+'">'+yName(y.year)+' · '+(prev?t('Replace ','Замінити ')+prev.c.title:t('Empty slot','Вільне місце'))+check+'</option>'};
 })).sort((a,b)=>Number(a.occupied)-Number(b.occupied)).map(x=>x.html).join('');
 show(c.title,'<p class="pathLabel">'+[id,displayECTS(c.ects),c.otherProgram?t('Other program','Інша програма'):''].filter(Boolean).join(' · ')+'</p>'+
  '<p>'+c.offers.map(listingLabel).join(' · ')+'</p>'+syllabusDetails(c)+
  (index?reasons(index.c,index.e,true)+forecastPanel(index.c,true):'')+
  (choices?'<label class="select pathChoices"><select id="archiveSlot" aria-label="'+t('Place in plan','Місце у плані')+'">'+choices+'</select>'+ic('down',15)+'</label>':'<p>'+label+'</p>')+
  '<p class="hint">'+t('Check the next offering in KSE Hub.','Наступний набір перевіряйте в KSE Hub.')+'</p>',
  '<button class="secondary" data-a="pathArchive">'+archiveTitle()+'</button>'+
  (choices?'<button class="primary" data-a="pathPlace" data-k="'+index.c.id+'">'+t('Add to path','Додати до плану')+'</button>':''));
}
