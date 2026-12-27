// Session-only recommendation context. Never copy a registration status into a public rating.
let picks=null, roundView=true;
const canonical=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/&amp;|&/g,' and ').replace(/['’ʼ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const knownTitle=new Map(courses.map(c=>[canonical(c.title),c]));
const topicsByName=[
 ['ai',/\b(ai|ml|llm|nlp|artificial intelligence|machine learning|deep learning|neural|computer vision|reinforcement learning|generative)\b|машинн.{0,4} навчан|штучн.{0,4} інтелект|нейрон/i],
 ['sec',/cyber|cryptograph|information security|network security|кібер|криптограф/i],
 ['data',/data\b|statisti|econometri|quantitative|regression|analytics|experiment design|causal inference|visualization|randomized|статист|економетр|даних|аналітик/i],
 ['econ',/financ|econom|investment|banking|markets?\b|accounting|trading|asset pricing|actuarial|monetary|portfolio|економ|фінанс|інвестиц/i],
 ['code',/programming|software|computer|computing|algorithms?|distributed systems|databases?|web dev|cloud|robotics|networks|operating systems|\b(sql|python|java|devops|coding|rust|c plus plus)\b|програмув|алгоритм|комп.ютер/i],
 ['math',/math|algebra|geometr|calculus|analysis of functions|(?:real|complex|functional|numerical|fourier|stochastic) analysis|probabilit|measure theory|stochastic|optimi[sz]|graph theory|topology|equations|logic\b|combinator|operations research|number theory|game theory|математ|алгебр|ймовірн|стохаст|геометр|оптиміз/i],
 ['psy',/psycholog|cognitive|mental health|behavioral|behavioural|психолог/i],
 ['science',/physics|chemistr|biology|environment|sustainab|climate|energy|mechanics|neuroscience|astronomy|фізик|біолог|еколог/i],
 ['business',/entrepreneur|management|business|marketing|leadership|negotiat|innovation|strategy|strategic|product|startup|бізнес|маркетинг|менеджмент|управління/i],
 ['law',/\blaw\b|legal|justice|legislation|право|правни|юридич/i],
 ['policy',/public policy|policy|politic|govern|diplomac|international relations|international security|sociolog|демократ|політи|державн/i],
 ['arts',/history|philosoph|ethic|writing|academic english|literature|cinema|language|culture|cultural|journalism|\b(art|english|media|music|film)\b|істор|мистецтв|філософ|мов[аи]|літератур/i]
];
const prefixes={MATH:'math',STAT:'data',DS:'data',DE:'data',BI:'data',CS:'code',SE:'code',AI:'ai',ML:'ai',ECON:'econ',FIN:'econ',BUS:'business',MGMT:'business',PSY:'psy',PSYCH:'psy',PHY:'science',PHYS:'science',BIO:'science',CHEM:'science',ENG:'arts',HIST:'arts',HUM:'arts',PHIL:'arts',LAW:'law',POL:'policy',PP:'policy',MPPG:'policy',CYBER:'sec'};
function inferTags(code,title){
 const plain=canonical(title),known=knownTitle.get(plain);
 if(known)return known.tags;
 const pre=prefixes[String(code||'').match(/^[a-z]+/i)?.[0].toUpperCase()];
 const found=topicsByName.filter(([,re])=>re.test(plain)).map(([k])=>k);
 if(pre&&!found.includes(pre))found.push(pre);
 return found.length?found.slice(0,3):['other'];
}
const enrollment=x=>String(x||'').trim().toLowerCase().replace(/[\s-]+/g,'_');
const irrelevant=x=>/withdraw|drop|reject|cancel|fail|denied|block|expell|not_enrolled|not_passed/.test(enrollment(x.state));
const onlyPlanned=x=>/pre_?enroll|planned|wait|requested|pending|future|registered_only/.test(enrollment(x.state));
const prior=x=>!irrelevant(x)&&!onlyPlanned(x)&&!/(^|_)in_progress$|^ongoing$|^open_for_enrollment$|^closed_for_enrollment$/.test(enrollment(x.state));
const hasPlace=x=>!!(x.wait>0||x.priority>0||!['','none','no_selection','not_selected','null'].includes(enrollment(x.selection))||/^(?:auto_|pre_)?enrolled$|^granted$|^selected$|^planned$|^wait/.test(enrollment(x.state)));
const unavailableCourse=x=>/closed|cancel|withdraw|archive|unavailable|not_open|disabled|blocked|^full$/.test(enrollment(x.state))||x.capacity===0;
const recordCode=x=>String(x.discipline_code||x.code||x.id||'').trim().toUpperCase();
const isPicks=()=>!!picks&&roundView;
const chosenLevel=()=>isPicks()?picks.level:p.level;
function buildPicks(data){
 const records=arr(data.history),round=data.electives,offerings=arr(round?.courses);
 const fromRound=offerings.length>0;
 const level=['BA','MA','PhD'].includes(data.program?.level)?data.program.level:p.level;
 const pastRows=records.filter(prior),groups=new Map();
 const blockCodes=new Set(),blockNames=new Set(),topicCourses={},seen=new Set();
 for(const x of [...records.filter(x=>!irrelevant(x)),...arr(data.plan).filter(x=>!irrelevant(x)),...offerings.filter(hasPlace)]){
  if(recordCode(x))blockCodes.add(recordCode(x));
  if(x.title)blockNames.add(canonical(x.title));
 }
 for(const x of pastRows){
  const id=recordCode(x)||canonical(x.title);
  if(!id||seen.has(id))continue;
  seen.add(id);
  for(const i of families(x.title)){
   if(!groups.has(i))groups.set(i,[]);
   groups.get(i).push(x.title||id);
  }
  for(const tag of inferTags(id,x.title)){
   if(tag==='other')continue;
   (topicCourses[tag]??=[]).push(x.title||id);
  }
 }
 const parsed=parseProfile(JSON.stringify(pastRows),false);
 for(const row of pastRows){
  for(const [key,pattern] of Object.entries(phrases)){
   if(key!=='proof'&&pattern.test(row.title||'')&&!Object.hasOwn(parsed.past,key))parsed.past[key]=null;
  }
 }
 const active=round?.open===true&&(!Number.isFinite(Date.parse(round.close))||Date.parse(round.close)>Date.now());
 const excluded=c=>blockCodes.has(recordCode(c))||blockNames.has(canonical(c.title));
 const candidates=offerings.filter(x=>!hasPlace(x)&&!excluded(x)&&!irrelevant(x));
 const available=candidates.filter(x=>!unavailableCourse(x));
 // A closed round is only an archive. Never present closed classes as available places.
 const sample=!active&&!available.length?candidates:available;
 const items=[],ids=new Set(),titles=new Set();
 for(const x of sample){
  const name=canonical(x.title),id=x.discipline_code;
  if(!name||!codeOK(id)||ids.has(id)||titles.has(name)||/^PP-\d{3}$/.test(id))continue;
  ids.add(id);titles.add(name);
  const known=knownTitle.get(name);
  items.push({id,term:termNo(x.term)||termNo(round.term),requirements:x.requirements,academicYear:yearInt(x.year)||yearInt(round.year),studyYear:studyInt(x.year),title:escapeText(String(x.title).slice(0,210)),ects:x.ects>0&&x.ects<=120?+x.ects:0,
   level:level==='all'?'BA':level,n:null,format:'Check Hub',grade:'Check Hub',tags:inferTags(id,x.title),
   semantic:x.semantic,study:usableTopics(x.study)||documentTopics(x),req:known?.req||[],source:known?.source,link:known?.link,desc:known?.desc,
   note:known?.note||'Check the syllabus in KSE Hub for prerequisites.'});
 }
 const fromFile=!fromRound&&!!state.items?.length&&state.onlyMine;
 return {level,active,groups,fromRound,fromFile,items,ids,excluded,topicCourses,past:parsed.past,
  taken:parsed.taken,count:seen.size,records:records.length,historyGranted:Array.isArray(data.history),
  session:round?.session||'Elective round',total:offerings.length,missing:[...arr(data.missing),...arr(data.errors).map(x=>x.name)],
  roundGranted:!!round};
}
function matchingProfile(){
 if(!picks)return p;
 return {...p,past:{...picks.past,...p.past},taken:[...new Set([...p.taken,...picks.taken])]};
}
function syncCourses(){
 for(const c of courses.splice(verifiedSize)){delete byId[c.id];synopsis.delete(c.id)}
 restoreCourses();updateNotes();
}
function retainSelections(){
 if(!picks?.items.length)return;
 const keep=new Set([...p.saved,...p.vs,...p.taken,...Object.keys(p.reviews),...Object.keys(state.reflections||{}),...Object.keys(state.myRatings||{}),...Object.keys(state.notes||{})]);
 const existing=new Set(arr(state.items).map(x=>x.id));
 for(const c of picks.items)if(keep.has(c.id)&&!existing.has(c.id)){
  const {semantic,...course}=c;
  (state.items??=[]).push(course);
 }
}
function startPicks(){
 if(!inHub())return;
 picks=buildPicks(access.data);roundView=true;learnFavorites();
 syncCourses();
 f=emptyFilters();order='smart';size=12;section='discover';$('#q').value='';
 render();
}
function endPicks(){
 if(!picks)return;
 picks=null;roundView=true;
 syncCourses();f=emptyFilters();order='smart';size=12;
}
function isCandidate(c){
 if(p.taken.includes(c.id)||state.planned?.includes(c.id))return false;
 if(picks&&(picks.excluded(c)||p.taken.some(k=>byId[k]&&canonical(byId[k].title)===canonical(c.title))))return false;
 if(isPicks()){
  if(picks.fromRound)return picks.ids.has(c.id);
  if(picks.fromFile)return !c.track;
  return !!c.track;
 }
 return !state.onlyMine||!c.track;
}
// Narrow subject families distinguish related courses even within a large department.
const concepts=[
 /probabil|stochast|random|markov|martingal|measure theory|browni|ймовір|випадков|стохаст/,
 /financ|derivative|investment|banking|asset pricing|asset management|monetary|trading|portfolio|fintech|фінанс|інвестиц/,
 /algebra|groups?|ring theory|galois|representation theory|number theory|алгебр|теорія груп/,
 /topolog|geometry|geometric|manifold|геометр|тополог/,
 /calculus|differential|real analysis|functional analysis|fourier|integral|complex analysis|математичний аналіз|диференціал/,
 /statisti|regression|econometri|causal|inference|hypothesis|sampling|bayesian|статист|економетр/,
 /machine learning|deep learning|neural|artificial intelligence|computer vision|language model|natural language processing|reinforcement learning|машинн.{0,4} навчан|нейронн/,
 /databases?|data engineering|sql|big data|visualiz|analytics|даних|аналітик/,
 /optimi[sz]|operations research|game theory|scheduling|optimal control|оптиміз|теорія ігор/,
 /programming|software|python|coding|web development|javascript|програмуван/,
 /logic|computability|algorithm|graph theory|discrete math|complexity|combinatori|алгоритм/,
 /microeconom|macroeconom|economic theory|international trade|мікроекон|макроекон/,
 /public policy|public administration|politic|governance|політи|врядуван/,
 /marketing|entrepreneur|startup|management|business|маркетинг|бізнес/,
 /law|legal|justice|право|юридич/,
 /psycholog|cognitive|mental health|психолог/,
 /culture|literature|history|philosoph|ethics|історі|філософ/,
 /english|writing|language|rhetoric|мов[аи]|писемн/
];
const families=title=>{const name=canonical(title);return concepts.flatMap((re,i)=>re.test(name)?[i]:[])};
function historyFit(c){
 if(!picks)return {strength:0,examples:[],related:[],tag:''};
 const relevant=c.tags.filter(k=>picks.topicCourses[k]?.length).sort((a,b)=>picks.topicCourses[b].length-picks.topicCourses[a].length);
 const tag=relevant[0],examples=tag?picks.topicCourses[tag]:[];
 const amount=examples.length+(picks.topicCourses[relevant[1]]?.length||0)*.35;
 const related=[...new Set(families(c.title).flatMap(i=>picks.groups.get(i)||[]))];
 const strength=.55*Math.min(1,Math.log2(1+amount)/Math.log2(13))+.45*Math.min(1,Math.log2(1+related.length)/2);
 return {tag,examples,related,strength};
}
function ratingImpact(r){
 if(!r)return 0;
 const fit=(target,actual)=>target===0?0:Math.max(-2,2-2*Math.abs((target??3)-actual));
 const score=.4*(r.interest-3)+.4*(r.usefulness-3)+.1*fit(p.difficulty,r.difficulty)+.1*fit(p.workload,r.workload);
 return Number.isFinite(score)?Math.max(-16,Math.min(16,score*8)):0;
}
function evaluateCourse(c){
 const e=evidence(c,matchingProfile(),peers),history=historyFit(c),rating=scoreOf(c);
 const interest=e.hits.length?36+4*Math.min(1,e.hits.length-1):0;
 const prep=20*e.prep/100;
 const personal=forYou(c);
 const community=ratingImpact(personal||rating);
 const content=contentFit(c);
 const match=hasGoal()?goalMatch(c):null;
 const base=interest+prep+24*history.strength+community+(content?.points||0);
 // Keep history, favorites and verified feedback as tie breakers for the current goal.
 const preference=match?preferenceFit(c,goal):null;
 const bonus=preference===null?0:(preference-50)*(goal.focus.length ? .30 : 1);
 const rank=match?(match.relevant?100:0)+match.points+bonus+base*.35:base;
 return {...e,history,rating,personal,community,content,rank,goal:match,preference};
}

function reasons(c,e,full=false){
 const lines=[];
 const add=(icon,txt)=>lines.push('<div>'+ic(icon,15)+'<span>'+txt+'</span></div>');
 if(e.goal?.relevant||e.goal?.supporting)add('discover',goalReason(e.goal,full));
 if(e.preference!=null)add('magic',uiText('Forecast for your preferences','Прогноз за вашими вподобаннями')+' · '+goal.preferences.map(x=>x[goalLocale==='uk'?3:2]).join(' · '));
 if(e.content)add('magic',contentReason(e.content,full));
 if(e.hits.length)add('magic',uiText('Your interest in ','Ваші інтереси · ')+e.hits.map(subjectName).join(uiText(' and ', ' і ')));
 if(e.met.length)add('check',uiText('Background in ','Підготовка · ')+e.met.slice(0,full?5:2).map(skillName).join(uiText(' and ', ' і ')));
 if((full||!e.content)&&e.history.related?.length){
  add('book',uiText('Related to ','З вашої історії · ')+escapeText(e.history.related.slice(0,full?3:1).join(', ')));
 }else if(e.history.tag&&(full||(!e.content&&!e.met.length))){
  const topic=subjectName(e.history.tag),n=e.history.examples.length;
  add('book',goalLocale==='uk'?topic+' · '+n+' у вашій історії'+(full?' — '+escapeText(e.history.examples.slice(0,2).join(', ')):''):full?'Related '+topic+' courses in your history include '+escapeText(e.history.examples.slice(0,2).join(' and '))+'.':n+' related '+topic+' course'+(n===1?'':'s')+' in your history');
 }
 if(e.personal)add('peers',peerReason(e,full));
 if(e.rating&&(!e.personal||full))add('star','Peer ratings · '+e.rating.overall.toFixed(1)+'/5 summary'+(full?' · '+e.rating.interest.toFixed(1)+' for interest · '+e.rating.usefulness.toFixed(1)+' for usefulness':''));
 if(!lines.length)add('discover',uiText('Explore a new subject','Новий для вас напрям'));
 return '<div class="matchReasons">'+(full?lines:lines.slice(0,2)).join('')+'</div>';
}
function matchHeader(home){
 const panel=$('#matchPanel');if(!panel)return;
 panel.hidden=!home||!picks;if(panel.hidden){panel.innerHTML='';return}
 const h=picks,t=uiText;
 const wasOpen=panel.querySelector?.('details')?.open===true;
 const source=h.fromRound?escapeText(h.session):h.fromFile?t('Imported catalog','Імпортований каталог'):t('Public study plans','Відкриті навчальні плани');
 const status=h.fromRound?h.active?t('Open round','Запис відкрито'):t('Round closed','Запис завершено'):t('Preview','Попередній перегляд');
 const info=!roundView?t('The full catalog may include mandatory courses.','Повний каталог може містити обов’язкові курси.'):h.fromRound?(h.active?t('Check places and enroll in Hub.','Перевіряйте місця й записуйтеся у Hub.'):t('For planning only.','Лише для планування.')):t('Check availability in KSE Hub.','Перевірте доступність у KSE Hub.');
 const data=h.historyGranted?t(h.count+' course records used','Враховано курсів з історії · '+h.count):t('Course history not shared','Немає доступу до історії курсів');
 const pool=courses.filter(isCandidate);
 const tagged=Object.keys(subjects).filter(k=>k!=='other'&&(p.topics.includes(k)||pool.some(c=>c.tags.includes(k))));
 const common=tagged.filter(k=>!p.topics.includes(k)).sort((a,b)=>(h.topicCourses[b]?.length||0)-(h.topicCourses[a]?.length||0));
 const shown=[...new Set([...p.topics,...common])].slice(0,4);
 const needsGrant=!h.historyGranted||!h.roundGranted;
 const n=pool.filter(c=>scoreOf(c)).length;
 const ratings=reviewStatus==='loading'?t('Loading peer ratings…','Завантажуємо оцінки…'):reviewStatus==='offline'?t('Ratings offline','Оцінки недоступні'):n?t(n+' courses with ratings','Курсів з оцінками · '+n):t('No public ratings yet','Публічних оцінок ще немає');
 const action=needsGrant?'<button class="text" data-a="reconnect">'+t('Update Hub access','Оновити доступ до Hub')+'</button>':'';
 const available=reviewList(),waiting=available.filter(x=>!x.mine).length;
 const reviewsLink=waiting?'<button class="secondary" data-a="rateNext">'+ic('star',16)+t('Rate past courses','Оцінити курси')+' · '+waiting+'</button>':'<button class="secondary" data-a="peers">'+ic('star',16)+(available.length?t('Your ratings','Мої оцінки'):t('Review eligibility','Умови оцінювання'))+'</button>';
 const switcher=h.fromRound||state.items?.length?'<button class="text" data-a="roundView">'+(roundView?t('Full catalog','Увесь каталог'):t('Back to matches','До добірки'))+'</button>':'';
 const failed=h.missing.filter(k=>['courses','history','program','electives'].includes(k));
 const partial=failed.length?'<p class="hint">'+t('Unavailable in this import','Недоступно під час імпорту')+' · '+failed.map(escapeText).join(', ')+'</p>':'';
 const warning=access?.warning?'<p role="alert">Check Connected apps in KSE Hub to revoke remaining access.</p>':'';
 const favorites=h.learned?.fav?.length||0;
 const stats='<span>'+data+'</span>'+(favorites?'<span>'+t(favorites+' favorite'+(favorites===1?'':'s'),'Улюблених · '+favorites)+'</span>':'')+'<span>'+info+'</span>';
 const heading=roundView?t('Your electives','Вибіркові курси'):t('Course catalog','Каталог курсів');
 panel.innerHTML='<div class="matchHeading"><div><div class="matchSource"><span class="hubDot"></span>KSE Hub · '+source+'<span class="roundStatus '+(h.active?'currentRound':'')+'">'+status+'</span></div>'+
 '<h1>'+heading+'</h1></div><div class="matchTools"><button class="primary" data-a="path">'+ic('path',18)+t('My path','Мій шлях')+'</button><button class="secondary" data-a="connectKse">'+ic('person',16)+t('My KSE data','Мої дані KSE')+'</button></div></div>'+
 '<div class="matchBar"><details '+(wasOpen?'open':'')+'><summary>'+ic('tune',16)+t('Interests & matching','Інтереси й підбір')+ic('down',15)+'</summary>'+
 '<div class="profileStats">'+stats+'</div>'+favoriteStrip()+'<div class="interestRow"><b>'+(p.topics.length?t('Your picks','Ваші теми'):t('Add interests','Обрати теми'))+'</b>'+shown.map(k=>'<button class="pill '+(p.topics.includes(k)?'active':'')+'" data-a="instantTopic" data-k="'+k+'" aria-pressed="'+p.topics.includes(k)+'">'+ic(p.topics.includes(k)?'check':k,16)+subjectName(k)+'</button>').join('')+'<button class="text" data-a="profile">'+ic('tune',15)+t('All interests','Усі інтереси')+(p.topics.length>4?' ('+p.topics.length+')':'')+'</button></div>'+
 '<div class="matchLinks">'+reviewsLink+'<button class="text" data-a="explainMatch">'+ic('info',16)+t('How matching works','Як працює підбір')+'</button><span>'+ratings+'</span>'+settingsLink()+'<button class="text" data-a="exports">'+t('Export my data','Експортувати дані')+'</button></div></details>'+
 '<div class="matchAccess">'+action+archiveButton()+switcher+'</div></div>'+partial+warning;
}
function explainMatch(){
 if(!picks)return;
 const h=picks;
 show('How your courses are ranked','<p>'+escapeText(h.fromRound?h.session:'Course catalog')+(h.fromRound?' · '+h.total+' records from KSE Hub.':'')+' '+(h.active?'Confirm available places in Hub.':h.fromRound?'This round is closed. Results are for planning only.':'Availability is unconfirmed.')+'</p>'+
 '<h4>Course history</h4><p>'+h.count+' of '+h.records+' course records inform your matches. Enrollment indicates exposure to a subject. It does not confirm a passing grade. Planned courses and pending requests do not count toward preparation. We hide courses already in your history, selections and waiting list.</p>'+
 '<div class="badges">'+Object.keys(h.topicCourses).sort((a,b)=>h.topicCourses[b].length-h.topicCourses[a].length).map(k=>'<span class="tag">'+subjects[k]+' · '+h.topicCourses[k].length+'</span>').join('')+'</div>'+
 '<p>Subject areas are estimates from course codes and titles. A course can belong to more than one area. Select your own interests to adjust the ranking.</p>'+rankingHelp()+
 '<p class="hint">Your history and interests are matched in this tab. PeerPick does not enroll you in courses.</p>',
 '<button class="secondary" data-a="connectKse">My KSE data</button><button class="primary" data-a="profile">Edit interests</button>');
}
function rankingHelp(){
 return (hasGoal()?'<h4>Your study goal</h4><p>PeerPick recognizes English and Ukrainian career phrases and skills in this tab. It compares these with course titles, topics and indexed syllabi. Goal matches come first. Your regular score still helps order them. Your prompt stays in this tab.</p>':'')+'<h4>What affects the order</h4><p>Your selected interests add up to 40 points. Related courses in your history add up to 24, and coverage of suggested preparation adds up to 20. Courses you rate 4 or 5 for interest contribute up to 32 more points for similar content, even with no public ratings. PeerPick compares multilingual syllabus embeddings to your highest interest ratings, then combines that similarity with shared topics. Title-only matches carry less weight. Repeated evidence gives progressively smaller boosts.</p><h4>Peer feedback</h4><p>Public averages appear after at least three verified students respond. Ratings adjust the result by up to 16 points. Interest and usefulness each contribute 40%. Difficulty and workload each contribute 10% according to your preferences. Both default to Balanced and can be changed in My profile. Courses without ratings receive no adjustment. Shared favorites count more than shared interests. A favorite is a course you rated 4 or 5 for interest. When three or more verified contributors match, the ranking gives more weight to their scores, up to 80% of the review component. The public average stays visible. Private files are for comparison only.</p>';
}
function matchClick(a,k){
 if(!picks)return;
 if(a==='instantTopic'&&Object.hasOwn(subjects,k)){
  toggle(p.topics,k);save();interestsChanged();order='smart';size=12;render();
  $('#matchPanel').querySelector?.('[data-k="'+k+'"]')?.focus?.({preventScroll:true});
 }
 if(a==='explainMatch')explainMatch();
 if(a==='roundView'){roundView=!roundView;order='smart';go('discover')}
 if(a==='reconnect')showConnection(true);
}
