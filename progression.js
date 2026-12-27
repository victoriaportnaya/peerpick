// Explicit syllabus requirements take precedence over recommendations from
// course titles. Topic matches and vectors never establish completion.
const prepLabels={
 criminalProcedure:['Criminal procedure','Кримінальна процедура'],neuro:['Psyche and nervous system','Психіка і нервова система'],
 history:['History','Історія'],civilLaw:['Civil law','Цивільне право'],procedure:['Civil procedure','Цивільний процес'],
 legalMethods:['Legal analysis','Правничі методи аналізу'],aero:['Aerodynamics','Аеродинаміка'],cad:['CAD','САПР'],
 probCS:['Probability for Computer Science','Теорія ймовірностей для комп’ютерних наук'],
 psyResearch:['Social psychology research methods','Методи соціально-психологічних досліджень'],
 introMetrics:['Introductory econometrics','Вступ до економетрики'],circuits:['Electronic circuits','Електронні схеми'],
 python:['Python','Python'],git:['Git','Git'],discrete:['Discrete mathematics','Дискретна математика'],
 networks:['Computer networks','Комп’ютерні мережі'],os:['Operating systems','Операційні системи'],
 hardware:['Computer architecture','Архітектура комп’ютера'],cpp:['C / C++','C / C++'],linux:['Linux','Linux'],
 measure:['Measure theory','Теорія міри'],functional:['Functional analysis','Функціональний аналіз'],
 topology:['Topology','Топологія'],macro:['Macroeconomics','Макроекономіка'],
 microIntro:['Microeconomics','Мікроекономіка'],finance:['Finance','Фінанси'],accounting:['Accounting','Бухгалтерський облік'],
 excel:['Spreadsheets','Електронні таблиці'],bio:['Biology','Біологія'],chem:['Chemistry','Хімія'],
 physics:['Physics','Фізика'],research:['Research methods','Методи досліджень'],security:['Information security','Інформаційна безпека'],
 english:['English','Англійська мова'],politics:['Political science','Політологія'],law:['Law','Право'],
 introMath:['Elementary mathematics','Елементарна математика'],econ:['Economics','Економіка'],
 rlang:['R','R'],social:['Social psychology','Соціальна психологія'],management:['Management','Менеджмент'],
 mlTools:['NumPy & pandas','NumPy та pandas'],digital:['Digital design','Цифрове проєктування'],

 ml:['Machine learning','Машинне навчання'],deep:['Deep learning','Глибоке навчання'],
 vision:['Computer vision','Комп’ютерний зір'],nlp:['Language processing','Обробка мови'],
 aiIntro:['AI foundations','Основи ШІ'],software:['Software development','Розробка ПЗ'],
 data:['Working with data','Робота з даними'],algo:['Algorithms','Алгоритми'],
 distributed:['Distributed systems','Розподілені системи'],stochastic:['Stochastic processes','Випадкові процеси'],
 markets:['Financial markets','Фінансові ринки'],metrics:['Econometrics','Економетрика'],
 dlSystems:['Model deployment','Розгортання моделей'],rl:['Reinforcement learning','Навчання з підкріпленням']
};
function prepLabel(k){
 if(k.startsWith('code:'))return escapeText(k.slice(5));
 if(k.startsWith('course:'))return escapeText(k.slice(7));
 return prepLabels[k]?uiText(...prepLabels[k]):skillName(k);
}
// The same role filters apply to Discover, the draft, and career suggestions.
// Avoid treating a casual use of AI in another field as ML training.
function mlCourseFit(c,g,name){
 if(!g.paths.some(p=>p.id==='ml'))return null;
 const mixed=g.paths.some(p=>!['ml','nlp','de','ds','developer','analysisJob'].includes(p.id));
 const explicit=g.words.some(w=>w===goalText(c.id)||(!/^(machine|learning|engineer|машинн|навчан)/.test(w)&&w.length>=5&&name.split(' ').includes(w)));
 const application=/\b(?:literacy|governance|policy|psychology|social engineering|teaching|pedagogy|journalism|humanities|business|regulation|ethics|philosophy|politics|marketing|accounting|law|society|healthcare)\b|ai (?:in |for |assisted)|літератур|грамотніст|викладан|психолог|управління ші/u.test(name);
 const domain=/\b(?:omics|bioinformatics|biology|biological|medical|genomic|genomics|chemistry|economics|marketing|social science|drone|unmanned)\b|біолог|хімі|безпілот/u.test(name);
 if(!mixed&&!explicit&&(application||domain))return {side:true};
 const model=/machine learning|deep learning|neural network|computer vision|natural language processing|language models?|reinforcement learning|mlops|\bml\b|машинн\p{L}* навчан|глибок\p{L}* навчан|нейронн\p{L}* мереж|комп ютерн\p{L}* зір|обробк\p{L}* природн/u.test(name);
 const intro=/^(?:introduction to|foundations of|basics of|intro to) (?:artificial intelligence|ai)$|^основи штучного інтелекту/u.test(name);
 const dev=/\b(?:python|sql|databases?|data engineering|devops|data analysis|software engineering|software development|distributed systems?|cloud computing|model deployment|data structures|advanced algorithms|systems programming|oop practices|object oriented programming|product analytics|data pipelines?|operating systems|data visualization|big data|optimization techniques)\b|аналіз даних|баз\p{L}* даних|розподілені системи/u.test(name);
 if(model||intro||(dev&&g.mlEngineer)){
  const foundation=/^(?:foundations of |introduction to )?(?:machine learning|ml|машинне навчання)$/u.test(name);
  return {strong:true,strength:foundation?1:model ? .92 : intro ? .82 : .77};
 }
 if(!mixed&&!explicit&&!dev&&/\b(?:control systems|robotics|mechanical|manufacturing|industrial automation|aerospace|social engineering)\b/.test(name))return {side:true};
 return {strong:false};
}

// Build course → skill → course edges from a small bilingual vocabulary.
// Needs are conjunctive. Any prior provider satisfies one skill.
function syllabusRules(course){
 const r=course.requirements;
 if(!r||r.source!=='syllabus')return null;
 const tags=v=>[...new Set(arr(v).filter(k=>typeof k==='string'&&(Object.hasOwn(skills,k)||Object.hasOwn(prepLabels,k)||/^code:[A-Z0-9_.-]{2,35}$/.test(k))))];
 const must=tags(r.must),nice=tags(r.nice);
 if(!must.length&&!nice.length&&!r.none&&!r.check)return null;
 return {must,nice,none:r.none===true&&!must.length,check:r.check===true};
}
function syllabusDetails(c){
 const r=syllabusRules(c),t=uiText;
 if(!r)return '';
 const line=(title,ks)=>ks.length?'<p><b>'+title+'</b> · '+ks.map(prepLabel).join(', ')+'</p>':'';
 return '<div class="sequenceDetail"><small>'+t('From the syllabus','Із силабуса')+'</small>'+
  (r.none?'<p>'+t('No formal prerequisites','Немає формальних передумов')+'</p>':'')+
  line(t('Required','Потрібно'),r.must)+line(t('Recommended','Рекомендовано'),r.nice)+
  (r.check?'<p>'+t('Check additional conditions in the syllabus.','Звірте додаткові умови в силабусі.')+'</p>':'')+'</div>';
}
const foundationPatterns={
 criminalProcedure:/criminal procedure|кримінальна процедура/,neuro:/psyche and nervous system|психіка і нервова система/,
 history:/\bhistory|історі/,civilLaw:/civil law|цивільне право/,procedure:/civil procedure|цивільний процес/,
 legalMethods:/legal (?:methods|analysis)|правничі методи/,aero:/aerodynamic|аеродинамік/,cad:/\bcad\b|computer aided design/,
 probCS:/probability for computer science/,psyResearch:/social psycholog.*research|research methods.*social psycholog|методи соціально психологічних/,
 introMetrics:/intro(?:duction)? to econometrics|econometrics i\b|вступ до економетрик/,circuits:/electronic circuits|електронні схем/,
 python:/\bpython\b/,git:/\bgit\b/,discrete:/discrete math|дискретн\p{L}* математ/u,
 networks:/computer network|комп ютерні мереж/,os:/operating system|операційн\p{L}* систем/u,hardware:/computer architecture|архітектура комп/,
 linux:/\blinux\b/,functional:/functional analysis|функціональний аналіз/,topology:/topolog|тополог/,measure:/\bmeasure\b|теорія міри/,
 analysis:/mathematical analysis|математичний аналіз/,calc:/mathematical analysis|математичний аналіз/,multi:/mutlivaria|multivaria|багатьох змінних/,
 macro:/macroecon|макроеконом/,microIntro:/microecon|мікроеконом/,micro:/microeconomics (ii|2)\b/,finance:/finance|financial economics|фінанси/,
 accounting:/accounting|бухгалтер/,excel:/excel|spreadsheets?/,bio:/\bbiology|біологі/,chem:/chemistry|хімі/,physics:/physics|фізик/,
 research:/research methods|research methodology|методи досліджень/,security:/information security|cybersecurity|інформаційна безпека/,
 english:/\benglish\b|англійськ/,politics:/political science|політолог/,law:/\blaw\b|правознав/,introMath:/introduction to math|elementary math|basic math|вступ до матем/,
 econ:/\beconomics\b|мікроеконом|макроеконом/,rlang:/\bin r\b|r programming/,social:/social psychology|соціальна психологія/,
 management:/management|менеджмент/,mlTools:/data manipulation essentials|pandas|numpy/,digital:/digital design/,group:/^groups\b/,ring:/^rings\b/
};
function courseNode(course){
 const name=goalText(course.title),needs=new Set(arr(course.req)),gives=new Set(prepSkills(name));
 const add=(skills,requirements='',stage=0)=>{
  for(const k of skills.split(' ').filter(Boolean))gives.add(k);
  for(const k of requirements.split(' ').filter(Boolean))needs.add(k);
  depth=Math.max(depth,stage);
 };
 let depth=0;
 if(/linear programming|integer programming|dynamic programming|лінійн\p{L}* програмуван/u.test(name))gives.delete('prog');
 if(/^(?:optimization|оптимізація|optimization techniques)$/.test(name))add('opt');
 if(/(?:optimization|оптимізація) (?:ii|2)$/.test(name))add('','opt',2);
 if(/programming concepts|^introduction to programming|^programming basics|software development|основи програмуван/.test(name))add('prog');
 if(/algorithms and data structures|алгоритми та структури даних/.test(name))add('algo');
 if(/statistics for computer science|^statistics$|^applied statistics$|^математична статистика/u.test(name))add('stats');
 if(/descriptive statistics|data manipulation|data analysis in python|аналіз даних (?:у|в|на) python/u.test(name))add('data');
 if(/^(?:introduction to |foundations of |intro to |basics of )?(?:ai|artificial intelligence)$|^основи штучного інтелекту/u.test(name))add('aiIntro','',1);
 if(/(?:mathematical (?:topics|foundations)|math|mathematics) for (?:machine learning|ml)|математик\p{L}* для машинн/u.test(name))add('','lin prob',2);
 else if(/(?:audio|advanced|applied|generative) deep learning|modern architectures for language models|generative ai in computer vision|large language models|поглиблен\p{L}* глибок/u.test(name))add('','deep',4);
 else if(/advanced computer vision|поглиблен\p{L}* комп ютерн/u.test(name))add('','vision deep',4);
 else if(/advanced (?:machine learning|ml)|reinforcement learning|навчання з підкріпленням/u.test(name))add(/reinforcement|підкріплен/.test(name)?'rl':'','ml',3);
 else if(/deep learning|neural network|глибок\p{L}* навчан|нейронн\p{L}* мереж/u.test(name))add('deep','ml',3);
 else if(/natural language processing|\bnlp\b|обробк\p{L}* природн/u.test(name))add('nlp','ml',3);
 else if(/computer vision|комп ютерн\p{L}* зір/u.test(name))add('vision','ml',3);
 else if(/mlops|model deployment|machine learning systems|розгортання моделей/u.test(name))add('dlSystems','ml prog',3);
 else if(/machine learning|statistical learning|\bml\b|машинн\p{L}* навчан/u.test(name))add('ml','prog lin prob',2);
 if(/databases? (?:management systems )?design|проектування баз даних|проєктування баз даних/u.test(name))add('','sql',3);
 else if(/^(?:intro(?:duction)? to )?(?:databases?|sql)|баз\p{L}* даних/u.test(name))add('sql','',1);
 if(/advanced databases/.test(name))add('','sql',3);
 if(/advanced data engineering/.test(name))add('','eng',3);
 else if(/data engineering (?:concepts|fundamentals)|^data engineering$/.test(name))add('eng','prog sql',2);
 if(/software (?:engineering|development|architecture)|object oriented|devops|розробк\p{L}* програм/u.test(name))add('software','prog',2);
 if(/distributed systems? (?:ii|2)\b/.test(name))add('','distributed',4);
 else if(/distributed systems?|розподілен\p{L}* систем/u.test(name))add('distributed','prog algo software',3);
 if(/operating systems?|операційн\p{L}* систем/u.test(name))add('','prog',2);
 if(/agent based ai|ai agents|інтелектуальні агенти/u.test(name))add('','ml',3);
 if(/oop practices|systems programming/.test(name))add('software','prog',2);
 if(/advanced (?:data structures|algorithms)/.test(name))add('','algo',2);
 if(/financial markets|фінансов\p{L}* ринк/u.test(name))add('markets');
 if(/stochastic processes|випадков\p{L}* процес/u.test(name))add('stochastic','prob',2);
 if(/stochastic calculus|стохастичн\p{L}* аналіз/u.test(name))add('','stochastic calc',3);
 if(/financial derivatives|option pricing|фінансов\p{L}* дериватив/u.test(name))add('','prob calc',3);
 if(/(?:advanced|micro|macro)econometrics|advanced econometrics/.test(name))add('','metrics',3);
 else if(/^econometrics$|^економетрика$/.test(name))add('metrics','stats',3);
 if(/time series|часов\p{L}* ряд/u.test(name))add('','stats',3);
 const terminal=/capstone|дипломн\p{L}* проєкт/u.test(name);
 if(terminal&&/\bai\b|machine learning/.test(name))add('','ml',4);
 if(terminal&&/data engineering/.test(name))add('','eng',4);
 const rules=syllabusRules(course);
 for(const [k,re] of Object.entries(foundationPatterns))if(re.test(name))gives.add(k);
 if(/c\+\+|c\/c\+\+/i.test(course.title))gives.add('cpp');
 if(/probability and measure|real analysis|mathematical analysis|proofs|foundations of mathematics/.test(name))gives.add('proof');
 if(/data manipulation essentials|programming concepts|python/.test(name))gives.add('prog');
 if(/data manipulation essentials|data analysis in python/.test(name))gives.add('python');
 if(/applied statistics|statistics|статистик/.test(name))gives.add('stats');
 if(rules&&(rules.must.length||rules.none||rules.nice.length&&!rules.check)){
  needs.clear();
  for(const k of rules.must)needs.add(k);
 }
 for(const k of needs)gives.delete(k);
 if(codeOK(course.id))gives.add('code:'+course.id.toUpperCase());
 return {name,needs:[...needs],gives:[...gives],depth,terminal,nice:rules?.nice||[],rules};
}

function prepGraph(pool,records){
 const suppliers=new Map(),recordNodes=new Map(),nodes=[];
 for(const r of records){
  const node=courseNode(r);
  recordNodes.set(r,node);nodes.push(node);
 }
 for(const item of pool){
  const node=courseNode(item.c);
  nodes.push(node);item.node=node;
 }
 // Numbered sequences can carry different subtitles (e.g. Economics I:
 // Markets and Economics II: Portfolios). Match the base and exact number.
 const parts=nodes.map(node=>{
  const m=node.name.match(/^(.+?) (i|ii|iii|iv|1|2|3|4)(?: ([1-9])(?= |$))?(?: |$)/);
  if(!m)return null;
  const base=m[1],num=({i:1,ii:2,iii:3,iv:4})[m[2]]||Number(m[2]);
  const series=m[3]?base+' '+num:base;
  const index=m[3]?Number(m[3]):num;
  return {id:series+' '+index,prev:index>1?series+' '+(index-1):m[3]&&num>1?base+' '+(num-1):null};
 });
 const titles=new Map();
 parts.forEach((s,i)=>{if(s)titles.set(s.id,'course:'+nodes[i].name)});
 const links=new Set();
 parts.forEach((s,i)=>{
  if(!s?.prev||!titles.has(s.prev)||nodes[i].rules?.none||nodes[i].rules?.must.length)return;
  nodes[i].needs.push(titles.get(s.prev));
  links.add(s.prev);
 });
 parts.forEach((s,i)=>{if(s&&links.has(s.id))nodes[i].gives.push(titles.get(s.id))});
 const demand=new Set(),providers=new Set();
 for(const item of pool){
  for(const k of item.node.gives){
   if(!suppliers.has(k))suppliers.set(k,[]);
   suppliers.get(k).push(item);
  }
 }
 // Walk upstream from the goal, including useful intermediate courses even
 // when a title contains none of the user's search terms. Stop on cycles.
 const queue=pool.filter(x=>x.direct||x.e.goal?.roleFit?.strong||p.saved.includes(x.c.id));
 for(let i=0;i<queue.length;i++){
  for(const k of queue[i].node.needs){
   if(demand.has(k))continue;
   demand.add(k);
   for(const supplier of suppliers.get(k)||[]){
    if(!providers.has(supplier)){providers.add(supplier);queue.push(supplier)}
   }
  }
 }
 return {recordNodes,demand};
}

function optionalOnly(x){
 return x.c.otherProgram||/\bminor capstone\b/.test(x.node.name);
}
function sequencePath(pool,records,years,dates,prefs,focused){
 const {recordNodes,demand}=prepGraph(pool,records);
 const foundation=new Set(pool.filter(x=>x.e.goal?.roleFit?.strong||x.direct&&!x.e.goal?.roleFit?.side).flatMap(x=>x.node.needs));
 const ml=hasGoal()&&goal.paths.some(p=>p.id==='ml');
 const pureML=ml&&goal.paths.every(p=>['ml','de','ds','nlp','developer','analysisJob'].includes(p.id));
 const pins=new Map(),reservedIds=new Set(),fixed=new Set();
 const initial=new Map(Object.keys(p.past).map(k=>[k,'']));
 const eligible=(x,y)=>(!x.exact?x.recommended<=y.year:x.exact===y.year)&&possibleTerms(x,y).length;
 for(const r of records){
  if(r.kind==='pending'||r.kind==='record')continue;
  for(const k of recordNodes.get(r).gives){
   if(r.kind==='past')initial.set(k,r.title);
   if(r.kind==='past'||r.year>=dates.current)fixed.add(k);
  }
 }
 for(const y of years)for(let slot=0;slot<y.slots;slot++){
  const key=pathKey(y.year,slot),id=prefs.pins?.[key];
  const row=id&&pool.find(x=>x.c.id===id&&eligible(x,y));
  if(row&&!reservedIds.has(id)){pins.set(key,row);reservedIds.add(id)}
 }
 // Count downstream uses, with extra weight for the skills named by
 // the student's target. A generally relevant course should not displace
 // the only earlier provider of a prerequisite for the goal itself.
 const support=new Map();
 for(const x of pool){
  if(optionalOnly(x)||x.e.goal?.roleFit?.side)continue;
  const main=ml&&x.node.gives.some(k=>['ml','deep','nlp','vision','dlSystems'].includes(k));
  if(!main&&!x.direct&&!x.e.goal?.roleFit?.strong)continue;
  for(const k of x.node.needs)support.set(k,(support.get(k)||0)+(main?4:1));
 }
 const choices=years.map(y=>pool.filter(x=>eligible(x,y)).map(x=>({...x,terms:possibleTerms(x,y)})));
 const auto=(x,bridges)=>{
  if(x.e.goal?.roleFit?.side||optionalOnly(x))return false;
  if(!focused||p.saved.includes(x.c.id))return true;
  if(pureML){
   const technical=x.node.gives.some(k=>['prog','data','python','stats','lin','mlTools','sql','prob','calc','software','algo','eng','deep','ml','git','metrics','introMetrics','os','hardware','cpp'].includes(k));
   if(/\b(?:uav|english for|basics of programming|humanities)\b/.test(x.node.name))return false;
   return x.e.goal?.roleFit?.strong||bridges&&technical||
    (x.direct&&x.topics.some(k=>['learning','neural','language','engineering','systems','algorithms'].includes(k)));
  }
  return x.direct||x.related||bridges||x.alignment.some(m=>m.named);
 };
 const begin=(s,y,all=false)=>{
  const options=[];
  for(const x of choices[y.year-1]){
   if(s.used.has(x.c.id))continue;
   const n=x.node,fit=x.e.goal?.roleFit;
   const gaps=n.needs.filter(k=>!s.known.has(k));
   if(!all&&reservedIds.has(x.c.id))continue;
   const early=n.gives.some(k=>foundation.has(k)&&!s.known.has(k));
   const bridges=early||n.gives.some(k=>demand.has(k)&&!s.known.has(k)&&!fixed.has(k));
   if(!all&&!auto(x,bridges))continue;
   const connects=x.topics.find(k=>s.areas.has(k)||[...s.areas].some(prev=>adjacent(k,prev)));
   const stage=n.terminal?dates.length:n.depth||x.stage;
   let score=x.value+(bridges?26:0)+(connects?8:0)-Math.abs(stage-y.year)*9-(all?55:0)*gaps.length;
   if(n.terminal&&y.year!==dates.length){if(!all)continue;score-=250}
   if(ml){
    if(fit?.strong)score+=36;
    if(fit?.side)score-=200;
    if(n.gives.includes('ml'))score+=48;
    if(n.gives.includes('deep'))score+=32;
    if(n.gives.includes('aiIntro'))score+=s.known.has('ml')?-220:24;
    if(n.gives.includes('sql')||n.gives.includes('data'))score+=18;
    if(n.gives.includes('data')&&/descriptive statistics|data visualization/.test(n.name))score+=14;
    if(n.gives.includes('software')||n.gives.includes('eng'))score+=24;
    if(n.gives.includes('distributed')||n.gives.includes('dlSystems'))score+=22;
    if(x.c.otherProgram)score-=32;
    if(x.source==='reference')score-=26;
    if(n.gives.some(k=>s.known.has(k)&&['aiIntro','ml','deep','nlp','vision','sql'].includes(k)))score-=150;
   }
   const buildsOn=n.needs.map(k=>s.known.get(k)).filter(Boolean);
   const redundant=ml&&n.gives.includes('aiIntro')&&s.known.has('ml');
   if(!all&&redundant)continue;
   if(!all&&s.known.has('prog')&&/^(?:programming basics|intro(?:duction)? to programming|основи програмування)$/.test(n.name))continue;
   options.push({...x,early,score,gaps,bridges,connects,redundant,buildsOn:buildsOn[0],priorCourses:[...new Set(buildsOn)]});
  }
  return options.sort((a,b)=>b.score-a.score||a.c.id.localeCompare(b.c.id));
 };
 function finish(s,y,chosen){
  const known=new Map(s.known),areas=new Set(s.areas),used=new Set(s.used);
  const learn=(node,title,topics)=>{
   for(const k of node.gives)known.set(k,title);
   for(const k of topics)areas.add(k);
  };
  for(const r of y.rows)if(r.kind!=='pending'&&r.kind!=='record'&&(r.kind==='past'||y.year>=dates.current)){
   learn(recordNodes.get(r),r.title,r.areas);
  }
  for(const x of chosen){used.add(x.c.id);learn(x.node,x.c.title,x.topics)}
  return {known,areas,used,plan:[...s.plan,chosen]};
 }
 for(const r of records)r.areas=detectAreas(r.title);
 const seed={known:initial,used:new Set(),areas:new Set(),plan:[],score:0};
 // A course can unlock another only in a later term. Missing dates never
 // count as evidence within the same year. A queued request unlocks nothing.
 function byTerm(s,y){
  const known=[null,...[1,2,3].map(()=>new Map(s.known))];
  function learn(term,node,title){
   if(!term)return;
   for(let t=term+1;t<=3;t++)for(const k of node.gives)known[t].set(k,title);
  }
  for(const r of y.rows)if(r.kind!=='pending'&&r.kind!=='record')learn(r.term,recordNodes.get(r),r.title);
  for(const x of s.chosen)learn(x.planTerm,x.node,x.c.title);
  return known;
 }
 const trim=list=>{
  const distinct=new Map();
  for(const row of list){
   const sig=[...row.used].sort().join('|')+'#'+row.chosen.map(x=>x.c.id+'@'+x.planTerm).sort().join('|');
   if(!distinct.has(sig)||distinct.get(sig).score<row.score)distinct.set(sig,row);
  }
  return [...distinct.values()].sort((a,b)=>b.score-a.score).slice(0,10);
 };
 function addChoice(s,x,slot,key,pinned,gain){
  const loads=s.loads.slice(),c=slot.units===x.c.ects?x.c:{...x.c,ects:slot.units};
  loads[slot.planTerm-1]+=slot.units;
  return {...s,chosen:[...s.chosen,{...x,...slot,c,key,pinned}],credits:s.credits+slot.units,loads,score:s.score+gain};
 }
 let frontier=[seed];
 for(const y of years){
  let active=frontier.map(s=>({...s,chosen:[],credits:y.base,loads:y.fixed.slice(),options:y.slots?begin(s,y):[]}));
  // Budget pins before automatic selections, even when their slot is last.
  const keys=Array.from({length:y.slots},(_,i)=>pathKey(y.year,i)).sort((a,b)=>Number(pins.has(b))-Number(pins.has(a)));
  for(const key of keys){
   const pin=pins.get(key),next=[];
   for(const s of active){
    if(s.done){next.push(s);continue}
    const known=byTerm(s,y);
    if(pin){
     const x=begin(s,y,true).find(opt=>opt.c.id===pin.c.id);
     const placement=placeCourse(x,s,y,known,true);
     next.push(addChoice(s,x,placement,key,true,-65*placement.gaps.length));
     continue;
    }
    const ranked=[];
    for(const x of s.options){
     if(s.chosen.some(c=>c.c.id===x.c.id))continue;
     if(ml&&x.node.gives.includes('aiIntro')&&s.chosen.some(c=>c.node.gives.includes('ml')))continue;
     if(ml&&x.node.gives.includes('ml')&&s.chosen.some(c=>c.node.gives.includes('aiIntro')))continue;
     if(s.chosen.some(c=>c.node.gives.includes('prog'))&&/^(?:programming basics|intro(?:duction)? to programming|основи програмування)$/.test(x.node.name))continue;
     const placements=placeCourse(x,s,y,known,false,true);
     if(!placements.length)continue;
     const repeats=s.chosen.filter(c=>c.topics[0]&&c.topics[0]===x.topics[0]).length;
     const duplicate=x.alignment.length&&x.alignment.every(m=>s.chosen.some(c=>c.alignment.some(a=>a.k===m.k)));
     const overlap=x.node.gives.some(k=>s.chosen.some(c=>c.node.gives.includes(k)));
     const relevance=x.score-9*repeats-(duplicate?28:0)-(overlap?26:0);
     if(relevance<0&&focused)continue;
     const strength=x.e.goal?.roleFit?.strong;
     for(const slot of placements){
      const unlock=x.early&&x.node.gives.some(k=>foundation.has(k)&&!known[slot.planTerm].has(k));
      const reach=Math.max(0,...x.node.gives.filter(k=>!known[slot.planTerm].has(k)).map(k=>support.get(k)||0));
      const bonus=unlock?Math.min(156,22+reach*14):0;
      const core=ml&&x.node.gives.some(k=>['ml','deep','nlp','vision','dlSystems'].includes(k));
      const gain=(y.auto?Math.min(150,relevance*.55)+bonus+(strength?44:0)+(core?100:0):relevance)+slot.utility+12;
      if(!y.auto||gain>0)ranked.push({x,slot,gain});
     }
    }
    ranked.sort((a,b)=>b.gain-a.gain);
    for(const {x,slot,gain} of ranked.slice(0,7))next.push(addChoice(s,x,slot,key,false,gain));
    if(!ranked.length||y.auto)next.push({...s,done:true});
   }
   active=trim(next);
   if(active.every(s=>s.done))break;
  }
  frontier=active.map(s=>({...finish(s,y,s.chosen),score:s.score}));
 }
 const draft=refineLoads(frontier[0].plan,years,choices,trial=>{
  let s=seed;
  for(const y of years){
   const chosen=trial[y.year-1],known=byTerm({...s,chosen},y);
   if(chosen.some(x=>x.node.needs.some(k=>!known[x.planTerm].has(k))))return false;
   s=finish(s,y,chosen);
  }
  return true;
 });
 // Rebuild all swap options against exactly the winning draft. Manual
 // changes stay available, with warnings for missing preparation.
 let state=seed;
 for(const y of years){
  y.suggestions=draft[y.year-1].sort((a,b)=>a.planTerm-b.planTerm);
  const tmp={...state,chosen:y.suggestions,loads:y.fixed,credits:y.base},known=byTerm(tmp,y);
  for(const x of y.suggestions){
   const done=known[x.planTerm];
   x.gaps=x.node.needs.filter(k=>!done.has(k));
   x.priorCourses=[...new Set(x.node.needs.map(k=>done.get(k)).filter(Boolean))];
   x.buildsOn=x.priorCourses[0];
  }
  finishLoad(y);
  y.options=begin(state,y,true).map(x=>({...x,...placeCourse(x,{...tmp,loads:y.termTotals,credits:y.total},y,known,true)}));
  y.gaps=[...new Set(y.suggestions.flatMap(x=>x.gaps))];
  state=finish(state,y,y.suggestions);
 }
 return state.used;
}

function sequenceDetails(x,path){
 const prior=x.priorCourses||[];
 const next=path.years.flatMap(y=>y.suggestions.filter(s=>s.priorCourses?.includes(x.c.title)).map(s=>s.c.title));
 const estimate=!x.node?.rules&&x.node?.needs?.length?'<p><b>'+uiText('Estimated preparation','Орієнтовна підготовка')+'</b> · '+x.node.needs.map(prepLabel).join(', ')+'</p>':'';
 if(!prior.length&&!next.length&&!estimate)return '';
 return '<div class="sequenceDetail">'+estimate+
  (prior.length?'<p><b>'+uiText('Builds on','Після')+'</b> · '+prior.join(', ')+'</p>':'')+
  (next.length?'<p><b>'+uiText('Prepares you for','Готує до')+'</b> · '+next.join(', ')+'</p>':'')+
  '<small>'+uiText('Suggested sequence by PeerPick','Рекомендований порядок від PeerPick')+'</small></div>';
}
