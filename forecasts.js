// Four binary outcomes (would rate 4 or 5). Rebuild the local neighborhood
// when verified scores, syllabus overrides, mute settings or the session change.
const forecastLabels=[
 ['interest','Enjoy it','Сподобається'],['usefulness','Useful','Буде корисно'],
 ['difficulty','Challenging','Буде складно'],['workload','Heavy workload','Багато роботи']
];
function forecastHistory(){
 if(!picks||!inferenceOn()||needsReviews())return null;
 const key=picks.learned;
 if(!key)return null;
 if(key.forecast)return key.forecast;
 const rows=new Map(arr(access.data.history).map(c=>[[recordCode(c),c.year,c.term].join('/'),c]));
 const entries=[];
 for(const r of reviewList()){
  if(!r.mine||!forecastLabels.every(([k])=>Number.isInteger(r.mine[k])&&r.mine[k]>=1&&r.mine[k]<=5))continue;
  const source=rows.get([r.code,r.year,r.term].join('/'));
  if(!source)continue;
  const v=forecastFeatures(source,key.muted);
  if(v)entries.push({...v,code:r.code,scores:r.mine});
 }
 return key.forecast={entries,muted:key.muted,cache:new WeakMap()};
}
function forecastFeatures(c,muted){
 const t=courseThemes(c);
 if([...t.detailed,...t.tags].some(k=>muted.has(k)))return null;
 return {topics:new Set(t.detailed),tags:new Set(t.tags),vector:materialVector(c,t,muted)};
}
function forecastNeighbors(c){
 const history=forecastHistory();
 if(!history?.entries.length)return [];
 if(history.cache.has(c))return history.cache.get(c);
 const v=forecastFeatures(c,history.muted);
 if(!v)return [];
 const examples=[];
 for(const prior of history.entries){
  if(prior.code===recordCode(c))continue;
  const overlap=[...v.topics].filter(k=>prior.topics.has(k)).length;
  const tag=[...v.tags].some(k=>prior.tags.has(k));
  const related=!overlap&&[...v.topics].some(k=>[...prior.topics].some(b=>adjacent(k,b)));
  const topical=overlap?Math.min(1,.72+.14*(overlap-1)):related ? .38 : tag ? .2 : 0;
  const semantic=prior.vector&&v.vector?
   Math.max(0,Math.min(1,(cosine(v.vector.v,prior.vector.v)-.12)/.52))*v.vector.confidence*prior.vector.confidence:0;
  examples.push({weight:Math.max(topical,semantic),scores:prior.scores});
 }
 examples.sort((a,b)=>b.weight-a.weight);
 history.cache.set(c,examples);
 return examples;
}
function forecastFor(c){
 if(!inHub()||needsReviews())return null;
 const personal=forYou(c);
 const crowd=personal?.high?personal:scoreOf(c);
 const available=forecastLabels.every(([k])=>Number.isFinite(crowd?.high?.[k])&&crowd.high[k]>=0&&crowd.high[k]<=100);
 const examples=forecastNeighbors(c);
 const neighbors=examples.filter(ex=>ex.weight>=.18).slice(0,8);
 // Without a close neighbor, use only the student's base rate and label it.
 const general=!available&&!neighbors.length;
 if(general&&examples.length<3)return null;
 const local=general?examples.map(x=>({...x,weight:Math.min(.45,3/examples.length)})):neighbors;
 const mass=local.reduce((sum,item)=>sum+item.weight,0);
 // A neutral Beta(1,1) prior when only personal observations are available.
 // Peer estimates are already smoothed, and include the similar group if available.
 const priorWeight=available?4:2;
 const high={};
 for(const [k] of forecastLabels){
  const prior=available?crowd.high[k]/100:.5;
  const wins=local.reduce((sum,item)=>sum+(item.scores[k]>=4?item.weight:0),0);
  high[k]=Math.min(95,Math.max(5,5*Math.round(20*(wins+priorWeight*prior)/(mass+priorWeight))));
 }
 return {high,general,local:neighbors.length,peer:available,personal:available&&crowd===personal,weak:!available&&mass<1.5};
}
function forecastBasis(f){
 const t=uiText;
 if(f.general)return t('Based on your ratings across all subjects','За вашими оцінками з усіх предметів');
 const who=f.personal?t('Similar students','Схожі студенти'):t('Peer reviews','Оцінки студентів');
 return [f.peer?who:'',f.local?t('Your past courses','Ваші курси'):'',f.weak?t('Limited data','Мало даних'):''].filter(Boolean).join(' · ');
}
function forecastPanel(c,full=false){
 const t=uiText,f=forecastFor(c);
 if(!f&&!full)return '';
 if(!f)return '<div class="forecastEmpty">'+t('Not enough ratings for a forecast','Замало оцінок для прогнозу')+'</div>';
 const cells=forecastLabels.map(([k,en,uk])=>{
  const pct=f.high[k];
  return '<div class="chance '+k+'"><span>'+t(en,uk)+'</span><b>'+pct+'%</b><i aria-hidden="true"><i style="width:'+pct+'%"></i></i></div>';
 }).join('');
 if(!full)return '<section class="forecast" aria-label="'+t('Estimated chance of a high rating','Імовірність високої оцінки')+'"><div class="chances">'+cells+'</div></section>';
 const note='<p>'+t('Each percentage estimates the chance you would give this course 4 or 5 out of 5. High difficulty and workload mean a challenging course and a lot of work.','Кожен відсоток показує приблизну ймовірність, що ви поставите 4 або 5 балів із 5. Високі значення складності та навантаження означають складний курс і багато роботи.')+'</p><p>'+
  (f.general?t('There are no close comparisons. These are your usual ratings across subjects, so they may repeat on other courses.','Схожих курсів замало. Це оцінка за вашими звичними відповідями з усіх предметів, тому вона може повторюватися.'):
  (f.local?t('We give more weight to your ratings for courses with related topics or syllabi. ','Більше важать ваші оцінки курсів зі схожими темами чи силабусами. '):'')+
  (f.peer?t('Peer estimates use anonymous groups of at least three students. ','Відгуки враховуються анонімно у групах від трьох студентів. '):''))+
  t('Estimates are smoothed and rounded to 5 percentage points. They have not yet been validated against future ratings.','Прогнози згладжені й округлені до 5 відсоткових пунктів. Їхню точність ще не перевірено на майбутніх оцінках.')+'</p>';
 return '<section class="forecast forecastFull"><div class="forecastTitle"><b>'+ (f.general?t('Your baseline','Ваш орієнтир'):t('Your forecast','Ваш прогноз'))+'</b><span>'+t('Chance of 4–5 / 5','Шанс 4–5 із 5')+'</span></div><div class="chances">'+cells+'</div><div class="forecastBasis">'+forecastBasis(f)+'</div>'+note+'</section>';
}
function forecastComparison(){
 return forecastLabels.map(([key,en,uk])=>[uiText('Forecast · ','Прогноз · ')+uiText(en,uk),c=>{
  const estimate=forecastFor(c);
  return estimate?'<b>'+estimate.high[key]+'%</b> <small>'+forecastBasis(estimate)+'</small>':'—';
 }]);
}
