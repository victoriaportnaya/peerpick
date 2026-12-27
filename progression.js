// Suggested preparation, not an official KSE prerequisite list. Only course
// names and catalog prerequisites supply edges. A mention in a syllabus or
// an embedding may affect relevance but never counts as acquired knowledge.
const prepLabels={
 ml:['Machine learning','Машинне навчання'],deep:['Deep learning','Глибоке навчання'],
 vision:['Computer vision','Комп’ютерний зір'],nlp:['Language processing','Обробка мови'],
 aiIntro:['AI foundations','Основи ШІ'],software:['Software development','Розробка ПЗ'],
 data:['Working with data','Робота з даними'],algo:['Algorithms','Алгоритми'],
 distributed:['Distributed systems','Розподілені системи'],stochastic:['Stochastic processes','Випадкові процеси'],
 markets:['Financial markets','Фінансові ринки'],metrics:['Econometrics','Економетрика'],
 dlSystems:['Model deployment','Розгортання моделей'],rl:['Reinforcement learning','Навчання з підкріпленням']
};
function prepLabel(k){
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
 const dev=/\b(?:python|sql|databases?|data engineering|devops|data analysis|software engineering|software development|distributed systems?|cloud computing|model deployment|data structures|data pipelines?|operating systems|data visualization|big data|optimization techniques)\b|аналіз даних|баз\p{L}* даних|розподілені системи/u.test(name);
 if(model||intro||(dev&&g.mlEngineer)){
  const foundation=/^(?:foundations of |introduction to )?(?:machine learning|ml|машинне навчання)$/u.test(name);
  return {strong:true,strength:foundation?1:model ? .92 : intro ? .82 : .77};
 }
 if(!mixed&&!explicit&&!dev&&/\b(?:control systems|robotics|mechanical|manufacturing|industrial automation|aerospace|social engineering)\b/.test(name))return {side:true};
 return {strong:false};
}

// Build course → skill → course edges from a small bilingual vocabulary.
// Needs are conjunctive. Any prior provider satisfies one skill.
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
 if(/advanced data structures/.test(name))add('','algo',2);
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
 for(const k of needs)gives.delete(k);
 return {name,needs:[...needs],gives:[...gives],depth,terminal};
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
  return {id:series+' '+index,prev:index>1?series+' '+(index-1):null};
 });
 const titles=new Map();
 parts.forEach((s,i)=>{if(s)titles.set(s.id,'course:'+nodes[i].name)});
 const links=new Set();
 parts.forEach((s,i)=>{
  if(!s?.prev||!titles.has(s.prev))return;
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
 const ml=hasGoal()&&goal.paths.some(p=>p.id==='ml');
 const pureML=ml&&goal.paths.every(p=>['ml','de','ds','nlp','developer','analysisJob'].includes(p.id));
 const pins=new Map(),reservedIds=new Set(),fixed=new Set();
 const initial=new Map(Object.keys(p.past).map(k=>[k,'']));
 const eligible=(x,y)=>!x.exact?x.recommended<=y.year:x.exact===y.year;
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
 const choices=years.map(y=>pool.filter(x=>eligible(x,y)));
 const auto=(x,bridges)=>{
  if(x.e.goal?.roleFit?.side||optionalOnly(x))return false;
  if(!focused||p.saved.includes(x.c.id))return true;
  if(pureML)return x.e.goal?.roleFit?.strong||bridges||
    (x.direct&&x.topics.some(k=>['learning','neural','language','engineering','systems','algorithms'].includes(k)));
  return x.direct||x.related||bridges||x.alignment.some(m=>m.named);
 };
 const begin=(s,y,all=false)=>{
  const options=[];
  for(const x of choices[y.year-1]){
   if(s.used.has(x.c.id))continue;
   const n=x.node,fit=x.e.goal?.roleFit;
   const gaps=n.needs.filter(k=>!s.known.has(k));
   if(!all&&(gaps.length||reservedIds.has(x.c.id)))continue;
   const bridges=n.gives.some(k=>demand.has(k)&&!s.known.has(k)&&!fixed.has(k));
   if(!all&&!auto(x,bridges))continue;
   const connects=x.topics.find(k=>s.areas.has(k)||[...s.areas].some(prev=>adjacent(k,prev)));
   const stage=n.terminal?dates.length:n.depth||x.stage;
   let score=x.value+(bridges?26:0)+(connects?8:0)-Math.abs(stage-y.year)*9-55*gaps.length;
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
   options.push({...x,score,gaps,bridges,connects,redundant,buildsOn:buildsOn[0],priorCourses:[...new Set(buildsOn)]});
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
 // Search over alternative full drafts. A course unlocks successors only
 // after the end of its year: historical term numbers cannot promise a date.
 const width=10,branch=7;
 const trim=list=>{
  const distinct=new Map();
  for(const row of list){
   const sig=[...row.used].sort().join('|')+'#'+row.chosen.map(x=>x.c.id).sort().join('|');
   if(!distinct.has(sig)||distinct.get(sig).score<row.score)distinct.set(sig,row);
  }
  return [...distinct.values()].sort((a,b)=>b.score-a.score).slice(0,width);
 };
 let frontier=[seed];
 for(const y of years){
  const credits=y.rows.filter(r=>r.kind!=='pending').reduce((sum,r)=>sum+r.ects,0);
  let active=frontier.map(s=>({...s,chosen:[],credits,options:y.slots?begin(s,y):[]}));
  for(let slot=0;slot<y.slots;slot++){
   const key=pathKey(y.year,slot),pin=pins.get(key),next=[];
   for(const s of active){
    if(pin){
     const x=begin(s,y,true).find(opt=>opt.c.id===pin.c.id);
     next.push({...s,chosen:[...s.chosen,{...x,key,pinned:true}],credits:s.credits+x.c.ects,score:s.score-65*x.gaps.length});
     continue;
    }
    const ranked=[];
    for(const x of s.options){
     if(s.chosen.some(c=>c.c.id===x.c.id))continue;
     if(ml&&x.node.gives.includes('aiIntro')&&s.chosen.some(c=>c.node.gives.includes('ml')))continue;
     if(ml&&x.node.gives.includes('ml')&&s.chosen.some(c=>c.node.gives.includes('aiIntro')))continue;
     const repeats=s.chosen.filter(c=>c.topics[0]&&c.topics[0]===x.topics[0]).length;
     const duplicate=x.alignment.length&&x.alignment.every(m=>s.chosen.some(c=>c.alignment.some(a=>a.k===m.k)));
     const overlap=x.node.gives.some(k=>s.chosen.some(c=>c.node.gives.includes(k)));
     const excess=Math.max(0,s.credits+x.c.ects-60)-Math.max(0,s.credits-60);
     const gain=x.score-9*repeats-(duplicate?28:0)-(overlap?26:0)-2*excess;
     if(gain>=0||!focused)ranked.push({x,gain});
    }
    ranked.sort((a,b)=>b.gain-a.gain);
    for(const {x,gain} of ranked.slice(0,branch)){
     next.push({...s,chosen:[...s.chosen,{...x,key,pinned:false}],credits:s.credits+x.c.ects,score:s.score+gain+12});
    }
    if(!ranked.length)next.push(s);
   }
   active=trim(next);
  }
  frontier=active.map(s=>({...finish(s,y,s.chosen),score:s.score}));
 }
 // Rebuild all swap options against exactly the winning draft. Manual
 // changes stay available, with warnings for missing preparation.
 let state=seed;
 for(const y of years){
  y.options=begin(state,y,true);
  y.suggestions=frontier[0].plan[y.year-1];
  y.gaps=[...new Set(y.suggestions.flatMap(x=>x.gaps))];
  state=finish(state,y,y.suggestions);
 }
 return state.used;
}

function sequenceDetails(x,path){
 const prior=x.priorCourses||[];
 const next=path.years.flatMap(y=>y.suggestions.filter(s=>s.priorCourses?.includes(x.c.title)).map(s=>s.c.title));
 if(!prior.length&&!next.length)return '';
 return '<div class="sequenceDetail">'+
  (prior.length?'<p><b>'+uiText('Builds on','Після')+'</b> · '+prior.join(', ')+'</p>':'')+
  (next.length?'<p><b>'+uiText('Prepares you for','Готує до')+'</b> · '+next.join(', ')+'</p>':'')+
  '<small>'+uiText('Suggested sequence by PeerPick','Рекомендований порядок від PeerPick')+'</small></div>';
}
