// Favorite-based recommendations are evaluated locally. They never add to the topics sent to the peer API.
const inferFlag='peerpick.infer';
const sourceNames={reference:'Reference syllabus',syllabus:'Syllabus',description:'Course description',proposal:'Syllabus proposal',local:'Added syllabus',title:'Course title and code'};
const subjectTitle=k=>areas[k]?.[0]||subjects[k]||'Other';
const associationGroups=[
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
 return {source:metadata?.source||'title',detailed,tags,main:new Set(titleAreas)};
}
const inferenceOn=()=>inHub()&&access.infer===true;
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
  fav.push({...f,code:r.code,title:r.title,keys,active:keys.filter(k=>!muted.has(k)),weight:strength});
 }
 const order=[...mass.keys()].sort((a,b)=>mass.get(b)-mass.get(a)||subjectTitle(a).localeCompare(subjectTitle(b)));
 picks.learned={fav,muted,order,active:order.filter(k=>!muted.has(k)),syllabi:fav.filter(f=>['reference','syllabus','local'].includes(f.source)).length,cache:new WeakMap()};
}
function contentFit(c){
 const profile=picks?.learned;
 if(!inferenceOn()||!profile?.active.length)return null;
 if(profile.cache.has(c))return profile.cache.get(c);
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
 profile.cache.set(c,result);
 return result;
}
function contentReason(m,full){
 const title=escapeText(m.f.title);
 const label=m.exact.length?m.exact.slice(0,full?3:2).map(subjectTitle).join(', '):m.pair?subjectTitle(m.pair[1])+' connects to '+subjectTitle(m.pair[0]):subjectTitle(m.common);
 if(full)return label+' · Related to your favorite <b>'+title+'</b>. Based on '+sourceNames[m.f.source].toLowerCase()+' for your favorite and '+sourceNames[m.source].toLowerCase()+' for this course.';
 return label+' · '+(m.exact.length?'Shared with ':'Related to ')+title;
}
function favoriteStrip(){
 const model=picks?.learned;
 if(!inferenceOn())return '<button class="text" data-a="learned">'+ic('magic',16)+'Find interests from favorites</button>';
 if(!model?.fav.length)return '<div class="autoHint">'+ic('magic',16)+'Rate a course 4 or 5 for interest to get recommendations from its topics. <button class="text" data-a="learned">Details</button></div>';
 const n=model.fav.length,s=model.syllabi;
 return '<section class="autoStrip"><div class="autoLine"><div><b>'+ic('magic',17)+'From your favorites</b><small>'+n+' favorite'+(n===1?'':'s')+' · '+s+' '+(s===1?'syllabus':'syllabi')+' · Works without peer reviews</small></div><button class="text" data-a="learned">Review interests</button></div>'+
 '<div class="autoTags">'+(model.active.slice(0,5).map(k=>'<span>'+subjectTitle(k)+'</span>').join('')||'No active topics')+(model.active.length>5?'<button class="text" data-a="learned">+'+(model.active.length-5)+' more</button>':'')+'</div></section>';
}
function showLearned(){
 if(!inHub())return showConnection();
 const m=picks?.learned;
 const summary='<p>Courses you rate 4 or 5 for interest guide your matches. A 5 has more weight. PeerPick looks for shared topics first, then related fields. You can ignore any topic.</p>';
 const list=m?.fav.map(f=>'<div class="sourceCourse"><strong>'+escapeText(f.title)+'</strong><small>'+sourceNames[f.source]+'</small><p>'+f.keys.map(subjectTitle).join(' · ')+'</p><button class="text" data-a="addStudy" data-k="'+f.code+'">'+(f.source==='local'?'Change syllabus':'Add syllabus text')+'</button></div>').join('');
 const filters=m?.order.map(k=>'<button data-a="muteArea" data-k="'+k+'" class="pill '+(m.muted.has(k)?'':'active')+'" aria-pressed="'+!m.muted.has(k)+'">'+ic(m.muted.has(k)?'plus':'check',14)+subjectTitle(k)+'</button>').join('');
 show('Interests from favorites','<div class="learnPanel">'+summary+
 '<p class="fine">This comparison runs in this tab. Inferred interests stay out of your shared profile. Reference syllabi can differ by term. Where no material matches, PeerPick uses the title and code.</p>'+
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
 return '<div class="electiveTopics"><b>Matching topics</b><small>'+sourceNames[q.source]+'</small><div class="autoTags">'+q.detailed.map(k=>'<span>'+subjectTitle(k)+'</span>').join('')+'</div><button class="text" data-a="addStudy" data-k="'+c.id+'">'+(q.source==='local'?'Change syllabus text':'Add syllabus text')+'</button></div>';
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
