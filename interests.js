// Favorite-based recommendations are evaluated locally. They never add to the topics sent to the peer API.
const inferFlag='peerpick.infer';
const sourceNames={reference:'Reference syllabus',syllabus:'Syllabus',description:'Course description',proposal:'Syllabus proposal',local:'Added syllabus',title:'Course title and code'};
const subjectTitle=k=>areas[k]?.[0]||subjects[k]||'Other';
const associationGroups=[
 ['industrial','robotics','physics','dynamics','signal','computational'],
 ['venture','products','finance','accounting','management','marketing'],
 ['health','biology','research','stats'],
 ['people','management','psychology','communication'],
 ['communication','writing','media','diplomacy'],
 ['probability','stochastic','randommatrix','risk','stats','series'],
 ['optimization','decision','transport','games','models'],
 ['computational','models','algorithms','optimization'],
 ['matrices','randommatrix','learning','neural','signal'],
 ['learning','ai','language','neural','robotics'],
 ['computability','formal','logic','algorithms','discrete'],
 ['discrete','number','graphs','algebra'],
 ['algebra','geometry','topology'],['analysis','equations','dynamics','computational'],
 ['programming','engineering','systems','algorithms'],['stats','analytics','econometrics','research','causal'],
 ['finance','risk','economics','econometrics'],['design','marketing','products','management'],
 ['cognition','psychology','marketing'],['law','policy','society','diplomacy'],
 ['culture','media','history','writing']
];
const adjacent=(a,b)=>a!==b&&associationGroups.some(g=>g.includes(a)&&g.includes(b));
function usableTopics(study){
 if(!study||!Array.isArray(study.topics)||!Object.hasOwn(sourceNames,study.source))return null;
 const topics=[...new Set(study.topics.filter(isArea))].slice(0,10);
 return topics.length?{source:study.source,topics}:null;
}
function courseThemes(c){
 const code=recordCode(c),title=c.title||'';
 const titleAreas=detectAreas(title);
 const local=usableTopics(access?.localSyllabi?.[code]);
 const metadata=local||usableTopics(c.study)||documentTopics(c)||usableTopics(state.items?.find(x=>x.id?.toUpperCase()===code)?.study);
 const detailed=[...new Set([...(metadata?.topics||[]),...titleAreas])];
 const tags=[...new Set([...(c.tags||inferTags(code,title)),...detailed.map(k=>areas[k][1])])].filter(k=>k!=='other'&&Object.hasOwn(subjects,k));
 return {source:metadata?.source||(c.semantic?.source==='syllabus'?'syllabus':'title'),detailed,tags,main:new Set(titleAreas)};
}
const inferenceOn=()=>inHub()&&access.infer===true;
// Per-tab inference only. Decode signed byte vectors and normalize after quantization.
function unitVector(v){
 const length=Math.hypot(...v);
 return length>0&&Number.isFinite(length)?v.map(x=>x/length):null;
}
function readVector(value){
 if(typeof value!=='string'||!/^[A-Za-z0-9+/]{512}$/.test(value))return null;
 try{
  const bytes=atob(value);
  return unitVector(Float32Array.from(bytes,c=>{const n=c.charCodeAt(0);return n<128?n:n-256}));
 }catch{return null}
}
const cosine=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function center(vectors){
 const sum=new Float32Array(384);
 for(const {v,w} of vectors)for(let j=0;j<sum.length;j++)sum[j]+=w*v[j];
 return unitVector(sum);
}
function materialVector(c,themes,muted){
 const doc=c.semantic;
 // A whole-document vector cannot reliably subtract a topic that was muted.
 if(!doc||themes.source==='local'||[...themes.detailed,...themes.tags].some(k=>muted.has(k)))return null;
 const weight={syllabus:1,reference:.72,description:.62,proposal:.52,topics:.42,title:.36};
 if(!Object.hasOwn(weight,doc.source))return null;
 let v;
 if(doc.source==='topics'){
  const anchors=arr(doc.anchors).slice(0,3).map(readVector);
  if(!anchors.length||anchors.some(x=>!x))return null;
  v=center(anchors.map(v=>({v,w:1})));
 }else v=readVector(doc.v);
 return v?{v,confidence:weight[doc.source],source:doc.source}:null;
}
function semanticMatch(profile,c,themes){
 if(!profile.vectors.length)return null;
 const target=materialVector(c,themes,profile.muted);
 if(!target)return null;
 const candidates=profile.vectors.filter(e=>e.f.code!==recordCode(c));
 if(!candidates.length)return null;
 const centroid=candidates.length===profile.vectors.length?profile.center:center(candidates);
 let best=null;
 for(const {f,v,w} of candidates){
  const near=cosine(v,target.v);
  const fit=centroid?.length?cosine(centroid,target.v):near;
  // Require positive evidence from a particular favorite. Rank is not a probability.
  if(near<=.16)continue;
  const score=Math.min(1,Math.max(0,(.65*near+.35*fit-.16)/.49))*w*target.confidence;
  if(score>.025&&score>(best?.score||0))best={score,f,origin:f.vector.source,target:target.source};
 }
 return best;
}
function evidenceLabel(source){
 return ({syllabus:'syllabus text',reference:'reference topics',description:'description topics',proposal:'proposal topics',title:'title and subject hints',topics:'subject hints'})[source]||'topics';
}
function semanticCoverage(){
 const all=arr(access?.data?.electives?.courses);
 if(!all.length)return '';
 const docs=all.filter(c=>c.semantic?.source==='syllabus').length;
 const n=all.filter(c=>c.semantic).length;
 if(!n)return '<p class="fine">No indexed courses in this import. Sign in again to refresh the course data.</p>';
 const m=access.data.materials;
 const source=m?.inline?'Hub also supplied inline syllabus text for '+Number(m.inline)+' course records.':m?.links?'Hub provided syllabus links without inline text.':'The import used the course index. Hub did not send syllabus text.';
 return '<p class="fine"><b>'+docs+' of '+all.length+' courses in this round have indexed syllabus text.</b> Other courses use available topics or titles. '+source+' Indexed documents can differ by term.</p>';
}
function learnFavorites(){
 if(!picks)return;
 picks.learned=null;
 if(!inferenceOn())return;
 const muted=new Set(arr(access.mutedAreas)),fav=[],mass=new Map();
 const rows=new Map(arr(access.data.history).map(x=>[[recordCode(x),x.year,x.term].join('/'),x]));
 for(const r of reviewList()){
  if(![4,5].includes(r.mine?.interest))continue;
  const row=rows.get([r.code,r.year,r.term].join('/'));
  if(!row)continue;
  const f=courseThemes(row),weight=r.mine.interest===5?1:.78;
  const keys=f.detailed.length?f.detailed:f.tags;
  const strength=weight*(f.source==='title' ? .84 : 1);
  for(const [idx,k] of keys.entries())mass.set(k,(mass.get(k)||0)+strength*(f.main.has(k)?1.15:1)/(1+idx*.055));
  fav.push({...f,vector:materialVector(row,f,muted),code:r.code,title:r.title,keys,active:keys.filter(k=>!muted.has(k)),weight:strength});
 }
 const order=[...mass.keys()].sort((a,b)=>mass.get(b)-mass.get(a)||subjectTitle(a).localeCompare(subjectTitle(b)));
 const vectors=fav.filter(f=>f.vector).map(f=>({f,v:f.vector.v,w:f.weight*f.vector.confidence}));
 picks.learned={fav,vectors,center:center(vectors),muted,order,active:order.filter(k=>!muted.has(k)),syllabi:fav.filter(f=>['reference','syllabus','local'].includes(f.source)).length,cache:new WeakMap()};
}
function contentFit(c,planning=false){
 const profile=picks?.learned;
 if(!inferenceOn()||!profile?.fav.length)return null;
 if(!planning&&profile.cache.has(c))return profile.cache.get(c);
 const q=courseThemes(c),targets=q.detailed.filter(k=>!profile.muted.has(k)),matches=[];
 for(const f of profile.fav){
  if(!f.active.length||f.code===recordCode(c))continue;
  const exact=f.active.filter(k=>targets.includes(k));
  const pair=!exact.length&&f.active.map(a=>[a,targets.find(b=>adjacent(a,b))]).find(x=>x[1]);
  const common=(!q.detailed.length||targets.length)&&f.active.map(k=>areas[k]?.[1]||k).find(t=>q.tags.includes(t)&&!profile.muted.has(t));
  // Direct topic matches outweigh neighboring concepts and broad subjects.
  const base=exact.length?Math.min(1,.62+.15*(exact.length-1)+(exact.some(k=>q.main.has(k)) ? .10 : 0)):pair ? .32 : common ? .13 : 0;
  if(base)matches.push({f,exact,pair,common,evidence:base*f.weight});
 }
 matches.sort((a,b)=>b.evidence-a.evidence);
 let result=null;
 if(matches.length){
  const best=matches[0],extra=matches.slice(1).reduce((a,m)=>a+m.evidence,0);
  result={...best,source:q.source,points:Math.round(320*Math.min(1,best.evidence+.3*(1-Math.exp(-extra))))/10};
 }
 if(planning)return result;
 const semantic=semanticMatch(profile,c,q);
 if(semantic){
  // Bound the joint bonus so syllabus terms and embeddings never count twice at full weight.
  const lexical=result?.points||0,neural=32*semantic.score;
  const points=Math.round(10*Math.min(32,Math.max(lexical,neural)+.35*Math.min(lexical,neural)))/10;
  result={...result,points,semantic,lexical};
 }
 profile.cache.set(c,result);
 return result;
}
function contentReason(m,full){
 if(m.semantic){
  const e=m.semantic,title=escapeText(e.f.title);
  const both=e.origin==='syllabus'&&e.target==='syllabus';
  const short=(both?uiText('Similar syllabus to ','Подібний силабус · '):uiText('Similar content to ','Схожий зміст · '))+title;
  if(!full&&(!m.lexical||32*e.score>=.5*m.lexical))return short;
  if(full){
   if(goalLocale==='uk')return short+'. '+(both?'Враховано зміст обох силабусів.':'Враховано доступні матеріали курсів.');
   const reason='Similar to <b>'+title+'</b> · Compared '+evidenceLabel(e.origin)+' for your favorite with '+evidenceLabel(e.target)+' for this course.';
   return reason+(m.lexical?' '+contentReason({...m,semantic:null},false)+'.':'');
  }
 }
 const title=escapeText(m.f.title);
 const topic=k=>goalLabel(k,goalLocale)||subjectName(k)||subjectTitle(k);
 const label=m.exact.length?m.exact.slice(0,full?3:2).map(topic).join(', '):m.pair?topic(m.pair[1])+' ↔ '+topic(m.pair[0]):topic(m.common);
 if(full&&goalLocale==='uk')return label+' · Зв’язок з улюбленим курсом <b>'+title+'</b> за темами.';
 if(full)return label+' · Related to your favorite <b>'+title+'</b>. Based on '+sourceNames[m.f.source].toLowerCase()+' for your favorite and '+sourceNames[m.source].toLowerCase()+' for this course.';
 return label+' · '+(m.exact.length?uiText('Shared with ','Спільна тема з '):uiText('Related to ','Пов’язано з '))+title;
}
function favoriteStrip(){
 const model=picks?.learned,t=uiText;
 if(!inferenceOn())return '<button class="text" data-a="learned">'+ic('magic',16)+t('Find interests from favorites','Визначити інтереси за улюбленими курсами')+'</button>';
 if(!model?.fav.length)return '<div class="autoHint">'+ic('magic',16)+t('Rate a course 4 or 5 for interest to get recommendations from its topics.','Оцініть цікавість курсу на 4 або 5, щоб підбір врахував його теми.')+' <button class="text" data-a="learned">'+t('Details','Докладніше')+'</button></div>';
 const n=model.fav.length,s=model.vectors.filter(e=>e.f.vector.source==='syllabus').length;
 const covered=picks.items.filter(c=>c.semantic?.source==='syllabus').length;
 const detail=s&&covered?t(s+' with syllabus text · '+covered+' electives with syllabus text','Із силабусами · '+s+' улюблених і '+covered+' вибіркових'):t('Works without peer reviews','Працює і без відгуків');
 return '<section class="autoStrip"><div class="autoLine"><div><b>'+ic('magic',17)+t('From your favorites','На основі улюблених курсів')+'</b><small>'+t(n+' favorite'+(n===1?'':'s'),'Улюблених · '+n)+' · '+detail+'</small></div><button class="text" data-a="learned">'+t('Review interests','Переглянути інтереси')+'</button></div>'+
 '<div class="autoTags">'+(model.active.slice(0,5).map(k=>'<span>'+(goalLabel(k,goalLocale)||subjectTitle(k))+'</span>').join('')||(model.vectors.length?'Using course content':'No active topics'))+(model.active.length>5?'<button class="text" data-a="learned">+'+(model.active.length-5)+t(' more',' ще')+'</button>':'')+'</div></section>';
}
function showLearned(){
 if(!inHub())return showConnection();
 const m=picks?.learned;
 const summary='<p>Courses you rate 4 or 5 for interest guide your matches. A 5 has more weight. PeerPick compares the meaning of each syllabus with your favorites and their combined profile, even when there are no public reviews. A course with a muted topic is left out of the vector comparison. Its other topics can still match.</p>'+semanticCoverage();
 const list=m?.fav.map(f=>'<div class="sourceCourse"><strong>'+escapeText(f.title)+'</strong><small>'+sourceNames[f.source]+(f.vector?' · Semantic match using '+evidenceLabel(f.vector.source):' · Topic matching')+'</small><p>'+f.keys.map(subjectTitle).join(' · ')+'</p><button class="text" data-a="addStudy" data-k="'+f.code+'">'+(f.source==='local'?'Change syllabus':'Add syllabus text')+'</button></div>').join('');
 const filters=m?.order.map(k=>'<button data-a="muteArea" data-k="'+k+'" class="pill '+(m.muted.has(k)?'':'active')+'" aria-pressed="'+!m.muted.has(k)+'">'+ic(m.muted.has(k)?'plus':'check',14)+subjectTitle(k)+'</button>').join('');
 show('Interests from favorites','<div class="learnPanel">'+summary+
 '<p class="fine">Past ratings also inform the forecasts for all four criteria. Turn off this setting to exclude your own history from those forecasts. This comparison runs in this tab. Inferred interests stay out of your shared profile. Reference syllabi can differ by term. Where no material matches, PeerPick uses the title and code.</p>'+
 (m?(filters?'<h4>Topics used for matching</h4><div class="pills">'+filters+'</div>':'')+(list?'<h4>Where the topics came from</h4>'+list:'<p class="outcome">Rate a past course to get started.</p>'):'<p class="outcome">Automatic interests are off. Your selected interests and peer reviews still apply.</p>')+'</div>',
 '<button class="text" data-a="toggleInference">'+(inferenceOn()?'Turn off':'Use my favorites')+'</button><button class="secondary" data-a="peers">Peer reviews</button><button class="primary" data-a="viewMatches">View matches</button>');
}
function saveInference(){
 learnFavorites();order='smart';size=12;
 try{sessionStorage.setItem(authRecord,JSON.stringify(access))}catch{msg('Changes apply until this page reloads.')}
 render();
}
function electiveSource(c){
 if(!inferenceOn()||!picks?.ids.has(c.id))return '';
 const q=courseThemes(c);
 return '<div class="electiveTopics"><b>Matching topics</b><small>'+sourceNames[q.source]+(c.semantic&&q.source!=='local'?' · Indexed from '+evidenceLabel(c.semantic.source):'')+'</small><div class="autoTags">'+q.detailed.map(k=>'<span>'+subjectTitle(k)+'</span>').join('')+'</div><button class="text" data-a="addStudy" data-k="'+c.id+'">'+(q.source==='local'?'Change syllabus text':'Add syllabus text')+'</button></div>';
}
function editStudy(code){
 const favorite=picks?.learned?.fav.find(f=>f.code===code);
 const upcoming=picks?.ids.has(code)&&byId[code];
 if(!favorite&&!upcoming)return;
 const local=access.localSyllabi?.[code.toUpperCase()];
 show('Syllabus topics','<strong>'+(favorite?escapeText(favorite.title):upcoming.title)+'</strong><p>Paste the course overview, learning outcomes or weekly topics in English or Ukrainian. Only recognized topic labels stay in the tab for this sign-in.</p><textarea id="studyText" rows="6" maxlength="60000" aria-label="Course content"></textarea><p id="studyResult" role="status"></p>',
 '<button class="text" data-a="'+(favorite?'learned':'detail')+'" data-k="'+code+'">Back</button>'+(local?'<button class="secondary" data-a="resetStudy" data-k="'+code+'">Remove</button>':'')+'<button class="primary" data-a="storeStudy" data-k="'+code+'">Use syllabus</button>');
}
function inferenceClick(a,k){
 if(!inHub()||!picks)return;
 if(a==='learned')return showLearned();
 if(a==='viewMatches'){order='smart';return go('discover')}
 if(a==='toggleInference'){access.infer=!inferenceOn();saveInference();return showLearned()}
 if(a==='muteArea'&&picks.learned?.order.includes(k)){
  toggle(access.mutedAreas??=[],k);saveInference();showLearned();
  modal.querySelector('[data-a="muteArea"][data-k="'+k+'"]')?.focus?.();
 }
 if(!['addStudy','storeStudy','resetStudy'].includes(a)||!inferenceOn())return;
 const candidate=picks.ids.has(k);
 if(!candidate&&!picks.learned?.fav.some(f=>f.code===k))return;
 if(a==='addStudy')return editStudy(k);
 if(a==='storeStudy'||a==='resetStudy'){
  if(a==='resetStudy')delete access.localSyllabi?.[k.toUpperCase()];
  else{
   const topics=detectAreas($('#studyText').value,true);
   if(!topics.length){$('#studyResult').textContent='No topics recognized. Try a section about what you learn.';return}
   (access.localSyllabi??={})[k.toUpperCase()]={source:'local',topics};
  }
  saveInference();if(candidate)detail(k);else showLearned();
 }
}
