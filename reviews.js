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
function reviewEmpty(){
 if(!inHub())return '<p>Sign in to rate courses from your KSE record.</p><button class="primary" data-a="connectKse">Login with KSE Hub</button>';
 if(!Array.isArray(access.reviewable)||!access.data.history||!access.data.scopes?.includes('schedule'))return '<p>Sign in with My courses and Timetable to check enrollment and term dates. Your weekly class schedule is optional.</p><button class="secondary" data-a="reconnect">Check Hub access</button>';
 if(!access.data.terms?.length)return '<p>KSE did not return a calendar for this program. Ratings stay locked until the term dates can be verified.</p><button class="secondary" data-a="reconnect">Retry import</button>';
 return '<p>'+uiText('No eligible courses yet. Explore courses or set a goal to start your path.','Ще немає курсів із завершених триместрів. Перегляньте каталог або вкажіть мету для першого плану.')+'</p><button class="secondary" data-a="discover">'+uiText('Explore courses','До каталогу')+'</button>';
}
let reviewTab='';
function ratingGroups(){
 const all=reviewList();
 return {all,todo:all.filter(x=>!x.mine),done:all.filter(x=>x.mine),public:[...averages.values()].sort((a,b)=>b.overall-a.overall)};
}
function switchReviewTab(k){
 if(!['todo','done','public'].includes(k))return;
 reviewTab=k;
 for(const btn of document.querySelectorAll('[data-a="reviewFilter"]'))btn.setAttribute('aria-pressed',String(k===btn.dataset.k));
 $('#reviewSearch').value='';
 $('#reviewRows').innerHTML=reviewRows(ratingGroups(),'');
}
function reviewRows(groups,q){
 const t=uiText,query=q.trim().toLocaleLowerCase(),pub=reviewTab==='public';
 const title=x=>byId[x.course]?.title||escapeText(groups.all.find(r=>r.code===x.course)?.title||x.course);
 const list=groups[reviewTab].filter(x=>(pub?x.course+' '+title(x):x.title+' '+x.code).toLocaleLowerCase().includes(query));
 if(!list.length){
  if(query)return '<p>'+t('No matching courses','Курсів не знайдено')+'</p>';
  if(pub)return '<p>'+missingRatings()+'</p>';
  if(!groups.all.length)return reviewEmpty();
  return '<p>'+(reviewTab==='todo'?t('All your courses are rated.','Ви оцінили всі курси.'):t('No ratings yet.','Ви ще не оцінювали курси.'))+'</p>';
 }
 if(pub)return list.map(x=>'<div class="reviewLine"><div>'+(byId[x.course]?'<button class="text" data-a="detail" data-k="'+x.course+'">'+title(x)+'</button>':groups.all.some(r=>r.code===x.course)?'<button class="text" data-a="pastDetail" data-k="'+x.course+'">'+title(x)+'</button>':'<strong>'+title(x)+'</strong>')+experience(x)+descriptors(x)+'</div>'+scoreStrip(x)+'</div>').join('');
 return list.map(x=>'<div class="reviewLine"><div><button class="reviewTitle" data-a="pastDetail" data-k="'+x.code+'">'+escapeText(x.title)+'</button><small>'+x.code+' · '+ySpan(x.year)+' · '+t('T','Т')+x.term+'</small>'+experience(x.mine,true)+descriptors(x.mine)+'</div>'+
 (x.mine?scoreStrip(x.mine,true):'')+'<button class="secondary" data-a="rate" data-k="'+x.code+'">'+(x.mine?t('Edit','Змінити'):t('Rate','Оцінити'))+'</button></div>').join('');
}
function ratingBoard(){
 const t=uiText,g=ratingGroups();
 if(!reviewTab)reviewTab=g.todo.length?'todo':g.done.length?'done':'todo';
 const previous=courses.filter(c=>readEditingKey(rateId(c))||state.myRatings?.[rateId(c)]);
 const retired=previous.length?'<details><summary>'+t('Retired ratings','Старі оцінки')+'</summary>'+previous.map(c=>'<button class="text" data-a="deleteLegacy" data-k="'+c.id+'">'+t('Remove ','Видалити ')+c.title+'</button>').join(' ')+'</details>':'';
 const tabs=[['todo',t('To rate','Оцінити')],['done',t('My ratings','Мої оцінки')],['public',t('Student ratings','Оцінки студентів')]];
 const hint=t('Search by title or code','Пошук за назвою чи кодом');
 return '<section class="panel studentReviews"><div class="reviewTools"><div>'+tabs.map(([k,s])=>'<button data-a="reviewFilter" aria-pressed="'+(reviewTab===k)+'" data-k="'+k+'">'+s+' <b>'+g[k].length+'</b></button>').join('')+'</div><input type="search" id="reviewSearch" aria-label="'+hint+'" placeholder="'+hint+'"></div>'+
 '<div class="reviewAside"><span>'+t('Anonymous results · 3+ responses per question or tag','Анонімно · від 3 відповідей на кожне питання або тег')+'</span>'+settingsLink()+'<button class="text" data-a="reloadRatings">'+t('Refresh','Оновити')+'</button></div>'+
 '<div id="reviewRows">'+reviewRows(g,'')+'</div>'+retired+'</section>';
}
document.addEventListener('input',event=>{
 if(event.target.id==='reviewSearch'&&section==='peers'&&!needsReviews())$('#reviewRows').innerHTML=reviewRows(ratingGroups(),event.target.value);
});
let skippedReviews=new Set();
function offerReviews(fresh=false){
 if(fresh)skippedReviews.clear();
 const next=reviewList().find(x=>!x.mine&&!skippedReviews.has(x.code));
 if(next)return reviewDialog(next.code,true);
 if(!fresh){modal.close();msg(uiText('Ratings saved.','Оцінки збережено.'))}
}
function optionalReview(mine){
 const t=uiText;
 const hours=validHours(mine?.weeklyHours)?hourText(mine.weeklyHours):'';
 const again=typeof mine?.takeAgain==='boolean'?String(mine.takeAgain):'';
 const choices=[['true',t('Yes','Так')],['false',t('No','Ні')],['',t('Skip','Пропустити')]];
 return '<div class="reviewExtras">'+
  '<div class="hoursField"><label for="weeklyHours">'+t('Hours per week','Годин на тиждень')+'</label>'+
  '<input id="weeklyHours" type="text" inputmode="decimal" autocomplete="off" placeholder="'+t('e.g. 5.5','напр. 5,5')+'" value="'+hours+'" aria-describedby="hoursHint hoursError">'+
  '<small id="hoursHint">'+t('Classes + independent study','Заняття й самостійна робота')+'</small>'+
  '<small id="hoursError" role="alert"></small></div>'+
  '<fieldset class="repeatField"><legend>'+t('Would you take this course again?','Обрали б цей курс ще раз?')+'</legend>'+
  '<div>'+choices.map(([value,label])=>'<label><input type="radio" name="takeAgain" value="'+value+'"'+(again===value?' checked':'')+'><span>'+label+'</span></label>').join('')+'</div>'+
  '<small>'+t('Both questions are optional','Обидва питання за бажанням')+'</small></fieldset></div>';
}
function parseHours(text){
 const value=text.trim().replace(',','.');
 if(!value)return null;
 if(!/^(?:\d+(?:\.\d)?|\.\d)$/.test(value))return NaN;
 const n=Number(value);
 return validHours(n)?n:NaN;
}
function reviewAnswers(){
 const hours=$('#weeklyHours'),error=$('#hoursError');
 const weeklyHours=hours?parseHours(hours.value):undefined;
 if(Number.isNaN(weeklyHours)){
  const hint=uiText('Enter 0–168 hours, e.g. 4.5.','Вкажіть від 0 до 168 годин, наприклад 4,5.');
  if(error)error.textContent=hint;
  hours.setAttribute('aria-invalid','true');
  hours.focus();return null;
 }
 const answer=modal.querySelector('input[name="takeAgain"]:checked');
 return {weeklyHours,takeAgain:!answer?undefined:answer.value===''?null:answer.value==='true'};
}
document.addEventListener('input',e=>{
 if(e.target.id==='weeklyHours'){
  e.target.removeAttribute('aria-invalid');
  if($('#hoursError'))$('#hoursError').textContent='';
 }
});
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
 '<div id="scoreForm">'+scales+'</div>'+optionalReview(c.mine)+tagPicker(c.mine)+'<div class="reviewPrivacy">'+ic('lock',17)+'<span>'+t('Only anonymous summaries appear after 3 people answer a question or choose a tag.','Лише анонімні підсумки, коли троє відповіли на питання або обрали тег.')+'</span></div>'+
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
 const answers=action==='save'?reviewAnswers():{};
 if(!answers)return;
 const wasLocked=needsReviews();
 const original=$('#rateMessage'),series=$('#verifiedReview')?.dataset.series==='yes'&&!entry.mine;
 button.disabled=true;
 try{
  const optTopics=action==='save'&&$('#helpPeers')?.checked?(owner.useTopics?chosenTopics():[]):undefined;
  const out=await requestAPI('/v1/review',{action,course:code,proof:entry.proof,...answers,tags:action==='save'?selectedTags():undefined,scores:action==='save'?scores:undefined,optTopics},true);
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
