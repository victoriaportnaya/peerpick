// Only the registered Pages callback handles a Hub response. Never log the query.
(async()=>{
 const query=new URLSearchParams(window.location.search);
 window.history.replaceState(null,'','/peerpick/kse.html');
 const go=reason=>window.location.replace('./#hub='+reason);
 const key=/^[a-zA-Z0-9_-]{43}$/;
 const single=name=>query.getAll(name).length===1?query.get(name):null;
 try{
  const state=single('state'),verifier=sessionStorage.getItem('peerpick.hub.proof');
  const expected=sessionStorage.getItem('peerpick.hub.state');
  if(!expected||!key.test(expected)||expected!==state||!key.test(verifier||''))return go('invalid');
  const declined=query.has('error');
  if(declined?(query.has('code')||!single('error')):!single('code'))return go('invalid');
  sessionStorage.removeItem('peerpick.hub.state');
  const res=await fetch('https://peerpick-kse.ikucha.chatgpt.site/v1/complete',{
   method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
   body:JSON.stringify({state,verifier,declined,code:declined?'':single('code')}),
   credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
   signal:AbortSignal.timeout(65000)
  });
  if(!res.ok)return go(res.status===403?'invalid':'failed');
  const {result}=await res.json();
  go(typeof result==='string'&&(key.test(result)||['declined','busy','ineligible','failed'].includes(result))?result:'failed');
 }catch{go('failed')}
})();
