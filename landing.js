/* Public landing; the authentication and private game routes remain in main.js. */
const publicLandingMarkup=document.getElementById('publicLanding')?.outerHTML||'';
function gateWasOpened(){try{return sessionStorage.getItem('cercle-public-gate')==='open'}catch(e){return false}}
function setPublicGateOpen(remember=true){
 const root=document.getElementById('publicLanding'),gate=document.getElementById('publicGate');if(!root||!gate)return;
 if(gate.dataset.open==='true')return;
 gate.dataset.open='true';
 for(const link of root.querySelectorAll('[data-open-gate]')){
   link.setAttribute('aria-expanded','true');
   if(link.classList.contains('gate-touch')){link.setAttribute('aria-label','Devenir membre du Cercle');link.querySelector('span').textContent='Devenir membre'}
   else link.textContent='Devenir membre';
 }
 if(remember)try{sessionStorage.setItem('cercle-public-gate','open')}catch(e){}
}
function publicHome(){
 clearInterval(arenaTimer);nav.hidden=true;
 if(!publicLandingMarkup){authPage();return}
 if(!document.getElementById('publicLanding'))v.innerHTML=publicLandingMarkup;
 if(gateWasOpened())setPublicGateOpen(false);
}
v.addEventListener('click',event=>{
 const link=event.target.closest('a[data-open-gate]');if(!link||!link.closest('#publicLanding'))return;
 const gate=document.getElementById('publicGate');if(!gate||gate.dataset.open==='true')return;
 if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 event.preventDefault();setPublicGateOpen();
 // Keep the opening visible when activating from below on smaller screens.
 const position=gate.getBoundingClientRect();
 if(position.top<0||position.bottom>window.innerHeight)gate.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});
if(gateWasOpened())setPublicGateOpen(false);
