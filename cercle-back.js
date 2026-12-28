/* Navigation du Cercle : only safe screens can be revisited; never replay a submitted answer. */
function installCercleBack(){
 const bar=document.getElementById('cercleBackBar'),button=document.getElementById('cercleBackButton');
 if(!bar||!button||bar.dataset.installed==='true')return;
 bar.dataset.installed='true';
 const routes={
  publicHome:{root:true},home:{root:true},
  authPage:{parent:'publicHome'},authMailPage:{parent:'authPage'},authRecoveryPage:{locked:true},
  playHub:{parent:'home'},quiz:{parent:'playHub'},quizSummary:{parent:'quiz',temporary:true},
  conclaveMenu:{parent:'playHub'},conclaveGuestEntry:{parent:'publicHome'},confessionsMenu:{parent:'conclaveMenu'},
  conclaveOpen:{parent:'conclaveMenu',temporary:true,game:true},confessionsOpen:{parent:'confessionsMenu',temporary:true,game:true},
  arena:{parent:'playHub'},arenaRanking:{parent:'arena'},arenaQuestion:{parent:'arena',temporary:true,game:true},arenaResult:{parent:'arena'},
  symbiosis:{parent:'playHub'},symRound:{parent:'symbiosis',temporary:true,game:true},symReview:{parent:'symbiosis'},
  cabinetEnigmes:{parent:'playHub'},cabinetOpen:{parent:'cabinetEnigmes',temporary:true},
  miniGames:{parent:'playHub'},arcaneMenu:{parent:'miniGames'},arcaneTutorial:{parent:'arcaneMenu'},arcaneBot:{parent:'arcaneMenu',temporary:true,game:true},arcMultiMenu:{parent:'arcaneMenu'},arcMultiOpen:{parent:'arcMultiMenu',temporary:true,game:true},miniMemberGames:{parent:'miniGames'},miniTutorial:{parent:'miniGames'},miniOpen:{parent:'miniMemberGames',temporary:true,game:true},miniBot:{parent:'miniGames',temporary:true,game:true},
  ranking:{parent:'home'},monthlyPantheon:{parent:'home'},monthlyChampions:{parent:'monthlyPantheon'},
  alliance:{parent:'home'},memberCard:{parent:'home'},portraitPage:{parent:'memberCard'},memberDirectory:{parent:'memberCard'},publicMemberCard:{parent:'memberDirectory'},
  notificationPage:{parent:'home'},missivePage:{parent:'home'},archives:{parent:'home'},iconotheque:{parent:'archives'},rulesPage:{parent:'home'}
 };
 const rootFor=()=>user&&profile?'home':'publicHome';
 const ownerFor=()=>user?.id||'public';
 let current=null,trail=[],owner=null,restoring=false,busy=false;
 function key(name,args){
  switch(name){
   case 'authPage':return name+':'+Boolean(args[0]);
   case 'authMailPage':return name+':'+(args[0]||'recover');
   case 'ranking':return name+':'+Boolean(args[0]);
   case 'publicMemberCard':return name+':'+String(args[0]?.id||'');
   case 'arenaResult':case 'symReview':return name+':'+String(args[0]||'');
   default:return name;
  }
 }
 function entry(name,args=[]){return {name,args,key:key(name,args)}}
 function fallback(from){
  let name=routes[from?.name]?.parent||rootFor();
  if(!user||!profile){
   if(from?.name==='conclaveOpen'||from?.name==='confessionsOpen')name='conclaveGuestEntry';
   if(name!=='authPage'&&name!=='conclaveGuestEntry'&&name!=='publicHome')name='publicHome';
  }
  return entry(name);
 }
 function previous(){return trail[trail.length-1]||fallback(current)}
 function visible(){
  const blocked=v.querySelector('#profile,#authRecovery');
  bar.hidden=!current||!!routes[current.name]?.root||!!routes[current.name]?.locked||!!blocked||!!v.querySelector('#publicLanding');
 }
 function visit(name,args){
  const next=entry(name,args),nextOwner=ownerFor();
  if(nextOwner!==owner){owner=nextOwner;trail=[];current=null}
  if(restoring){current=next;visible();return}
  if(routes[name].root||routes[name].locked){trail=[];current=next;visible();return}
  if(current?.key===next.key){current=next;visible();return}
  let index=-1;for(let i=trail.length-1;i>=0;i--){if(trail[i].key===next.key){index=i;break}}
  if(index>=0){trail=trail.slice(0,index);}
  else if(current&&!routes[current.name]?.temporary&&!routes[current.name]?.locked){
    trail.push(current);if(trail.length>30)trail.shift();
  }
  current=next;visible();
 }
 function activeGame(){
  if(current?.name==='quiz')return !!quizRun;
  if(!routes[current?.name]?.game)return false;
  if(current.name==='conclaveOpen')return !v.querySelector('.conclave-podium');
  if(current.name==='confessionsOpen')return !v.querySelector('.conf-wrap');
  return true;
 }
 async function goBack(){
  if(busy||bar.hidden||!current)return;
  if(activeGame()&&!window.confirm('Revenir en arrière ? Vos réponses validées restent enregistrées, mais une partie en cours peut continuer pendant votre absence.'))return;
  busy=true;
  const target=previous();
  if(trail.length)trail.pop();
  clearInterval(arenaTimer);arenaTimer=null;
  if(typeof miniTimer!=='undefined'){clearInterval(miniTimer);miniTimer=null}
  quizRun=null;
  if(typeof pactVersion!=='undefined')pactVersion++;
  if(typeof closeMenu==='function')closeMenu();
  msg('');
  try{
   restoring=true;current=target;
   if(typeof window[target.name]!=='function'){current=null;window[rootFor()]();return}
   let result;try{result=window[target.name](...target.args)}finally{restoring=false}
   await result;
   if(current?.key!==target.key)return;
   window.scrollTo({top:0,behavior:'auto'});
   if(!bar.hidden)button.focus({preventScroll:true});
  }catch(e){fail(e)}
  finally{restoring=false;busy=false;visible()}
 }
 for(const name of Object.keys(routes)){
  const original=window[name];if(typeof original!=='function')continue;
  window[name]=function(...args){
   // ranking() delegates to monthlyPantheon(); track only the final route.
   if(name==='ranking'&&args.length===0&&typeof window.monthlyPantheon==='function')return original.apply(this,args);
   // Leaving the solo quiz invalidates pending responses before rendering another screen.
   if(name!=='quiz'&&name!=='quizSummary')quizRun=null;
   visit(name,args);const result=original.apply(this,args);visible();return result;
  };
 }
 button.addEventListener('click',goBack);
 new MutationObserver(visible).observe(v,{childList:true});
 visible();
}
