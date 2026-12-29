/* Le Cercle — accès et portabilité des données du membre. */
function cerclePrivacyPage(){
  if(!user?.id || !profile?.id){authPage();return;}
  clearInterval(arenaTimer);
  v.innerHTML='<small>REGISTRE PERSONNEL</small><h2>Mes données personnelles</h2><p>Consulte tes droits et télécharge les données de ton compte dans un fichier JSON lisible et réutilisable.</p><button class="primary" type="button" id="cercleExportData">Télécharger mes données</button><p id="cercleExportStatus" role="status" aria-live="polite"></p><p><small>Ce fichier contient notamment ton adresse e-mail, ton historique de jeu et ton portrait si tu en as choisi un. Conserve-le dans un endroit privé.</small></p><hr><h3>Autres demandes</h3><p>Pour une copie complémentaire ou une rectification, contacte le Cercle depuis ton adresse d’inscription.</p><p><a href="mailto:contact.lecercle.savoir@gmail.com?subject=RGPD%20-%20Mes%20donn%C3%A9es">Contacter le Cercle</a> · <a href="./confidentialite.html">Politique de confidentialité</a></p><hr><h3>Supprimer mon compte</h3><p>Cette action est irréversible. Télécharge tes données avant de partir.</p><button type="button" id="cercleEraseOpen">Supprimer définitivement mon compte</button><hr><button type="button" id="cerclePrivacyBack">Retour à ma carte de membre</button>';
  const b=document.getElementById('cercleExportData'), status=document.getElementById('cercleExportStatus');
  document.getElementById('cerclePrivacyBack').onclick=()=>memberCard();
  document.getElementById('cercleEraseOpen').onclick=()=>cercleErasePage();
  b.onclick=async()=>{
    if(b.disabled)return;
    const uid=user?.id;
    b.disabled=true;status.textContent='Préparation de ton fichier…';
    try{
      const data=await rpc('export_my_personal_data');
      if(!data || data.account?.id!==uid || user?.id!==uid || !b.isConnected)throw Error('Session modifiée. Reconnecte-toi puis réessaie.');
      if(data.portrait_available){
        const {data:portrait,error}=await db.storage.from('member-portraits').download(uid+'/portrait.jpg');
        if(error || !portrait)throw Error('Le portrait n’a pas pu être téléchargé. Réessaie dans un instant.');
        if(portrait.size>524288)throw Error('Le portrait dépasse la taille autorisée.');
        data.portrait=await new Promise((resolve,reject)=>{
          const reader=new FileReader();reader.onload=()=>resolve({filename:'portrait.jpg',encoding:'data_url',content:reader.result});reader.onerror=()=>reject(Error('Lecture du portrait impossible.'));reader.readAsDataURL(portrait);
        });
      }
      if(user?.id!==uid || !b.isConnected)return;
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});
      const url=URL.createObjectURL(blob), a=document.createElement('a');
      a.href=url;a.download='Le_Cercle_mes_donnees_'+new Date().toISOString().slice(0,10)+'.json';
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      status.textContent='Ton fichier a été préparé. Vérifie le dossier de téléchargements de ton appareil.';
    }catch(error){if(status.isConnected)status.textContent='Téléchargement impossible pour le moment. Réessaie ou contacte le Cercle.';}
    finally{if(b.isConnected)b.disabled=false;}
  };
}

/* Irreversible action: explicit confirmation and a new password-authenticated session. */
function cercleErasePage(){
  if(!user?.id || !user?.email || !profile?.id){authPage();return;}
  clearInterval(arenaTimer);
  const uid=user.id, email=user.email;
  v.innerHTML='<small>REGISTRE PERSONNEL</small><h2>Supprimer définitivement mon compte</h2><p>Ton compte, ton pseudonyme, ton portrait, tes réponses personnelles, tes distinctions et tes abonnements seront supprimés. Les résultats nécessaires aux autres joueurs seront conservés sans ton identité d’origine. Une partie en cours pourra être annulée, sans modifier les points déjà acquis des autres membres.</p><p><strong>Cette opération est irréversible.</strong> Tu peux revenir en arrière et télécharger tes données avant de continuer.</p><form id="cercleEraseForm"><label>Mot de passe actuel<input name="password" type="password" autocomplete="current-password" required></label><label>Écris SUPPRIMER pour confirmer<input name="confirmation" type="text" autocomplete="off" spellcheck="false" required></label><button class="primary" type="submit" id="cercleEraseSubmit">Supprimer définitivement</button></form><p id="cercleEraseStatus" role="status" aria-live="polite"></p><button type="button" id="cercleEraseCancel">Annuler et revenir à mes données</button><p><small>Pour une demande complémentaire, notamment concernant les sauvegardes techniques ou les données conservées par les prestataires, <a href="mailto:contact.lecercle.savoir@gmail.com?subject=RGPD%20-%20Effacement">contacte le Cercle</a>.</small></p>';
  const f=document.getElementById('cercleEraseForm'), b=document.getElementById('cercleEraseSubmit'), status=document.getElementById('cercleEraseStatus'), cancel=document.getElementById('cercleEraseCancel');
  cancel.onclick=()=>cerclePrivacyPage();
  f.onsubmit=async e=>{
    e.preventDefault();
    if(b.disabled)return;
    const pass=f.elements.password, confirmation=f.elements.confirmation.value.trim();
    if(confirmation!=='SUPPRIMER'){status.textContent='Écris exactement SUPPRIMER pour confirmer.';return;}
    if(user?.id!==uid){status.textContent='Session modifiée. Reconnecte-toi.';return;}
    if(!window.confirm('Confirmer la suppression définitive de ton compte Le Cercle ?'))return;
    b.disabled=true;cancel.disabled=true;status.textContent='Vérification de ton identité…';
    let attempted=false, portraitRemoved=false, deleted=false;
    try{
      const password=pass.value;pass.value='';
      const verified=await db.auth.signInWithPassword({email,password});
      if(verified.error || verified.data?.user?.id!==uid || !verified.data?.session?.access_token){
        status.textContent='Mot de passe incorrect ou connexion impossible. Aucun effacement effectué.';return;
      }
      if(user?.id!==uid || !f.isConnected)return;
      status.textContent='Suppression de ton portrait et de ton compte…';
      const portrait=await db.storage.from('member-portraits').remove([uid+'/portrait.jpg']);
      if(portrait.error)throw Error('portrait');
      portraitRemoved=Boolean(portrait.data?.length);
      if(user?.id!==uid || !f.isConnected)return;
      attempted=true;
      const result=await rpc('erase_my_account',{p_confirmation:'SUPPRIMER'});
      if(result?.deleted!==true)throw Error('confirmation');
      deleted=true;
      try{await db.auth.signOut({scope:'local'});}catch(ignore){}
      try{localStorage.removeItem('sb-fiqeudvepfoitjpsysym-auth-token');}catch(ignore){}
      user=null;profile=null;guestToken=null;
      try{document.getElementById('missiveToastStack')?.remove();}catch(ignore){}
      if(typeof publicHome==='function')publicHome();else authPage();
      msg('Ton compte a été définitivement supprimé.');
    }catch(error){
      if(status.isConnected){
        status.textContent=attempted?'La suppression n’a pas pu être confirmée. Si ton compte est encore accessible, réessaie ou contacte le Cercle. Ton portrait a peut-être déjà été retiré.':portraitRemoved?'Le portrait a été retiré, mais le compte n’a pas été supprimé. Réessaie ou contacte le Cercle.':'L’effacement n’a pas pu commencer. Réessaie ou contacte le Cercle.';
      }
    }finally{if(!deleted&&b.isConnected){b.disabled=false;cancel.disabled=false;}}
  };
}
