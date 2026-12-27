// The goals are editable. Only move recommendations, never a Hub record.
const annualTarget=p=>Number.isFinite(+p.annual)&&+p.annual>=12&&+p.annual<=120?+p.annual:60;
function prepareLoads(years,dates,prefs,d){
 const annual=annualTarget(prefs),remaining=years.filter(y=>y.year>=dates.current);
 // Sparse imports: respect the count budget until the user opts into ECTS.
 const covered=remaining.length&&remaining.every(y=>y.rows.some(r=>r.listed&&r.ects&&r.kind!=='pending'));
 const substantial=pathCredits(remaining.flatMap(y=>y.rows.filter(r=>r.listed&&r.kind!=='pending')))>=annual*.33*remaining.length;
 const auto=prefs.auto??(!prefs.counts&&covered&&substantial);
 const closed=new Set(arr(d.terms).filter(t=>t.end&&t.end<dates.date&&(!t.type||/^(?:term|trimester|semester)$/.test(t.type))).map(t=>yBlock(t.year,t.term)));
 for(const y of years){
  const rows=y.rows.filter(r=>r.kind!=='pending');
  y.base=pathCredits(rows);
  y.fixed=[1,2,3].map(t=>pathCredits(rows.filter(r=>r.term===t)));
  y.undated=pathCredits(rows.filter(r=>!r.term));
  y.available=[1,2,3].filter(t=>!closed.has(yBlock(y.calendar,t)));
  y.annual=annual;
  y.auto=!!auto;
  if(y.year<dates.current||!y.available.length)y.slots=0;
  else if(auto){
   const pins=Object.keys(prefs.pins||{}).filter(k=>k.startsWith(y.year+'-')).map(k=>+k.split('-')[1]+1).filter(Number.isInteger);
   y.slots=Math.min(12,Math.max(1,...pins,Math.ceil((annual-y.base)/2)));
  }
 }
}
function possibleTerms(x,y){
 const fixed=termNo(x.c.term);
 const history=arr(x.c.offers).filter(o=>termNo(o.term)&&(!o.otherProgram||x.c.otherProgram));
 // A current listing supersedes patterns from other academic years.
 const published=history.filter(o=>o.year===y.calendar);
 const offers=published.length?published:history;
 if(arr(x.c.offers).length&&!offers.length)return [];
 // Fixed open round. Reuse observed seasons for archived offerings.
 const terms=offers.length?[...new Set(offers.map(o=>termNo(o.term)))]:fixed?[fixed]:y.available;
 return terms.filter(t=>y.available.includes(t)).map(t=>{
  const offer=offers.find(o=>termNo(o.term)===t);
  return {planTerm:t,offer,units:planUnits(offer?.ects)||planUnits(x.c.ects),estimated:offer?offer.year!==y.calendar||offer.past:!x.exact||!fixed};
 });
}
function placeCourse(x,s,y,knownByTerm,pinned,all=false){
 const options=[];
 for(const slot of x.terms){
  const {planTerm:t,units:u}=slot,load=s.loads[t-1],goal=y.annual/3;
  const known=knownByTerm[t],needs=x.node.needs;
  const gaps=needs.filter(k=>!known.has(k));
  if(!pinned&&gaps.length)continue;
  const from=[...new Set(needs.map(k=>known.get(k)).filter(Boolean))];
  const useful=x.node.nice.filter(k=>known.has(k)).length;
  // Reduction in squared error from adding u ECTS to a load a with goal b.
  const delta=(a,b)=>u*(2*(b-a)-u);
  const yearGain=delta(s.credits,y.annual),termGain=delta(load,goal);
  if(!pinned&&y.auto&&(!u||yearGain<0||yearGain===0&&termGain<0&&!x.early||load+u>goal+Math.max(3,goal*(x.early ? .3 : .2))))continue;
  const balance=(y.auto ? .44*yearGain : 0)+(u ? (y.auto?1.4:.32)*termGain : -12);
  const utility=balance+useful*6-gaps.length*1000;
  options.push({...slot,utility,priorCourses:from,buildsOn:from[0],gaps});
 }
 return all?options:options.sort((a,b)=>b.utility-a.utility)[0];
}
function finishLoad(y){
 y.termTotals=y.fixed.slice();
 for(const x of y.suggestions)y.termTotals[x.planTerm-1]+=x.c.ects;
 y.total=y.base+pathCredits(y.suggestions.map(s=>s.c));
 if(y.auto){
  y.slots=Math.min(y.slots,Math.max(0,...y.suggestions.map(s=>1+Number(s.key.split('-')[1])))+1);
  y.target=y.reserved+y.suggestions.length;
 }
}
function loadStrip(y){
 const t=uiText,scale=Math.max(...y.termTotals,y.annual/3,1);
 const amount=v=>Number(v.toFixed(2));
 const bars=y.termTotals.map((n,j)=>{
  const fixed=y.fixed[j],part=amount(n-fixed);
  const label=t('Term ','Триместр ')+(j+1);
  const note=t('In plan','У плані')+' '+amount(fixed)+' · '+t('Suggested','Додано')+' '+part;
  return '<div class="loadCell" title="'+note+'" aria-label="'+label+' · '+note+' ECTS"><span>'+label+'</span><b>'+amount(n)+' <small>ECTS</small></b>'+
   '<i><i style="width:'+fixed/scale*100+'%"></i><i style="width:'+(n-fixed)/scale*100+'%"></i></i></div>';
 }).join('');
 const unknown=y.rows.some(r=>r.kind!=='pending'&&!r.ects)||y.suggestions.some(x=>!x.c.ects);
 return '<div class="loadStrip">'+bars+'</div><div class="loadNote"><span>'+t('In plan','У плані')+' '+amount(y.base)+'</span><span>'+t('Suggested','Додано')+' '+amount(y.total-y.base)+'</span>'+
  (y.undated?'<span>'+t('Term unknown','Без триместру')+' · '+displayECTS(y.undated)+'</span>':'')+
  (unknown?'<span>'+t('Some credits unknown','Частина кредитів невідома')+'</span>':'')+'</div>';
}
function termLabel(x){
 if(!x.planTerm)return '';
 return (x.estimated?'≈ ':'')+uiText('Term ','Триместр ')+x.planTerm;
}

// Revisit the entire draft once the last year's fixed workload is known.
// Only move an existing choice to an eligible term with identical credits.
// Preserve prerequisite order, active rounds, pinned choices and manual quotas.
function refineLoads(plan,years,choices,valid){
 if(!years.some(y=>y.auto)||plan.some(list=>list.some(x=>x.pinned)))return plan;
 const weight=(a,b)=>Math.pow(a-b,2);
 const cost=(i,list)=>{
  const y=years[i],loads=y.fixed.slice();
  let total=y.base;
  for(const x of list){loads[x.planTerm-1]+=x.c.ects;total+=x.c.ects}
  return weight(total,y.annual)+loads.reduce((a,b)=>a+weight(b,y.annual/3),0);
 };
 const allowed=choices.map(list=>new Map(list.map(x=>[x.c.id,x.terms])));
 const budget=12;
 for(let step=0;step<budget;step++){
  let best=0,proposal;
  const costs=plan.map((list,i)=>cost(i,list));
  for(let i=0;i<plan.length;i++)for(const x of plan[i]){
   if(x.exact||x.node.terminal)continue;
   for(let j=0;j<plan.length;j++){
    if(!years[j].slots||!years[j].auto||j!==i&&plan[j].length>=years[j].slots)continue;
    const terms=allowed[j].get(x.c.id)||[];
    for(const slot of terms){
     if(slot.units!==x.c.ects||i===j&&x.planTerm===slot.planTerm)continue;
     const next=plan.slice();
     next[i]=plan[i].filter(z=>z!==x);
     next[j]=[...next[j],{...x,...slot,terms}];
     const gain=costs[i]-cost(i,next[i])+(j===i?0:costs[j]-cost(j,next[j]));
     if(gain>best+.001&&valid(next)){best=gain;proposal=next}
    }
   }
  }
  // A single move can unbalance two years even when an exchange
  // between those same years evens out their individual terms.
  if(!proposal)for(let i=0;i<plan.length;i++)for(let j=i+1;j<plan.length;j++){
   for(const a of plan[i])for(const b of plan[j]){
    if(a.exact||b.exact||a.node.terminal||b.node.terminal)continue;
    const toJ=allowed[j].get(a.c.id)||[],toI=allowed[i].get(b.c.id)||[];
    for(const p of toJ)for(const q of toI){
     if(p.units!==a.c.ects||q.units!==b.c.ects)continue;
     const next=plan.slice();
     next[i]=plan[i].map(x=>x===a?{...b,...q,terms:toI}:x);
     next[j]=plan[j].map(x=>x===b?{...a,...p,terms:toJ}:x);
     const gain=costs[i]+costs[j]-cost(i,next[i])-cost(j,next[j]);
     if(gain>best+.001&&valid(next)){best=gain;proposal=next}
    }
   }
  }
  if(!proposal)break;
  plan=proposal;
 }
 return plan.map((list,i)=>list.map((x,j)=>({...x,key:pathKey(i+1,j)})));
}
