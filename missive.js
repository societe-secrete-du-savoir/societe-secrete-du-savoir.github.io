const missiveKey='BMSBetbtIpQMfBBSR2wQfq3UgskQpE0nc-xgjhcPoRRzk8IrY957CWZ2xpFgjpNER2DxADiNeonP_3IRgMpICog';
const missiveCategoryNames={history:'Histoire',geography:'Géographie',science:'Sciences',literature:'Littérature',music:'Musique',cinema:'Cinéma',arts:'Arts',sports:'Sport',gastronomy:'Gastronomie',unusual:'Insolite',roleplay:'Jeux de rôle',quotes:'Citations',series:'Séries'};
const missiveKeyBytes=()=>{const s=missiveKey.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))};
const missiveSupportsPush=()=>window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const missiveParisDay=()=>{const p=new Intl.DateTimeFormat('fr-FR',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')};
const missiveDateLabel=day=>new Date(day+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/Paris'});
let missiveRegistrationPromise=null,missiveRefreshCurrent=null;
function missiveRegistration(){
 if(!missiveSupportsPush())return Promise.reject(new Error('Notifications indisponibles sur cet appareil ou navigateur.'));
 if(!missiveRegistrationPromise)missiveRegistrationPromise=(async()=>{
   await navigator.serviceWorker.register('./missive-sw.js',{scope:'./',updateViaCache:'none'});
   let timeout;try{return await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('Le service de notifications n’est pas encore prêt. Réessayez.')),12000)})])}finally{clearTimeout(timeout)}
 })().catch(e=>{missiveRegistrationPromise=null;throw e});
 return missiveRegistrationPromise;
}
function missiveKeyMatches(sub){
 const existing=sub?.options?.applicationServerKey;
 if(!existing)return true;
 const a=new Uint8Array(existing),b=missiveKeyBytes();return a.length===b.length&&a.every((x,i)=>x===b[i]);
}
function missiveAppend(root,tag,str,cls){const node=document.createElement(tag);node.textContent=str;if(cls)node.className=cls;root.append(node);return node}
function missiveRenderEdition(root,rows){
 root.replaceChildren();
 const today=missiveParisDay(),entry=rows.find(x=>x.day===today)||rows[0];
 if(!entry){missiveAppend(root,'p','La première missive paraîtra en fin de journée.');return}
 if(entry.day!==today)missiveAppend(root,'p','La missive du jour paraîtra en fin de journée.');
 const article=document.createElement('article');article.className='welcome-card';article.style.textAlign='left';root.append(article);
 missiveAppend(article,'small',entry.day===today?'MISSIVE DU JOUR':'DERNIÈRE MISSIVE');
 missiveAppend(article,'h3',missiveDateLabel(entry.day));
 const n=Number(entry.new_questions)||0,total=Number(entry.total_questions)||0;
 missiveAppend(article,'p',n?n.toLocaleString('fr-FR')+' nouvelle'+(n===1?' question a':'s questions ont')+' rejoint les Archives.':'Aucune nouvelle question dans les Archives.');
 const categories=Object.entries(entry.category_counts||{}).filter(([,v])=>Number(v)>0).sort((a,b)=>Number(b[1])-Number(a[1]));
 if(categories.length){const list=document.createElement('ul');for(const [key,value] of categories)missiveAppend(list,'li',(missiveCategoryNames[key]||key)+' : '+Number(value).toLocaleString('fr-FR'));article.append(list)}
 missiveAppend(article,'p',total.toLocaleString('fr-FR')+' questions disponibles au total.');
 if(Array.isArray(entry.site_updates)&&entry.site_updates.length){
   missiveAppend(article,'h4','Les nouveautés du Cercle');const list=document.createElement('ul');for(const note of entry.site_updates)missiveAppend(list,'li',String(note));article.append(list)
 }
}
async function missivePage(){
 if(!user||!profile)return;
 if(typeof arenaTimer!=='undefined')clearInterval(arenaTimer);
 const uid=user.id;
 v.innerHTML='<small>LES MISSIVES</small><h2>La Missive du soir</h2><section id="missiveEdition" aria-live="polite"><p>Ouverture de la missive…</p></section><button id="missiveReload" type="button">Actualiser la missive</button><hr><h3>Notifications</h3><p>Recevez les dernières nouveautés du Cercle directement sur votre appareil, grâce aux notifications gratuites et facultatives.</p><p><strong>iPhone / iPad :</strong> ajoutez Le Cercle à votre écran d’accueil depuis Safari, puis ouvrez-le depuis son icône.<br><strong>Android / ordinateur :</strong> activez directement les notifications.</p><p>Les alertes de compétition concernent uniquement la perte de votre première place et votre tour de jeu dans l’Arène.</p><div><button id="missiveOn" type="button" class="primary" aria-pressed="false" disabled>Activer les notifications</button> <button id="missiveOff" type="button" disabled>Désactiver les notifications</button></div><p id="missiveStatus" role="status" aria-live="polite">Vérification de cet appareil…</p>';
 const root=document.getElementById('missiveEdition'),status=document.getElementById('missiveStatus'),on=document.getElementById('missiveOn'),off=document.getElementById('missiveOff'),reload=document.getElementById('missiveReload');
 const live=()=>root.isConnected&&user?.id===uid;
 let busy=false,version=0,editionVersion=0;
 function setState(active,text,allowOn=true,allowOff=false){
  if(!live())return;on.textContent=active?'✓ Notifications activées':'Activer les notifications';on.setAttribute('aria-pressed',String(active));on.disabled=busy||active||!allowOn;off.disabled=busy||!allowOff;status.textContent=text;
 }
 async function loadEdition(){
  const rev=++editionVersion;reload.disabled=true;
  try{const rows=await query(db.from('evening_missives').select('day,new_questions,total_questions,category_counts,site_updates').order('day',{ascending:false}).limit(2));if(live()&&rev===editionVersion)missiveRenderEdition(root,rows||[])}
  catch(e){if(live()&&rev===editionVersion){root.replaceChildren();missiveAppend(root,'p','La missive est momentanément indisponible. Réessayez.');}}
  finally{if(live()&&rev===editionVersion)reload.disabled=false}
 }
 async function refreshState(){
  if(!live()||busy)return;const rev=++version;
  if(!missiveSupportsPush()){setState(false,'Les notifications ne sont pas disponibles ici. La missive reste consultable ci-dessus.',false,false);return}
  if(Notification.permission==='denied'){setState(false,'Notifications bloquées dans les réglages de votre appareil ou navigateur.',false,false);return}
  try{
    const reg=await missiveRegistration();const sub=await reg.pushManager.getSubscription();
    if(!live()||rev!==version||busy)return;
    if(!sub||Notification.permission!=='granted'){setState(false,'Notifications désactivées sur cet appareil.',true,!!sub);return}
    const j=sub.toJSON();
    const row=await query(db.from('missive_subscriptions').select('endpoint,p256dh,auth_key').eq('user_id',uid).eq('endpoint',sub.endpoint).maybeSingle());
    if(!live()||rev!==version||busy)return;
    const active=!!row&&row.p256dh===j.keys?.p256dh&&row.auth_key===j.keys?.auth&&missiveKeyMatches(sub);
    setState(active,active?'Notifications activées sur cet appareil.':'Autorisation accordée. Activez les notifications pour terminer la configuration.',true,true);
  }catch(e){if(live()&&rev===version&&!busy)setState(false,'Impossible de vérifier l’état. Réessayez l’activation.',true,false)}
 }
 on.onclick=async()=>{
  if(busy||!live()||!missiveSupportsPush())return;busy=true;version++;on.disabled=true;off.disabled=true;status.textContent='Activation en cours…';
  let failure=null;
  try{
   if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw new Error('Notifications non autorisées. Vérifiez les réglages de votre appareil.');
   const reg=await missiveRegistration();
   let sub=await reg.pushManager.getSubscription();
   if(sub&&!missiveKeyMatches(sub)){const old=sub.endpoint;await sub.unsubscribe();if(!live())return;await query(db.from('missive_subscriptions').delete().eq('user_id',uid).eq('endpoint',old));sub=null}
   sub=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:missiveKeyBytes()});
   const j=sub.toJSON();
   if(!live())return;
   if(!j.endpoint||!j.keys?.p256dh||!j.keys?.auth)throw new Error('Abonnement incomplet. Réessayez.');
   await query(db.from('missive_subscriptions').upsert({user_id:uid,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth_key:j.keys.auth},{onConflict:'user_id,endpoint'}));
  }catch(e){failure=e.message||String(e)}
  finally{busy=false;if(live()){await refreshState();if(failure)status.textContent=failure;}}
 };
 off.onclick=async()=>{
  if(busy||!live())return;busy=true;version++;on.disabled=true;off.disabled=true;status.textContent='Désactivation en cours…';let failure=null;
  try{const reg=await missiveRegistration();const sub=await reg.pushManager.getSubscription();if(sub&&live()){await query(db.from('missive_subscriptions').delete().eq('user_id',uid).eq('endpoint',sub.endpoint));await sub.unsubscribe()}}
  catch(e){failure=e.message||String(e)}
  finally{busy=false;if(live()){await refreshState();if(failure)status.textContent=failure}}
 };
 reload.onclick=loadEdition;
 missiveRefreshCurrent=()=>{if(live()){loadEdition();refreshState()}};
 await Promise.all([loadEdition(),refreshState()]);
}
window.addEventListener('focus',()=>missiveRefreshCurrent?.());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')missiveRefreshCurrent?.()});
