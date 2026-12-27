// Local goal matching. No network requests, generated HTML from prompts, or shared profile fields.
const goalStorage='peerpick.goal.1';
let goal=null,goalLocale='en',goalOnly=true;
try{if(sessionStorage.getItem('peerpick.lang')==='uk')goalLocale='uk'}catch{}
function changeLanguage(lang){
 if(lang!=='uk'&&lang!=='en')return;
 goalLocale=lang;
 if(goal)goal.lang=lang;
 try{sessionStorage.setItem('peerpick.lang',lang)}catch{}
 storeGoal();render();
}
const goalLanguage=text=>/[а-щьюяіїєґ]/iu.test(text)?'uk':'en';
const goalLabel=(key,lang)=>lang==='uk'?goalAreasUK[key]:subjectTitle(key);
const goalStop=new Set(('electives picking recommended right someone some specializing considering work advice suggestions вибрати курси допоможи бути карєру професію want love like looking interested help choose take pick suggest recommend courses course elective plan planning studies study start become learn about learning need which should future would working make career improve skills prepare preparing something build after graduation student university understand know beginner into have with from that will what where more than going your also without focus really good better best please this already masters master degree still able next term school college хочеться хочу стати працювати навчитись навчитися навчатись навчатися вміти допоможіть обрати курс вибіркові який мені мене цікавить цікавлять порадь порадьте планую після навчання вивчати вивчити люблю більше майбутньому покращити знання навички робота готуюсь готуюся підготуватися допоможуть будь ласка найкращі університету можу піти вступити куди навчать триместрі щодо').split(' '));
const extraAreas={
 programming:/\b(?:coding|coder|code|cplus|java|python|rust|programmer)\b|програмув|кодуван|писати код/u,
 finance:/\b(?:options|derivatives|trader|stocks|bond markets|banking|fund manager)\b|акці[їя]|ринк\p{L}* капітал|дериватив|опціон|трейд|фінанс/u,
 probability:/probabilistic|ймовірн|імовірн/,stochastic:/stochast|випадков\p{L}* процес/u,series:/forecast|прогнозув|часов\p{L}* ряд/u,
 risk:/\brisks?\b|ризик/,stats:/\bstats\b|статистик/,learning:/машинн\p{L}* навчан/u,
 engineering:/\bsql\b|баз\p{L}* даних/u,analytics:/analy[sz]\w* data|аналізува\p{L}* дан/u,
 management:/\bmanage(?:r|ment)?\b|менедж|керувати/,economics:/економік|економіц/,design:/\bux\b|дизайн/,
 writing:/\bwrite\b|англійськ|написання|письм/,research:/\bresearch\b|досліджен/,
 algorithms:/data structures|структур\p{L}* даних/u,computational:/numerical|чисельн/,law:/\blawyer\b|юрист/,
 robotics:/дрон|безпілот|робототехн/,physics:/квантов/,environment:/climate|енергетик|довкілл/,
 causal:/причинн|impact evaluation|causal/,language:/\bllms?\b|мовн\p{L}* модел/u
};
const goalText=t=>canonical(String(t).replace(/c\+\+/gi,'cplus').replace(/['’ʼ]/g,' '));
function goalSubjects(text){
 const found=new Set(detectAreas(text));
 for(const [k,re] of Object.entries(extraAreas))if(re.test(text))found.add(k);
 return [...found];
}
function goalWords(text){
 return [...new Set(text.split(' ').filter(w=>(w.length>3||/^[a-z]{2,6}\d{2,5}$/.test(w))&&!goalStop.has(w)&&!/^(\d+|ects)$/.test(w)))].slice(0,40);
}
function extractGoal(raw){
 const text=raw.trim().slice(0,600),lang=goalLanguage(text);
 if(!text)return {error:'empty'};
 // Keep terms shared across the two supported languages and reject other scripts.
 if(/[ыэъё]/iu.test(text)||/[^\p{Script=Latin}\p{Script=Cyrillic}\P{L}]/u.test(text)||
    /(?:^|\s)(?:стать|которы[ей]|курсы|дальше|хочется|выбрать|программирования|учиться|работать|будущем|помоги|пожалуйста)(?=$|[^\p{L}])/iu.test(text))return {error:'language'};
 const yes=[],no=[];
 for(const part of text.toLowerCase().replace(/[’']/g,'').split(/[,;.!?\n]|\s+(?:but|instead|however|але|проте|однак|а)\s+/u)){
  const bits=(' '+part.trim()).split(/\s+(?:without|except|excluding|exclude|skip|avoid|no|not|dont want|do not want|без|крім|окрім|уникати|не хочу|не цікавить|не люблю|не)\s+/u);
  yes.push(bits[0]);no.push(...bits.slice(1));
 }
 const positive=goalText(yes.join(' ')),negative=goalText(no.join(' '));
 const avoid=new Set(goalSubjects(negative));
 const blockedPaths=goalPaths.filter(p=>p.pattern.test(negative));
 for(const p of blockedPaths)for(const k of p.skills.slice(0,2))avoid.add(k);
 const paths=goalPaths.filter(p=>p.pattern.test(positive)&&!blockedPaths.includes(p));
 if(paths.some(p=>p.id==='quant')&&!/pure math|чист\p{L}* математ/u.test(positive)){
  const idx=paths.findIndex(p=>p.id==='math');if(idx>=0)paths.splice(idx,1);
 }
 const weights=new Map(),direct=new Set(goalSubjects(positive)),words=goalWords(positive);
 const add=(k,w)=>{if(!avoid.has(k))weights.set(k,Math.max(weights.get(k)||0,w))};
 for(const path of paths){
  const broad=path.id==='researcher'&&(paths.length>1||[...direct].some(k=>k!=='research'));
  path.skills.forEach((k,i)=>add(k,(broad ? .42 : 1)*[1,.97,.93,.81,.75,.69,.62,.56,.49,.44,.39][i]));
 }
 for(const k of direct)add(k,1);
 if(!paths.length&&!weights.size&&!words.length)return {error:'unclear'};
 const focus=[...weights.keys()].sort((a,b)=>weights.get(b)-weights.get(a));
 const basis=[];
 const anchor=(k,w)=>{const v=readVector(goalVectors[k]);if(v)basis.push({v,w})};
 for(const path of paths)anchor('@'+path.id,path.id==='researcher'&&focus.some(k=>!path.skills.includes(k)) ? .65 : 3);
 for(const k of focus.slice(0,10))anchor(k,weights.get(k)*(direct.has(k)?1.6:.65));
 return {text,lang,paths,focus,weights,avoid,words,omit:goalWords(negative),vector:center(basis),cache:new WeakMap()};
}

function goalMatch(c,g=goal){
 if(!g||g.error)return null;
 const local=access?.localSyllabi?.[recordCode(c)];
 const saved=g.cache.get(c);
 if(saved&&saved.local===local)return saved.match;
 const themes=courseThemes(c),name=goalText(c.title),tokens=new Set((name+' '+goalText(c.id)).split(' '));
 const titleKeys=new Set(goalSubjects(name));
 const topics=new Set([...titleKeys,...themes.detailed]);
 // Only use editorial descriptions in the public starter catalog.
 if(c.track&&c.desc)for(const k of detectAreas(c.desc))topics.add(k);
 if(/statistical mechanics|статистичн\p{L}* механік/u.test(name))topics.delete('stats');
 const prereq={prog:'programming',lin:'matrices',prob:'probability',stats:'stats',calc:'analysis',sql:'engineering',opt:'optimization'};
 const disallowed=(c.req||[]).some(k=>g.avoid.has(prereq[k]))||[...g.avoid].some(k=>topics.has(k))||g.omit.some(w=>tokens.has(w));
 const words=g.words.filter(w=>tokens.has(w));
 const hits=g.focus.filter(k=>topics.has(k)).map(k=>({k,weight:g.weights.get(k)*(titleKeys.has(k)?1:.76)})).sort((a,b)=>b.weight-a.weight);
 const titleRole=g.paths.find(path=>path.pattern.test(name)&&(path.id!=='researcher'||g.paths.length===1&&!g.focus.some(k=>!path.skills.includes(k))));
 const q=g.paths.some(p=>p.id==='quant');
 const core=q&&/financial (?:mathematics|derivatives|engineering)|option pricing|derivative securities|quantitative finance|stochastic (?:calculus|processes|analysis)|mathematical finance|фінансов\p{L}* математ|стохастичн|випадков\p{L}* процес|дериватив/u.test(name);
 let lexical=hits.length?(.76*hits[0].weight+.13*(hits[1]?.weight||0)+.07*(hits[2]?.weight||0)):0;
 if(q&&!core&&/accounting|corporate finance|business financ|bookkeeping|time value of money|бухгалтер/u.test(name))lexical*=.38;
 if(titleRole)lexical=Math.max(lexical,.93);
 if(core)lexical=1;
 const exact=words.length?Math.min(1,words.length/Math.min(3,g.words.length)):0;
 // Unfamiliar fields can still match literal title words or a course code.
 const title=words.includes(goalText(c.id))||exact===1?1:exact;
 const vector=g.vector&&!local&&c.semantic?.source==='syllabus'?readVector(c.semantic.v):null;
 const similarity=vector?cosine(vector,g.vector):0;
 const meaning=Math.min(1,Math.max(0,(similarity-.15)/.43));
 let strength=Math.max(lexical,title*.9);
 if(vector)strength=Math.min(1,Math.max(strength,.64*meaning)+.20*meaning);
 const relevant=!disallowed&&(strength>=.24||(!g.focus.length&&words.length>0));
 const use=q&&/derivative|опціон|дериватив|option pricing/u.test(name)?'derivatives':hits[0]?.k;
 const match={relevant,disallowed,meaning,similarity,words,hits,core,titleRole,use,source:themes.source,points:relevant?Math.round(1000*strength)/10:0};
 g.cache.set(c,{local,match});return match;
}
// Examples of how a skill transfers to the work, not promises about a course assignment.
const quantUses={
 derivatives:['Connect option payoffs to pricing and hedging.','Пов’язати виплати за опціонами з ціноутворенням і хеджуванням.'],
 stochastic:['Model how prices or interest rates evolve over time.','Моделювати зміни цін або відсоткових ставок у часі.'],
 finance:['Connect prices and cash flows to investment decisions.','Пов’язати ціни та грошові потоки з інвестиційними рішеннями.'],
 probability:['Estimate the likelihood of rare losses.','Оцінювати ймовірність рідкісних збитків.'],
 series:['Test forecasts on later periods of market data.','Перевіряти прогнози на ринкових даних за наступні періоди.'],
 stats:['Test whether a trading signal could be due to chance.','Перевіряти, чи міг торговий сигнал виникнути випадково.'],
 risk:['Measure potential losses under adverse scenarios.','Оцінювати можливі збитки за несприятливих сценаріїв.'],
 optimization:['Choose portfolio weights under risk constraints.','Добирати ваги активів у портфелі з обмеженнями на ризик.'],
 econometrics:['Estimate how market factors relate to returns.','Оцінювати зв’язок ринкових факторів із дохідністю.'],
 learning:['Check whether predictive signals hold up on new data.','Перевіряти, чи зберігається прогнозна сила сигналу на нових даних.'],
 computational:['Approximate prices when no simple formula is available.','Наближено обчислювати ціни, коли немає простої формули.'],
 programming:['Build reproducible tests of trading strategies.','Створювати відтворювані тести торгових стратегій.']
};
function goalReason(m,full=false){
 const uk=goal.lang==='uk',path=m.titleRole||goal.paths.find(p=>p.skills.includes(m.hits[0]?.k))||goal.paths[0],parts=m.hits.slice(0,full?3:2).map(x=>goalLabel(x.k,goal.lang));
 const main=path?path[goal.lang]:uk?'Ваша ціль':'Your goal';
 if(!parts.length&&m.words.length)parts.push(...m.words.slice(0,2).map(escapeText));
 if(!parts.length&&m.titleRole)parts.push(uk?'Збіг за назвою':'Course title match');
 if(!parts.length&&m.core)parts.push(uk?'Фінансове моделювання':'Financial modeling');
 const text=parts.join(' · ')||(uk?'Збіг за змістом силабуса':'Similar syllabus content');
 const use=path?.id==='quant'&&quantUses[m.use]?.[uk?1:0];
 const intro='<b>'+main+'</b> · '+text;
 if(!full)return use&&parts.length?'<b>'+parts[0]+'</b> · '+use:intro;
 const why=use?' '+use:path?(uk?' '+path.reasonUK:' '+path.reasonEN):'';
 const source=m.meaning>.02?(uk?'Враховано зміст силабуса.':'Syllabus similarity contributed to this match.'):
  (uk?'Збіг за назвою або темами курсу.':'Matched course topics or title.');
 return intro+'.'+why+' '+source;
}

const goalUI={
 en:{label:'What are you working toward?',apply:'Find courses',update:'Update matches',clear:'Clear goal',note:'English or Ukrainian · Stays in this tab',
  placeholder:'I want to become a quant. Which electives should I take?',try:'Try',focus:'Matching',avoid:'Exclude',all:'Show all courses',only:'Show goal matches',title:'Courses for your goal',
  empty:'Describe what you want to study or do after graduation.',unclear:'Add a subject, skill or career so I can match courses.',language:'Please write your goal in English or Ukrainian.',
  none:'No matching courses in this selection. Try another skill or browse all courses.',filtered:'No goal matches with these filters.',entry:'Course title',reset:'Clear filters',more:'Show more courses',
  examples:[['Quant finance','I want to become a quant. Which courses will help me?'],['ML research','I want to do a PhD in machine learning.'],['Start a business','I want to launch a startup and find my first customers.']]},
 uk:{label:'Яка ваша мета в навчанні чи кар’єрі?',apply:'Підібрати курси',update:'Оновити підбір',clear:'Очистити ціль',note:'Українська або англійська · Лише в цій вкладці',
  placeholder:'Хочу стати квантом. Які курси варто обрати?',try:'Спробуйте',focus:'За темами',avoid:'Без тем',all:'Усі курси',only:'Лише за ціллю',title:'Курси для вашої цілі',
  empty:'Опишіть, чого хочете навчитися або ким плануєте працювати.',unclear:'Уточніть тему, навичку або професію для підбору курсів.',language:'Напишіть свою ціль українською або англійською.',
  none:'Для цієї цілі в списку немає збігів. Уточніть навичку або перегляньте всі курси.',filtered:'За цими фільтрами немає збігів із ціллю.',entry:'Назва курсу',reset:'Очистити фільтри',more:'Показати ще',
  examples:[['Кількісні фінанси','Хочу стати квантом. Які курси мені допоможуть?'],['Дослідження в ML','Хочу вступити до аспірантури з машинного навчання.'],['Власний бізнес','Хочу створити стартап і знайти перших клієнтів.']]}
};
const hasGoal=()=>section==='discover'&&!!goal;
function sizeGoal(){
 const field=$('#goalInput');
 if(!field?.style)return;
 field.style.height='auto';
 field.style.height=Math.min(130,Math.max(42,field.scrollHeight))+'px';
}
function paintGoal(){
 const box=$('#goalPanel'),ui=goalUI[goalLocale];
 box.hidden=section!=='discover';
 if(box.hidden)return;
 box.lang=goalLocale;
 $('#goalEN').setAttribute?.('aria-pressed',String(goalLocale==='en'));
 $('#goalUK').setAttribute?.('aria-pressed',String(goalLocale==='uk'));
 $('#goalTitle').innerHTML=ic('magic',19)+ui.label;
 $('#goalInput').placeholder=ui.placeholder;
 $('#goalApply').innerHTML=(goal?ui.update:ui.apply)+ic('search',17);
 $('#goalNote').innerHTML=ic('lock',13)+ui.note;
 $('#goalSuggestions').innerHTML=goal?
  '<button class="text" data-a="goalClear">'+ic('cross',15)+ui.clear+'</button><button class="text" data-a="goalToggle">'+(goalOnly?ui.all:ui.only)+'</button>':
  '<span>'+ui.try+'</span>'+ui.examples.map(([label],i)=>'<button data-a="goalExample" data-k="'+i+'">'+label+'</button>').join('');
 sizeGoal();
}
function goalReport(list,stats,filtered){
 const el=$('#goalReport');
 if(!hasGoal()){el.innerHTML='';return}
 const ui=goalUI[goalLocale],paths=goal.paths.map(p=>p[goalLocale]);
 const focus=goal.focus.slice(0,6).map(k=>goalLabel(k,goalLocale)).filter(x=>!paths.includes(x));
 const avoid=[...goal.avoid].slice(0,4).map(k=>goalLabel(k,goalLocale));
 const count=list.filter(c=>stats.get(c)?.goal?.relevant).length;
 const caption=goalLocale==='uk'?'Збігів за ціллю — '+count:count+' goal match'+(count===1?'':'es');
 el.innerHTML='<div class="goalSummary"><b>'+(goalOnly?ui.focus:caption)+'</b><span>'+[...paths,...focus].join(' · ')+(goal.focus.length||paths.length?'':ui.entry)+'</span>'+
 (avoid.length?'<span class="goalAvoid">'+ui.avoid+' · '+avoid.join(' · ')+'</span>':'')+'<button class="text" data-a="goalEdit">'+ic('tune',14)+(goalLocale==='uk'?'Змінити ціль':'Edit goal')+'</button></div>'+
 (count?'':'<p class="goalAlert">'+(filtered?ui.filtered:ui.none)+'</p>');
}
function storeGoal(){
 try{
  if(goal)sessionStorage.setItem(goalStorage,JSON.stringify({text:goal.text,lang:goalLocale,only:goalOnly}));
  else sessionStorage.removeItem(goalStorage);
 }catch{/* This page still works without session storage. */}
}
function forgetGoal(){
 goal=null;goalOnly=true;storeGoal();
 $('#goalInput').value='';$('#goalReport').innerHTML='';
}
function applyGoal(text){
 if(needsReviews())return;
 const next=extractGoal(text);
 if(text.trim())goalLocale=goalLanguage(text);
 if(next.error){
  forgetGoal();
  $('#goalInput').value=text.slice(0,600);
  render();
  $('#goalReport').innerHTML='<p class="goalAlert">'+goalUI[goalLocale][next.error]+'</p>';
  $('#goalInput').focus?.();
  return;
 }
 goal=next;goalOnly=true;storeGoal();
 $('#goalInput').value=goal.text;
 // A goal starts a fresh search while preserving enrollment exclusions and degree level.
 $('#q').value='';f={...emptyFilters(),level:f.level};
 order='smart';size=12;
 render();
 $('#listHead').focus?.({preventScroll:true});
 // Show the interpreted goal and the first results together.
 $('#goalReport').scrollIntoView?.({block:'start'});
}
function goalClick(a,k){
 if(a==='goalEdit')focusGoal();
 if(a==='goalApply')applyGoal($('#goalInput').value);
 if(a==='goalExample'&&goalUI[goalLocale].examples[k])applyGoal(goalUI[goalLocale].examples[k][1]);
 if(a==='goalLanguage'&&(k==='en'||k==='uk')){
  changeLanguage(k);
 }
 if(a==='goalClear'){forgetGoal();order='smart';size=12;render();$('#goalInput').focus?.({preventScroll:true})}
 if(a==='goalToggle'&&goal){goalOnly=!goalOnly;storeGoal();size=12;order='smart';render()}
}
function initGoals(){
 const input=$('#goalInput');
 input.addEventListener('input',sizeGoal);
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();applyGoal(input.value)}
 });
 try{
  const saved=JSON.parse(sessionStorage.getItem(goalStorage));
  if(typeof saved?.text==='string'&&saved.text.length<=600){
   const current=extractGoal(saved.text);
   if(!current.error){
    goal=current;goalOnly=saved.only!==false;
    goalLocale=goal.lang=saved.lang==='uk'?'uk':'en';
    input.value=goal.text;
   }
  }
 }catch{/* Ignore stale data. */}
}
initGoals();
