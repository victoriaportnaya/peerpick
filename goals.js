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
// Keep the student's input intact. Correct only unambiguous close spellings
// in the private search copy. One adjacent transposition counts as one edit.
const jobVocabulary=new Set((
 'engineer engineers engineering mechanical electrical civil aerospace hardware electronics architecture architect businessman businesswoman entrepreneur entrepreneurship founder business startup startup management manager project product marketing marketer psychology psychologist economist economics analyst analysis programming programmer developer scientist software developer finance financial banker lawyer accountant politics political medicine robotics journalist teacher designer consulting investment machine learning artificial intelligence research technology trading statistics probability automation systems cybersecurity computer science management strategy analyst writing negotiation leadership public speaking design language english physics teacher mathematical mathematics designer marketing internship'+
 ' інженер інженером інженерка інженеркою інженерія інженерію підприємцем підприємництво підприємець бізнес бізнесменом бізнесмен бізнесу програміст програмістом програмування розробником економістом економіка економіку математиком математика математику фізиком фізику маркетологом маркетинг менеджером психологом психологія психологію дизайнером фінанси аналітиком аналітика дипломат медицина лікарем журналістом журналісткою даних машинне навчання робототехніка робота статистику статистика англійську'
).split(' '));
for(const name of goalPaths.flatMap(path=>[path.en,path.uk]).concat(Object.values(goalAreasUK),Object.values(areas).map(x=>x[0]))){
 for(const word of goalText(name).split(' '))if(word.length>=5)jobVocabulary.add(word);
}
function nearSpelling(a,b){
 if(a===b)return true;
 if(Math.abs(a.length-b.length)>1)return false;
 if(b.length>a.length)return nearSpelling(b,a);
 let i=0;while(a[i]===b[i])i++;
 if(a.length>b.length)return a.slice(i+1)===b.slice(i);
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
const commonFillers=new Set('your their would could should every things anything become becoming about another looking someone something being want really working study studies studying make great happy doing enjoy while after thinking recommend recommendations learn future improve subjects getting first years sometimes option course courses school requirements розвивати цікавлять хотів хотіла хотілося можна займатися який які обирати потрібно мені краще щось дуже дізнатися розвиток покращити'.split(' '));
function correctedGoal(text,corrections){
 return goalText(text).split(' ').map(w=>{
  if(w.length<5||w.length>26||/\d/.test(w)||jobVocabulary.has(w)||goalStop.has(w)||commonFillers.has(w))return w;
  const hits=[...jobVocabulary].filter(v=>nearSpelling(w,v));
  if(hits.length!==1)return w;
  corrections.add(hits[0]);return hits[0];
 }).join(' ');
}
// Normalize the profession before assigning domains or scoring individual words.
// Preserve explicit extra goals such as robotics, and the user's original query.
const mlRolePattern=/(?:^| )(?:mlops|ml ops|mle|(?:ml|ai|machine learning|машинн\p{L}* навчан\p{L}*) (?:engineer(?:s|ing)?|інженер\p{L}*)|(?:engineer\w*|інженер\p{L}*) (?:(?:з|із|зі|у|в|in|for|of) )?(?:machine learning|ml|ai|машинн\p{L}* навчан\p{L}*))(?= |$)/gu;
const normalizeRole=s=>s.replace(mlRolePattern,' machine learning ').replace(/\s+/g,' ').trim();
const softwareSpecialty=s=>normalizeRole(s)!==s||/\b(?:data|software|ml|ai|machine learning|computer|security|devops|platform|financial|cloud|prompt|network|social|systems) engineer|інженер\p{L}* (?:(?:з|із) )?(?:даних|програмн|машинн)|(?:дата|соціальн\p{L}*|програмн\p{L}*) інженер/u.test(s);
// A specialization such as data engineering must outrank generic engineering.
function matchingPaths(src){
 const paths=goalPaths.filter(path=>path.pattern.test(src));
 return paths.filter(path=>{
  if(path.id==='engineer')return !softwareSpecialty(src);
  if(path.id==='project')return !/product manag|risk manag|portfolio manag|brand manag|продуктов\p{L}* менедж/u.test(src);
  if(path.id==='founder')return !/business (?:intelligence|analys|consult|develop|english)|бізнес аналі/u.test(src);
  if(path.id==='cities')return !/software|cloud|data architect|system architect|solution architect/u.test(src);
  if(path.id==='investment')return !paths.some(x=>x.id==='quant')||/invest|bank|інвест|банк/.test(src);
  return true;
 });
}
const goalPreferences=[
 ['easy',/\b(?:eas(?:y|ier|iest)|simple|beginner friendly|low difficulty|not (?:too )?(?:hard|difficult))\b|легк|простіш|нескладн|не дуже складн/u,'Easier courses','Простіші курси','difficulty',false],
 ['light',/low workload|light(?:er)? (?:workload|course)|little homework|less time|less homework|less work|мало (?:дз|часу|домаш)|низьк\p{L}* навантаж|менше (?:часу|навантаж)|невелик\p{L}* навантаж/u,'Lighter workload','Менше навантаження','workload',false],
 ['hard',/\b(?:challenging|rigorous|advanced difficulty)\b|складніші|хочу складн/u,'More challenging','Складніші курси','difficulty',true],
 ['fun',/\b(?:fun|enjoyable|interesting|engaging)\b|цікав(?:е|ий|і)($| )/u,'High interest','Висока цікавість','interest',true],
 ['useful',/\b(?:useful|usefulness|practical skills?)\b|корисн|практичн\p{L}* навич/u,'High usefulness','Висока користь','usefulness',true]
];
function preferenceFit(c,g,planning=false){
 if(!g?.preferences.length)return null;
 const prediction=forecastFor(c,planning);
 if(!prediction)return null;
 return g.preferences.reduce((v,[,,,,k,high])=>v+(high?prediction.high[k]:100-prediction.high[k]),0)/g.preferences.length;
}

function goalSubjects(text){
 const found=new Set(detectAreas(text));
 for(const [k,re] of Object.entries(extraAreas))if(re.test(text))found.add(k);
 if(/\b(?:engineer|engineering)\b|інженер/iu.test(text)&&!softwareSpecialty(text))found.add('industrial');
 if(/\b(?:control theory|control systems|robotics|industrial|electronics|mechanical|manufacturing|circuits)\b|робототех|електронік/.test(text))found.add('industrial');
 if(/\b(?:founder|customers?|entrepreneur|ventures?|startups?|e commerce)\b|клієнт|підприєм|бізнес/.test(text))found.add('venture');
 if(/\b(?:databases?|sql|data pipeline)\b|сховищ.{0,3} даних/.test(text))found.add('engineering');
 return [...found];
}
function goalWords(text){
 return [...new Set(text.split(' ').filter(w=>(w.length>3||/^[a-z]{2,6}\d{2,5}$/.test(w))&&!goalStop.has(w)&&!commonFillers.has(w)&&!/^(\d+|ects)$/.test(w)))].slice(0,40);
}
function extractGoal(raw){
 const text=raw.trim().slice(0,600),lang=goalLanguage(text);
 if(!text)return {error:'empty'};
 // Keep terms shared across the two supported languages and reject other scripts.
 if(/[ыэъё]/iu.test(text)||/[^\p{Script=Latin}\p{Script=Cyrillic}\P{L}]/u.test(text.replace(/ʼ/g,''))||
    /(?:^|\s)(?:стать|которы[ей]|курсы|дальше|хочется|выбрать|программирования|учиться|работать|будущем|помоги|пожалуйста)(?=$|[^\p{L}])/iu.test(text))return {error:'language'};
 const yes=[],no=[],corrections=new Set();
 for(const part of text.replace(/\bIT\b/g,'tech').toLowerCase().replace(/don[’']t/g,'dont').replace(/\bnot (?:too )?(?:hard|difficult)\b/g,'easy').replace(/не дуже складн\p{L}*/gu,'легкий').replace(/[’'ʼ]/g,' ').split(/[,;.!?\n]|\s+(?:but|instead|however|але|проте|однак|а)\s+/u)){
  const bits=(' '+part.trim()).split(/\s+(?:without|except|excluding|exclude|skip|avoid|no|not|dont want|do not want|без|крім|окрім|уникати|не хочу|не цікавить|не люблю|не)\s+/u);
  yes.push(bits[0]);no.push(...bits.slice(1));
 }
 const rawIntent=correctedGoal(yes.join(' '),corrections);
 const intent=normalizeRole(rawIntent),negative=normalizeRole(correctedGoal(no.join(' '),corrections));
 const mlEngineer=intent!==rawIntent&&intent.includes('machine learning');
 const preferences=goalPreferences.filter(([,re])=>re.test(intent));
 const positive=canonical(preferences.reduce((s,[,re])=>s.replace(re,' '),intent));
 const avoidMath=/\bmath(?:ematics)?\b|математик/.test(negative);
 const avoid=new Set(goalSubjects(negative));
 const blockedPaths=matchingPaths(negative);
 for(const p of blockedPaths)for(const k of p.skills.slice(0,2))avoid.add(k);
 const paths=matchingPaths(positive).filter(p=>!blockedPaths.includes(p));
 if(paths.some(p=>p.id==='quant')&&!/pure math|чист\p{L}* математ/u.test(positive)){
  const idx=paths.findIndex(p=>p.id==='math');if(idx>=0)paths.splice(idx,1);
 }
 const weights=new Map(),direct=new Set(goalSubjects(positive)),words=goalWords(positive);
 const add=(k,w)=>{if(!avoid.has(k))weights.set(k,Math.max(weights.get(k)||0,w))};
 for(const path of paths){
  const broad=path.id==='researcher'&&(paths.length>1||[...direct].some(k=>k!=='research'));
  path.skills.forEach((k,i)=>add(k,(broad ? .42 : 1)*[1,.97,.93,.81,.75,.69,.62,.56,.49,.44,.39][i]));
 }
 if(mlEngineer&&paths.some(p=>p.id==='ml')){
  for(const [key,w] of [['engineering',.86],['systems',.84],['programming',.8],['algorithms',.75],['analytics',.62]])add(key,w);
 }
 for(const k of direct)add(k,1);
 if(!paths.length&&!weights.size&&!words.length&&!preferences.length&&!avoid.size&&!negative)return {error:'unclear'};
 const focus=[...weights.keys()].sort((a,b)=>weights.get(b)-weights.get(a));
 const basis=[];
 const anchor=(k,w)=>{const v=readVector(goalVectors[k]);if(v)basis.push({v,w})};
 for(const path of paths)anchor('@'+path.id,path.id==='researcher'&&focus.some(k=>!path.skills.includes(k)) ? .65 : 3);
 for(const k of focus.slice(0,10))anchor(k,weights.get(k)*(direct.has(k)?1.6:.65));
 return {text,lang,paths,focus,weights,mlEngineer,avoid,avoidMath,words,preferences,corrections:[...corrections],omit:goalWords(negative),vector:center(basis),cache:new WeakMap()};
}

function goalMatch(c,g=goal,planning=false){
 if(!g||g.error)return null;
 const local=access?.localSyllabi?.[recordCode(c)];
 const saved=!planning&&g.cache.get(c);
 if(saved&&saved.local===local)return saved.match;
 const themes=courseThemes(c),name=goalText(c.title),tokens=new Set((name+' '+goalText(c.id)).split(' '));
 const titleKeys=new Set(goalSubjects(name));
 const topics=new Set([...titleKeys,...themes.detailed]);
 // Only use editorial descriptions in the public starter catalog.
 if(c.track&&c.desc)for(const k of detectAreas(c.desc))topics.add(k);
 if(/statistical mechanics|статистичн\p{L}* механік/u.test(name))topics.delete('stats');
 const prereq={prog:'programming',lin:'matrices',prob:'probability',stats:'stats',calc:'analysis',sql:'engineering',opt:'optimization'};
 const disallowed=(g.avoidMath&&(themes.tags.includes('math')||c.req?.some(k=>['lin','calc','proof','prob','analysis'].includes(k))))||(c.req||[]).some(k=>g.avoid.has(prereq[k]))||[...g.avoid].some(k=>topics.has(k))||g.omit.some(w=>tokens.has(w));
 const words=g.words.filter(w=>tokens.has(w));
 const hits=g.focus.filter(k=>topics.has(k)).map(k=>({k,weight:g.weights.get(k)*(titleKeys.has(k)?1:.76)})).sort((a,b)=>b.weight-a.weight);
 const titlePaths=matchingPaths(name);
 const titleRole=g.paths.find(path=>titlePaths.includes(path)&&(path.id!=='researcher'||g.paths.length===1&&!g.focus.some(k=>!path.skills.includes(k))));
 const q=g.paths.some(p=>p.id==='quant');
 const core=q&&/financial (?:mathematics|derivatives|engineering)|option pricing|derivative securities|quantitative finance|stochastic (?:calculus|processes|analysis)|mathematical finance|фінансов\p{L}* математ|стохастичн|випадков\p{L}* процес|дериватив/u.test(name);
 let lexical=hits.length?(.76*hits[0].weight+.13*(hits[1]?.weight||0)+.07*(hits[2]?.weight||0)):0;
 if(q&&!core&&/accounting|corporate finance|business financ|bookkeeping|time value of money|бухгалтер/u.test(name))lexical*=.38;
 if(titleRole)lexical=Math.max(lexical,titleRole.id==='founder' ? .78 : .93);
 if(core)lexical=1;
 const founding=g.paths.some(path=>path.id==='founder');
 if(founding&&/startup|start up|entrepreneur|venture creation|підприємниц|стартап/.test(name))lexical=1;
 if(g.paths.some(path=>path.id==='engineer')&&/industrial automation|control theory|mechanical engineer|methods in engineering|електротех|теорі.{1,3} керуван/.test(name))lexical=1;
 if(g.paths.some(path=>path.id==='engineer')&&!topics.has('industrial')&&!topics.has('robotics')&&/quantum|квантов|statistical mechanics/.test(name))lexical*=.4;
 const exact=words.length?Math.min(1,words.length/Math.min(3,g.words.length)):0;
 // Unfamiliar fields can still match literal title words or a course code.
 const title=words.includes(goalText(c.id))||exact===1?1:exact;
 const material=!planning&&g.vector&&!local?materialVector(c,themes,new Set()):null;
 const vector=material?.v;
 const similarity=vector?cosine(vector,g.vector):0;
 const meaning=Math.min(1,Math.max(0,(similarity-.15)/.43))*(material?.confidence||0);
 let strength=Math.max(lexical,title*.9);
 if(vector)strength=Math.min(1,Math.max(strength,.64*meaning)+.20*meaning);
 const adjacentTopic=!hits.length&&g.focus.slice(0,4).find(k=>[...topics].some(t=>adjacent(k,t)));
 const related=adjacentTopic&&[...topics].find(t=>adjacent(adjacentTopic,t));
 // A general skill like writing alone is a related suggestion for a law
 // career. Avoid calling it a direct match just because it helps that career.
 const fieldHit=!g.paths.length||titleRole||core||hits.some(({k})=>g.weights.get(k)===1||
  g.paths.some(p=>p.skills.slice(0,['engineer','quant','developer','de','founder','ds','ml'].includes(p.id)?4:2).includes(k)&&g.weights.get(k)>.6));
 const roleFit=mlCourseFit(c,g,name);
 if(roleFit?.strong)strength=Math.max(strength,roleFit.strength);
 if(roleFit?.side)strength=Math.min(.17,strength);
 const relevant=!disallowed&&!roleFit?.side&&(roleFit?.strong||(strength>=.24&&(fieldHit||meaning>=.46||title>=.6)||(!g.focus.length&&words.length>0)));
 const supporting=!disallowed&&!relevant&&!roleFit?.side&&(!!related||meaning>.16||words.length>0||hits.length>0);
 const use=q&&/derivative|опціон|дериватив|option pricing/u.test(name)?'derivatives':hits[0]?.k;
 const match={roleFit,relevant,supporting,related,disallowed,meaning,similarity,words,hits,core,titleRole,use,source:themes.source,points:relevant?Math.round(1000*strength)/10:supporting?Math.round(40*strength)+(related?8:0):0};
 if(!planning)g.cache.set(c,{local,match});return match;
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
 if(!parts.length&&m.related)parts.push(goalLabel(m.related,goal.lang));
 if(!parts.length&&m.words.length)parts.push(...m.words.slice(0,2).map(escapeText));
 if(!parts.length&&m.titleRole)parts.push(uk?'Збіг за назвою':'Course title match');
 if(!parts.length&&m.core)parts.push(uk?'Фінансове моделювання':'Financial modeling');
 const text=parts.join(' · ')||(m.source==='syllabus'?(uk?'Збіг за змістом силабуса':'Similar syllabus content'):(uk?'Схожа тематика курсу':'Similar course content'));
 const use=path?.id==='quant'&&quantUses[m.use]?.[uk?1:0];
 const label=m.supporting?(uk?'Суміжна тема':'Related topic'):main;
 const detail=parts.length?[...new Set(parts)].filter(k=>canonical(k)!==canonical(label)).join(' · '):text;
 const intro='<b>'+label+'</b>'+(detail?' · '+detail:'');
 if(!full)return use&&parts.length?'<b>'+parts[0]+'</b> · '+use:intro;
 const why=use?' '+use:path?(uk?' '+path.reasonUK:' '+path.reasonEN):'';
 const source=m.meaning>.02&&m.source==='syllabus'?(uk?'Враховано зміст силабуса.':'Syllabus similarity contributed to this match.'):
  (uk?'Збіг за назвою або темами курсу.':'Matched course topics or title.');
 return intro+'.'+why+' '+source;
}

const goalUI={
 en:{label:'What are you working toward?',apply:'Find courses',update:'Update matches',clear:'Clear goal',note:'English or Ukrainian · Stays in this tab',
  placeholder:'I want to become an engineer',try:'Try',focus:'Matching',avoid:'Exclude',all:'Show all courses',only:'Show goal matches',title:'Courses for your goal',
  empty:'Describe what you want to study or do after graduation.',unclear:'Add a subject, skill or career so I can match courses.',language:'Please write your goal in English or Ukrainian.',
  none:'No matching courses in this selection. Try another skill or browse all courses.',filtered:'No goal matches with these filters.',entry:'Course title',reset:'Clear filters',more:'Show more courses',
  examples:[['Engineering','I want to become an engineer'],['ML research','I want to do a PhD in machine learning.'],['Start a business','I want to launch a startup and find my first customers.']]},
 uk:{label:'Яка ваша мета в навчанні чи кар’єрі?',apply:'Підібрати курси',update:'Оновити підбір',clear:'Очистити ціль',note:'Українська або англійська · Лише в цій вкладці',
  placeholder:'Хочу стати інженером',try:'Спробуйте',focus:'За темами',avoid:'Без тем',all:'Усі курси',only:'Лише за ціллю',title:'Курси для вашої цілі',
  empty:'Опишіть, чого хочете навчитися або ким плануєте працювати.',unclear:'Уточніть тему, навичку або професію для підбору курсів.',language:'Напишіть свою ціль українською або англійською.',
  none:'Для цієї цілі в списку немає збігів. Уточніть навичку або перегляньте всі курси.',filtered:'За цими фільтрами немає збігів із ціллю.',entry:'Назва курсу',reset:'Очистити фільтри',more:'Показати ще',
  examples:[['Інженерія','Хочу стати інженером'],['Дослідження в ML','Хочу вступити до аспірантури з машинного навчання.'],['Власний бізнес','Хочу створити стартап і знайти перших клієнтів.']]}
};
const hasGoal=()=>['discover','path'].includes(section)&&!!goal;
function sizeGoal(){
 const field=$('#goalInput');
 if(!field?.style)return;
 field.style.height='auto';
 field.style.height=Math.min(130,Math.max(42,field.scrollHeight))+'px';
}
function paintGoal(){
 const box=$('#goalPanel'),ui=goalUI[goalLocale];
 box.hidden=section!=='discover'&&section!=='path';
 if(box.hidden)return;
 box.lang=goalLocale;
 $('#goalEN').setAttribute?.('aria-pressed',String(goalLocale==='en'));
 $('#goalUK').setAttribute?.('aria-pressed',String(goalLocale==='uk'));
 $('#goalTitle').innerHTML=ic('magic',19)+ui.label;
 $('#goalInput').placeholder=ui.placeholder;
 $('#goalApply').innerHTML=(section==='path'?uiText('Update path','Оновити шлях'):goal?ui.update:ui.apply)+ic('search',17);
 $('#goalApply').setAttribute?.('aria-label',$('#goalApply').textContent);
 $('#goalNote').hidden=true;$('#goalNote').textContent=ui.note;
 $('#goalSuggestions').innerHTML=goal?
  '<button class="text" data-a="goalClear">'+ic('cross',15)+ui.clear+'</button>'+(section==='path'?'':'<button class="text" data-a="goalToggle">'+(goalOnly?ui.all:ui.only)+'</button>'):
  '<span>'+ui.try+'</span>'+ui.examples.map(([label],i)=>'<button data-a="goalExample" data-k="'+i+'">'+label+'</button>').join('');
 if(section==='path'){
  $('#goalReport').innerHTML=goal?.corrections?.length?'<small>'+uiText('Interpreted as ','Розпізнано як ')+goal.corrections.map(escapeText).join(', ')+'</small>':'';
  if(goal)$('#goalSuggestions').innerHTML='<button class="text" data-a="goalClear">'+ic('cross',15)+ui.clear+'</button>';
 }
 sizeGoal();
}
// Stay within the eligible courses, including any filters and explicit exclusions.
function selectGoal(list,stats,filtered){
 const allowed=list.filter(c=>!stats.get(c).goal.disallowed);
 if(!goalOnly)return [allowed,'all'];
 const direct=allowed.filter(c=>stats.get(c).goal.relevant);
 if(direct.length)return [direct,'direct'];
 const related=allowed.filter(c=>stats.get(c).goal.supporting);
 if(related.length)return [related,'related'];
 if(!goal.focus.length&&!goal.words.length){
  if(goal.preferences.length){
   const rated=allowed.filter(c=>stats.get(c).preference!==null);
   return rated.length?[rated,'preferences']:[allowed,'unrated'];
  }
  return [allowed,'excluded'];
 }
 if(picks&&!filtered&&allowed.length)return [allowed,'other'];
 return [direct,'direct'];
}
function goalHeading(mode){
 const t=uiText;
 if(mode==='other'||mode==='unrated'||mode==='excluded')return t('Other available courses','Інші курси у списку');
 if(mode==='related')return t('Related courses','Суміжні курси');
 if(mode==='preferences')return t('Courses by preference','Курси за вподобаннями');
 return goalUI[goalLocale].title;
}
function goalReport(list,stats,filtered,mode){
 const el=$('#goalReport');
 if(!hasGoal()){el.innerHTML='';return}
 const ui=goalUI[goalLocale],paths=goal.paths.map(p=>goal.mlEngineer&&p.id==='ml'?uiText('ML engineering','ML-інженерія'):p[goalLocale]);
 const focus=goal.focus.slice(0,2).map(k=>goalLabel(k,goalLocale)).filter(x=>!paths.includes(x));
 const avoid=[...goal.avoid].slice(0,4).map(k=>goalLabel(k,goalLocale));
 const count=list.filter(c=>stats.get(c)?.goal?.relevant).length;
 const caption=goalLocale==='uk'?'Збігів за ціллю — '+count:count+' goal match'+(count===1?'':'es');
 const t=uiText;
 const labels=[...new Set([...paths,...focus,...goal.preferences.map(x=>x[goalLocale==='uk'?3:2])])];
 const info={
  related:t('No direct match in this list. These courses cover related skills.','Прямого збігу в цьому списку немає. Ці курси допоможуть розвинути суміжні навички.'),
  other:t('No close match. Showing your usual suggestions. Try a specific skill or another field.','Близьких збігів немає. Показуємо вашу звичайну добірку. Спробуйте вказати конкретну навичку або інший напрям.'),
  unrated:t('Too few ratings to compare these preferences. Showing the remaining courses.','Замало оцінок для порівняння за цими критеріями. Показуємо курси, що залишилися.'),
  preferences:t('Based on estimated ratings. Courses with too little information are hidden.','За прогнозами оцінок. Курси з недостатньою кількістю даних приховано.'),
  excluded:''
 };
 const notice=list.length&&mode in info?info[mode]:count?'':filtered?ui.filtered:ui.none;
 const corrected=goal.corrections.length?'<span class="goalSpelling">'+t('Interpreted as ','Розпізнано як ')+goal.corrections.map(k=>'“'+escapeText(k)+'”').join(', ')+'</span>':'';
 const browse=isPicks()&&picks.fromRound&&!count&&goalOnly?'<button class="text" data-a="roundView">'+t('Search full catalog','Шукати в усьому каталозі')+'</button>':'';
 el.innerHTML='<div class="goalSummary"><b>'+(goalOnly?ui.focus:caption)+'</b><span>'+(labels.join(' · ')||(avoid.length?'':ui.entry))+'</span>'+corrected+
 (avoid.length?'<span class="goalAvoid">'+ui.avoid+' · '+avoid.join(' · ')+'</span>':'')+'<button class="text" data-a="goalEdit">'+ic('tune',14)+(goalLocale==='uk'?'Змінити ціль':'Edit goal')+'</button></div>'+
 (notice?'<p class="goalAlert">'+notice+' '+browse+'</p>':'');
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
 if(goal?.text!==next.text&&access?.pathPrefs)planPrefs({pins:{}});
 goal=next;goalOnly=true;storeGoal();
 $('#goalInput').value=goal.text;
 // Start fresh with the student's default degree level and enrollment exclusions.
 $('#q').value='';f=emptyFilters();
 order='smart';size=12;
 render();
 if(section==='path'){$('#special').scrollIntoView?.({block:'start'});return}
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
 if(a==='goalClear'){if(access?.pathPrefs)planPrefs({pins:{}});forgetGoal();order='smart';size=12;render();$('#goalInput').focus?.({preventScroll:true})}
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
