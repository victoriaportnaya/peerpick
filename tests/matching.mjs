// Run from the site root with node tests/matching.mjs. All records here are synthetic.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=path=>fs.readFileSync(path,'utf8');
const elements=new Map(),data=new Map(),events={};
for(const m of read('index.html').matchAll(/id="([^"]+)"/g)){
 elements.set('#'+m[1],{value:'',innerHTML:'',open:false,querySelector(){return {}},showModal(){this.open=true},close(){this.open=false},addEventListener(){},classList:{add(){},remove(){}}});
}
const doc={querySelector:s=>elements.get(s),addEventListener:(k,fn)=>events[k]=fn};
const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const ctx=vm.createContext({assert,console,crypto,document:doc,sessionStorage:storage,window:{scrollTo(){}},setTimeout(){},clearTimeout(){},structuredClone});
for(const [,name] of read('index.html').matchAll(/<script src="\.\/([\w.-]+)(?:\?v=\d+)?"/g)){
 vm.runInContext(read(name),ctx,{filename:name});
}
const test=script=>vm.runInContext(script,ctx);
test(`
const row=(discipline_code,title,state='open_for_enrollment',extra={})=>({discipline_code,title,state,ects:4,...extra});
const records=[row('MATH100','Probability and Measure','enrolled'),row('MATH101','Real Analysis','completed'),
 row('CS111','Programming concepts','planned'),row('STAT100','Statistics','pre_enrolled'),row('ECON100','Microeconomics','withdrawn')];
const offer=[row('MATH300','Applied Stochastic Processes'),row('CS200','Python programming'),
 row('ECON200','Corporate Finance'),row('ECON201','Financial Derivatives'),row('MATH100','Already studied'),
 row('DIFFID','  Probability AND measure '),row('CS111','Already planned'),row('STAT100','Already reserved'),
 row('MATH199','Placed','auto_enrolled',{selection:'place'}),row('CS199','Queue',undefined,{wait:1}),
 row('CS190','Requested',undefined,{selection:'request'}),row('CS191','Closed','closed_for_enrollment'),
 row('ECON200','Corporate Finance'),row('ECON205','Corporate Finance'),row('MATH194','Cancelled','cancelled')];
const response={program:{level:'BA'},history:records,electives:{session:'Round <test>',open:false,courses:offer}};
access={token:'example-only',expires:Date.now()+60000,data:response};
reviewStatus='ready';startPicks();
assert.equal(picks.count,2);assert.equal(picks.items.length,4);
assert.equal(courses.filter(isCandidate).length,4);
filterBox();assert(modal.open);modal.close();assert($('#matchPanel').innerHTML.includes('Round closed'));assert(!$('#matchPanel').innerHTML.includes('<test>'));
assert(!('prog' in picks.past));assert.equal(picks.past.prob,null);
assert.deepEqual(p.past,{});
const cards=()=>$('#cards').innerHTML;
const first=()=>cards().match(/data-a="detail" data-k="([^"]+)"/)[1];
assert.equal(first(),'MATH300');assert(cards().includes('Probability and Measure'));
assert(!cards().includes('Already studied'));assert(!cards().includes('Already reserved'));
assert(!cards().includes('Already planned'));assert(!cards().includes('Requested'));
assert(!cards().includes('Peer ratings'));assert(!cards().includes('undefined'));
assert(picks.excluded(byId['PP-043']));
matchClick('instantTopic','code');assert.equal(first(),'CS200');
assert(!sessionStorage.getItem(dataKey).includes('MATH100'));
assert(!sessionStorage.getItem(dataKey).includes('Applied Stochastic Processes'));
assert(!sessionStorage.getItem(dataKey).includes('example-only'));
matchClick('instantTopic','code');
const positive={overall:5,interest:5,difficulty:5,workload:4,usefulness:5};
const negative={overall:1,interest:1,difficulty:1,workload:1,usefulness:1};
const base=ev(byId.CS200).rank;
averages.set('CS200',positive);assert.equal(ev(byId.CS200).rank,base+16);
averages.set('CS200',negative);assert.equal(ev(byId.CS200).rank,base-16);
averages.clear();matchClick('instantTopic','econ');
averages.set('PP-016',positive);averages.set('PP-003',negative);averages.set('PP-001',negative);render();
assert.equal(first(),'ECON200');assert(cards().includes('Peer ratings'));
assert.equal(ev(byId.ECON200).rating.overall,5);
const before=ev(byId.ECON200).rank;
peers.push({topics:['econ'],past:['prob','analysis'],taken:['PP-016'],reviews:{'PP-016':true}});
assert(ev(byId.ECON200).rank>before);
detail('ECON200');assert(modal.innerHTML.includes('Why this course?'));modal.close();
p.saved.push('CS200');save();startPicks();assert.equal(courses.filter(c=>c.id==='CS200').length,1);
resetConnection();render();assert(!picks);assert(byId.CS200);assert(!byId.MATH300);assert.deepEqual(p.past,{});
assert.equal(p.topics[0],'econ');assert(!$('#cards').innerHTML.includes('Probability and Measure ·'));
access={token:'example-only',expires:Date.now()+60000,data:{history:records}};
startPicks();assert(!picks.fromRound);assert(!cards().includes('PP-043'));assert($('#matchPanel').innerHTML.includes('Update Hub access'));
access.data={};startPicks();assert(cards().length);assert($('#matchPanel').innerHTML.includes('Course history not shared'));
access.data={history:[],electives:{session:'Future',open:true,courses:[row('ABC10','No available places','closed_for_enrollment')]}};
startPicks();assert.equal(courses.filter(isCandidate).length,0);assert(!cards().includes('PP-001'));
resetConnection();render();
console.log('PASS recommendations, enrollment states, title aliases, interests, ratings, peer votes, privacy, missing permissions, sign-out and reuse.');
`);
