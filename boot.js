function archives(){v.innerHTML='<h2>Les Archives</h2><p>Les sources documentaires sont révélées après chaque réponse. Le registre historique et les missions secrètes ouvriront ultérieurement.</p>'}
let authRecoveryMode=false,authRecoverySubscription=null;
async function boot(){
 try{
  if(!window.supabase)throw Error('Bibliothèque Supabase indisponible. Vérifie ta connexion Internet.');
  const hash=new URLSearchParams(location.hash.slice(1));
  const qs=new URLSearchParams(location.search);
  const recoveryLink=hash.get('type')==='recovery'||qs.get('type')==='recovery';
  const linkError=hash.get('error_code')||qs.get('error_code');
  db ||= window.supabase.createClient('https://fiqeudvepfoitjpsysym.supabase.co','sb_publishable_hkKuZRERoabh5SDS6lo3xA_M474cTDf');
  if(!authRecoverySubscription){
   const {data:listener}=db.auth.onAuthStateChange((event,s)=>{
    if(event==='PASSWORD_RECOVERY'&&s){authRecoveryMode=true;authRecoveryPage(s)}
    if(event==='SIGNED_OUT')authRecoveryMode=false;
   });
   authRecoverySubscription=listener.subscription;
  }
  const {data,error}=await db.auth.getSession();if(error)throw error;
  if(linkError){history.replaceState(null,'',location.pathname);authMailPage('recover');msg('Ce lien est invalide ou a expiré. Demandez-en un nouveau.',true);return}
  if((authRecoveryMode||recoveryLink)&&data.session){authRecoveryMode=true;authRecoveryPage(data.session);return}
  if(recoveryLink){authMailPage('recover');msg('Ce lien est invalide ou a expiré. Demandez-en un nouveau.',true);return}
  await session(data.session)
 }catch(e){fail(e)}
}
if(typeof installCercleBack==='function')installCercleBack();
boot();


let notificationBusy=false,notificationOwner=null;
async function refreshNotifications(){const nav=document.getElementById('nav');let bell=document.getElementById('notificationBell');if(!user?.id||!nav||nav.hidden){document.getElementById('missiveToastStack')?.remove();notificationOwner=null;return}const uid=user.id;if(!bell){bell=document.createElement('button');bell.id='notificationBell';bell.type='button';bell.innerHTML='<span aria-hidden="true" class="nav-mail-icon">✉</span><span class="nav-mail-label">Missives</span><span class="nav-unread" hidden></span>';bell.onclick=notificationPage;document.querySelector('.vestibule-shortcuts').append(bell)}if(notificationBusy)return;notificationBusy=true;try{await rpc('member_distinctions',{p_member:uid}).catch(()=>{});const rows=await query(db.from('member_notifications').select('*').eq('recipient',uid).is('read_at',null).order('created_at',{ascending:false}));if(user?.id!==uid)return;const count=bell.querySelector('.nav-unread');if(count){count.hidden=!rows.length;count.textContent=rows.length>99?'99+':String(rows.length)}bell.setAttribute('aria-label','Les Missives : '+rows.length+' non lues');await showMissivePopups(rows,uid);notificationOwner=uid}catch(e){}finally{notificationBusy=false}}
async function notificationPage(){clearInterval(arenaTimer);v.innerHTML='<small>REGISTRE DES MISSIVES</small><h2>Les Missives</h2><p>Les nouvelles du Cercle.</p><div id="missives">Consultation…</div>';const root=document.getElementById('missives'),uid=user.id;try{const rows=await query(db.from('member_notifications').select('*').eq('recipient',uid).order('created_at',{ascending:false}).limit(100));const ids=[...new Set(rows.map(x=>x.actor))];const people=ids.length?await query(db.from('profiles').select('id,username').in('id',ids)):[];if(!root.isConnected||user?.id!==uid)return;root.textContent=rows.length?'':'Aucune missive pour le moment.';const mark=async ids=>{if(ids.length)await query(db.from('member_notifications').update({read_at:new Date().toISOString()}).in('id',ids).eq('recipient',uid));await refreshNotifications()};arenaButton(root,'Tout marquer comme lu',async()=>{await mark(rows.filter(x=>!x.read_at).map(x=>x.id));await notificationPage()});arenaButton(root,'Actualiser',notificationPage);for(const n of rows){const item=document.createElement('div');item.className='arenaEntry';const name=people.find(p=>p.id===n.actor)?.username||'Un membre';const title=document.createElement('strong');title.textContent=(n.read_at?'':'● ')+(n.kind.startsWith('distinction:')?distinctionMissive(n.kind):name+({pact:' te propose un Pacte.',duel:' te défie dans L’Arène.',symbiosis:' lance une Symbiose avec toi.',duel_turn:' a terminé son tour dans L’Arène.',symbiosis_turn:' a terminé son tour de Symbiose.',mini_invite:' vous défie à L’Encerclement.'}[n.kind]||' t’adresse une missive.'));item.append(title);const founder=founderMissiveNumber(n.kind);if(founder){item.classList.add('founder-missive');title.textContent=(n.read_at?'':'● ')+'Le Sceau des XVIII — Membre fondateur '+founder;item.append(founderThankYouLetter(founder,profile?.username));}const date=document.createElement('p');date.textContent=new Date(n.created_at).toLocaleString('fr-FR');item.append(date);arenaButton(item,'Ouvrir',async()=>{await mark([n.id]);if(n.kind.startsWith('distinction:'))await memberCard();else if(n.kind==='pact')await alliance();else if(n.kind.startsWith('duel'))await arena();else if(n.kind==='mini_invite')await miniOpen(n.target);else await symbiosis()});if(!n.read_at)arenaButton(item,'Marquer comme lu',async()=>{await mark([n.id]);await notificationPage()});root.append(item)}}catch(e){if(root.isConnected){root.textContent='Missives indisponibles.';fail(e)}}}
setInterval(refreshNotifications,10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshNotifications()});setTimeout(refreshNotifications,1000);

const missiveSeen=new Set();
async function showMissivePopups(rows,uid){
 if(notificationOwner!==uid){document.getElementById('missiveToastStack')?.remove();missiveSeen.clear()}
 const fresh=rows.filter(n=>!missiveSeen.has(uid+':'+n.id)).slice(0,3);
 if(!fresh.length)return;
 const people=await query(db.from('profiles').select('id,username').in('id',[...new Set(fresh.map(n=>n.actor))]));
 if(user?.id!==uid)return;
 let stack=document.getElementById('missiveToastStack');
 if(!stack){stack=document.createElement('aside');stack.id='missiveToastStack';stack.setAttribute('aria-live','polite');stack.style.cssText='position:fixed;top:16px;right:16px;width:min(340px,calc(100vw - 32px));z-index:9999;display:grid;gap:10px;pointer-events:none';document.body.append(stack)}
 for(const n of fresh){if(stack.children.length>=3)break;missiveSeen.add(uid+':'+n.id);
 const card=document.createElement('section');card.style.cssText='pointer-events:auto;background:#f5f0e6;color:#25382e;border:1px solid #b69b65;border-left:4px solid #b69b65;border-radius:6px;padding:14px;box-shadow:0 6px 24px #0003;font-family:Georgia,serif;position:relative';
 const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Fermer la notification');close.style.cssText='position:absolute;right:7px;top:5px;padding:2px 8px;font-size:22px;line-height:1;background:transparent;color:#25382e;border:0';close.onclick=()=>card.remove();
 const label=document.createElement('small');label.textContent=n.kind.startsWith('distinction:')?'✧ DISTINCTION ACQUISE':'✉ NOUVELLE MISSIVE';label.style.cssText='display:block;color:#80643e;letter-spacing:1px;padding-right:25px';
 const p=document.createElement('p');p.style.cssText='margin:10px 0;color:#25382e';p.textContent=n.kind.startsWith('distinction:')?distinctionMissive(n.kind):(people.find(x=>x.id===n.actor)?.username||'Un membre')+({pact:' te propose un Pacte.',duel:' te défie dans L’Arène.',symbiosis:' lance une Symbiose avec toi.',duel_turn:' a terminé son tour dans L’Arène.',symbiosis_turn:' a terminé son tour de Symbiose.',mini_invite:' vous défie à L’Encerclement.'}[n.kind]||' t’adresse une missive.');
 const founder=founderMissiveNumber(n.kind);if(founder){card.classList.add('founder-toast');label.textContent='LE SCEAU DES XVIII';card.append(close,label,founderSealArtwork(founder),p)}else card.append(close,label,p);arenaButton(card,'Consulter',async()=>{if(user?.id!==uid)return;await query(db.from('member_notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('recipient',uid));card.remove();await refreshNotifications();if(n.kind.startsWith('distinction:'))await memberCard();else if(n.kind==='pact')await alliance();else if(n.kind.startsWith('duel'))await arena();else if(n.kind==='mini_invite')await miniOpen(n.target);else await symbiosis()});stack.append(card)
 }
}

function distinctionMissive(kind){const seasonal=/^distinction:season_([123]):(\d{4}-\d{2}-\d{2})$/.exec(kind);if(seasonal)return 'Le Cercle vous couronne : '+seasonRankTitle(seasonal[1])+' — '+pantheonMonthLabel(seasonal[2])+'. Votre distinction est désormais inscrite au palmarès et sur votre carte de membre.';if(kind==='distinction:elu_coeur')return 'Une distinction unique vous a été décernée : L’Élu du Cœur. Il est des distinctions que seul le cœur peut décerner.';if(kind==='distinction:fileuse_ombres')return 'Une distinction unique vous a été décernée : La Fileuse des ombres. Elle tisse des récits où l’imaginaire rencontre la peur, où chaque lancer de dés peut faire basculer le destin. Maîtresse des intrigues et des nuits sans sommeil, elle possède ce rare talent de faire trembler ses joueurs… tout en leur donnant envie de revenir.';if(kind==='distinction:alliee_coeur')return 'Une distinction unique vous a été décernée : L’Alliée du cœur. Certaines amitiés s’écrivent autour d’une table, entre quelques dés et mille mondes imaginaires. Si les aventures prennent fin, les liens qu’elles tissent demeurent.';const code=kind.slice(12);const founder=founderNumeral(code);if(founder)return 'Merci d’avoir été là dès les premiers jours du Cercle. En signe de gratitude, je vous offre le Sceau des XVIII, numéro '+founder+'. Retrouvez ma lettre de remerciement sur votre carte de membre. — Tchoukari';const title=honorCatalog.find(x=>x[0]===code)?.[1]||code;return 'Le Cercle reconnaît votre accomplissement : '+title+'. Nouveau titre honorifique débloqué.'}
