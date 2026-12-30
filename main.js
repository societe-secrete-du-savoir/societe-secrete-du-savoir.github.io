
const v=document.querySelector('#view'), notice=document.querySelector('#notice'),nav=document.querySelector('#nav');let db,user,profile;let guestToken=null;const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const msg=(s,bad=false)=>{notice.textContent=s;notice.className=bad?'bad':'good'};const fail=e=>msg(e.message||String(e),true);async function rpc(n,p={}){const {data,error}=await db.rpc(n,p);if(error)throw error;return data}async function query(q){const {data,error}=await q;if(error)throw error;return data}function form(id,fn){document.getElementById(id).onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;msg('');try{await fn(Object.fromEntries(new FormData(f)))}catch(e){fail(e)}finally{b.disabled=false}}}function authPage(signup=false){nav.hidden=true;v.innerHTML=`<small>ACCÈS CONFIDENTIEL</small><h2>${signup?'Demander son admission':'Franchir les portes'}</h2>${signup?'<p><strong>Le savoir se partage, il ne s’achète pas.</strong><br>Votre compte et les jeux du Cercle sont entièrement gratuits, sans carte bancaire, sans abonnement payant et sans publicité.</p>':''}<form id="auth"><label>Adresse e-mail<input name="email" type="email" required autocomplete="email"></label><label>Mot de passe<input name="password" type="password" minlength="6" required autocomplete="${signup?'new-password':'current-password'}"></label>${signup?'<label style="display:flex;align-items:flex-start;gap:.6rem"><input type="checkbox" name="age15" value="yes" required style="width:auto;flex:none;margin-top:.25em"> <span>Je déclare avoir au moins 15 ans.</span></label><p><small>Les données nécessaires au jeu sont traitées selon la <a href="./confidentialite.html" target="_blank" rel="noopener">politique de confidentialité</a>.</small></p>':''}<button class="primary">${signup?'Créer mon compte gratuit':'Entrer'}</button></form><button type="button" onclick="authMailPage('recover')">Mot de passe oublié ?</button><button type="button" onclick="authMailPage('confirm')">Renvoyer la confirmation</button><button onclick="authPage(${!signup})">${signup?'Déjà membre ?':'Devenir membre'}</button><button onclick="conclaveGuestEntry()">Rejoindre le Conclave en invité</button><a class="public-auth-back" href="./">Retour à l’accueil public</a>`;form('auth',async d=>{if(signup&&d.age15!=='yes')throw Error('Le Cercle est réservé aux personnes de 15 ans ou plus.');delete d.age15;let r=signup?await db.auth.signUp({...d,options:{emailRedirectTo:location.href.split('#')[0].split('?')[0]}}):await db.auth.signInWithPassword(d);if(r.error){if(r.error.code==='email_not_confirmed'){authMailPage('confirm',d.email);msg('Ton adresse doit être confirmée avant de rejoindre le Cercle.',true);return}throw authFriendlyError(r.error)}if(r.data.session)await session(r.data.session);else{authMailPage('confirm',d.email);msg('Vérifie ta boîte mail et tes courriers indésirables pour confirmer ton inscription.');}})}
function authFriendlyError(error){
 const code=error?.code||'', message=String(error?.message||'');
 if(code==='over_email_send_rate_limit'||error?.status===429||/rate limit|only request this after/i.test(message))return Error('La limite d’envoi des e-mails est atteinte. Patientez avant de réessayer, puis consultez aussi vos courriers indésirables.');
 if(code==='invalid_credentials')return Error('Adresse e-mail ou mot de passe incorrect.');
 if(code==='otp_expired')return Error('Le lien a expiré. Demandez un nouveau lien.');
 return error;
}
function authMailPage(mode='recover',email=''){
 nav.hidden=true;msg('');
 const confirm=mode==='confirm';
 v.innerHTML='<small>ACCÈS CONFIDENTIEL</small><h2>'+(confirm?'Confirmer votre admission':'Retrouver votre accès')+'</h2><p>'+(confirm?'Demandez un nouveau message de confirmation pour finaliser votre inscription.':'Recevez un lien sécurisé pour choisir un nouveau mot de passe.')+'</p><form id="authMail"><label>Adresse e-mail<input type="email" name="email" required autocomplete="email" value="'+esc(email)+'"></label><button class="primary">'+(confirm?'Renvoyer la confirmation':'Envoyer le lien de réinitialisation')+'</button></form><p><small>Vérifiez également vos courriers indésirables. Ne demandez pas plusieurs liens à la suite.</small></p><button type="button" onclick="authPage()">Retour à la connexion</button>';
 form('authMail',async d=>{
  const redirect=location.origin+location.pathname;
  const r=confirm?await db.auth.resend({type:'signup',email:d.email.trim(),options:{emailRedirectTo:redirect}}):await db.auth.resetPasswordForEmail(d.email.trim(),{redirectTo:redirect});
  if(r.error)throw authFriendlyError(r.error);
  msg('Si cette adresse est associée à un compte concerné, un e-mail vous sera envoyé. Consultez votre boîte de réception et vos courriers indésirables.');
 });
}
function authRecoveryPage(recoverySession){
 nav.hidden=true;user=null;profile=null;msg('');
 v.innerHTML='<small>ACCÈS CONFIDENTIEL</small><h2>Renouveler votre mot de passe</h2><p>Choisissez un nouveau mot de passe pour franchir les portes du Cercle.</p><form id="authRecovery"><label>Nouveau mot de passe<input name="password" type="password" minlength="6" required autocomplete="new-password"></label><label>Confirmer le mot de passe<input name="confirmation" type="password" minlength="6" required autocomplete="new-password"></label><button class="primary">Enregistrer mon nouveau mot de passe</button></form><button type="button" onclick="cancelAuthRecovery()">Annuler</button>';
 form('authRecovery',async d=>{
  if(d.password!==d.confirmation)throw Error('Les mots de passe ne correspondent pas.');
  const r=await db.auth.updateUser({password:d.password});if(r.error)throw authFriendlyError(r.error);
  const s=await db.auth.signOut({scope:'local'});if(s.error)throw s.error;
  user=null;profile=null;authPage();msg('Votre mot de passe est enregistré. Connectez-vous avec votre nouveau mot de passe.');
 });
}
async function cancelAuthRecovery(){const r=await db.auth.signOut({scope:'local'});if(r.error){fail(r.error);return}user=null;profile=null;authPage()}

async function session(s){user=s?.user;profile=null;if(!user){if(conclaveInviteCode())conclaveGuestEntry();else{const access=new URLSearchParams(location.search).get('access');if(access==='signup')authPage(true);else if(access==='login'||new URLSearchParams(location.search).get('missive')==='1')authPage();else if(access==='guest')conclaveGuestEntry();else if(typeof publicHome==='function')publicHome();else authPage()}return}try{profile=await query(db.from('profiles').select('id,username').eq('id',user.id).maybeSingle());if(!profile){nav.hidden=true;v.innerHTML='<h2>Choisir votre nom de membre</h2><form id="profile"><label>Pseudonyme<input name="username" required maxlength="30"></label><button class="primary">Sceller mon identité</button></form><button onclick="logout()">Déconnexion</button>';form('profile',async d=>{await query(db.from('profiles').insert({id:user.id,username:d.username.trim()}));await session(s)});return}nav.hidden=false;if(conclaveInviteCode())conclaveMenu();else if(new URLSearchParams(location.search).get('missive')==='1'&&typeof missivePage==='function'){const link=new URL(location.href);link.searchParams.delete('missive');history.replaceState(null,'',link.href);await missivePage()}else await home()}catch(e){fail(e);v.innerHTML='<button onclick="boot()">Réessayer</button> <button onclick="logout()">Déconnexion</button>'}}async function logout(){try{const {error}=await db.auth.signOut();if(error)throw error;user=null;profile=null;guestToken=null;msg('');const url=new URL(location.href);url.searchParams.delete('access');url.searchParams.delete('conclave');url.searchParams.delete('missive');history.replaceState(null,'',url.href);if(typeof publicHome==='function')publicHome();else authPage()}catch(e){fail(e)}}async function home(){clearInterval(arenaTimer);v.innerHTML='<small>REGISTRE PERSONNEL</small><h2>Consultation du registre…</h2>';try{const p=await rpc('get_my_progress');if(!v.textContent.includes('Consultation du registre…'))return;v.innerHTML=`<div class="welcome-card"><small>REGISTRE PERSONNEL · LE CERCLE</small><div id="homePortrait"></div><p class="welcome-greeting">Bienvenue parmi nous,</p><h2>${esc(profile.username)}</h2><p id="homePact"></p><div class="welcome-rank"><span>◆</span> ${esc(p.rank)} <span>◆</span></div><p class="welcome-description">${esc(p.rank_description)}</p><div class="welcome-stats"><div><strong>${Number(p.total_points).toLocaleString('fr-FR')}</strong><small>PRESTIGE</small></div><div><strong>${esc(p.correct_answers)}/${esc(p.answered_questions)}</strong><small>BONNES RÉPONSES</small></div><div><strong>${esc(p.accuracy)} %</strong><small>RÉUSSITE</small></div></div>${streakMarkup(p.streak)}<small>Record personnel : ${esc(p.best_streak||0)}</small>${p.next_rank?`<div class="welcome-progress"><small>PROCHAIN GRADE · ${esc(p.next_rank)}</small><progress value="${Number(p.total_points)}" max="${Number(p.next_rank_points)}"></progress><p>${esc(p.points_remaining)} points avant votre élévation</p></div>`:''}<button class="primary" onclick="quiz()">Commencer une épreuve</button> <button onclick="memberCard()">Ma carte de membre</button></div><div class="welcome-links"><button onclick="arena()">L’Arène</button><button onclick="symbiosis()">La Symbiose</button><button onclick="ranking()">Le Panthéon</button></div>`;document.getElementById('homePortrait').append(portraitNode(user.id,profile.username,p.total_points));if(typeof seasonalTitleLabel==='function')seasonalTitleLabel(v.querySelector('.welcome-card h2'),user.id,true);document.getElementById('homePact').innerHTML=pactLabel(user.id);pactLabels(v)}catch(e){fail(e)}}const cats={history:'Histoire',geography:'Géographie',science:'Sciences',literature:'Littérature',music:'Musique',cinema:'Cinéma',arts:'Arts',sports:'Sport',gastronomy:'Gastronomie',unusual:'Insolite',roleplay:'Jeux de rôle',quotes:'Qui a dit quoi ?',series:'Séries TV'};const levels=['','Novice','Initié','Érudit'];let quizRun=null;

/* Quiz POST calls can be replayed safely: the server reuses the pending
   question and returns the persisted result for the identical answer. */
function quizActive(run){return !!run&&quizRun===run&&user?.id===run.uid}
function quizNetworkError(e){
 const status=Number(e?.status);
 return [0,408,429,502,503,504,520,522,524].includes(status)||
 /load failed|failed to fetch|fetch failed|network(?:error| error| request failed| connection)|offline|timed? ?out|timeout|abort(?:error|ed)|connection (?:lost|reset|closed)/i.test(String(e?.message||e||''));
}
function quizDelay(ms){return new Promise(resolve=>setTimeout(resolve,ms))}
function quizOfflineError(){return Object.assign(new Error('Connexion interrompue'),{status:0})}
async function quizWaitOnline(run){
 if(navigator.onLine!==false)return;
 msg('Connexion interrompue. Reprise dès le retour du réseau…',true);
 const deadline=Date.now()+30000;
 while(quizActive(run)&&navigator.onLine===false&&Date.now()<deadline)await quizDelay(500);
 if(!quizActive(run))throw new Error('Épreuve quittée');
 if(navigator.onLine===false)throw quizOfflineError();
}
async function quizRpc(run,name,params){
 for(let attempt=0;attempt<3;attempt++){
  if(!quizActive(run))throw new Error('Épreuve quittée');
  await quizWaitOnline(run);
  if(!quizActive(run))throw new Error('Épreuve quittée');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),10000);
  try{
   const {data,error,status}=await db.rpc(name,params).abortSignal(controller.signal);
   if(error)throw Object.assign(new Error(error.message||String(error)),error,{status});
   if(!quizActive(run))throw new Error('Épreuve quittée');
   msg('');
   return data;
  }catch(e){
   if(!quizActive(run))throw e;
   if(!quizNetworkError(e)||attempt===2)throw e;
   msg('Connexion instable. Nouvelle tentative automatique…',true);
  }finally{clearTimeout(timer)}
  await quizDelay(attempt===0?800:2000);
 }
}
function quizOfferRetry(run,retry){
 if(!quizActive(run))return;
 run.retry=retry;
 msg('Connexion interrompue. Ton épreuve est conservée. Réessaie ou attends le retour du réseau.',true);
}
window.addEventListener('online',()=>{
 const run=quizRun;
 if(!quizActive(run)||typeof run.retry!=='function')return;
 const retry=run.retry;run.retry=null;retry();
});

// The server owns the series; this helper only presents the returned value.
function streakMarkup(streak,bonus=null){const n=Math.max(0,Number(streak)||0),pct=n>=3?Math.min(n,100):0;return '<p class="streak-indicator" data-active="'+(pct>0)+'"><span aria-hidden="true">🔥</span> Série : '+n+(pct?' · +'+pct+' %':'')+(Number(bonus)>0?' · +'+Number(bonus)+' points de bonus':'')+'</p>'}
function quiz(){quizRun=null;v.innerHTML=`<h2>Les épreuves du savoir</h2><p>Une question en cours reste attribuée jusqu’à sa réponse.</p><form id="quiz"><fieldset><legend>Choisissez vos disciplines</legend><p class="discipline-hint">Cochez une ou plusieurs disciplines, ou choisissez Toutes.</p><div class="discipline-grid">${[["","Toutes"],...Object.entries(cats)].map(([k,t])=>`<label class="discipline-card"><input type="checkbox" name="category" value="${esc(k)}" ${k?"":"checked"}><span class="discipline-symbol" aria-hidden="true">${({history:"⚜",geography:"✥",science:"⚗",literature:"✒",music:"♫",cinema:"▣",arts:"✿",sports:"♜",gastronomy:"♨",unusual:"☾"})[k]||"✧"}</span>${esc(t)}</label>`).join('')}</div><p id="categoryError" class="bad" role="status" hidden>Sélectionnez au moins une discipline.</p></fieldset><fieldset class="quiz-difficulties"><legend>Niveaux de difficulté</legend><p class="difficulty-hint">Cochez un ou plusieurs niveaux.</p><div class="quiz-difficulty-grid">${levels.slice(1).map((t,i)=>`<label class="quiz-difficulty-option"><input type="checkbox" name="difficulty" value="${i+1}" checked><span>${esc(t)}</span></label>`).join('')}</div><p id="difficultyError" class="bad" role="status" hidden>Sélectionnez au moins un niveau.</p></fieldset><button type="submit" class="primary">Recevoir une question</button></form>`;
const quizForm=document.getElementById('quiz'),difficultyError=document.getElementById('difficultyError'),submit=quizForm.querySelector('button[type="submit"]');
let submitting=false;
const categoryError=document.getElementById('categoryError'),allCategory=quizForm.querySelector('input[name="category"][value=""]'),categoryChoices=[...quizForm.querySelectorAll('input[name="category"]')].filter(x=>x!==allCategory);
function selectedCategories(){return allCategory.checked?null:categoryChoices.filter(x=>x.checked).map(x=>x.value)}
function selectedDifficulties(){return new FormData(quizForm).getAll('difficulty').map(Number)}
function updateDifficultySelection(){const empty=selectedDifficulties().length===0, cats=selectedCategories(), noCategory=cats!==null&&!cats.length;submit.disabled=submitting||empty||noCategory;difficultyError.hidden=!empty;categoryError.hidden=!noCategory}
quizForm.addEventListener('change',e=>{if(e.target===allCategory&&allCategory.checked)categoryChoices.forEach(x=>x.checked=false);else if(categoryChoices.includes(e.target)&&e.target.checked)allCategory.checked=false;updateDifficultySelection()});
quizForm.onsubmit=async e=>{
 e.preventDefault();if(submitting)return;
 const data=new FormData(quizForm),difficulties=data.getAll('difficulty').map(Number),categories=selectedCategories();
 if(!difficulties.length||(categories!==null&&!categories.length)){updateDifficultySelection();return}
 submitting=true;updateDifficultySelection();msg('');
 const run={uid:user?.id,c:categories===null?null:categories.join(','),d:difficulties,total:0,correct:0,points:0,streak:0,best:0,counted:new Set(),retry:null};
 quizRun=run;
 try{await getQuestion(run.c,run.d)}
 catch(e){
  if(quizActive(run)){
   if(quizNetworkError(e))quizOfferRetry(run,()=>{if(quizForm.isConnected)quizForm.requestSubmit()});
   else fail(e);
  }
 }finally{submitting=false;if(quizForm.isConnected)updateDifficultySelection()}
};
updateDifficultySelection()
}async function getQuestion(c=null,d=[1,2,3]){const run=quizRun;if(!quizActive(run))return;run.retry=null;const q=await quizRpc(run,'get_question_multi',{p_category:c,p_difficulties:d});if(!quizActive(run))return;if(q.status!=='ok'){quizSummary('Aucune autre question disponible pour cette sélection.');return}if(run)run.globalStreak=Number(q.streak)||0;v.innerHTML=`<small>${esc(cats[q.category])} · ${esc(levels[q.difficulty])} · ${esc(q.potential_points)} points</small>${streakMarkup(q.streak)}${Number(q.streak)>=2?`<small>Prochaine bonne réponse : +${Math.min(Number(q.streak)+1,100)} % de prestige</small>`:''}<h2>${questionMarkup(q.question)}</h2><div class="answers">${q.options.map((a,i)=>`<button data-option="${i+1}">${q.options.length===2?'':'ABCD'[i]+'. '}${esc(a)}</button>`).join('')}</div>`;const answers=v.querySelector('.answers'),buttons=Array.from(answers.querySelectorAll('[data-option]'));
 let sending=false,retryButton=null;
 const sendAnswer=async option=>{
  if(sending||!quizActive(run)||!answers.isConnected)return;
  sending=true;run.retry=null;msg('');
  buttons.forEach(b=>{b.disabled=true;b.setAttribute('aria-pressed',String(Number(b.dataset.option)===option))});
  if(retryButton)retryButton.disabled=true;
  try{
   const r=await quizRpc(run,'submit_answer',{p_attempt:q.attempt_id,p_option:option});
   if(!quizActive(run)||!answers.isConnected)return;if(r.status!=='ok'){quiz();msg('Question indisponible.');return}if(!run.counted.has(q.attempt_id)){run.counted.add(q.attempt_id);run.total++;run.correct+=Number(!!r.is_correct);run.points+=Number(r.points)||0;run.streak=r.is_correct?run.streak+1:0;run.best=Math.max(run.best,run.streak);run.globalStreak=Number(r.streak)||0;run.bonus=(run.bonus||0)+(Number(r.streak_bonus)||0)}v.innerHTML=`<h2 class="${r.is_correct?'good':'bad'}">${r.is_correct?'Réponse exacte':'Réponse incorrecte'} · +${esc(r.points)} points</h2>${streakMarkup(r.streak,r.streak_bonus)}<p>Bonne réponse : ${esc(q.options[r.correct_option-1])}</p><p>${esc(r.explanation)}</p><p id="source"></p><p>${run?`Session : ${run.total} question(s) · ${run.points} points · série de session ${run.streak}`:""}</p><button class="primary" onclick="quizNext(this)">Question suivante →</button> <button onclick="quiz()">Changer de disciplines ou niveaux</button> <button onclick="quizSummary()">Terminer</button>`;if(/^https:\/\//i.test(r.source_url||'')){const a=document.createElement('a');a.href=r.source_url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=r.source_name||'Source';document.querySelector('#source').append(a)}}catch(e){
   if(!quizActive(run)||!answers.isConnected)return;
   if(quizNetworkError(e)){
    if(!retryButton){
     retryButton=document.createElement('button');retryButton.type='button';retryButton.className='primary';retryButton.textContent='Réessayer l’envoi de ma réponse';retryButton.onclick=()=>sendAnswer(option);answers.append(retryButton);
    }
    retryButton.disabled=false;quizOfferRetry(run,()=>sendAnswer(option));
   }else if(/answer already submitted|attempt not found|question unavailable/i.test(e.message||'')){
    run.retry=null;
    v.innerHTML='<h2>Cette question ne peut plus être validée.</h2><p>Le prestige déjà enregistré reste acquis.</p><button class="primary" onclick="quizNext(this)">Reprendre avec une question →</button>';
    msg('');
   }else{
    fail(e);if(retryButton){retryButton.remove();retryButton=null}
    buttons.forEach(b=>{b.disabled=false;b.removeAttribute('aria-pressed')});
   }
  }finally{sending=false}
 };
 buttons.forEach(b=>b.onclick=()=>{if(!b.disabled)return sendAnswer(Number(b.dataset.option))});
}
async function quizNext(b){
 const run=quizRun;
 if(!quizActive(run)){quiz();return}
 if(b.disabled)return;
 run.retry=null;b.disabled=true;msg('');
 try{await getQuestion(run.c,run.d)}
 catch(e){
  if(quizActive(run)&&b.isConnected){
   if(quizNetworkError(e)){
    b.textContent='Réessayer la question suivante →';
    quizOfferRetry(run,()=>{if(b.isConnected)quizNext(b)});
   }else fail(e);
  }
 }finally{if(b.isConnected)b.disabled=false}
}function quizSummary(note=''){const r=quizRun;quizRun=null;v.innerHTML='<small>FIN DE SESSION</small><h2>Bilan des épreuves</h2><p>'+esc(note)+'</p>'+(r?'<p>Questions jouées : '+r.total+'</p><p>Bonnes réponses : '+r.correct+' / '+r.total+' ('+(r.total?Math.round(100*r.correct/r.total):0)+' %)</p><p>Prestige gagné : +'+r.points+'</p><p>Meilleure série de la session : '+r.best+'</p><p>Bonus de série gagné : +'+(r.bonus||0)+' points</p>'+(r.globalStreak!=null?'<p>Série conservée : '+r.globalStreak+'</p>':''):'')+'<button class="primary" onclick="quiz()">Nouvelle session</button> <button onclick="home()">Retour au Vestibule</button>'}async function ranking(team=false){if(arguments.length===0&&typeof monthlyPantheon==='function')return monthlyPantheon();clearInterval(arenaTimer);v.innerHTML='<small>REGISTRE DES DISTINCTIONS</small><h2>'+(team?'Le Concordat':'Le Panthéon')+'</h2><p>'+(team?'Le prestige des esprits unis.':'Le prestige individuel accumulé depuis votre admission.')+'</p><div class="pantheon-tabs" role="group" aria-label="Classements"><button type="button" onclick="monthlyPantheon()">Mensuel</button><button type="button" '+(!team?'class="primary" aria-pressed="true"':'')+' onclick="ranking(false)">Éternel</button><button type="button" '+(team?'class="primary" aria-pressed="true"':'')+' onclick="ranking(true)">Concordat</button><button type="button" onclick="arenaRanking()">Élo</button></div><div id="r">Consultation…</div>';const root=document.getElementById('r');try{const rows=await rpc(team?'get_alliance_leaderboard':'get_individual_leaderboard');if(!root.isConnected)return;root.innerHTML='<table><thead><tr><th>Rang</th><th>'+(team?'Alliance':'Membre')+'</th><th>Prestige</th></tr></thead><tbody></tbody></table>';const body=root.querySelector('tbody');for(const r of rows){const tr=document.createElement('tr');const rank=tr.insertCell();rank.textContent=r.rank;const name=tr.insertCell();if(!team)name.append(portraitNode(r.user_id,r.username,r.total_points));if(team)name.append(document.createTextNode(r.name));else name.append(memberRankLink(r.user_id,r.username,()=>ranking(false)));if(!team)name.append(pactLabel(r.user_id));if(team){const detail=document.createElement('small');detail.textContent=r.member_count+'/2 membres';name.append(document.createElement('br'),detail)}tr.insertCell().textContent=r.total_points;body.append(tr)}if(!rows.length)root.append('Aucun classement pour le moment.');if(!team)await pactLabels(root);arenaButton(root,'Actualiser',()=>ranking(team))}catch(e){if(root.isConnected){root.textContent='Classement indisponible.';fail(e)}}}let pactVersion=0;
