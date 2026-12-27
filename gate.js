// The server resolves course-specific reviewer IDs. Never use a browser tally for access.
const reviewCap=5;
const reviewTarget=()=>inHub()&&reviewGate.owner===access?reviewGate.required??reviewCap:reviewCap;
let reviewGate={status:'checking',owner:null,own:[]};
function needsReviews(){
 return !inHub()||reviewGate.owner!==access||reviewGate.status!=='open';
}
function clearReviewGate(){
 lastLoad++;
 reviewGate={status:'checking',owner:null,own:[]};
 averages.clear();
}
const gateCount=()=>inHub()&&reviewGate.owner===access?reviewGate.own.length:0;
function verifiedScores(rows){
 if(!Array.isArray(rows))throw Error('Missing reviews');
 const map=new Map();
 for(const {course,...scores} of rows){
  if(!codeOK(course)||!dimensions.every(([k])=>Number.isInteger(scores[k])&&scores[k]>=1&&scores[k]<=5))throw Error('Invalid review');
  map.set(course.toUpperCase(),scores);
 }
 return map;
}
function attachIndex(data,index){
 const groups=[[arr(data.history),index.history],[arr(data.electives?.courses),index.electives]];
 if(!groups.every(([items,extras])=>Array.isArray(extras)&&items.length===extras.length))throw Error('Import changed');
 for(const [items,extras] of groups)items.forEach((item,i)=>{
  for(const k of ['study','semantic'])if(extras[i][k])item[k]=extras[i][k];
 });
}
async function loadRatings(){
 const owner=inHub()?access:null,seq=++lastLoad,wasOpen=!needsReviews();
 const stale=()=>seq!==lastLoad||owner!==(inHub()?access:null);
 try{
  const data=await requestAPI('/v1/ratings',null,!!owner);
  if(stale())return;
  if(data.verifiedOnly!==true||data.minimum<3||!Array.isArray(data.ratings))throw Error('Verified ratings unavailable.');
  hubConnected=data.enabled===true;contact=data.contact||'';
  if(owner){
   const scores=verifiedScores(data.own);
   const required=data.requiredReviews;
   const unlocked=scores.size>=required;
   if(!Number.isInteger(required)||required<0||required>reviewCap||data.unlocked!==unlocked)throw Error('Access check failed');
   if(required<reviewCap){
    const eligible=new Set(reviewList().map(x=>x.code));
    if(data.eligibilityVerified!==true||!Array.isArray(owner.reviewable)||eligible.size!==required||
       [...scores.keys()].some(code=>!eligible.has(code)))throw Error('Course verification failed');
   }
   if(unlocked&&owner.pendingIndex){
    const index=await requestAPI('/v1/index',{pendingIndex:owner.pendingIndex},true);
    if(stale())return;
    attachIndex(owner.data,index);delete owner.pendingIndex;
   }
   if(stale())return;
   for(const entry of arr(owner.reviewable))entry.mine=scores.get(entry.course)||null;
   sharing=data.sharing===true;
   reviewGate={owner,required,verified:data.eligibilityVerified,status:unlocked?'open':'locked',own:[...scores.keys()]};
   try{sessionStorage.setItem(authRecord,JSON.stringify(owner))}catch{}
  }
  averages=new Map((needsReviews()?[]:data.ratings).filter(o=>o&&codeOK(o.course)&&metrics.every(([k])=>Number.isFinite(o[k])&&o[k]>=1&&o[k]<=5)).map(o=>[o.course,o]));
  reviewStatus='ready';
 }catch{
  if(stale())return;
  reviewStatus='offline';averages.clear();
  if(owner)reviewGate={...(reviewGate.owner===owner?reviewGate:{owner,own:[]}),status:'offline'};
 }
 if(stale())return;
 if(needsReviews()){
  if(wasOpen&&modal.open)modal.close();
  if(picks)endPicks();
  similar.clear();
 }else if(owner){
  if(!picks)startPicks();
  else learnFavorites();
 }
 render();
 if(modal.open&&$('#connectionStatus'))showConnection(!!owner);
}
async function checkReviews(restore=false){
 const owner=access;
 await loadRatings();
 if(owner===access&&owner&&!needsReviews())await loadSimilar('match',owner.useTopics===true,restore);
}
function gateLanguage(){
 return '<div class="goalLanguage" role="group" aria-label="Language"><button data-a="accessLang" data-k="en" aria-label="English" aria-pressed="'+(goalLocale==='en')+'">EN</button><button data-a="accessLang" data-k="uk" aria-label="Українська" aria-pressed="'+(goalLocale==='uk')+'">УКР</button></div>';
}
function gateExplanation(){
 const t=uiText;
 return '<ol class="gateSteps">'+
 guideStep('person',t('Sign in with KSE Hub','Увійдіть через KSE Hub'),t('Share My courses and Timetable to confirm enrollment and term dates. Your grades are excluded.','Надайте доступ до курсів і календаря триместрів, щоб підтвердити зарахування. Оцінки за навчання не потрібні.'))+
 guideStep('star',t('Rate up to five past courses','Оцініть до п’яти курсів'),t('Rate five eligible courses, or all of them if you have fewer. Earlier ratings count. If you have none, go straight to your matches.','Оцініть п’ять курсів із завершених триместрів. Якщо їх менше, оцініть усі. Попередні оцінки враховуються. Якщо курсів ще немає, добірка відкриється одразу.'))+
 guideStep('magic',t('Explore your matches','Перегляньте добірку'),t('Describe your goal, save courses and compare up to three at a time.','Вкажіть мету, зберігайте курси й порівнюйте до трьох за раз.'))+'</ol>';
}
function gateHelp(){
 const t=uiText;
 show(t('How to use PeerPick','Як користуватися PeerPick'),'<div class="quickGuide">'+gateExplanation()+'</div>',
 '<button class="secondary" data-a="close">'+t('Close','Закрити')+'</button>'+
 (!inHub()?'<button class="primary" data-a="connectKse">'+t('Sign in with KSE Hub','Увійти через KSE Hub')+'</button>':
 reviewList().some(x=>!x.mine)?'<button class="primary" data-a="rateNext">'+t('Rate courses','Оцінити курси')+'</button>':''));
}
function progressBar(){
 const n=gateCount(),required=reviewTarget();
 return '<div class="gateProgress" role="status"><div><strong>'+uiText('Courses rated','Оцінено курсів')+'</strong><b>'+n+' / '+required+'</b></div>'+
 '<div class="gateMeter" aria-hidden="true">'+Array.from({length:required},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')+'</div></div>';
}
function reviewGateScreen(){
 const t=uiText,n=gateCount();
 const list=reviewList(),pending=list.filter(x=>!x.mine),rated=list.filter(x=>x.mine);
 const required=reviewTarget(),error=reviewGate.status==='offline',loading=reviewGate.status==='checking'||reviewGate.owner!==access;
 const incomplete=reviewGate.verified===false||pending.length<required-n;
 const title=loading||error||incomplete?t('Check your KSE courses','Перевірте свої курси KSE'):
  t('Rate '+required+(required===1?' course':' courses')+' to unlock PeerPick',
    'Оцініть '+required+(required===1?' курс':required<5?' курси':' курсів')+', щоб відкрити PeerPick');
 const row=x=>'<button class="gateRow" data-a="rate" data-k="'+x.code+'"><span><strong>'+escapeText(x.title)+'</strong><small>'+x.code+' · '+x.year+' / '+(Number(x.year)+1)+' · '+t('Term ','Триместр ')+x.term+'</small></span><b>'+ic(x.mine?'check':'star',16)+(x.mine?t('Edit','Змінити'):t('Rate','Оцінити'))+'</b></button>';
 const head='<div class="gateWelcome"><div><span class="gateLabel">'+ic('lock',15)+'PeerPick · KSE Hub</span><h1>'+title+'</h1></div>'+gateLanguage()+'</div>';
 const tools='<div class="gateTools"><button class="text" data-a="exports">'+t('Export my data','Експортувати дані')+'</button><button class="text" data-a="reconnect">'+t('Change Hub access','Доступ до Hub')+'</button>'+
 (sharing?'<button class="text" data-a="accessPrivate">'+t('Stop sharing preferences','Вимкнути поширення інтересів')+'</button>':'')+
 '<button data-a="wipe" class="text">'+t('Clear this tab','Очистити вкладку')+'</button><button class="text" data-a="signOut">'+t('Sign out','Вийти')+'</button></div>';
 const refresh='<button class="text" data-a="accessRetry">'+ic('check',15)+t('Check again','Перевірити ще раз')+'</button>';
 const warning=access.warning?'<p class="gateAlert">Check Connected apps in KSE Hub to revoke remaining access.</p>':'';
 if(loading)return '<div class="gateIntro">'+head+'<p role="status">'+t('Checking your previous ratings…','Перевіряємо попередні оцінки…')+'</p></div>'+tools;
 const info=required<reviewCap?
  t('Rate each course below to see your recommendations. Earlier ratings count.','Оцініть усі курси зі списку, щоб побачити рекомендації. Попередні оцінки вже враховано.'):
  t('Choose any five courses from finished terms. Earlier ratings count.','Оберіть будь-які п’ять курсів із завершених триместрів. Попередні оцінки вже враховано.');
 const note=error?t('We couldn’t confirm your ratings. Check again or sign in to refresh your session.','Не вдалося підтвердити оцінки. Повторіть перевірку або увійдіть ще раз.'):
 !access.data.scopes?.includes('schedule')||!access.data.scopes?.includes('courses')?t('Allow My courses and Timetable in KSE Hub to check your courses and term dates.','Дозвольте My courses та Timetable в KSE Hub, щоб перевірити курси й дати триместрів.'):
 incomplete?t('Sign in again to refresh your course list and check how many ratings you need.','Увійдіть ще раз, щоб оновити список курсів і дізнатися, скільки оцінок потрібно.'):
 '';
 const primary=pending.length&&!error?'<button class="primary" data-a="rateNext">'+ic('star',17)+t(n?'Continue rating':'Rate a course',n?'Продовжити оцінювання':'Оцінити курс')+'</button>':'<button class="primary" data-a="reconnect">'+t('Reconnect KSE Hub','Підключити KSE Hub повторно')+'</button>';
 return '<section class="gateIntro">'+head+(note?'':'<p>'+info+'</p>'+progressBar())+warning+(note?'<p class="gateAlert">'+note+'</p>':'')+
 '<div class="gateActions">'+primary+refresh+'</div><p class="gatePrivacy">'+ic('lock',15)+t('Other students only see averages from 3 or more reviewers. Your name and individual scores stay private.','Інші студенти бачать лише середні оцінки від трьох і більше авторів. Ім’я та окремі бали приховані.')+'</p></section>'+tools+
 (rated.length?'<details class="gateList"><summary>'+t('Your ratings','Ваші оцінки')+' · '+rated.length+'</summary>'+rated.map(row).join('')+'</details>':'')+
 (pending.length?'<section class="gateList"><h2>'+t('Choose a course','Оберіть курс')+' <small>· '+pending.length+'</small></h2>'+pending.map(row).join('')+'</section>':'');
}

function renderGate(){
 const t=uiText,signed=inHub();
 for(const id of ['nav','profileButton','finder','matchPanel','hubStatus','tune','importLink'])$('#'+id).hidden=true;
 for(const id of ['matchPanel','special','pageTitle','nav','tray','cards','chips','selects','listHead','more','goalReport'])$('#'+id).innerHTML='';
 $('#hero').hidden=signed;
 $('#heroTitle').textContent=t('Find your electives','Знайдіть вибіркові курси');
 $('#planLabel').textContent=t('Student community','Студентська спільнота');
 $('#intro').textContent=t('Sign in with KSE Hub, rate up to five past courses anonymously and get recommendations for your goals.','Увійдіть через KSE Hub, анонімно оцініть до п’яти минулих курсів і отримайте рекомендації за вашими цілями.');
 if(needsHTTPS()){
  $('#intro').textContent=t('KSE sign-in requires a secure connection. Open the HTTPS version of PeerPick. If your browser shows a certificate warning, close the page and try again later.','Для входу через KSE потрібне захищене з’єднання. Відкрийте PeerPick через HTTPS. Якщо браузер попереджає про сертифікат, закрийте сторінку й спробуйте пізніше.');
  $('#connectButton').textContent=t('Open https://peerpick.study','Відкрити https://peerpick.study');
 }
 $('#reviewGate').hidden=false;
 $('#reviewGate').lang=goalLocale;
 $('#reviewGate').innerHTML=signed?reviewGateScreen():'<section class="quickGuide guestGuide"><div class="gateWelcome"><h2>'+t('How to get started','Як почати')+'</h2>'+gateLanguage()+'</div>'+gateExplanation()+'</section>';
}
const accountActions=new Set(['connectKse','startKse','retryKse','reconnect','privacy','wipe','erase','close','exports','asCSV','asJSON','signOut','rate','rateNext','skipReview','keepNote','publishRating','removeRating','confirmRemove','deleteLegacy','accessLang','accessRetry','accessPrivate','guide']);
async function gateAction(a,k,btn){
 if(a==='guide')return gateHelp();
 if(a==='accessLang')return changeLanguage(k);
 if(a==='accessRetry'){
  btn.disabled=true;
  try{await checkReviews()}finally{btn.disabled=false}
  return;
 }
 if(a==='accessPrivate'){
  btn.disabled=true;
  const ok=await loadSimilar('disable',false);
  btn.disabled=false;render();
  return msg(ok?uiText('Sharing disabled','Поширення вимкнено'):uiText('Please retry','Повторіть спробу'));
 }
 if(!accountActions.has(a)){
  if(modal.open)modal.close();
  render();
  $('#reviewGate').scrollIntoView?.({block:'start'});
 }
}
