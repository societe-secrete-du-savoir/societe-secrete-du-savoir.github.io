
/* Les Confessions du Cercle — party mode, independent of quiz prestige. */
const confessionMoods={all:'Toutes les ambiances',bon:'Bon enfant',filtre:'Sans filtre',discorde:'La Discorde'};
function isConfessionCode(code){return /^S[A-Z0-9]{5}$/.test(String(code).trim().toUpperCase())}
function confessionStorage(code){return 'cercle-confession-guest-'+code}
function confessionToken(code){try{return sessionStorage.getItem(confessionStorage(code))}catch(e){return null}}
function rememberConfessionToken(code,token){try{sessionStorage.setItem(confessionStorage(code),token)}catch(e){}}
function confessionsMenu(){
 if(!user){conclaveGuestEntry();return}
 clearInterval(arenaTimer);msg('');
 v.innerHTML='<section class="conf-panel"><small>LE CONCLAVE · LES CONFESSIONS</small><h2>Qui serait le plus… ?</h2><p>Les vérités se murmurent, le verdict se révèle. Écrivez un prénom ou un pseudo, même absent du salon.</p><form id="confCreate"><fieldset class="conf-moods"><legend>Choisissez l’ambiance</legend>'+
 [['all','Toutes les ambiances','Un mélange de surprises, de rires et de petits dossiers.'],['bon','Bon enfant','Situations absurdes et complicité.'],['filtre','Sans filtre','Petits travers, vérités et rivalités.'],['discorde','La Discorde','De quoi faire débattre toute la table.']].map(([key,title,desc])=>'<label class="conf-mood"><input type="radio" name="mood" value="'+key+'" '+(key==='all'?'checked':'')+'><span><strong>'+title+'</strong><small>'+desc+'</small></span></label>').join('')+
 '</fieldset><label>Nombre de manches<select name="n">'+[10,20,30,50].map(n=>'<option '+(n===20?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>Temps pour écrire<select name="seconds">'+[20,30,45,60].map(n=>'<option value="'+n+'" '+(n===30?'selected':'')+'>'+n+' secondes</option>').join('')+'</select></label><p class="conf-note">2 à 20 personnes. Les votes sont secrets, les résultats collectifs. Aucune incidence sur votre prestige. Chacun peut passer une question.</p><button class="primary">Ouvrir les Confessions</button></form><button type="button" onclick="conclaveMenu()">Retour au Conclave</button></section>';
 form('confCreate',async d=>confessionsOpen(await rpc('confessions',{p_action:'create',p_mood:d.mood,p_n:Number(d.n),p_seconds:Number(d.seconds)})));
}
async function confessionsJoin(code,name=null){
 code=String(code).trim().toUpperCase();
 const params={p_action:'join',p_code:code};
 if(!user){params.p_name=name;params.p_token=confessionToken(code)}
 let state;
 try{state=await rpc('confessions',params)}catch(e){
   if(!user&&params.p_token&&String(e.message||e).includes('Session invitée invalide')){
     try{sessionStorage.removeItem(confessionStorage(code))}catch(ignore){}
     params.p_token=null;state=await rpc('confessions',params);
   }else throw e;
 }
 if(state.guest_token)rememberConfessionToken(code,state.guest_token);
 confessionsOpen(state);
}
function confessionResultBars(results){
 if(!results||!results.length)return '<p class="conf-note">Aucun prénom soumis pour cette manche.</p>';
 const best=Number(results[0].count);
 return '<div class="conf-bars">'+results.map((r,i)=>{
   const p=Math.min(100,Math.max(0,Number(r.percent)||0));
   return '<div class="conf-result '+(Number(r.count)===best?'conf-leading':'')+'" style="--delay:'+Math.min(i*120,720)+'ms"><div class="conf-result-head"><strong>'+esc(r.name)+'</strong><span>'+p.toLocaleString('fr-FR',{maximumFractionDigits:1})+' % <small>('+Number(r.count)+')</small></span></div><div class="conf-track"><div class="conf-fill" style="--percent:'+p+'%"></div></div></div>';
 }).join('')+'</div>';
}
function confessionWrappedData(history){
 const valid=(history||[]).filter(r=>!r.skipped&&Array.isArray(r.results)&&r.results.length);
 const totals=new Map();
 let voteCount=0;
 for(const r of valid)for(const item of r.results){
    const key=String(item.key);const previous=totals.get(key)||{name:item.name,count:0};
    previous.count+=Number(item.count)||0;totals.set(key,previous);voteCount+=Number(item.count)||0;
 }
 const ranked=[...totals.values()].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'fr'));
 const first=ranked.length?ranked.filter(x=>x.count===ranked[0].count):[];
 const opinions=valid.filter(r=>Number(r.votes_count)>=2);
 const consensus=[...opinions].sort((a,b)=>Number(b.results[0].percent)-Number(a.results[0].percent)||Number(b.votes_count)-Number(a.votes_count)||a.pos-b.pos)[0]||null;
 const divided=opinions.filter(r=>r.results.length>1).sort((a,b)=>Number(a.results[0].percent)-Number(b.results[0].percent)||b.results.length-a.results.length||a.pos-b.pos)[0]||null;
 return {valid,ranked,first,consensus,divided,voteCount,skipped:(history||[]).filter(r=>r.skipped).length};
}
function confessionWrapped(root,state){
 const history=state.history||[], data=confessionWrappedData(history);
 const titleNames=items=>items.map(x=>esc(x.name)).join(' · ');
 const winnerNames=round=>titleNames(round.results.filter(x=>Number(x.count)===Number(round.results[0].count)));
 const per=round=>Number(round.results[0].percent).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %';
 const stats='<div class="conf-stat-grid"><div><strong>'+history.length+'</strong><small>manches</small></div><div><strong>'+data.voteCount+'</strong><small>votes scellés</small></div><div><strong>'+data.ranked.length+'</strong><small>noms cités</small></div></div>';
 const pages=[
 '<div class="conf-wrapped-emblem" aria-hidden="true">✦</div><small>LES ANNALES DU CERCLE</small><h2>Le Grand Registre<br>des Confessions</h2><p>Une assemblée, des secrets, des verdicts. Le Cercle a parlé.</p>'+stats+'<p class="conf-note">Les résultats de votre soirée, à découvrir ensemble.</p>',
 '<div class="conf-wrapped-emblem" aria-hidden="true">♛</div><small>LE NOM SUR TOUTES LES LÈVRES</small><h2>'+ (data.first.length?titleNames(data.first):'Le silence du Cercle')+'</h2><p>'+(data.first.length?'<strong class="conf-big">'+data.first[0].count+'</strong> citations'+(data.first.length>1?' chacun · ex æquo':' au cours de la soirée'):'Aucun vote exprimé.')+'</p><p>Le registre n’oublie pas les noms qui reviennent le plus souvent.</p>',
 '<div class="conf-wrapped-emblem" aria-hidden="true">✧</div><small>LE VERDICT LE PLUS UNANIME</small>'+(data.consensus?'<h2>'+winnerNames(data.consensus)+'</h2><strong class="conf-big">'+per(data.consensus)+'</strong><p>'+esc(data.consensus.question)+'</p>'+confessionResultBars(data.consensus.results):'<h2>Pas de verdict collectif</h2><p>Il faut au moins deux votes exprimés dans une manche.</p>'),
 '<div class="conf-wrapped-emblem" aria-hidden="true">⚖</div><small>LA PLUS GRANDE DISCORDE</small>'+(data.divided?'<h2>Les avis se divisent</h2><p>'+esc(data.divided.question)+'</p>'+confessionResultBars(data.divided.results):'<h2>Les Annales sont muettes</h2><p>Aucun vote divisé à comparer.</p>'),
 '<div class="conf-wrapped-emblem" aria-hidden="true">◎</div><small>LE REGISTRE SCELLÉ</small><h2>Les révélations de la soirée</h2>'+stats+
 (data.ranked.length?'<h3>Les noms les plus cités</h3><ol class="conf-ranking">'+data.ranked.map(x=>'<li><span>'+esc(x.name)+'</span><strong>'+x.count+' vote'+(x.count>1?'s':'')+'</strong></li>').join('')+'</ol>':'')+
 '<details class="conf-annals"><summary>Relire toutes les Confessions</summary>'+history.map(r=>'<article><small>MANCHE '+Number(r.pos)+'</small><h3>'+esc(r.question)+'</h3>'+(r.skipped?'<p>Manche passée par l’hôte.</p>':confessionResultBars(r.results))+'</article>').join('')+'</details><p class="conf-note">Les Annales restent dans ce salon. Aucun prestige attribué. Aucun vote individuel affiché.</p>'
 ];
 let step=0;
 function draw(){
   root.innerHTML='<div class="conf-wrap"><div class="conf-wrap-progress" aria-label="Page '+(step+1)+' sur '+pages.length+'">'+pages.map((_,i)=>'<span class="'+(i<=step?'is-read':'')+'"></span>').join('')+'</div><div class="conf-wrapped-page" tabindex="-1">'+pages[step]+'</div><div class="conf-wrap-actions"><button type="button" data-prev '+(step===0?'disabled':'')+'>Précédent</button><small>'+(step+1)+' / '+pages.length+'</small><button type="button" class="primary" data-next>'+(step===pages.length-1?'Relire':'Révéler la suite')+'</button></div></div>';
   root.querySelector('[data-prev]').onclick=()=>{if(step>0){step--;draw();root.querySelector('.conf-wrapped-page').focus()}};
   root.querySelector('[data-next]').onclick=()=>{step=(step+1)%pages.length;draw();root.querySelector('.conf-wrapped-page').focus()};
 }
 draw();
}
function confessionsOpen(initial){
 clearInterval(arenaTimer);msg('');
 v.innerHTML='<section id="confRoom" class="conf-panel"></section><button id="leaveConf" type="button">Quitter le salon</button>';
 const root=document.getElementById('confRoom');let state=initial,renderKey='',timer,pendingPoll=null,actionBusy=false,guestExtra=false,errors=0;
 const token=initial.guest_token||null;
 document.getElementById('leaveConf').onclick=()=>{clearInterval(timer);user?conclaveMenu():conclaveGuestEntry()};
 function payload(action,extra={}){return {p_action:action,p_code:initial.code,...(token?{p_token:token}:{}),...extra}}
 function button(text,action,extra={},secondary=false){
    const b=document.createElement('button');b.type='button';b.textContent=text;if(!secondary)b.className='primary';b.onclick=()=>act(action,extra,b);return b;
 }
 function apply(s){if(!root.isConnected)return;state=s;draw()}
 async function act(action,extra={},b=null){
   if(actionBusy||!root.isConnected)return;actionBusy=true;if(b)b.disabled=true;msg('');
   try{if(pendingPoll)await pendingPoll;if(!root.isConnected)return;apply(await rpc('confessions',payload(action,extra)))}
   catch(e){if(root.isConnected)fail(e)}
   finally{actionBusy=false;if(b&&b.isConnected)b.disabled=false}
 }
 function poll(){
   if(!root.isConnected){clearInterval(timer);return}
   if(actionBusy||pendingPoll||state.phase==='finished')return;
   pendingPoll=(async()=>{try{apply(await rpc('confessions',payload('state')));errors=0;const warning=root.querySelector('.conf-network');if(warning)warning.hidden=true}catch(e){errors++;const warning=root.querySelector('.conf-network');if(warning&&errors>=3){warning.hidden=false;warning.textContent='Connexion interrompue. Nouvelle tentative…'}}finally{pendingPoll=null}})();
 }
 function draw(){
   const s=state;
   const key=s.phase==='lobby'?s.phase+JSON.stringify(s.players):s.phase+':'+s.pos+':'+s.submitted;
   if(renderKey!==key){
     renderKey=key;
     root.innerHTML='<small>LES CONFESSIONS DU CERCLE · '+esc(s.code)+'</small><p class="conf-network" role="status" hidden></p>';
     if(s.phase==='lobby'){
       root.innerHTML+='<h2>Salle des murmures</h2><p>Partagez le code du salon avec vos complices.</p><div class="conf-code">'+esc(s.code)+'</div><p>'+esc(confessionMoods[s.mood])+' · '+s.n+' manches · '+s.seconds+' s</p><p><strong>'+s.players.length+' / 20 joueurs</strong></p>';
       root.append(conclaveShare(s.code));
       const ul=document.createElement('ul');ul.className='conf-players';for(const p of s.players){const li=document.createElement('li');li.textContent=p.name+(p.host?' · Hôte':'');ul.append(li)}root.append(ul);
       if(s.host){const start=button('Sceller l’assemblée et commencer','start');start.disabled=s.players.length<2;root.append(start)}else root.insertAdjacentHTML('beforeend','<p>En attente de l’hôte…</p>');
     }else if(s.phase==='question'){
       root.innerHTML+='<p class="conf-round-label">MANCHE '+s.pos+' / '+s.n+'</p><progress class="conf-time" max="'+s.seconds+'" value="'+s.remaining+'"></progress><p class="conf-live" role="status"></p><h2 class="conf-prompt">'+esc(s.question)+'</h2>';
       if(s.submitted)root.insertAdjacentHTML('beforeend','<div class="conf-sealed"><span aria-hidden="true">✦</span><strong>Votre vote est scellé</strong><p>En attente du verdict collectif.</p></div>');
       else{
          const f=document.createElement('form');f.innerHTML='<label for="confVote">Prénom ou pseudo libre</label><input id="confVote" name="name" type="text" maxlength="40" required autocomplete="off" placeholder="Écrivez un prénom…"><p class="conf-note">Même si la personne est absente. Votre vote reste secret.</p><button class="primary" type="submit">Sceller mon vote</button>';
          f.onsubmit=e=>{e.preventDefault();const name=f.elements.name.value.trim();if(name)act('vote',{p_pos:s.pos,p_vote:name},f.querySelector('button'))};
          root.append(f,button('Je passe cette question','abstain',{p_pos:s.pos},true));
       }
       if(s.host)root.append(button('Passer la manche pour tous','skip',{p_pos:s.pos},true));
     }else if(s.phase==='review'){
       root.innerHTML+='<p class="conf-round-label">MANCHE '+s.pos+' / '+s.n+'</p><h2>Le verdict du Cercle</h2><h3>'+esc(s.question)+'</h3>';
       if(s.skipped)root.insertAdjacentHTML('beforeend','<p>Cette manche a été passée par l’hôte.</p>');
       else root.insertAdjacentHTML('beforeend','<p>'+Number(s.answered)+' vote'+(s.answered===1?'':'s')+' exprimé'+(s.answered===1?'':'s')+' · Anonymes</p>'+confessionResultBars(s.results));
       if(s.host)root.append(button(s.pos===s.n?'Ouvrir le Grand Registre':'Confession suivante','next',{p_pos:s.pos}));else root.insertAdjacentHTML('beforeend','<p>En attente de la suite…</p>');
     }else if(s.phase==='finished'){
       clearInterval(timer);confessionWrapped(root,s);
       if(token&&!guestExtra){guestExtra=true;guestDiscovery()}
     }
   }
   if(s.phase==='question'){
     const p=root.querySelector('.conf-live');if(p)p.textContent=s.remaining+' s · '+s.answered+'/'+s.players.length+' votes scellés';
     const progress=root.querySelector('.conf-time');if(progress)progress.value=s.remaining;
   }
 }
 draw();
 if(initial.phase!=='finished'){timer=setInterval(poll,1200);arenaTimer=timer}
}
