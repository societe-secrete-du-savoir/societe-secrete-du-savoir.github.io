async function alliance(){
 const version=++pactVersion, uid=user.id;
 v.innerHTML='<small>LE PACTE</small><h2>Les alliances</h2><p>Consultation du registre…</p>';
 try{
 const membership=await query(db.from('alliance_members').select('alliance_id').eq('user_id',uid).maybeSingle());
 const invites=await query(db.from('invitations').select('id,alliance_id,sender_id,receiver_id,status').or('sender_id.eq.'+uid+',receiver_id.eq.'+uid).eq('status','pending'));
 const ids=[...new Set(invites.flatMap(i=>[i.sender_id,i.receiver_id]))];
 const people=ids.length?await query(db.from('profiles').select('id,username').in('id',ids)):[];
 const names=Object.fromEntries(people.map(p=>[p.id,p.username]));
 const aids=[...new Set(invites.map(i=>i.alliance_id))];
 const teams=aids.length?await query(db.from('alliances').select('id,name').in('id',aids)):[];
 const teamNames=Object.fromEntries(teams.map(a=>[a.id,a.name]));
 let team=null,members=[],score=null;
 if(membership){
 team=await query(db.from('alliances').select('id,name').eq('id',membership.alliance_id).single());
 const links=await query(db.from('alliance_members').select('user_id,slot').eq('alliance_id',team.id).order('slot'));
 members=await query(db.from('profiles').select('id,username').in('id',links.map(m=>m.user_id)));
 const board=await rpc('get_alliance_leaderboard');score=board.find(a=>a.alliance_id===team.id)?.total_points??null;
 }
 if(version!==pactVersion||user?.id!==uid||!v.textContent.includes('Consultation du registre'))return;
 v.innerHTML='<small>LE PACTE</small><h2>Les alliances</h2><p><i>Nul esprit ne détient seul tout le savoir.</i></p><button id="pactRefresh">Actualiser</button> <button onclick="ranking(true)">Le Concordat</button>';
 const add=(html)=>v.insertAdjacentHTML('beforeend',html);
 if(team){
 add('<hr><small>VOTRE ALLIANCE</small><h2>'+esc(team.name)+'</h2><p>'+members.map(m=>esc(m.username)).join(' · ')+' · '+members.length+'/2 membres</p><h3>'+ (score===null?'Prestige hors classement':esc(score)+' points de prestige')+'</h3>');
 add('<details class="pact-rename"><summary>Renommer mon alliance</summary><form id="pactRename"><label>Nouveau nom<input name="name" value="'+esc(team.name)+'" minlength="3" maxlength="40" required></label><p><small>Le nom est modifié pour les deux membres, sans affecter le prestige du Pacte.</small></p><button class="primary">Enregistrer le nouveau nom</button></form></details>');
 if(members.length<2)add('<form id="pactSearch"><label>Rechercher un partenaire par pseudonyme<input name="username" required maxlength="30"></label><button>Rechercher</button></form><div id="pactResults"></div>');
 add('<p><button id="pactLeave">Quitter mon alliance</button></p>');
 }else add('<h3>Proposer une alliance</h3><form id="pactDirect"><label>Pseudonyme du partenaire<input name="username" required maxlength="30"></label><label>Nom de votre future alliance<input name="name" required minlength="2" maxlength="30"></label><button class="primary">Rechercher le partenaire</button></form><div id="pactDirectResults"></div><hr><form id="pactCreate"><label>Créer une alliance sans partenaire<input name="name" required minlength="2" maxlength="30"></label><button>Créer mon alliance</button></form>');
 add('<hr><h3>Invitations reçues</h3><div id="pactIncoming"></div><h3>Invitations envoyées</h3><div id="pactOutgoing"></div><hr><p>Les épreuves coopératives ouvriront prochainement.</p>');
 const incoming=invites.filter(i=>i.receiver_id===uid),outgoing=invites.filter(i=>i.sender_id===uid);
 const act=async(button,fn)=>{button.disabled=true;msg('');try{await fn();await alliance()}catch(e){fail(e)}finally{button.disabled=false}};
 document.getElementById('pactRefresh').onclick=()=>alliance();
 if(team){form('pactRename',async d=>{const name=d.name.trim();if(name.length<3||name.length>40)throw Error('Choisissez un nom de 3 à 40 caractères.');if(name===team.name){msg('Le nom est déjà à jour.');return}const updated=await query(db.from('alliances').update({name}).eq('id',team.id).select('id,name').maybeSingle());if(!updated)throw Error('Vous ne faites plus partie de cette alliance.');msg('Le Pacte porte désormais le nom « '+updated.name+' ».');await alliance()});document.getElementById('pactLeave').onclick=e=>{if(confirm('Quitter cette alliance ? Vos points individuels restent acquis.'))act(e.currentTarget,async()=>{await rpc('leave_alliance');msg('Alliance quittée.')})};
 if(members.length<2)form('pactSearch',async d=>{const name=d.username.trim();if(!name)return;const found=await query(db.from('profiles').select('id,username').ilike('username',name.replace(/[\\%_]/g,c=>'\\'+c)).neq('id',uid).limit(10));const target=document.getElementById('pactResults');if(!target)return;target.textContent=found.length?'':'Aucun membre trouvé.';for(const p of found){const b=document.createElement('button');b.textContent='Inviter '+p.username;b.disabled=outgoing.some(i=>i.receiver_id===p.id);b.onclick=()=>act(b,async()=>{await rpc('invite_player',{p_receiver:p.id});msg('Invitation envoyée.')});target.append(b)}})
 }else form('pactCreate',async d=>{const name=d.name.trim();if(name.length<2)throw Error('Nom trop court.');await rpc('create_alliance',{p_name:name});msg('Alliance créée.');await alliance()});
 if(!team)form('pactDirect',async d=>{const name=d.name.trim(),username=d.username.trim();if(name.length<2||!username)throw Error('Renseigne le nom de l’alliance et le pseudonyme.');const target=document.getElementById('pactDirectResults');const found=await query(db.from('profiles').select('id,username').ilike('username',username.replace(/[%_]/g,'')).neq('id',uid).limit(20));if(!target.isConnected)return;target.textContent='';const exact=found.filter(p=>p.username.toLowerCase()===username.toLowerCase());if(!exact.length)target.textContent='Aucun membre trouvé.';for(const p of exact){target.append(portraitNode(p.id,p.username));arenaButton(target,'Proposer une alliance à '+p.username,async()=>{if(!confirm('Envoyer une invitation à '+p.username+' ?'))return;await rpc('create_alliance',{p_name:name});try{await rpc('invite_player',{p_receiver:p.id});msg('Invitation envoyée à '+p.username+'.')}catch(e){fail(e);msg('Alliance créée, mais invitation non envoyée : '+(e.message||e),true)}await alliance()})}});
 const inc=document.getElementById('pactIncoming'),out=document.getElementById('pactOutgoing');
 if(!incoming.length)inc.textContent='Aucune invitation en attente.';
 if(!outgoing.length)out.textContent='Aucune invitation en attente.';
 for(const i of incoming){const p=document.createElement('p');p.textContent=(names[i.sender_id]||'Membre')+' — '+(teamNames[i.alliance_id]||'Alliance')+' ';for(const accept of [true,false]){const b=document.createElement('button');b.textContent=accept?'Accepter':'Refuser';b.disabled=accept&&!!team;b.onclick=()=>act(b,async()=>{await rpc('respond_invitation',{p_invitation:i.id,p_accept:accept});msg(accept?'Pacte scellé.':'Invitation refusée.')});p.append(b)}inc.append(p)}
 for(const i of outgoing){const p=document.createElement('p');p.textContent=(names[i.receiver_id]||'Membre')+' — En attente';out.append(p)}
 }catch(e){if(version===pactVersion){fail(e);v.innerHTML='<h2>Les alliances</h2><p>Le registre est momentanément indisponible.</p><button onclick="alliance()">Réessayer</button>'}}
}
