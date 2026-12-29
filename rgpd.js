/* Le Cercle — accès et portabilité des données du membre. */
function cerclePrivacyPage(){
  if(!user?.id || !profile?.id){authPage();return;}
  clearInterval(arenaTimer);
  v.innerHTML='<small>REGISTRE PERSONNEL</small><h2>Mes données personnelles</h2><p>Consulte tes droits et télécharge les données de ton compte dans un fichier JSON lisible et réutilisable.</p><button class="primary" type="button" id="cercleExportData">Télécharger mes données</button><p id="cercleExportStatus" role="status" aria-live="polite"></p><p><small>Ce fichier contient notamment ton adresse e-mail, ton historique de jeu et ton portrait si tu en as choisi un. Conserve-le dans un endroit privé.</small></p><hr><h3>Autres demandes</h3><p>Pour une copie complémentaire, une rectification ou la suppression de ton compte, contacte le Cercle depuis ton adresse d’inscription.</p><p><a href="mailto:contact.lecercle.savoir@gmail.com?subject=RGPD%20-%20Mes%20donn%C3%A9es">Contacter le Cercle</a> · <a href="./confidentialite.html">Politique de confidentialité</a></p><button type="button" id="cerclePrivacyBack">Retour à ma carte de membre</button>';
  const b=document.getElementById('cercleExportData'), status=document.getElementById('cercleExportStatus');
  document.getElementById('cerclePrivacyBack').onclick=()=>memberCard();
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
