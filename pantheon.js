/* Panthéon du mois. Les points et les dates sont calculés exclusivement par le serveur. */
let monthlyPantheonWake,monthlyPantheonClock;
function pantheonMonthLabel(iso){
 const date=new Date(iso+'T12:00:00Z');
 if(Number.isNaN(date.getTime()))return '';
 return new Intl.DateTimeFormat('fr-FR',{month:'long',year:'numeric',timeZone:'Europe/Paris'}).format(date);
}
function pantheonPoints(n){return Number(n||0).toLocaleString('fr-FR')}
function pantheonMemberLink(row){return memberRankLink(row.user_id,row.username,monthlyPantheon)}
function monthlyPodium(rows){
 const podium=document.createElement('div');podium.className='monthly-podium';podium.setAttribute('aria-label','Podium du mois');
 for(const rank of [2,1,3]){
  const row=rows.find(x=>Number(x.rank)===rank);if(!row)continue;
  const card=document.createElement('article');
  card.className='monthly-podium-place';card.dataset.place=String(rank);
  if(row.user_id===user?.id)card.classList.add('monthly-own-place');
  const portrait=document.createElement('div');portrait.className='monthly-podium-portrait';
  // Intentionally keep the member's permanent grade, never use monthly prestige for the grade.
  if(row.user_id)portrait.append(portraitNode(row.user_id,row.username));else {const faded=document.createElement('span');faded.textContent='✦';portrait.append(faded);}
  if(rank===1){
   const ornament=document.createElement('div');ornament.className='monthly-champion-ornament';ornament.setAttribute('aria-hidden','true');
   ornament.innerHTML='<span class="monthly-crown">♛</span><span class="monthly-laurel monthly-laurel-left">❧</span><span class="monthly-laurel monthly-laurel-right">❧</span>';
   portrait.append(ornament);
  }
  const name=document.createElement('div');name.className='monthly-podium-name';if(row.user_id)name.append(pantheonMemberLink(row));else name.textContent=row.username;
  const points=document.createElement('strong');points.className='monthly-podium-score';points.textContent=pantheonPoints(row.total_points);
  const pts=document.createElement('span');pts.className='monthly-podium-unit';pts.textContent='prestige';
  const base=document.createElement('div');base.className='monthly-podium-step';base.innerHTML='<strong>'+rank+'</strong><span>'+(rank===1?'Premier du mois':rank===2?'Deuxième':'Troisième')+'</span>';
  card.append(portrait,name,points,pts,base);podium.append(card);
 }
 return podium;
}
async function monthlyPantheon(){
 clearInterval(arenaTimer);clearTimeout(monthlyPantheonWake);clearInterval(monthlyPantheonClock);quizRun=null;msg('');
 v.innerHTML='<small>REGISTRE DES DISTINCTIONS</small><h2>Le Panthéon</h2><div class="pantheon-tabs" role="group" aria-label="Classements"><button class="primary" type="button" aria-pressed="true" onclick="monthlyPantheon()">Mensuel</button><button type="button" onclick="ranking(false)">Éternel</button><button type="button" onclick="ranking(true)">Concordat</button><button type="button" onclick="arenaRanking()">Élo</button></div><div id="monthlyPantheonBody" aria-busy="true"><p role="status">Consultation du registre mensuel…</p></div>';
 const root=document.getElementById('monthlyPantheonBody');const uid=user?.id;
 try{
  const result=await rpc('get_monthly_pantheon');
  if(!root.isConnected||user?.id!==uid)return;
  if(!result||!Array.isArray(result.rows)||!result.month)throw Error('Le registre mensuel est indisponible.');
  const rows=result.rows,month=pantheonMonthLabel(result.month),next=new Date(result.next_reset_at);
  root.textContent='';root.setAttribute('aria-busy','false');root.dataset.resetAt=result.next_reset_at||'';
  const head=document.createElement('div');head.className='monthly-heading';
  const title=document.createElement('h3');title.textContent='Saison de '+month;
  const note=document.createElement('p');note.textContent='Chaque premier du mois à 18 h (heure de Paris), le Panthéon couronne ses vainqueurs et ouvre une nouvelle saison. Seul le prestige gagné pendant la saison compte ici : votre prestige et votre classement éternels restent acquis.';
  const reset=document.createElement('p');reset.className='monthly-reset';
  reset.textContent=Number.isFinite(next.getTime())?'Clôture : '+new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'}).format(next)+' à 18 h (heure de Paris).':'Clôture le premier du mois à 18 h (heure de Paris).';
  const countdown=document.createElement('div');countdown.className='monthly-countdown';countdown.setAttribute('role','timer');countdown.setAttribute('aria-label','Temps restant avant la clôture');
  const units=['Jours','Heures','Minutes','Secondes'];
  const numbers=units.map(unit=>{const cell=document.createElement('div');const number=document.createElement('strong');number.textContent='—';const label=document.createElement('span');label.textContent=unit;cell.append(number,label);countdown.append(cell);return number});
  const initial=Date.parse(result.next_reset_at)-Date.parse(result.server_now),started=performance.now();
  function tick(){
   if(!root.isConnected||user?.id!==uid){clearInterval(monthlyPantheonClock);return;}
   if(!Number.isFinite(initial))return;
   const seconds=Math.max(0,Math.ceil((initial-(performance.now()-started))/1000));
   [Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60].forEach((value,i)=>numbers[i].textContent=String(value).padStart(2,'0'));
   if(seconds===0){clearInterval(monthlyPantheonClock);monthlyChampionsExpires=0;monthlyPantheonWake=setTimeout(()=>{if(root.isConnected&&user?.id===uid)monthlyPantheon()},1200)}
  }
  head.append(title,note,reset,countdown);root.append(head);tick();monthlyPantheonClock=setInterval(tick,1000);
  const latest=document.createElement('div');latest.className='monthly-latest-champion';latest.hidden=true;root.append(latest);renderLatestMonthlyChampion(latest);
  if(rows.length){
   root.append(monthlyPodium(rows));
   if(rows.length>3){
    const label=document.createElement('h3');label.className='monthly-list-title';label.textContent='Suite du classement';root.append(label);
    const table=document.createElement('table');table.className='monthly-table';
    table.innerHTML='<thead><tr><th scope="col">Rang</th><th scope="col">Membre</th><th scope="col">Prestige du mois</th></tr></thead><tbody></tbody>';
    const body=table.querySelector('tbody');
    for(const row of rows.slice(3)){
     const tr=body.insertRow();if(row.user_id===uid)tr.classList.add('monthly-own-place');
     tr.insertCell().textContent=row.rank;
     const name=tr.insertCell();name.append(portraitNode(row.user_id,row.username),pantheonMemberLink(row),pactLabel(row.user_id));
     const points=tr.insertCell();points.textContent=pantheonPoints(row.total_points);
    }
    root.append(table);pactLabels(root).catch(()=>{});
   }
   const tie=document.createElement('p');tie.className='monthly-tie';tie.textContent='En cas d’égalité de prestige, le nombre de bonnes réponses départage les membres, puis le pseudonyme.';root.append(tie);
  }else{
   const empty=document.createElement('div');empty.className='monthly-empty';
   const seal=document.createElement('span');seal.setAttribute('aria-hidden','true');seal.textContent='✦';
   const heading=document.createElement('h3');heading.textContent='Le podium vous attend';
   const message=document.createElement('p');message.textContent='Le nouveau mois commence. Gagnez vos premiers points de prestige pour inscrire votre nom au Panthéon mensuel.';
   empty.append(seal,heading,message);arenaButton(empty,'Commencer une épreuve',quiz).classList.add('primary');root.append(empty);
  }
  const history=document.createElement('section');history.className='monthly-history';const historyTitle=document.createElement('h3');historyTitle.textContent='Palmarès des saisons';history.append(historyTitle);
  const archives=Array.isArray(result.archives)?result.archives:[];
  if(!archives.length){const p=document.createElement('p');p.textContent='Le premier podium sera inscrit ici à la clôture de la saison.';history.append(p);}
  for(const season of archives){const details=document.createElement('details');const summary=document.createElement('summary');summary.textContent='Saison de '+pantheonMonthLabel(season.month);details.append(summary);if(season.rows?.length)details.append(monthlyPodium(season.rows));else{const p=document.createElement('p');p.textContent='Aucun membre classé cette saison.';details.append(p)}history.append(details)}
  root.append(history);arenaButton(root,'Actualiser',monthlyPantheon);
  // During the first two minutes of a season, refresh for the server-side archived podium.
  const sinceBoundary=Date.parse(result.server_now)-Date.parse(result.season_start_at);
  if(Number.isFinite(sinceBoundary)&&sinceBoundary>=0&&sinceBoundary<120000)monthlyPantheonWake=setTimeout(()=>{if(root.isConnected&&user?.id===uid){monthlyChampionsExpires=0;monthlyPantheon()}},15000);
 }catch(e){if(root.isConnected){root.setAttribute('aria-busy','false');root.textContent='Le classement mensuel est indisponible.';arenaButton(root,'Réessayer',monthlyPantheon);fail(e)}}
}
document.addEventListener('visibilitychange',()=>{
 const root=document.getElementById('monthlyPantheonBody');
 if(!document.hidden&&root?.dataset.resetAt)monthlyPantheon();
});
/* Closed-season champion title and reversible portrait preference. */
let monthlyChampionsCache=null,monthlyChampionsPending=null,monthlyChampionsUid=null,monthlyChampionsExpires=0;
function seasonRankTitle(rank){return Number(rank)===1?'Souverain du mois':Number(rank)===2?'Lauréat d’argent':'Lauréat de bronze'}
function championTitle(row){return row?(row.months?.length?'Souverain du mois · '+pantheonMonthLabel(row.months[0]):seasonRankTitle(row.latest_rank)+' · '+pantheonMonthLabel(row.latest_month)):''}
function monthlyChampions(){
 const uid=user?.id;if(!uid)return Promise.resolve(new Map());
 if(monthlyChampionsUid!==uid){monthlyChampionsUid=uid;monthlyChampionsCache=null;monthlyChampionsPending=null;monthlyChampionsExpires=0}
 if(monthlyChampionsCache&&Date.now()<monthlyChampionsExpires)return Promise.resolve(monthlyChampionsCache);
 if(monthlyChampionsPending)return monthlyChampionsPending;
 const request=rpc('get_monthly_champions').then(rows=>{
  const result=new Map((Array.isArray(rows)?rows:[]).map(r=>[r.user_id,r]));
  if(user?.id===uid&&monthlyChampionsUid===uid){monthlyChampionsCache=result;monthlyChampionsExpires=Date.now()+30000}
  return result;
 }).finally(()=>{if(monthlyChampionsPending===request)monthlyChampionsPending=null});
 monthlyChampionsPending=request;return request;
}
function applyChampionPortrait(frame,row){
 if(!row)return;
 frame.dataset.championTitle=championTitle(row);
 frame.dataset.championOrnament=row.champion_ornament?'true':'false';
 const label=frame.title||frame.getAttribute('aria-label')||'';
 if(!label.includes(frame.dataset.championTitle))frame.title=(label?label+' · ':'')+frame.dataset.championTitle;
}
function decorateChampionPortrait(frame,id){
 frame.dataset.championMember=id;
 const uid=user?.id;
 monthlyChampions().then(map=>{if(user?.id===uid)applyChampionPortrait(frame,map.get(id))}).catch(()=>{});
}
function seasonalTitleLabel(parent,id,after=false){
 const uid=user?.id;
 monthlyChampions().then(map=>{
  const entry=map.get(id);if(!entry||!parent.isConnected||user?.id!==uid)return;
  const label=document.createElement(after?'p':'small');label.className='seasonal-title-label';label.textContent=championTitle(entry);
  if(after)parent.after(label);else parent.append(label);
 }).catch(()=>{});
}
async function renderLatestMonthlyChampion(root){
 try{
  const entries=[...(await monthlyChampions()).values()].filter(e=>e.months?.length).sort((a,b)=>String(b.months[0]).localeCompare(String(a.months[0])));
  if(!root.isConnected||!entries.length)return;
  const champion=entries[0];root.hidden=false;
  const seal=document.createElement('span');seal.className='monthly-latest-seal';seal.setAttribute('aria-hidden','true');seal.textContent='♛';
  const info=document.createElement('div');const title=document.createElement('strong');title.textContent='Dernier Souverain du mois';
  const month=document.createElement('span');month.className='monthly-latest-month';month.textContent=pantheonMonthLabel(champion.months[0]);
  const link=memberRankLink(champion.user_id,champion.username,monthlyPantheon);
  info.append(title,month,link);root.append(seal,info);
 }catch(e){}
}
function updateChampionOrnaments(entry){
 if(monthlyChampionsCache)monthlyChampionsCache.set(entry.user_id,entry);
 for(const frame of document.querySelectorAll('.portrait-seal[data-champion-member]'))if(frame.dataset.championMember===entry.user_id)applyChampionPortrait(frame,entry);
}
async function renderSeasonChampionship(root,id,{own=false,portraitOnly=false}={}){
 if(!root)return;
 try{
  const map=await monthlyChampions(),entry=map.get(id);if(!root.isConnected)return;
  if(!entry||(portraitOnly&&!entry.months?.length)){root.hidden=true;return}
  root.hidden=false;root.textContent='';root.className='seasonal-honor-card';
  const heading=document.createElement('h3');heading.textContent=portraitOnly?'Ornement du portrait':'Distinctions saisonnières';
  root.append(heading);
  if(!portraitOnly){
   const months=document.createElement('p');months.className='seasonal-awards';months.textContent=(entry.awards||entry.months.map(month=>({rank:1,month}))).map(a=>seasonRankTitle(a.rank)+' — '+pantheonMonthLabel(a.month)).join(' · ');
   const status=document.createElement('p');status.textContent='Distinctions acquises définitivement à la clôture des saisons.';
   root.append(months,status);
  }
  if(own&&id===user?.id&&entry.months?.length){
   const label=document.createElement('label');label.textContent='Ornement visible autour du portrait';
   const select=document.createElement('select');select.setAttribute('aria-label','Ornement du portrait');
   select.add(new Option('Sceau de prestige','prestige'));select.add(new Option('Ornement du Souverain','champion'));
   select.value=entry.champion_ornament?'champion':'prestige';label.append(select);root.append(label);
   const desc=document.createElement('p');desc.textContent='Le titre reste visible quel que soit votre choix. Votre grade de prestige ne change pas.';root.append(desc);
   select.onchange=async()=>{
    const previous=entry.champion_ornament;select.disabled=true;
    try{const selected=await rpc('choose_monthly_ornament',{p_champion:select.value==='champion'});entry.champion_ornament=selected===true;updateChampionOrnaments(entry);msg('Ornement enregistré.')}
    catch(e){select.value=previous?'champion':'prestige';fail(e)}finally{select.disabled=false}
   };
  }
 }catch(e){if(root.isConnected){root.hidden=false;root.textContent='Distinctions saisonnières momentanément indisponibles.'}}
}
