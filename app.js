const $=s=>document.querySelector(s);
const icons={
 down:'<path d="m6 9 6 6 6-6"/>',cross:'<path d="M6 6l12 12M6 18 18 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1Z"/>',
 person:'<circle cx="12" cy="8" r="3.8"/><path d="M5 20c0-7.5 14-7.5 14 0"/>',
 peers:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c0-7.5 13-7.5 13 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5q4 1 3.5 5.5"/>',
 discover:'<circle cx="12" cy="12" r="9.4"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
 tune:'<path d="M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 magic:'<path d="M10 3q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4"/>',
 compare:'<rect x="3" y="4" width="7" height="16" rx="1.4"/><rect x="14" y="4" width="7" height="16" rx="1.4"/>',
 check:'<path d="m4 12 5 5L20 6"/>',sort:'<path d="M3 6h18M3 12h13M3 18h7"/>',
 book:'<path d="M2 4q6-1 10 2 4-3 10-2v15q-6-1-10 2-4-3-10-2ZM12 6v15"/>',
 file:'<path d="M5 3h10l4 4v14H5zM9 12h6M9 16h5M14 3v5h5"/>',
 monitor:'<rect x="2" y="3.5" width="20" height="14" rx="2"/><path d="M12 18v3M8 21h8"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 ai:'<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M12 3v4M10 3h2M1 12v4m22-4v4M8 12v2m8-2v2m-6 3h4"/>',
 math:'<path d="M7 19 12 6m1 13 4-4M6 18l10-2M7 18l-3-8 7-4m2 0 6 7"/><g fill="var(--tile)"><circle cx="12" cy="5" r="2.5"/><circle cx="6" cy="19" r="2.5"/><circle cx="19" cy="14" r="2.5"/><circle cx="4" cy="10" r="1.8"/></g>',
 psy:'<path d="M12 5C11 1 5 2 6 7 1 7 1 14 4 15c-1 5 5 9 8 4 3 5 9 1 8-4 3-1 3-8-2-8 1-5-5-6-6-2Zm0 0v14M6 7q0 3 2 3m10-3q0 3-2 3M4 15q4-1 5 2m11-2q-4-1-5 2"/>',
 data:'<rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="8" width="4" height="13" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/>',
 econ:'<circle cx="12" cy="12" r="9.5"/><path d="M15 8.2C9 6 7 11 12 12s3 6-3 4m3-10v1m0 10v1"/>',
 code:'<path d="m7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16"/>',
 business:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V4h8v3M2 12q10 4 20 0m-10 1v3"/>',
 science:'<path d="M8 3h8m-6 0v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8"/>',
 law:'<path d="M12 3v17M5 6h14M8 21h8M5 6 1.5 15h7L5 6ZM19 6l-3.5 9h7L19 6Z"/>',policy:'<path d="m2 9 10-6 10 6H2Zm0 12h20M6 12v6m6-6v6m6-6v6"/>',
 info:'<circle cx="12" cy="12" r="9.4"/><path d="M12 11v5M12 7v.5"/>',
 star:'<path d="m12 2 3 6 7 1-5 5 1.2 7-6.2-3.5L5.8 21 7 14 2 9l7-1Z"/>'
};
icons.path='<path d="M6 5h9a4 4 0 0 1 0 8H8a3 3 0 0 0 0 6h10"/><circle cx="5" cy="5" r="2"/><path d="m15 16 3 3-3 3"/>';
icons.swap='<path d="M3 7h18l-4-4m4 14H3l4 4"/>';
icons.sec=icons.lock;icons.arts=icons.book;
function ic(k,size=18,filled=false){return '<svg aria-hidden="true" fill="'+(filled?'currentColor':'none')+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+icons[k]+'</svg>'}
const escapeText=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const levels={BA:"Bachelor’s",MA:"Master’s",PhD:"PhD",all:"All levels"};
const dataKey='peerpick.pages.tab.v1';
let state={p:blank(),peers:[],uid:crypto.randomUUID?.()||Math.random().toString(36).slice(2)},memoryOnly=false;
try{let s=JSON.parse(sessionStorage.getItem(dataKey));if(s?.p?.topics&&s?.uid&&Array.isArray(s.peers))state=s}catch{}
let p=state.p,peers=state.peers,section='discover',draft,mode='topics',size=12,order='smart',timer,editTarget,active;
const emptyFilters=()=>({yearFilter:'',topic:'',credits:'',format:'',grade:'',reviewed:false,fit:false,level:chosenLevel()});
let f=emptyFilters();if(state.onlyMine)f.level='all';
const modal=$('#dialog');
function save(){retainSelections();state.p=p;state.peers=peers;try{sessionStorage.setItem(dataKey,JSON.stringify(state));}catch{memoryOnly=true;msg("Storage is unavailable. Changes last for this session.")}}
function msg(t){$('#toast').textContent=t;$('#toast').classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('visible'),3000)}
const option=(dict,value)=>Object.entries(dict).map(([k,v])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+v+'</option>').join('');
function select(key,name,options,value,icon){return '<label class="select '+(value&&key!=='order'&&key!=='level'?'active':'')+'">'+(icon?ic(icon):'')+'<select aria-label="'+name+'" id="'+key+'">'+option(options,value)+'</select>'+ic('down',16)+'</label>'}
function toggle(a,k){if(a.includes(k))a.splice(a.indexOf(k),1);else a.push(k)}
const personalized=()=>hasGoal()||!!picks||p.topics.length||Object.keys(p.past).length||p.taken.length;
function mask(c){return c.tags[0]}
const tile=c=>'<span class="tile '+mask(c)+'">'+ic(mask(c),26)+'</span>';
function book(c){const on=p.saved.includes(c.id);return '<button aria-pressed="'+on+'" class="book '+(on?'on':'')+'" aria-label="'+(on?uiText('Unsave ','Вилучити зі збережених '):uiText('Save ','Зберегти '))+c.title+'" data-a="save" data-k="'+c.id+'">'+ic('bookmark',21,on)+'</button>'}
const ev=c=>evaluateCourse(c);
function facts(c){
 const y=courseYear(c,pathDates(access?.data||{}));
 if(picks?.ids.has(c.id))return '<div class="facts">'+(y?'<span>'+yName(y)+'</span>':'')+'<span>'+ic('book',16)+(c.ects?c.ects+' ECTS':'Credits TBC')+'</span><span>'+ic('discover',16)+(picks.active?uiText('KSE elective','Вибірковий курс'):uiText('Round preview','Для планування'))+'</span></div>';
 const items=c.track?[['book',c.ects?c.ects+' ECTS':'Credits TBC'],['person',y?yName(y):uiText('Elective','Вибірковий')],['file',c.req.length?c.req.length+' prep topic'+(c.req.length===1?'':'s'):'Check syllabus']]:[['book',c.ects?c.ects+' ECTS':'Credits TBC'],['monitor',c.format],['file',c.grade]];
 return '<div class="facts">'+items.map(([icon,s])=>'<span>'+ic(icon,16)+s+'</span>').join('')+'</div>'
}
function cardFacts(c){
 const y=courseYear(c,pathDates(access?.data||{})),rating=scoreOf(c);
 const parts=[];
 if(y&&order!=='year')parts.push('<span>'+yName(y)+'</span>');
 if(c.ects)parts.push('<span>'+ic('book',16)+c.ects+' ECTS</span>');
 if(Number.isFinite(rating?.overall))parts.push('<span class="cardScore" aria-label="'+uiText('Peer ratings','Оцінки студентів')+'">'+ic('star',15,true)+rating.overall.toFixed(1)+' / 5</span>');
 return parts.length?'<div class="facts">'+parts.join('')+'</div>':'';
}
function cardTopics(c,fit){
 const keys=[...(fit?.goal?.hits||[]).map(hit=>hit.k),...courseThemes(c).detailed];
 const seen=new Set([subjectName(mask(c)),c.track,c.title].filter(Boolean).map(canonical)),labels=[];
 for(const key of keys){
  const name=goalLabel(key,goalLocale)||subjectTitle(key),label=canonical(name);
  if(!name||seen.has(label))continue;
  seen.add(label);labels.push(name);
  if(labels.length===2)break;
 }
 return labels.length?'<div class="cardTopics">'+ic('discover',15)+'<span>'+labels.join(' · ')+'</span></div>':'';
}
function card(c,pos){
 const showFit=section==='discover'&&(!!picks||hasGoal());
 const fit=showFit?ev(c):null;
 const top=showFit&&(hasGoal()?fit.goal?.relevant:isPicks())&&order==='smart'&&pos<3&&fit.rank>0;
 const marker=top?'<span class="rankLabel">'+ic('magic',13)+'Top '+(pos+1)+'</span>':'';
 const why=showFit?'<span class="readWhy">'+uiText('Why this course?','Чому цей курс?')+' '+ic('down',14)+'</span>':'';
 const name=subjectName(mask(c)),code=c.track||c.id;
 return '<article class="card'+(top?' leadPick':'')+'"><div class="row">'+tile(c)+'<div class="coursecode">'+code+
  (canonical(code)===canonical(name)?'':'<span>'+name+'</span>')+'</div>'+marker+book(c)+'</div>'+
  '<h3><button class="open" aria-haspopup="dialog" data-a="detail" data-k="'+c.id+'">'+c.title+'</button></h3>'+
  cardFacts(c)+cardTopics(c,fit)+why+forecastPanel(c)+'</article>';
}
function controls(){
 const filtered=isPicks()&&section==='discover'?courses.filter(isCandidate):courses;
 const t=uiText, q=$('#q'), hint=hasGoal()?t('Search within results','Пошук у добірці'):t('Search by title, track or code','Пошук за назвою, напрямом чи кодом');
 q.placeholder=hint;q.setAttribute?.('aria-label',hint);
 const topics=Object.fromEntries(Object.keys(subjects).filter(k=>filtered.some(c=>c.tags.includes(k))).map(k=>[k,subjectName(k)]));
 const ects=Object.fromEntries([...new Set(filtered.map(c=>c.ects).filter(Boolean))].sort((a,b)=>a-b).map(n=>[n,n+' ECTS']));
 const dates=pathDates(access?.data||{});
 const yearSet=[...new Set(filtered.map(c=>courseYear(c,dates)))].sort((a,b)=>(a||99)-(b||99));
 const years=yearSet.length>1||f.yearFilter?select('yearFilter',t('Study year','Рік навчання'),{'':t('All years','Усі роки'),...Object.fromEntries(yearSet.map(n=>['y'+n,yName(n)]))},f.yearFilter):'';
 const advanced=f.grade||f.fit||f.reviewed||f.format||f.level!==(section==='saved'?'all':chosenLevel());
 const label=t('More filters','Інші фільтри');
 $('#selects').innerHTML=years+select('topic',t('Subject','Напрям'),{'':t('All subjects','Усі напрями'),...topics},f.topic)+
 select('credits',t('Credits','Кредити'),{'':t('Credits','Кредити'),...ects},f.credits)+
 '<button aria-label="'+label+'" aria-haspopup="dialog" class="secondary filtersBtn '+(advanced?'active':'')+'" data-a="filter">'+ic('tune')+t('Filters','Фільтри')+'</button>';
}
// The guide and the goal composer share a language. Nothing here changes a student's selections.
const uiText=(en,uk)=>goalLocale==='uk'?uk:en;
const subjectsUK={math:'Математика',ai:'Штучний інтелект',econ:'Економіка та фінанси',data:'Аналіз даних',code:'Компʼютерні науки',business:'Бізнес',psy:'Психологія',science:'Природничі науки',arts:'Гуманітарні науки',policy:'Публічна політика',law:'Право',sec:'Кібербезпека',other:'Інші предмети'};
const subjectName=k=>uiText(subjects[k],subjectsUK[k]||subjects[k]);
const skillsUK={prob:'Теорія ймовірностей',lin:'Лінійна алгебра',prog:'Програмування',analysis:'Дійсний аналіз',calc:'Математичний аналіз',multi:'Аналіз багатьох змінних',opt:'Оптимізація I',proof:'Математичні доведення (1 рік)',geo:'Аналітична геометрія',stats:'Математична статистика',diff:'Диференціальні рівняння',sql:'SQL',eng:'Інженерія даних',group:'Теорія груп',ring:'Теорія кілець',micro:'Мікроекономіка',psy:'Вступ до психології'};
const skillName=k=>uiText(skills[k],skillsUK[k]||skills[k]);
function guideStep(icon,title,hint,action=''){
 return '<li><span>'+ic(icon,20)+'</span><div><strong>'+title+'</strong><p>'+hint+'</p>'+action+'</div></li>';
}
function showGuide(fresh=false){
 if(needsReviews())return gateHelp();
 const t=uiText, signed=!!picks&&inHub(), pending=signed?reviewList().filter(x=>!x.mine).length:0;
 const title=fresh?t('Welcome to PeerPick','Вітаємо у PeerPick'):t('How to use PeerPick','Як користуватися PeerPick');
 const lead=signed?(picks.fromRound?
   (picks.active?t('Your electives are ready. Register in KSE Hub.','Вибіркові курси завантажено. Записуйтеся через KSE Hub.'):
    t('Registration is closed. You can still plan your electives.','Запис завершено. Ви можете спланувати вибір курсів.')):
   t('Using the catalog. Check availability in KSE Hub.','Показуємо каталог. Перевірте доступність у KSE Hub.')):
   t('Explore the catalog now or sign in to use your KSE course history.','Переглядайте каталог або увійдіть, щоб врахувати історію курсів KSE.');
 const rate=pending?'<button class="text" data-a="rateNext">'+t('Rate past courses','Оцінити курси')+' · '+pending+'</button>':'';
 const example=t('“I want to become a quant”','«Хочу стати квантом»');
 const steps=guideStep('magic',t('Describe your goal','Опишіть мету'),
    t('Try '+example+' and press Enter.','Наприклад, '+example+'. Натисніть Enter.'))+
  guideStep('bookmark',t('Plan by year','Плануйте за роками'),
    t('Open My path to plan electives, swap a course or save a PDF.','У розділі «Мій шлях» можна замінити курс і зберегти план у PDF.'))+
  guideStep('star',t('Read forecasts','Перегляньте прогноз'),
    t('Forecasts estimate a 4 or 5 for each criterion.','Прогноз показує ймовірність оцінки 4 або 5 за кожним критерієм.'),rate);
 const language='<button class="text" data-a="guideLanguage" data-k="'+(fresh?'welcome':'help')+'">'+t('Українська','English')+'</button>';
 show(title,'<section class="quickGuide" lang="'+goalLocale+'"><div class="guideIntro"><div>'+ic(signed?'check':'book',18)+lead+'</div>'+language+'</div><ol>'+steps+'</ol></section>',
    '<button class="secondary" data-a="guideBrowse">'+(signed?t('View courses','До курсів'):t('Browse catalog','До каталогу'))+'</button>'+
    '<button class="primary" data-a="guideGoal">'+ic('magic',17)+(goal?t('Edit goal','Змінити ціль'):t('Set a goal','Вказати ціль'))+'</button>');
}
function focusGoal(){
 if(section!=='discover'&&section!=='path')go('discover');
 if(modal.open)modal.close();
 $('#goalPanel').scrollIntoView?.({block:'start'});
 $('#goalInput').focus?.({preventScroll:true});
 sizeGoal();
}
function guideClick(a,k){
 if(a==='guide')showGuide();
 if(a==='guideLanguage'){
  changeLanguage(goalLocale==='en'?'uk':'en');showGuide(k==='welcome');
  modal.querySelector('[data-a="guideLanguage"]')?.focus?.();
 }
 if(a==='guideGoal')focusGoal();
 if(a==='guideBrowse'){
  if(section!=='discover')go('discover');
  if(modal.open)modal.close();
  $('#listHead').focus?.({preventScroll:true});$('#listHead').scrollIntoView?.({block:'start'});
 }
}
function render(){
 const isHome=section==='discover',short=section==='saved';
 const t=uiText;
 $('#guideButton').innerHTML=ic('info',18)+'<span>'+t('Guide','Підказки')+'</span>';
 $('#guideButton').setAttribute?.('aria-label',t('How to use PeerPick','Як користуватися PeerPick'));
 $('#connectButton').textContent=inHub()?t('My KSE data','Мої дані KSE'):hubConnected?t('Login with KSE Hub','Увійти через KSE Hub'):'KSE Hub';
 $('#profileLabel').textContent=t('My profile','Мій профіль');
 $('#profileButton').setAttribute?.('aria-label',$('#profileLabel').textContent);
 $('#importLink').textContent=t('Import courses','Імпортувати курси');
 $('#exportLink').textContent=t('Export my data','Експортувати дані');
 if(needsReviews())return renderGate();
 $('#reviewGate').hidden=true;$('#reviewGate').innerHTML='';
 for(const id of ['nav','profileButton','tune','importLink'])$('#'+id).hidden=false;
 $('#heroTitle').textContent=t('Find your electives','Знайдіть вибіркові курси');
 $('#planLabel').textContent=t('Public study plans','Відкриті навчальні плани');
 $('#nav').innerHTML=[['discover',t('Discover','Курси'),'discover'],...(picks?[['path',t('My path','Мій шлях'),'path']]:[]),['saved',t('Saved','Збережені'),'bookmark'],['compare',t('Compare','Порівняти'),'compare'],['peers',t('Reviews','Відгуки'),'peers']].map(([s,title,k])=>'<button data-a="'+s+'" class="'+(section===s?'current':'')+'">'+ic(k,18)+title+(s==='saved'&&p.saved.length?'<small>'+p.saved.length+'</small>':'')+'</button>').join('');
 $('#hero').hidden=!isHome||!!picks;matchHeader(isHome);
 const onPath=section==='path'&&!!picks;
 $('#finder').hidden=!(isHome||short||onPath);$('#catalogView').hidden=onPath;paintGoal();
 $('#pageTitle').innerHTML=isHome||onPath?'':'<h1>'+({saved:t('Saved courses','Збережені курси'),compare:t('Compare courses','Порівняння курсів'),peers:t('Peer reviews','Відгуки студентів')}[section])+'</h1>';
 $('#tune').innerHTML=ic('tune',17)+(personalized()?t('Edit interests','Мої інтереси'):t('Choose interests','Обрати інтереси'));
 $('#intro').textContent=hasGoal()?t('Showing public courses for your goal. Sign in to see your KSE electives.','Показуємо курси з відкритих планів. Увійдіть, щоб побачити свої вибіркові KSE.'):t('Sign in to match electives to your KSE course history, or describe your goal below to explore the catalog.','Увійдіть, щоб врахувати свою історію навчання в KSE, або опишіть мету нижче для пошуку в каталозі.');
 $('#tray').innerHTML=p.vs.length&&(isHome||short)?'<div class="tray">'+ic('compare')+p.vs.length+t(' of 3 selected',' з 3 обрано')+'<button data-a="compare" class="primary">'+t('Compare','Порівняти')+'</button><button class="icon" aria-label="Clear comparison" data-a="unvs">'+ic('cross')+'</button></div>':'';
 $('#special').innerHTML='';hubHeader(isHome);
 if(onPath){pathView()}else if(isHome||short){controls();results()}else if(section==='compare')compareView();else {peerView()}
}
function results(){
 if(needsReviews())return;
 const t=uiText;
 const term=$('#q').value.trim().toLowerCase(),dates=pathDates(access?.data||{});
 let list=courses.filter(c=>section==='saved'?p.saved.includes(c.id):isCandidate(c)).filter(c=>
   (!term||(c.title+' '+c.id+' '+c.format+' '+c.tags.map(k=>subjects[k]+' '+subjectName(k)).join(' ')).toLowerCase().includes(term))&&
   (!f.yearFilter||f.yearFilter==='y'+courseYear(c,dates))&&(f.level==='all'||f.level===c.level)&&(!f.topic||c.tags.includes(f.topic))&&(!f.credits||c.ects===+f.credits)&&(!f.format||f.format===c.format)&&(!f.grade||c.grade===f.grade)&&(!f.reviewed||c.source)&&(!f.fit||(c.req.length&&!ev(c).missing.length)));
 const stats=new Map(list.map(c=>[c,ev(c)]));
 const clear=term||f.yearFilter||f.credits||f.topic||f.format||f.grade||f.fit||f.reviewed||f.level!==(section==='saved'?'all':chosenLevel());
 let mode;
 if(hasGoal())[list,mode]=selectGoal(list,stats,clear);
 if(order==='smart'&&(personalized()||averages.size))list.sort((a,b)=>stats.get(b).rank-stats.get(a).rank||(picks?a.title.localeCompare(b.title):0));
 if(order==='overall')list.sort((a,b)=>(scoreOf(b)?.overall||0)-(scoreOf(a)?.overall||0));
 if(order==='interest')list.sort((a,b)=>(scoreOf(b)?.interest||0)-(scoreOf(a)?.interest||0));
 if(order==='difficulty')list.sort((a,b)=>(scoreOf(a)?.difficulty||6)-(scoreOf(b)?.difficulty||6));
 if(order==='pop')list.sort((a,b)=>b.n-a.n);
 if(order==='credits')list.sort((a,b)=>(a.ects||999)-(b.ects||999));
 if(order==='alpha')list.sort((a,b)=>a.title.localeCompare(b.title));
 goalReport(list,stats,clear,mode);
 $('#chips').innerHTML=[f.format,f.grade,f.reviewed?t('With course notes','З описом підготовки'):'',f.fit?t('All listed topics covered','Усі теми вивчено'):''].filter(Boolean).map(k=>'<span class="tag">'+k+'</span>').join('')+(clear?'<button data-a="reset" class="text">'+goalUI[goalLocale].reset+'</button>':'');
 $('#listHead').innerHTML='<h2>'+(section==='saved'?t('Your shortlist','Ваш список'):hasGoal()&&goalOnly?goalHeading(mode):isPicks()&&order==='smart'?t('Recommended for you','Для вас'):personalized()&&order==='smart'?t('Your matches','Ваша добірка'):t('Explore courses','Каталог курсів'))+' <span>'+list.length+'</span></h2><div class="order">'+(state.items?.length?select('level','Degree level',levels,f.level):'')+select('order',t('Sort courses','Сортування'),{smart:personalized()?t('Best match','За відповідністю'):t('Featured','Рекомендовані'),...(state.items?.some(x=>x.n!=null)?{pop:'Most students'}:{}),year:t('By study year','За роками'),overall:t('Highest rated','За рейтингом'),interest:t('Most interesting','За цікавістю'),difficulty:t('Easiest first','Спершу легші'),credits:t('Fewest credits','Менше кредитів'),alpha:t('Course name','За назвою')},order,'sort')+'</div>';
 $('#cards').innerHTML=courseGrid(list,stats)||(hasGoal()?'<div class="empty"><button class="secondary" data-a="'+(clear?'reset':goalOnly?'goalToggle':'goalClear')+'">'+(clear?goalUI[goalLocale].reset:goalOnly?goalUI[goalLocale].all:goalUI[goalLocale].clear)+'</button></div>':isPicks()&&section==='discover'&&!clear&&!courses.some(isCandidate)?'<div class="empty"><h3>No new electives in this list</h3><p>Check the current round in KSE Hub or explore the catalog for ideas.</p><button class="secondary" data-a="roundView">Explore catalog</button></div>':empty(section==='saved'&&!p.saved.length?'Save courses to revisit them here':'No courses match these filters',section==='saved'&&!p.saved.length?'discover':'reset'));
 $('#more').innerHTML=list.length>size?'<button class="secondary" data-a="more">'+goalUI[goalLocale].more+' ('+(list.length-size)+')</button>':''
}
function empty(t,a){return '<div class="empty">'+ic('book',34)+'<h3>'+t+'</h3><button class="secondary" data-a="'+a+'">'+(a==='discover'?'Browse courses':'Reset filters')+'</button></div>'}
function go(s){section=s;f=emptyFilters();if(s==='saved')f.level='all';size=12;$('#q').value='';modal.close();render();window.scrollTo(0,0)}
function show(title,body,actions=''){
 modal.innerHTML='<div class="modalTop"><h2 id="modalTitle">'+title+'</h2><button autofocus class="icon" aria-label="'+uiText('Close','Закрити')+'" data-a="close">'+ic('cross',22)+'</button></div><div class="content">'+body+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'');
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function filterBox(){const filtered=isPicks()&&section==='discover'?courses.filter(isCandidate):courses;show(uiText('Filter courses','Фільтри курсів'),''+(state.items?.length?'<h4>'+uiText('Degree level','Рівень освіти')+'</h4>'+select('dlevel','Study level',levels,f.level):'')+'<h4>'+uiText('Track or format','Напрям або формат')+'</h4>'+select('dformat',uiText('Class format','Формат занять'),{'':uiText('All tracks','Усі напрями'),...Object.fromEntries([...new Set(filtered.filter(c=>section==='saved'||!state.onlyMine||!c.track).map(c=>c.format))].map(v=>[v,v]))},f.format)+(state.items?.length?'<h4>'+uiText('Assessment','Контроль')+'</h4>'+select('dgrade','Assessment',{'':uiText('Any assessment','Усі форми контролю'),Exam:'Exam','Pass/fail':'Pass/fail'},f.grade):'')+'<div class="checks"><label><input type="checkbox" id="reviewed" '+(f.reviewed?'checked':'')+'>'+uiText('Only courses with preparation notes','Лише курси з описом підготовки')+'</label><label><input type="checkbox" id="fit" '+(f.fit?'checked':'')+'>'+uiText('Only courses where I cover all listed topics','Лише курси, для яких я вивчив усі вказані теми')+'</label></div><p>'+uiText('Topic coverage uses your profile. Check registration rules in KSE Hub.','Підготовка визначається за вашим профілем. Правила запису перевірте в KSE Hub.')+'</p>','<button class="text" data-a="reset">'+goalUI[goalLocale].reset+'</button><button class="primary" data-a="apply">'+uiText('Show courses','Показати курси')+'</button>')}
function bullets(c){
 const e=ev(c);
 return c.req.length?'<div class="badges">'+c.req.map(k=>'<span class="tag '+(e.met.includes(k)?'done':'')+'">'+(e.met.includes(k)?ic('check',14):'')+skillName(k)+(p.past[k]!=null?' · '+p.past[k]+'/100':'')+'</span>').join('')+'</div>':'<p>Preparation not verified. Check the syllabus in KSE Hub.</p>'
}
function peerLine(c){let e=ev(c);return e.n?e.yes+' of '+e.n+' similar reviewers would take this course again.':'No matching reviews in your imported files.'}
function detail(id){
 active=id;const c=byId[id],e=ev(c),vs=p.vs.includes(id);
 const mean=medians[c.level],max=Math.max(c.n,mean)*1.08;
 show(c.title,'<div class="row">'+tile(c)+'<div class="coursecode">'+id+'<span>'+(picks?.ids.has(id)?'KSE elective':levels[c.level]||'Check level')+' · '+c.tags.map(t=>subjects[t]).join(' / ')+'</span></div>'+book(c)+'</div>'+facts(c)+(c.desc?'<p>'+c.desc+'</p>':'')+
 (picks||hasGoal()?'<h4>'+uiText('Why this course?','Чому цей курс?')+'</h4>'+reasons(c,e,true):e.hits.length?'<div class="badge">'+ic('magic')+'Matches '+e.hits.map(t=>subjects[t]).join(' and ')+'</div>':'')+
 forecastPanel(c,true)+electiveSource(c)+(syllabusDetails(c)||'<h4>Suggested preparation'+(c.req.length?' · '+e.met.length+' of '+c.req.length+' recorded':'')+'</h4>'+bullets(c))+requirements(c)+(c.note?'<p>'+c.note+'</p>':'')+
 (c.source?'<small class="source">'+(c.link?'<a href="'+c.link+'" target="_blank" rel="noopener">'+c.source+'</a>':c.source)+'</small>':'')+
 (c.n==null?'':'<h4>How many students chose it?</h4>'+[[c.id,c.n],['Level median',mean]].map(([name,n])=>'<div class="bar"><span>'+name+'</span><div><i style="width:'+100*n/max+'%"></i></div><b>'+n+'</b></div>').join('')+
 '<p class="hint">Counts from your imported catalog. These figures do not measure satisfaction.</p>')+summaryBox(c)+'<h4>Private peer comparison</h4><p>'+peerLine(c)+'</p><div class="row links"><button class="text" data-a="peers">My course reviews</button><a href="https://hub.kse.today/electives" target="_blank" rel="noopener">KSE Hub</a></div>',
 '<button class="secondary" data-a="vs" data-k="'+id+'">'+ic('compare')+(vs?uiText('Remove from comparison','Вилучити з порівняння'):uiText('Compare','Порівняти'))+'</button><button class="primary" data-a="profile">'+ic('tune')+'Edit profile</button>')
}
function compareView(){
 let a=p.vs.map(k=>byId[k]).filter(Boolean);
 $('#special').innerHTML='<p>Choose up to three courses to compare preparation, credits and student feedback.</p><div class="row">'+(a.length<3?'<label class="select add">'+ic('plus')+'<select id="add" aria-label="Add course to comparison">'+courseOptions('',p.vs,'Add a course')+'</select>'+ic('down',16)+'</label>':'')+(a.length?'<button class="text" data-a="unvs">Clear all</button>':'')+'</div>'+
 (!a.length?empty('Pick your first course above or in Discover','discover'):'<div class="table"><table><thead><tr><th>Course</th>'+a.map(c=>'<th>'+tile(c)+'<button class="icon" data-a="vs" data-k="'+c.id+'" aria-label="Remove '+c.title+'">'+ic('cross')+'</button><button class="ct" data-a="detail" data-k="'+c.id+'">'+c.title+'</button></th>').join('')+'</tr></thead><tbody>'+
 [['Credits',c=>(c.ects||'—')+' ECTS'],...forecastComparison(),...metrics.map(([key,name])=>[name,c=>scoreOf(c)?scoreOf(c)[key].toFixed(1)+' / 5':'Not published']),['Track or delivery',c=>c.format],['Assessment',c=>c.grade],['Students',c=>c.n==null?'Unknown':c.n+' · median '+medians[c.level]],['Interests',c=>ev(c).hits.map(k=>subjects[k]).join(', ')||'No match recorded'],['Background',bullets],['Course notes',c=>c.note||'Check KSE Hub'],['Peer reviews',peerLine]].map(([k,fn])=>'<tr><th>'+k+'</th>'+a.map(c=>'<td>'+fn(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p>Combined workload · <b>'+a.reduce((s,c)=>s+c.ects,0)+' ECTS'+(a.some(c=>!c.ects)?' plus unknown credits':'')+'</b></p>')
}
function courseOptions(chosen='',exclude=[],label='Select a course'){
 return '<option value="">'+label+'</option>'+[...courses].sort((a,b)=>a.title.localeCompare(b.title)).filter(c=>!exclude.includes(c.id)).map(c=>'<option value="'+c.id+'" '+(chosen===c.id?'selected':'')+'>'+c.title+' · '+c.id+'</option>').join('')
}
function profile(tab='topics'){
 mode=tab;let tabs={topics:'Interests',past:'Background',history:'History',import:'Import'};
 let content='<div class="tabs">'+Object.entries(tabs).map(([k,t])=>'<button class="'+(tab===k?'active':'')+'" data-a="tab" data-k="'+k+'">'+t+'</button>').join('')+'</div>';
 if(tab==='topics')content+=''+(state.items?.length?'<h4>Degree level</h4>'+select('myLevel','My degree level',levels,draft.level):'')+'<h4>What would you like to explore?</h4><div class="pills">'+Object.entries(subjects).filter(([k])=>courses.some(c=>c.tags.includes(k))).map(([k,v])=>'<button class="pill '+(draft.topics.includes(k)?'active':'')+'" aria-pressed="'+draft.topics.includes(k)+'" data-a="topic" data-k="'+k+'">'+ic(k,17)+v+'</button>').join('')+'</div><p>In Background, check what you’ve studied to see which courses build on your skills.</p>';
 if(tab==='topics')content+='<h4>How much challenge do you want?</h4><div class="reviewPreferences"><div>Difficulty'+select('prefDifficulty','Preferred difficulty',{0:'Any',1:'Easy',2:'Moderately easy',3:'Balanced',4:'Challenging',5:'Very challenging'},String(draft.difficulty??3))+'</div><div>Workload'+select('prefWorkload','Preferred workload',{0:'Any',1:'Light',2:'Moderately light',3:'Balanced',4:'Heavy',5:'Very heavy'},String(draft.workload??3))+'</div></div><p class="fine">Rated courses closer to these preferences rank higher. Choose Any to ignore a category.</p>';
 if(tab==='past')content+=(picks?'<p class="outcome">Automatic matches already use your shared course history. Add subjects or scores below to refine your matches.</p>':'')+'<p>Check subjects you have studied. Optional scores out of 100 help order courses with similar prerequisites.</p><div class="skills">'+Object.entries(skills).map(([k,v])=>'<div><label><input type="checkbox" data-skill="'+k+'" '+(k in draft.past?'checked':'')+'>'+v+'</label><input type="number" aria-label="'+v+' score" min="0" max="100" step="any" data-grade="'+k+'" placeholder="/100" value="'+(draft.past[k]??'')+'" '+(k in draft.past?'':'disabled')+'></div>').join('')+'</div>';
 if(tab==='history')content+='<p>Hide courses you have taken. Adding a course here does not grant permission to rate it.</p><label class="select add"><select id="took" aria-label="Previously taken course">'+courseOptions('',draft.taken,'Add a course')+'</select>'+ic('down')+'</label>'+draft.taken.map(id=>'<div class="line">'+byId[id].title+'<button class="text" data-a="retake" data-k="'+id+'">Remove</button></div>').join('')+'<p class="hint">Manual history does not change your anonymous ratings. Add related topics separately under Background.</p>';
 if(tab==='import')content+='<button class="secondary" data-a="hub">Import catalog</button> <button class="text" data-a="connectKse">KSE Hub</button> <button class="text" data-a="exports">Export my data</button><h4>Import a Hub response</h4><p>Manual entry works without API access. Use a JSON array from <code>/me/grades</code> or <code>/me/courses</code> if you already have one. You can also enter subjects manually.</p><input type="file" accept=".json" id="json" aria-label="Hub data file"><div class="checks"><label><input type="checkbox" id="hundred">Missing maximum scores are out of 100</label></div><button data-a="read" class="secondary">Read file</button><p role="status" id="report"></p><p class="hint">Review matches before applying. A recognized title can indicate an ongoing course. Grades without a known scale are left blank.</p>';
 show('My profile',content+'<p class="privacy">'+ic('lock',16)+''+(inHub()&&access.useTopics?'Selected interests help find similar reviewers. Background scores stay in this tab.':'Your profile stays in this tab. Closing it can clear your work.')+'</p>','<button class="text" data-a="wipe">Clear my data</button>'+(tab==='topics'?'<button data-a="tab" data-k="past" class="secondary">Background</button>':'')+'<button class="primary" data-a="use">Apply profile</button>')
}
function peerView(){
 const reviewed=Object.keys(p.reviews);
 $('#special').innerHTML=matchingPanel()+ratingBoard()+'<h2>Private peer comparison</h2><p>See what students with similar interests or course histories would choose again.</p><div class="pair"><section class="panel"><h2>Would take again · '+reviewed.length+'</h2><p>Your previous private votes are kept for your records. They do not contribute to the public ratings.</p>'+reviewed.map(id=>'<div class="line"><button class="text" data-a="detail" data-k="'+id+'">'+byId[id].title+'</button><b>'+(p.reviews[id]?'Yes':'No')+'</b><button class="icon" aria-label="Delete review" data-a="unvote" data-k="'+id+'">'+ic('cross')+'</button></div>').join('')+(reviewed.length?'<p><button class="secondary" data-a="export">Export comparison file</button></p>':'')+'</section><section class="panel"><h2>Peer profiles · '+peers.length+'</h2><p>Import review files shared voluntarily by your classmates. Imported files are unverified. They are shown separately and do not affect rankings.</p><label class="secondary upload">'+ic('peers')+'Import peer reviews<input type="file" multiple accept=".json" id="peers" aria-label="Import peer reviews"></label><p id="peerstatus" role="status" class="hint"></p>'+(peers.length?'<p><button class="text" data-a="forget">Remove peer files</button></p>':'')+'</section></div><h2>Feedback on your matches</h2>'+
 (courses.some(c=>ev(c).n&&isCandidate(c))?courses.filter(c=>ev(c).n&&isCandidate(c)).sort((a,b)=>ev(b).rank-ev(a).rank).map(c=>'<div class="line"><button class="text" data-a="detail" data-k="'+c.id+'">'+c.title+'</button>'+peerLine(c)+'</div>').join(''):'<p>No matching feedback yet. Fill out your profile and import a peer’s review file to compare.</p>')+'<button class="text" data-a="about">How matching works</button>'
}
function about(){
 show('How PeerPick works','<h4>Public catalog</h4><p>Explore '+publicRows.length+' courses from KSE’s <a target="_blank" rel="noopener" href="'+source24+'">2024</a> and <a target="_blank" rel="noopener" href="'+source25+'">2025</a> Applied Mathematics study plans. These include minor subjects and electives. Check current availability, credits and requirements in KSE Hub. PP labels are local identifiers.</p>'+rankingHelp()+'<h4>Syllabus check</h4><p>Suggested preparation is an editorial estimate. Confirm topics against your syllabus before relying on the ranking.</p>');
}
function compareId(k){
 if(!byId[k])return;
 if(!p.vs.includes(k)&&p.vs.length>=3)return msg('Compare up to three courses. Remove one first.');
 toggle(p.vs,k);save();render();if(modal.open)detail(k)
}
function reset(){f=emptyFilters();if(section==='saved')f.level='all';$('#q').value='';order='smart';size=12;modal.close();render()}
document.addEventListener('click',async e=>{
 const btn=e.target.closest('[data-a]');if(!btn)return;
 const {a,k}=btn.dataset;
 if(needsReviews()&&(!accountActions.has(a)||a.startsWith('access')||a==='guide'))return gateAction(a,k,btn);
 if(a.startsWith('path'))return pathAction(a,k);
 if(a.startsWith('guide'))return guideClick(a,k);
 if(a.startsWith('goal'))return goalClick(a,k);
 inferenceClick(a,k);matchClick(a,k);hubClick(a,k,btn);feedbackClick(a,k,btn).catch(()=>msg('Try again. Your data has not been cleared.'));
 if(['discover','saved','peers','compare'].includes(a))return go(a);
 if(a==='about')about();
 if(a==='close')modal.close();
 if(a==='filter')filterBox();
 if(a==='reset')reset();
 if(a==='more'){size+=12;results()}
 if(a==='detail')detail(k);
 if(a==='apply'){Object.assign(f,{level:$('#dlevel')?.value||f.level,format:$('#dformat').value,grade:$('#dgrade')?.value||'',fit:$('#fit').checked,reviewed:$('#reviewed').checked});size=12;modal.close();render()}
 if(a==='save'){toggle(p.saved,k);save();render();if(modal.open)detail(k);else msg(p.saved.includes(k)?uiText('Added to Saved','Курс збережено'):uiText('Removed from Saved','Вилучено зі збережених'))}
 if(a==='vs')compareId(k);
 if(a==='unvs'){p.vs=[];save();render()}
 if(a==='profile'){draft=structuredClone(p);profile()}
 if(a==='tab')profile(k);
 if(a==='topic'){toggle(draft.topics,k);btn.classList.toggle('active');btn.setAttribute('aria-pressed',String(draft.topics.includes(k)))}
 if(a==='retake'){toggle(draft.taken,k);delete draft.reviews[k];profile('history')}
 if(a==='use'){const changed=JSON.stringify(p.topics)!==JSON.stringify(draft.topics);p=draft;save();if(changed)interestsChanged();order='smart';go('discover');msg('Matches updated')}
 if(a==='wipe')show('Clear local data?','<p>This removes this tab’s profile, grades, saved courses, comparisons and reviews, including imported files. Published scores remain until you remove them in Peer reviews. Anonymous editing keys stay on this device to keep the delete option available.</p>','<button data-a="close" class="secondary">Cancel</button><button data-a="erase" class="primary">Clear all</button>');
 if(a==='erase'){draft=null;clearLocalExtras();p=blank();peers=[];state.uid=crypto.randomUUID?.()||Math.random().toString(36).slice(2);save();go('discover')}
 if(a==='read'){
   const file=$('#json').files[0],target=$('#report'),flag=$('#hundred').checked;
   if(!file||file.size>3000000){target.textContent='Choose a JSON file smaller than 3 MB.';return}
   try{let parsed=parseProfile(await file.text(),flag);if(!target.isConnected)return;
   for(const [key,val] of Object.entries(parsed.past))if(val!==null||!(key in draft.past))draft.past[key]=val;
   draft.taken=[...new Set([...draft.taken,...parsed.taken])];
   target.textContent=Object.keys(parsed.past).length+' subjects, '+parsed.taken.length+' courses matched. '+parsed.unknown+' rows skipped. '+parsed.noMax+' scores left blank. Review Background and History before applying.'}catch{target.textContent='Could not read this file. Use a JSON array of Hub grades or courses.'}
 }

 if(a==='unvote'){delete p.reviews[k];save();render()}
 if(a==='forget'){peers=[];save();render();msg('Imported files removed')}
 if(a==='export')show('Share your reviews?','<p>The file contains your interests, checked subjects, course history, yes/no reviews and a random ID to avoid duplicates. Names and grades are excluded. A distinctive course combination could still identify you.</p><p>Share it only with people you trust. Nothing is sent automatically.</p>','<button class="secondary" data-a="close">Cancel</button><button class="primary" data-a="download">Download JSON</button>');
 if(a==='download'){const data=exportPeer(p,state.uid),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='PeerPick-'+state.uid.slice(0,8)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);modal.close()}
});
document.addEventListener('change',async e=>{
 const x=e.target,k=x.id,v=x.value;
 if(needsReviews()&&k!=='rateWhich')return;
 if(k in f&&Object.hasOwn(f,k)){f[k]=v;size=12;render()}
 if(k==='order'){order=v;size=12;results()}
 if(k==='add'&&v)compareId(v);
 if(k==='myLevel')draft.level=v;
 if(k==='prefDifficulty')draft.difficulty=+v;
 if(k==='prefWorkload')draft.workload=+v;
 if(k==='took'&&v){draft.taken.push(v);profile('history')}
 if(k==='rateWhich')reviewDialog(v,$('#verifiedReview')?.dataset.series==='yes');
 if(x.dataset.skill){let key=x.dataset.skill;const g=x.closest('div').querySelector('[data-grade]');if(x.checked)draft.past[key]=null;else{delete draft.past[key];g.value=''}g.disabled=!x.checked}
 if(x.dataset.grade){const key=x.dataset.grade;draft.past[key]=v===''?null:Math.max(0,Math.min(100,+v));x.value=draft.past[key]??''}
 if(k==='peers'){
  let skipped=0,duplicates=0,added=0;
  for(const file of [...x.files].slice(0,500)){try{
    if(file.size>50000)throw Error();let obj=validPeer(JSON.parse(await file.text()));
    if(obj.uid===state.uid||peers.some(a=>a.uid===obj.uid)){duplicates++;continue}
    peers.push(obj);added++;
  }catch{skipped++}}
  skipped+=Math.max(0,x.files.length-500);save();render();if($('#peerstatus'))$('#peerstatus').textContent=added+' imported · '+duplicates+' own or duplicate files · '+skipped+' skipped.'
 }
});
$('#mag').innerHTML=ic('search',21);$('#person').innerHTML=ic('person',20);$('#chev').innerHTML=ic('down',16);
$('#q').oninput=()=>{size=12;results()};
document.addEventListener('keydown',e=>{if(!modal.open&&e.key==='/'&&!$('#finder').hidden&&e.target!==$('#q')&&e.target!==$('#goalInput')){e.preventDefault();$('#q').focus()}});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
