// One compact view of the same course in Discover, the archive and the planner.
const feedbackTags={
 projects:['Projects','Проєкти'],practice:['Hands-on','Практика'],team:['Group work','Робота в групах'],
 coding:['Coding','Програмування'],math:['Math','Математика'],reading:['Reading','Читання'],
 discussion:['Discussion','Дискусії'],exams:['Exams','Іспити'],writing:['Writing','Письмові роботи'],feedback:['Feedback','Зворотний зв’язок']
};
const scoreNames={interest:['Interest','Цікавість'],usefulness:['Usefulness','Користь'],difficulty:['Difficulty','Складність'],workload:['Workload','Навантаження']};
const scoreKeys=Object.keys(scoreNames);
const validDescriptors=r=>Object.keys(feedbackTags).filter(k=>Array.isArray(r?.tags)&&r.tags.includes(k));
function descriptors(r){
 const keys=validDescriptors(r);
 return keys.length?'<div class="descriptors">'+keys.map(k=>'<span>'+uiText(...feedbackTags[k])+'</span>').join('')+'</div>':'';
}
function tagPicker(r){
 const keys=validDescriptors(r);
 return '<fieldset class="descriptorPicker"><legend>'+uiText('Course format','Формат курсу')+' <small>'+uiText('Optional · up to 3','За бажанням · до 3')+'</small></legend>'+
 Object.entries(feedbackTags).map(([k,n])=>'<label><input type="checkbox" name="courseTag" aria-label="'+uiText(...n)+'" value="'+k+'" '+(keys.includes(k)?'checked':keys.length>=3?'disabled':'')+'><span>'+uiText(...n)+'</span></label>').join('')+'</fieldset>';
}
function selectedTags(){
 const boxes=[...(modal.querySelectorAll?.('input[name="courseTag"]')||[])];
 const selected=boxes.filter(b=>b.checked);
 for(const b of boxes)b.disabled=!b.checked&&selected.length>=3;
 return selected.map(b=>b.value);
}
// Peers see only per-course summaries. The current student's own answers use separate fields.
const validHours=h=>Number.isFinite(h)&&h>=0&&h<=168;
const validRepeat=p=>Number.isInteger(p)&&p>=0&&p<=100;
const hourText=h=>String(h).replace('.',goalLocale==='uk'?',':'.');
const repeatLabel=()=>uiText('Would take again','Обрали б ще раз');
function experience(r,mine=false){
 if(!r)return '';
 const hours=mine?r.weeklyHours:r.avgWeeklyHours,out=[];
 if(validHours(hours))out.push('<span><b>'+hourText(hours)+'</b> '+uiText('h/week','год/тиждень')+'</span>');
 if(mine&&typeof r.takeAgain==='boolean'){
  out.push('<span>'+uiText('Take again?','Обрати ще раз?')+' <b>'+(r.takeAgain?uiText('Yes','Так'):uiText('No','Ні'))+'</b></span>');
 }else if(!mine&&validRepeat(r.takeAgainPercent)){
  out.push('<span><b>'+r.takeAgainPercent+'%</b> '+uiText('would take again','обрали б ще раз')+'</span>');
 }
 return out.length?'<div class="experience">'+out.join('')+'</div>':'';
}
function experienceRows(items){
 const rows=[];
 if(items.some(c=>validHours(scoreOf(c)?.avgWeeklyHours)))rows.push([uiText('Avg. hours per week','Середнє годин на тиждень'),c=>{
  const h=scoreOf(c)?.avgWeeklyHours;return validHours(h)?hourText(h):'—';
 }]);
 if(items.some(c=>validRepeat(scoreOf(c)?.takeAgainPercent)))rows.push([repeatLabel(),c=>{
  const n=scoreOf(c)?.takeAgainPercent;return validRepeat(n)?n+'%':'—';
 }]);
 return rows;
}
function missingRatings(){
 return reviewStatus==='offline'?uiText('Ratings unavailable','Оцінки недоступні'):reviewStatus==='loading'?uiText('Loading ratings…','Завантажуємо оцінки…'):uiText('Not enough ratings','Замало оцінок');
}
function scoreStrip(r,mine=false){
 if(!r)return '<span class="noScores">'+missingRatings()+'</span>';
 return '<div class="studentScores" role="group" aria-label="'+(mine?uiText('My ratings out of 5','Мої оцінки із 5'):uiText('Peer ratings out of 5','Оцінки студентів із 5'))+'">'+
 scoreKeys.map(k=>'<div><small>'+uiText(...scoreNames[k])+'</small><b>'+r[k].toFixed(1)+'</b><span> / 5</span></div>').join('')+'</div>';
}
function courseMeta(c){
 const year=studyInt(c.studyYear)||(c.track?studyInt(c.year):0);
 const terms=[...new Set([termNo(c.term),...arr(c.offers).map(o=>termNo(o.term))].filter(Boolean))].sort();
 return [c.id,planUnits(c.ects)?displayECTS(planUnits(c.ects)):'',year?yName(year):'',yearInt(c.academicYear)?ySpan(c.academicYear):'',terms.map(n=>uiText('T','Т')+n).join(' / ')].filter(Boolean).join(' · ');
}
function vsButton(c,small=false){
 const on=p.vs.includes(c.id),label=on?uiText('Remove from comparison','Вилучити з порівняння'):uiText('Compare','Порівняти');
 return '<button class="'+(small?'book':'secondary')+' vsButton '+(on?'on':'')+'" data-a="vs" data-k="'+c.id+'" aria-pressed="'+on+'" title="'+label+'" aria-label="'+label+' · '+c.title+'">'+ic('compare',19)+(small?'':label)+'</button>';
}
function card(c){
 return '<article class="courseRow">'+tile(c)+'<div class="courseHeading"><h3><button aria-haspopup="dialog" data-a="detail" data-k="'+c.id+'">'+c.title+'</button></h3><small>'+courseMeta(c)+'</small>'+experience(scoreOf(c))+'</div>'+
 scoreStrip(scoreOf(c))+'<div class="courseActions">'+vsButton(c,true)+book(c)+'</div></article>';
}
function summaryBox(c){
 const r=scoreOf(c),entry=actionable(c);
 return '<section class="feedbackBlock"><div class="row"><h4>'+uiText('Student ratings','Оцінки студентів')+'</h4>'+
 (entry?'<button class="text" data-a="rate" data-k="'+entry.code+'">'+(entry.mine?uiText('Edit my rating','Змінити оцінку'):uiText('Rate course','Оцінити курс'))+'</button>':'')+'</div>'+
 scoreStrip(r)+experience(r)+descriptors(r)+'<small>'+(r?uiText('Each result needs 3+ responses.','Кожен показник видно від 3 відповідей.'):uiText('Averages appear after 3 students rate the course.','Середні бали з’являться після 3 оцінок.'))+'</small></section>';
}
function syllabusUrl(data){
 const {type,id}=data||{};
 if(type==='page'){
  try{const u=new URL(id);if(u.protocol==='https:'&&u.hostname==='mexmath-foundation.github.io'&&!u.username&&!u.password)return u.href}catch{}
  return '';
 }
 if(typeof id!=='string'||!/^[\w-]{10,150}$/.test(id))return '';
 if(type==='doc')return 'https://docs.google.com/document/d/'+id+'/edit';
 if(type==='file')return 'https://drive.google.com/file/d/'+id+'/view';
 if(type==='folder')return 'https://drive.google.com/drive/folders/'+id;
 return '';
}
async function getSyllabus(c){
 const slot=$('#syllabusSlot'),owner=access,t=uiText;
 if(!slot?.isConnected||!inHub()||needsReviews())return;
 const title=String(c.title||c.id).replace(/&(amp|quot|#39|lt|gt);/g,(_,k)=>({amp:'&',quot:'"','#39':"'",lt:'<',gt:'>'})[k]);
 let data,failed=false;
 try{data=await requestAPI('/v1/syllabus',{course:c.id,title},true)}catch{failed=true}
 if(owner!==access||!inHub()||needsReviews()||!slot.isConnected||!modal.open)return;
 const url=syllabusUrl(data);
 const label=url?(data.type==='folder'?t('Course materials','Матеріали курсу'):t('Open syllabus','Відкрити силабус')):t('Find in KSE Hub','Знайти в KSE Hub');
 slot.innerHTML='<a class="'+(url?'primary':'secondary')+'" href="'+escapeText(url||'https://hub.kse.today/electives')+'" referrerpolicy="no-referrer" rel="noopener noreferrer" target="_blank">'+ic('book',17)+label+' ↗</a>'+
 (!url?'<small>'+(failed?t('Link unavailable','Посилання недоступне'):t('No direct link','Немає прямого посилання'))+'</small>':'');
}
function showCourse(c,body,actions=''){
 show(c.title,'<div class="docLine"><span>'+courseMeta(c)+'</span><div id="syllabusSlot" aria-live="polite">'+uiText('Checking syllabus…','Шукаємо силабус…')+'</div></div>'+summaryBox(c)+body,actions);
 getSyllabus(c);
}
function preparation(c){
 const r=syllabusRules(c);
 if(r)return syllabusDetails(c);
 return c.req?.length?'<div class="prepLine"><b>'+uiText('Suggested background','Рекомендована підготовка')+'</b> · '+c.req.map(skillName).join(', ')+'</div>':'';
}
function detail(id){
 const c=byId[id];if(!c)return;
 active=id;
 const e=ev(c),t=uiText,favorite=e.content?.semantic?.f||e.content?.f;
 const focus=(e.goal?.relevant||e.goal?.supporting)?goalReason(e.goal,false):'';
 const why=focus?focus:favorite?t('Similar to ','Схоже на «')+escapeText(favorite.title)+t('','»'):e.history.related?.length?t('Related to ','Схоже на ')+escapeText(e.history.related[0]):e.hits.map(subjectName).join(' · ');
 const description=c.desc&&goalLocale==='en'?'<p class="briefDesc">'+c.desc+'</p>':'';
 const more=[c.format,c.grade].filter(k=>k&&!/check hub/i.test(k)&&k!==c.id).join(' · ');
 showCourse(c,description+preparation(c)+(why?'<p class="whyLine" aria-label="'+t('Why this course?','Чому цей курс?')+'">'+ic('magic',16)+why+'</p>':'')+forecastPanel(c,true)+
  '<details class="extraCourse"><summary>'+t('Course information','Про курс')+'</summary>'+(electiveSource(c)||cardTopics(c,e))+(e.personal?'<p>'+peerReason(e,true)+'</p>':'')+(more?'<p>'+more+'</p>':'')+
  (c.n!=null?'<p>'+t('Students enrolled','Записалися')+' · '+c.n+'</p>':'')+(c.note&&!c.note.startsWith('Check the syllabus')?'<p>'+c.note+'</p>':'')+
  (c.source?'<small>'+c.source+'</small>':'')+'<p><button class="text" data-a="syllabus" data-k="'+id+'">'+t('Check a syllabus','Перевірити силабус')+'</button></p></details>',
  book(c)+vsButton(c)+(p.vs.length>=2&&p.vs.includes(id)?'<button class="primary" data-a="compare">'+t('Compare selected','Порівняти обрані')+'</button>':''));
}
function pastDetail(code){
 const r=reviewList().find(x=>x.code===code);
 if(r)showCourse({id:r.code,title:escapeText(r.title)},'<p>'+ySpan(r.year)+' · '+uiText('Term ','Триместр ')+r.term+'</p>','<button class="secondary" data-a="peers">'+uiText('My reviews','Мої відгуки')+'</button>');
}
function compareView(){
 const a=p.vs.map(k=>byId[k]).filter(Boolean),t=uiText;
 const suggestions=a.length>1?[]:[...new Set([...p.saved,...courses.filter(isCandidate).sort((a,b)=>ev(b).rank-ev(a).rank).map(c=>c.id)])].filter(k=>byId[k]&&!p.vs.includes(k)).slice(0,5);
 const picker=a.length<2?'<div class="quickCompare"><h3>'+t('Select two or three courses','Оберіть два або три курси')+'</h3>'+suggestions.map(k=>'<button data-a="vs" data-k="'+k+'">'+ic('plus',16)+byId[k].title+'</button>').join('')+'</div>':'';
 const rows=[['ECTS',c=>c.ects||'—'],[t('Term','Триместр'),c=>termNo(c.term)||'—'],
  ...(a.some(c=>scoreOf(c))?scoreKeys.map(k=>[t(...scoreNames[k]),c=>scoreOf(c)?scoreOf(c)[k].toFixed(1)+' / 5':'—']):[[t('Student ratings','Оцінки студентів'),()=>missingRatings()]]),
  ...experienceRows(a),
  ...(a.some(c=>validDescriptors(scoreOf(c)).length)?[[t('Student tags','Теги студентів'),c=>descriptors(scoreOf(c))||'—']]:[]),
  [t('Preparation','Підготовка'),c=>preparation(c)||'—']];
 const table='<div class="table compareTable" style="--columns:'+a.length+'"><table><thead><tr><th>'+t('Course','Курс')+'</th>'+a.map(c=>'<th>'+tile(c)+'<button class="icon" data-a="vs" data-k="'+c.id+'" aria-label="'+t('Remove ','Вилучити ')+c.title+'">'+ic('cross')+'</button><button class="ct" data-a="detail" data-k="'+c.id+'">'+c.title+'</button></th>').join('')+'</tr></thead><tbody>'+
 rows.map(([k,fn])=>'<tr><th>'+k+'</th>'+a.map(c=>'<td>'+fn(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 $('#special').innerHTML='<div class="row">'+(a.length<3?'<label class="select add">'+ic('plus')+'<select id="add" aria-label="'+t('Add course','Додати курс')+'">'+courseOptions('',p.vs,t('Add course','Додати курс'))+'</select>'+ic('down',16)+'</label>':'')+(a.length?'<button class="text" data-a="unvs">'+t('Clear all','Очистити')+'</button>':'')+'</div>'+picker+(a.length?table:'')+
 (a.length>1?'<p>'+t('Total','Разом')+' · <b>'+a.reduce((s,c)=>s+(c.ects||0),0)+' ECTS'+(a.some(c=>!c.ects)?t(' + unknown',' + невідомі'):'')+'</b></p>':'');
}
