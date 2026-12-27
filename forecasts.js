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
// No base-rate forecast for a different course. The server suppresses small cohorts.
function forecastFor(c,planning=false){
 if(!inHub()||needsReviews())return null;
 const valid=r=>forecastLabels.every(([k])=>Number.isFinite(r?.high?.[k])&&r.high[k]>=0&&r.high[k]<=100);
 const summary=scoreOf(c);
 if(!valid(summary))return null;
 const personal=forYou(c),crowd=valid(personal)?personal:summary;
 const neighbors=planning?[]:forecastNeighbors(c).filter(x=>x.weight>=.18).slice(0,8);
 const mass=neighbors.reduce((sum,x)=>sum+x.weight,0);
 const high={};
 for(const [k] of forecastLabels){
  const wins=neighbors.reduce((sum,x)=>sum+(x.scores[k]>=4?x.weight:0),0);
  high[k]=Math.min(95,Math.max(5,5*Math.round(20*(wins+4*crowd.high[k]/100)/(mass+4))));
 }
 return {high,local:neighbors.length,personal:crowd===personal};
}
function forecastPanel(c){
 const t=uiText,f=forecastFor(c);
 if(!f)return '';
 const basis=[f.personal?t('Similar students','Схожі студенти'):t('Student ratings','Оцінки студентів'),f.local?t('Your past ratings','Ваші попередні оцінки'):''].filter(Boolean).join(' · ');
 return '<details class="estimate"><summary>'+t('Estimated chance of rating 4 or 5 out of 5','Імовірність оцінки 4 або 5 з 5')+'</summary>'+
 '<div>'+forecastLabels.map(([k,en,uk])=>'<span>'+t(en,uk)+' <b>'+f.high[k]+'%</b></span>').join('')+'</div><small class="forecastBasis">'+basis+'</small></details>';
}
