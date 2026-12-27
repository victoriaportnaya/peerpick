// A course record is evidence of exposure, never proof of proficiency or a grade.
// Use the same goal vocabulary as search. Keep syllabus mentions separate from
// directly observed course subjects, and proposed electives separate from Hub.
const pathwayBases={
 quant:'analysis matrices programming probability stats optimization computational learning stochastic finance derivatives series econometrics risk',
 ds:'matrices programming stats probability',ml:'matrices programming probability stats optimization',
 engineer:'matrices analysis programming physics',actuary:'analysis probability stats',
 developer:'programming algorithms',de:'programming algorithms',investment:'finance stats'
};
const pathwayLabel=k=>k==='derivatives'?uiText('Derivative pricing & hedging','Оцінювання деривативів і хеджування'):goalLabel(k,goalLocale)||subjectTitle(k);
function careerSubjects(title){
 const text=goalText(title);
 const keys=new Set(goalSubjects(text));
 if(/\bderivatives?\b|derivative securities|option pricing|опціон|дериватив|хеджуван/u.test(text))keys.add('derivatives');
 if(/statistical mechanics|statistical signal|статистичн\p{L}* механік/u.test(text))keys.delete('stats');
 if(/stochast|випадков\p{L}* процес/u.test(text)&&!/probabil|ймовір/u.test(text))keys.delete('probability');
 if(/linear programming|integer programming/.test(text))keys.delete('programming');
 if(/cplus|programming concepts|software development|programming basics|systems programming|основи програмуван/.test(text))keys.add('programming');
 if(/fundamentals of financial accounting|accounting|бухгалтер/.test(text))keys.delete('finance');
 return keys;
}
function careerEvidence(records){
 if(!hasGoal()||!goal.focus.length)return null;
 const keys=[...new Set([...goal.paths.flatMap(p=>pathwayBases[p.id]?.split(' ')||[]),...goal.focus])]
  .filter(k=>!goal.avoid.has(k)&&!(goal.avoidMath&&areas[k]?.[1]==='math')&&
   (k==='derivatives'?!goal.avoid.has('finance'):isArea(k)));
 const skills=keys.map(k=>({k,past:[],current:[],mentions:[],requests:[]}));
 for(const r of records){
  const named=careerSubjects(r.title);
  for(const skill of skills){
   const k=skill.k;
   const mention=r.topics.includes(k);
   if(!named.has(k)){
    if(mention&&r.kind==='past')skill.mentions.push(r);
    continue;
   }
   if(r.kind==='past')skill.past.push(r);
   else if(r.kind==='pending')skill.requests.push(r);
   else if(r.kind!=='record')skill.current.push(r);
  }
 }
 const learned=skills.filter(s=>s.past.length);
 const planned=skills.filter(s=>!s.past.length&&(s.current.length||s.requests.length));
 const gaps=skills.filter(s=>!s.past.length&&!s.current.length&&!s.requests.length);
 return {skills,learned,planned,gaps,quant:goal.paths.some(p=>p.id==='quant')};
}
function courseAlignment(item,career){
 if(!career)return [];
 const named=careerSubjects(item.c.title);
 return career.gaps.filter(s=>named.has(s.k)||item.topics.includes(s.k)).map(s=>({k:s.k,named:named.has(s.k)}));
}
function careerMap(path,career){
 if(!career)return null;
 const {years,dates}=path;
 // Use eligible options only. A full annual quota still permits alternatives,
 // without inserting courses or changing the number of credits in the degree.
 const candidates=new Map();
 for(const year of years){
  year.learned=career.learned.filter(s=>s.past.some(r=>r.year===year.year));
  year.newSkills=year.learned.filter(s=>s.past.find(r=>r.year)?.year===year.year);
  year.nextSkills=career.planned.filter(s=>[...s.current,...s.requests].some(r=>r.year===year.year));
  if(year.year<dates.current)continue;
  for(const item of [...year.suggestions,...year.options]){
   if(!item.alignment.length||item.e.goal?.roleFit?.side||item.gaps.length)continue;
   if(!item.key&&(item.redundant||optionalOnly(item)||item.node.terminal&&year.year<dates.length))continue;
   if(!item.key&&path.taken.has(item.c.id))continue;
   const previous=candidates.get(item.c.id);
   if(previous&&previous.gaps.length<=item.gaps.length)continue;
   candidates.set(item.c.id,{...item,year:year.year});
  }
 }
 const open=new Set(career.gaps.map(s=>s.k)),priorities=[];
 while(priorities.length<3){
  let pick;
  for(const item of candidates.values()){
   const matches=item.alignment.filter(x=>open.has(x.k));
   if(!matches.length)continue;
   const weight=k=>k==='derivatives'?1:goal.weights.get(k)||.36;
   const impact=m=>(m.named?65:0)+42*weight(m.k);
   const first=matches.sort((a,b)=>impact(b)-impact(a))[0];
   const score=impact(first)+(goal.mlEngineer&&item.e.goal?.roleFit?.strong?32:0)+Math.min(2,matches.length-1)*6+item.value*.20-16*item.gaps.length+
    (item.key?16:0)+({round:30,catalog:17,archive:8,file:3}[item.source]||0);
   if(!pick||score>pick.score)pick={item,k:first.k,score,named:first.named};
  }
  if(!pick)break;
  priorities.push(pick);open.delete(pick.k);candidates.delete(pick.item.c.id);
 }
 return {...career,priorities};
}
const displaySkills=skills=>skills.map(s=>pathwayLabel(s.k)).join(' · ');
function careerPanel(path){
 const map=path.career,t=uiText;
 if(!map)return '<div class="careerEmpty">'+ic('path',17)+t('Enter a profession or skill above to see your learning path.','Вкажіть професію або навичку вище, щоб побачити свій шлях.')+'</div>';
 const {learned,planned,gaps,priorities}=map;
 const name=goal.paths.map(x=>goal.mlEngineer&&x.id==='ml'?t('ML engineering','ML-інженерія'):x[goalLocale]).slice(0,2).join(' · ')||displaySkills(map.skills.slice(0,2));
 const group=(kind,title,list,placeholder)=>'<div class="careerGroup '+kind+'"><h3>'+ic(kind==='done'?'check':kind==='next'?'book':'discover',16)+title+' <span>'+list.length+'</span></h3><p>'+(displaySkills(list)||placeholder)+'</p></div>';
 const linkRow=(r)=>'<span>'+(r.year?yName(r.year)+' · ':'')+r.title+' <small>('+pathLabel(r.kind)+')</small></span>';
 const evidence=map.skills.map(s=>{
  const rows=[...s.past,...s.current,...s.requests];
  const mention=!s.past.length&&s.mentions[0];
  return '<div><b>'+pathwayLabel(s.k)+'</b><div>'+rows.map(linkRow).join('')+
   (mention?'<small>'+t('Related course material · ','Тему згадано в матеріалах · ')+mention.title+'</small>':'')+
   (!rows.length&&!mention?'<small>'+t('No course identified','Курсу не знайдено')+'</small>':'')+'</div></div>';
 }).join('');
 const action=priorities.map(({k,item:x,named},i)=>{
  const source=x.key?yName(x.year)+' · '+t('In this draft','У чернетці'):t('Outside draft','Поза чернеткою');
  const why=map.quant&&quantUses[k]?quantUses[k][goalLocale==='uk'?1:0]:'';
  return '<button class="careerOption" data-a="pathCareer" data-k="'+i+'"><span class="careerFocus">'+pathwayLabel(k)+'</span><strong>'+x.c.title+'</strong>'+
    (why?'<span class="careerWhy">'+why+'</span>':'')+
    '<small>'+source+' · '+offerLabel(x)+(x.c.ects?' · '+displayECTS(x.c.ects):'')+(!named?t(' · Related topic',' · Суміжна тема'):'')+'</small></button>';
 }).join('');
 return '<section class="career" aria-labelledby="careerHeading"><div class="careerTitle"><h2 id="careerHeading">'+name+'</h2><span>'+t('From your first year','Від першого року')+'</span></div>'+
  '<div class="careerGroups">'+
  group('done',t('Past courses','У минулих курсах'),learned,t('No matches yet','Поки без збігів'))+
  group('next',t('Enrolled or planned','У плані або заявках'),planned,t('No matches yet','Поки без збігів'))+
  group('gap',t('Worth adding','Варто додати'),gaps,t('All topics appear in your plan','Усі теми є в плані'))+'</div>'+
  '<details class="careerEvidence"><summary>'+t('See courses by skill','Курси за навичками')+ic('down',15)+'</summary><p>'+t('Course titles indicate exposure. Related syllabus topics are listed separately. A missing topic may have been studied elsewhere.','Орієнтиром є назви курсів. Згадки в матеріалах показано окремо. Деякі теми ви могли вивчати поза цими курсами.')+'</p>'+evidence+'</details>'+
  (action?'<h3 class="careerLead">'+t('Courses to consider','Які курси розглянути')+'</h3><div class="careerOptions">'+action+'</div>':
   gaps.length?'<p class="careerHint">'+t('No matching course in the listings loaded so far.','Серед завантажених курсів збігів немає.')+'</p>':'')+
  '</section>';
}
function showCareerCourse(path,key){
 const pick=path.career?.priorities[Number(key)];
 if(!pick)return;
 const {item:x,k,named}=pick,c=x.c,t=uiText;
 const caption=x.key?yName(x.year)+' · '+t('In this draft','У чернетці'):t('Alternative outside the draft','Варіант поза чернеткою');
 const detail=path.career.quant&&quantUses[k]&&x.e.goal?.use!==k?quantUses[k][goalLocale==='uk'?1:0]:'';
 show(c.title,syllabusDetails(c)+'<div class="pathLabel">'+caption+' · '+offerLabel(x)+(c.ects?' · '+displayECTS(c.ects):'')+'</div>'+
  '<p><strong>'+pathwayLabel(k)+'</strong> · '+(named?t('Course title','Назва курсу'):t('Related course topics','Суміжні теми курсу'))+'</p>'+
  (detail?'<p>'+detail+'</p>':'')+(c.desc&&goalLocale==='en'?'<p>'+c.desc+'</p>':'')+
  sequenceDetails(x,path)+
  (x.gaps.length?'<p>'+t('Check preparation','Перевірте підготовку')+' · '+x.gaps.map(prepLabel).join(' · ')+'</p>':'')+
  reasons(c,x.e,true)+forecastPanel(c,true)+'<p class="hint">'+t('Confirm dates and eligibility in KSE Hub.','Звірте дати й доступність у KSE Hub.')+'</p>',
  '<button class="primary" data-a="close">'+t('Close','Закрити')+'</button>');
}
