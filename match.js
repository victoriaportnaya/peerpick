const median=a=>{let s=[...a].sort((x,y)=>x-y);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2};
const medians={};
const gradeConf=g=>g===null ? .82 : .5+.5*g/100;
const blank=()=>({topics:[],past:{},taken:[],reviews:{},saved:[],vs:[],level:"BA"});
function evidence(course,p,peers){
 const hits=course.tags.filter(t=>p.topics.includes(t));
 const met=course.req.filter(k=>Object.hasOwn(p.past,k));
 const missing=course.req.filter(k=>!met.includes(k));
 const prep=met.length?Math.round(100*met.reduce((a,k)=>a+gradeConf(p.past[k]),0)/course.req.length):0;
 const profiles=peers.filter(o=>Object.hasOwn(o.reviews,course.id)).map(o=>{
   const a=[...p.topics,...Object.keys(p.past),...p.taken.filter(t=>t!==course.id)].map((k,i)=>i<p.topics.length?'i:'+k:k);
   const b=[...o.topics,...o.past,...o.taken.filter(t=>t!==course.id)].map((k,i)=>i<o.topics.length?'i:'+k:k);
   let same=a.filter(k=>b.includes(k)).length;
   return {sim:same/(new Set([...a,...b]).size||1),yes:o.reviews[course.id]};
 }).filter(x=>x.sim>=.2);
 const n=profiles.length, yes=profiles.filter(e=>e.yes).length;
 const score=profiles.reduce((a,r)=>a+r.sim*(r.yes?1:-1),0)/(2+profiles.reduce((a,r)=>a+r.sim,0));
 const personalized=p.topics.length||Object.keys(p.past).length||p.taken.length;
 const rank=(hits.length?44+4*(hits.length-1):0)+prep*.38+score*32+Math.min(1,Math.log(1+course.n)/Math.log(151))*6;
 return {hits,met,missing,prep,n,yes,rank,personalized};
}
function parseProfile(input,mode){
 let rows=JSON.parse(input);if(!Array.isArray(rows))rows=rows?.result??rows?.courses;
 if(!Array.isArray(rows))throw Error("Choose a JSON array from My grades or My courses.");
 if(rows.length>2500)throw Error("Please use a smaller file.");
 let past={},taken=new Set(),unknown=0,noMax=0;
 const patterns={lin:/linear algebra|лінійн.*алгебр/i,prob:/probability|ймовірн/i,calc:/^(introduction to )?calculus( i)?$|differential calculus/i,multi:/multivar|several variables|багатьох змінних/i,prog:/^programming|programming (basics|concepts|fundamentals)|python programming|основи програмування/i,analysis:/real analysis|математичн.*аналіз/i,opt:/^optimization (1|i)$|^методи оптимізації (1|і)$/i,geo:/coordinate geometry|analytic(al)? geometry|аналітична геометрія/i,stats:/mathematical statistics|математична статистика/i,diff:/differential equations|диференціальні рівняння/i,eng:/^data engineering concepts$/i,sql:/\bsql\b/i,psy:/^intro(duction)? to psychology|^general psychology/i,micro:/intermediate microeconomics|microeconomics (ii|2)$/i,group:/group theory|^groups(,|$)/i,ring:/rings and modules/i};
 for(const item of rows){
   if(!item||typeof item!=='object'){unknown++;continue}
   const title=String(item.course_name||item.title||"").trim(), code=String(item.discipline_code||"");
   if(item.state && /withdraw|drop|reject|cancel|wait|fail|planned/i.test(item.state)){unknown++;continue}
   let found=false;
   const match=courses.find(c=>c.id===code||c.title.toLowerCase()===title.toLowerCase());
   if(match){taken.add(match.id);found=true}
   for(const [k,re] of Object.entries(patterns))if(re.test(title)){
     const max=Number(item.max_grade)||(mode?100:0),g=Number(item.grade);
     const valid=item.grade!=null&&item.grade!==""&&Number.isFinite(g)&&max>0&&g>=0&&g<=max;
     if(!valid&&item.grade!=null)noMax++;
     if(valid||!Object.hasOwn(past,k))past[k]=valid?Math.round(100*g/max):null;
     found=true;
   }
   if(!found)unknown++;
 }
 return {past,taken:[...taken],unknown,noMax};
}
function validPeer(x){
 const ok=(a,dict)=>Array.isArray(a)&&a.length<=Object.keys(dict).length&&new Set(a).size===a.length&&a.every(k=>typeof k==='string'&&Object.hasOwn(dict,k));
 if(!x||x.version!==1||typeof x.uid!=='string'||!/^[-a-zA-Z0-9]{8,64}$/.test(x.uid)||!ok(x.topics,subjects)||!ok(x.past,skills)||!ok(x.taken,byId)||!x.reviews||Array.isArray(x.reviews)||typeof x.reviews!=='object'||!Object.keys(x.reviews).length||!Object.entries(x.reviews).every(([k,v])=>x.taken.includes(k)&&typeof v==='boolean'))throw Error('Select a PeerPick review file.');
 return {version:1,uid:x.uid,topics:x.topics,past:x.past,taken:x.taken,reviews:x.reviews}
}
function exportPeer(p,uid){return validPeer({version:1,uid,topics:p.topics,past:Object.keys(p.past),taken:p.taken,reviews:p.reviews})}
