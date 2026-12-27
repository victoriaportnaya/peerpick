// Review permissions are handed to the original tab at sign-in. Never put proofs in markup or exports.
const dimensions=metrics.filter(([key])=>key!=='overall');
function reviewList(){
 if(!inHub()||!Array.isArray(access.reviewable))return [];
 const labels=new Map(arr(access.data.history).map(x=>[[String(x.discipline_code).toUpperCase(),x.year,x.term].join('/'),x.title]));
 return access.reviewable.filter(x=>codeOK(x.course)&&typeof x.proof==='string'&&x.proof.length>0&&labels.has([x.course,x.year,x.term].join('/'))).map(x=>({
  code:x.course,year:x.year,term:x.term,title:labels.get([x.course,x.year,x.term].join('/'))||x.course,mine:x.mine
 })).sort(byRecent);
}
const myReviewEntries=()=>Object.fromEntries(reviewList().filter(c=>c.mine).map(c=>[c.code,c.mine]));
const actionable=c=>reviewList().find(x=>x.code===String(c.id).toUpperCase());
function rateLink(c){
 const r=scoreOf(c),entry=actionable(c);
 if(entry)return '<button class="rateLink" data-a="rate" data-k="'+entry.code+'">'+ic('star',16,!!entry.mine)+(entry.mine?'Edit rating':'Rate course')+'</button>';
 return '<span class="ratingReadOnly">'+ic('star',15,!!r)+(r?r.overall.toFixed(1)+' / 5':uiText('Not yet rated','Ще без оцінок'))+'</span>';
}
function ratingSummary(r){
 return '<div class="scaleBars">'+dimensions.map(([key,label])=>'<div><span>'+label+'</span><i><b style="width:'+20*r[key]+'%"></b></i><strong>'+r[key].toFixed(1)+'</strong></div>').join('')+'</div>';
}
function summaryBox(c){
 const r=scoreOf(c);
 return '<div class="summaryBox"><div class="row"><strong>Course ratings</strong>'+rateLink(c)+'</div>'+(r?ratingSummary(r)+'<small>The summary score averages interest and usefulness. Higher difficulty and workload mean harder and heavier.</small>':'<p class="hint">'+(reviewStatus==='offline'?'Ratings unavailable. Try again later.':'Only averages from at least three verified students are shown.')+'</p>')+'</div>';
}
function reviewEmpty(){
 if(!inHub())return '<p>Sign in to rate courses from your KSE record.</p><button class="primary" data-a="connectKse">Login with KSE Hub</button>';
 if(!Array.isArray(access.reviewable)||!access.data.history||!access.data.scopes?.includes('schedule'))return '<p>Sign in with My courses and Timetable to check enrollment and term dates. Your weekly class schedule is optional.</p><button class="secondary" data-a="reconnect">Check Hub access</button>';
 if(!access.data.terms?.length)return '<p>KSE did not return a calendar for this program. Ratings stay locked until the term dates can be verified.</p><button class="secondary" data-a="reconnect">Retry import</button>';
 return '<p>No confirmed enrollments match a finished term in your KSE calendar. Ratings open the day after a term ends. Sign in again to refresh your record.</p>';
}
function ratingBoard(){
 const list=reviewList(),pending=list.filter(x=>!x.mine),done=list.filter(x=>x.mine);
 const row=x=>'<div class="line verifiedRow"><span><strong>'+escapeText(x.title)+'</strong><small>'+x.code+' · '+uiText('Term ','Триместр ')+x.term+'</small></span><button class="secondary" data-a="rate" data-k="'+x.code+'">'+(x.mine?uiText('Edit','Змінити'):uiText('Rate','Оцінити'))+'</button></div>';
 const rated=[...averages.values()].sort((a,b)=>b.overall-a.overall);
 const previous=courses.filter(c=>readEditingKey(rateId(c))||state.myRatings?.[rateId(c)]);
 return '<section class="panel ratingsPanel"><div class="row"><h2>'+uiText('Rate your courses','Оцініть курси')+'</h2><button class="text" data-a="reloadRatings">'+uiText('Refresh','Оновити')+'</button></div><p>'+uiText('Anonymous summaries after 3 reviews.','Анонімне зведення від трьох оцінок.')+'</p>'+
 (list.length?(pending.length?'<button class="primary" data-a="rateNext">'+ic('star',17)+uiText('Rate next course','Оцінити курс')+'</button><h4>'+uiText('Not yet rated','Без оцінки')+' · '+pending.length+'</h4>'+byAcademicYear(pending,row):'<p class="outcome">You’ve rated every eligible course.</p>')+(done.length?'<h4>'+uiText('Your ratings','Ваші оцінки')+' · '+done.length+'</h4>'+byAcademicYear(done,row):''):reviewEmpty())+
 (previous.length?'<details><summary>Retired ratings</summary><p>Earlier unverified scores are excluded. You can still remove them.</p>'+previous.map(c=>'<button class="text" data-a="deleteLegacy" data-k="'+c.id+'">Remove '+c.title+'</button>').join(' ')+'</details>':'')+
 '</section><section class="panel ratingsPanel"><h2>Student averages</h2>'+
 (reviewStatus==='offline'?'<p>Ratings are unavailable.</p>':reviewStatus==='loading'?'<p>Loading ratings…</p>':!rated.length?'<p>There are no published averages yet.</p>':rated.map(x=>'<details><summary>'+escapeText(byId[x.course]?.title?x.course+' · ':'')+(byId[x.course]?.title||escapeText(x.course))+' · '+x.overall.toFixed(1)+' / 5</summary>'+ratingSummary(x)+'</details>').join(''))+'</section>';
}
let skippedReviews=new Set();
function offerReviews(fresh=false){
 if(fresh)skippedReviews.clear();
 const next=reviewList().find(x=>!x.mine&&!skippedReviews.has(x.code));
 if(next)return reviewDialog(next.code,true);
 if(!fresh){modal.close();msg('Thank you. You can return to Peer reviews at any time.')}
}
function reviewDialog(code,sequence=false){
 const list=reviewList(),c=list.find(x=>x.code===code);
 if(!c)return show('Course ratings',list.length?'<p>Only verified past courses can be rated.</p>':reviewEmpty(),'<button class="secondary" data-a="peers">Peer reviews</button>');
 const restricted=needsReviews(), t=uiText, done=restricted?gateCount():list.filter(x=>x.mine).length;
 const words={interest:['Цікавість','Нецікаво','Дуже цікаво'],difficulty:['Складність','Легко','Дуже складно'],workload:['Навантаження','Низьке','Високе'],usefulness:['Користь','Низька','Висока']};
 const labels=goalLocale==='uk'?dimensions.map(([k])=>[k,...words[k]]):dimensions;
 const options=byAcademicYear(list,x=>'<option value="'+x.code+'" '+(x.code===code?'selected':'')+'>'+escapeText(x.title)+' · '+x.code+(x.mine?t(' · Rated',' · Оцінено'):'')+'</option>',true);
 const picker='<label class="reviewPicker"><span>'+t('Course','Курс')+'</span><span class="select"><select id="rateWhich" aria-label="'+t('Course to rate','Курс для оцінювання')+'">'+options+'</select>'+ic('down',16)+'</span></label>';
 const scales=labels.map(([k,n,l,r])=>'<fieldset class="scale"><legend>'+n+'</legend><div>'+[1,2,3,4,5].map(v=>'<label><input type="radio" name="'+k+'" value="'+v+'" '+(c.mine?.[k]===v?'checked':'')+'><span>'+v+'</span></label>').join('')+'</div><div class="scaleHint"><small>'+l+'</small><small>'+r+'</small></div></fieldset>').join('');
 const next=list.some(x=>!x.mine&&!skippedReviews.has(x.code)&&x.code!==code);
 const controls=(c.mine?'<button class="text danger" data-a="removeRating" data-k="'+code+'">'+t('Remove rating','Видалити оцінку')+'</button>':'<button class="text" data-a="close">'+(restricted?t('Back','Назад'):t('Maybe later','Пізніше'))+'</button>')+
 (sequence&&!c.mine&&next?'<button class="secondary" data-a="skipReview" data-k="'+code+'">'+t('Skip','Пропустити')+'</button>':'')+
 '<button class="primary" data-a="publishRating" data-k="'+code+'">'+(c.mine?t('Update rating','Оновити оцінку'):restricted&&done===reviewTarget()-1?t('Save &amp; unlock','Зберегти й відкрити'):sequence&&next?t('Submit &amp; next','Зберегти й далі'):t('Submit rating','Зберегти оцінку'))+'</button>';
 show(c.mine?t('Edit your rating','Змініть оцінку'):t('Rate a past course','Оцініть курс'),
 '<div id="verifiedReview" data-series="'+(sequence?'yes':'no')+'"><div class="reviewMeta"><span>'+ic('check',16)+t('Enrollment verified · Term ended','Зарахування підтверджено · Триместр завершено')+'</span><span>'+done+' / '+(restricted?reviewTarget():list.length)+'</span></div>'+
 picker+'<p class="reviewPeriod">'+c.year+' / '+(c.year+1)+t(' · Term ',' · Триместр ')+c.term+'</p>'+
 '<div id="scoreForm">'+scales+'</div><div class="reviewPrivacy">'+ic('lock',17)+'<span>'+t('Only summaries from 3+ students are shared. Your name stays private.','Інші бачать лише зведені дані від трьох і більше студентів. Ваше ім’я приховане.')+'</span></div>'+
 '<div id="tasteContribution">'+contributionChoice()+'</div><details class="reviewNote"><summary>'+t('Private note · this tab only','Приватна нотатка · лише в цій вкладці')+'</summary><textarea rows="2" maxlength="1600" id="reflection" aria-label="Private note">'+escapeText(state.reflections?.[code]||'')+'</textarea><button class="text" data-a="keepNote" data-k="'+code+'">'+t('Save note only','Зберегти лише нотатку')+'</button></details><p class="warn" role="status" id="rateMessage"></p></div>',controls);
}
function rememberNote(code){
 const value=$('#reflection')?.value.trim();
 if(value)(state.reflections??={})[code]=value;else delete state.reflections?.[code];
 save();
}
function ratingMessage(value){const t=$('#rateMessage');if(t){t.textContent=value;t.scrollIntoView?.({block:'nearest'})}}
async function sendRating(code,action,button){
 const owner=access,entry=inHub()&&access.reviewable?.find(x=>x.course===code);
 if(!entry)return ratingMessage('Sign in again to verify this course.');
 if(button.disabled)return;
 const scores={};
 if(action==='save'){
  for(const [k,title] of dimensions){
   const v=modal.querySelector('input[name="'+k+'"]:checked');
   if(!v){ratingMessage(uiText('Choose a score for '+title.toLowerCase()+'.','Оцініть усі чотири критерії.'));modal.querySelector('input[name="'+k+'"]').focus();return}
   scores[k]=Number(v.value);
  }
 }
 const wasLocked=needsReviews();
 const original=$('#rateMessage'),series=$('#verifiedReview')?.dataset.series==='yes'&&!entry.mine;
 button.disabled=true;
 try{
  const optTopics=action==='save'&&$('#helpPeers')?.checked?(owner.useTopics?chosenTopics():[]):undefined;
  const out=await requestAPI('/v1/review',{action,course:code,proof:entry.proof,scores:action==='save'?scores:undefined,optTopics},true);
  if(owner!==access||!inHub())return;
  entry.mine=out.mine;
  if(!out.mine||out.mine.interest<4)delete access.localSyllabi?.[code];
  if(typeof out.sharing==='boolean')sharing=out.sharing;
  similar.clear();
  try{sessionStorage.setItem(authRecord,JSON.stringify(access))}catch{}
  if(modal.open&&original===$('#rateMessage')&&action==='save')rememberNote(code);
  // Removing a rating must never leave a previously open page visible while rechecking.
  if(action==='remove'&&gateCount()<=reviewTarget()){
   reviewGate.status='checking';render();
  }
  await checkReviews(wasLocked);
  if(owner!==access||!inHub())return;
  const same=modal.open&&original===$('#rateMessage');
  if(wasLocked&&!needsReviews()){
   if(same)modal.close();
   if(!modal.open){go('discover');showGuide(true)}
  }else if(same){
   if(action==='save'&&series&&reviewGate.status!=='offline')offerReviews();
   else{modal.close();msg(action==='save'?uiText('Rating saved.','Оцінку збережено.'):uiText('Rating removed.','Оцінку видалено.'))}
  }
 }catch{if(original===$('#rateMessage'))ratingMessage(uiText('Could not confirm your rating. Retry or sign in again to verify eligibility.','Не вдалося підтвердити оцінку. Повторіть спробу або увійдіть ще раз.'))}
 finally{button.disabled=false}
}
async function deleteLegacy(id){
 const code=rateId(byId[id]),key=readEditingKey(code);
 if(!key&&!inHub())return showConnection();
 try{
  await requestAPI('/v1/review',{action:key?'remove':'retire',course:code,key:key||undefined},!key);
  if(key)try{localStorage.removeItem(ownerKey(code))}catch{}
  delete state.myRatings?.[code];save();render();msg('Retired rating removed.');
 }catch{msg('Could not remove this rating. Please retry.')}
}
