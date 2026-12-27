// Personalized data stays in memory. Public cards and comparisons always show the ordinary averages.
let similar=new Map(),matchRequest=0,matchTimer,matchState='idle',sharing=false;
const topicFlag='peerpick.use.topics';
const chosenTopics=()=>[...new Set(p.topics.filter(k=>k!=='other'&&Object.hasOwn(subjects,k)))];
function clearSimilar(){
 clearTimeout(matchTimer);matchRequest++;similar.clear();matchState='idle';sharing=false;
}
function forYou(c){
 if(!inHub()||!scoreOf(c))return null;
 return similar.get(c.id.toUpperCase())||null;
}
const reasonsByGroup={
 topics:'Similar interests',likes:'Shared favorite courses',both:'Similar interests and shared favorites',similar:'Similar students'
};
function peerReason(e,full){
 const group=reasonsByGroup[e.personal.reason];
 const diff=e.community-ratingImpact(e.rating);
 const effect=diff>.05?'raise your match':diff<-.05?'lower your match':'are weighted in your match';
 return full?group+'. Reviews from similar students '+effect+'. The displayed rating is the public average.':group+' · '+(diff>.05?'Stronger match':diff<-.05?'Weaker match':'Reviews weighted');
}
function statusText(){
 if(matchState==='offline')return 'Personalized reviews are unavailable. Using public averages.';
 if(matchState==='loading')return 'Checking for similar reviews…';
 const n=courses.filter(c=>isCandidate(c)&&forYou(c)).length;
 if(n)return n+' '+(n===1?'course uses':'courses use')+' reviews from similar students.';
 if((!access?.useTopics||!chosenTopics().length)&&!reviewList().some(x=>x.mine?.interest>=4))return 'Pick interests or give a course 4 or 5 for interest to refine your matches.';
 return 'No group of three similar reviewers yet. Your own favorite topics can still guide your matches.';
}
function settingsLink(){
 return '<button class="text tasteLink" data-a="tasteSettings">'+ic('peers',16)+uiText('Similar students','Схожі студенти')+'</button>';
}
function matchingPanel(){
 if(!inHub())return '';
 return '<section class="panel tastePanel"><div><h2>Similar students</h2><p>'+statusText()+'</p><p class="fine">Helping others with your preferences is '+(sharing?'on':'off')+'.</p></div><button class="secondary" data-a="tasteSettings">Matching settings</button></section>';
}
function contributionChoice(){
 if(needsReviews())return sharing?'<p class="tasteConsent">'+uiText('Sharing preferences is on. You can turn it off on the rating page.','Поширення інтересів увімкнено. Його можна вимкнути на сторінці оцінювання.')+'</p>':'';
 if(sharing)return '<p class="tasteConsent">'+ic('peers',16)+uiText("Helping similar students · Manage in Reviews","Допомагаю іншим · Налаштування у відгуках")+"</p>";
 return '<label class="tasteConsent"><input type="checkbox" id="helpPeers"><span>'+uiText('Use my favorites'+(access?.useTopics?' and interests':'')+' to help similar students.','Враховувати мої улюблені курси'+(access?.useTopics?' й інтереси':'')+' у підборі для інших.')+'</span></label>';
}
function tasteSettings(){
 if(!inHub())return showConnection();
 const set=reviewList().filter(x=>x.mine?.interest>=4);
 const names=chosenTopics().map(t=>escapeText(subjects[t]));
 const ready=matchState==='ready';
 show('Similar students','<div class="tasteInfo"><p class="outcome" role="status">'+statusText()+'</p>'+
 '<p>Shared favorites count more than interests alone. A favorite is a course you rated 4 or 5 for interest. At least three similar reviewers are needed.</p>'+
 '<label class="tasteOption"><input type="checkbox" id="matchWithTopics" '+(access.useTopics?'checked':'')+'><span><b>Use my interests in this tab</b><small>Send selected topics to PeerPick for matching. Favorites count automatically.</small></span></label>'+
 (ready?'<label class="tasteOption"><input type="checkbox" id="shareTaste" '+(sharing?'checked':'')+' '+(!sharing&&!reviewList().some(x=>x.mine)?'disabled':'')+'><span><b>Help other students with similar tastes</b><small>'+(!sharing&&!reviewList().some(x=>x.mine)?'Available after your first review. ':'')+'Let shared preferences give your reviews more weight. Others see only group summaries. Switch off to remove matching data and keep ratings.</small></span></label>':'<p>Refresh reviews to manage your sharing preference.</p>')+
 '<div class="tasteOverview"><div class="badges">'+(names.map(n=>'<span class="tag">'+n+'</span>').join('')||'No interests selected yet.')+'</div>'+
 (set.length?'<details><summary>Your favorites · '+set.length+'</summary>'+set.map(x=>'<div class="line">'+escapeText(x.title)+'</div>').join('')+'</details>':'<span>No favorites yet</span>')+'</div>'+
 '<p class="warn" id="tasteError" role="status"></p></div>',
 '<button class="text" data-a="peers">Peer reviews</button><button class="secondary" data-a="profile">Edit interests</button><button class="primary" data-a="saveTaste">'+(ready?'Apply settings':'Refresh')+'</button>');
}
async function loadSimilar(action='match',use=access?.useTopics===true,restore=false){
 if(!inHub()||(needsReviews()&&action!=='disable'))return false;
 const owner=access,seq=++matchRequest;
 clearTimeout(matchTimer);similar.clear();matchState='loading';
 try{
  const body={action,topics:use?chosenTopics():[]};
  if(restore&&use&&action==='match'&&!body.topics.length)delete body.topics;
  const out=await requestAPI('/v1/personal',body,true);
  if(seq!==matchRequest||owner!==access||!inHub())return false;
  if(out.minimum!==3||!Array.isArray(out.matches)||typeof out.sharing!=='boolean')throw Error('Unavailable');
  similar=new Map(out.matches.filter(r=>r&&codeOK(r.course)&&Object.hasOwn(reasonsByGroup,r.reason)&&dimensions.every(([k])=>Number.isFinite(r[k])&&r[k]>=1&&r[k]<=5)).map(r=>[r.course,r]));
  sharing=out.sharing;matchState='ready';
  if(restore&&use&&sharing&&!p.topics.length&&Array.isArray(out.savedTopics)){
   p.topics=out.savedTopics.filter(k=>typeof k==='string'&&Object.hasOwn(subjects,k)&&k!=='other');
   if(p.topics.length)save();
  }
  if(sharing&&$('#tasteContribution'))$('#tasteContribution').innerHTML=contributionChoice();
 }catch{
  if(seq!==matchRequest||owner!==access)return false;
  matchState='offline';similar.clear();
 }
 render();
 return matchState==='ready';
}
function interestsChanged(){
 if(!inHub()||!access.useTopics)return;
 clearTimeout(matchTimer);similar.clear();matchRequest++;matchState='loading';
 matchTimer=setTimeout(()=>loadSimilar('update'),300);
}
async function applyTaste(btn){
 const owner=access,field=$('#shareTaste'),use=$('#matchWithTopics').checked;
 const err=$('#tasteError');
 if(btn.disabled||!inHub())return;
 const action=field?(field.checked?(sharing?'update':'enable'):sharing?'disable':'match'):'match';
 btn.disabled=true;
 try{
  const ok=await loadSimilar(action,use);
  if(access!==owner)return;
  if(!ok){err.textContent='Could not confirm preferences. Please try again.';return}
  owner.useTopics=use;
  try{sessionStorage.setItem(authRecord,JSON.stringify(owner))}catch{}
  if(!btn.isConnected)return;
  if(!field)return tasteSettings();
  modal.close();render();msg(sharing?'Preferences saved. Helping similar students.':'Preferences saved. Your reviews now count only toward group summaries for the whole course.');
 }finally{btn.disabled=false}
}
