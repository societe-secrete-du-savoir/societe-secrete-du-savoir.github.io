const cabinetKinds={logique:'Logique',cryptographie:'Cryptographie',observation:'Observation',deduction:'Déduction',enquete:'Enquêtes',rebus:'Rébus'};
async function cabinetEnigmes(){
 clearInterval(arenaTimer);msg('');
 v.innerHTML='<div class="cabinet"><div class="cabinet-intro"><small>REGISTRE CONFIDENTIEL · LE CERCLE</small><div class="cabinet-seal" aria-hidden="true">✧</div><h2>Le Cabinet des énigmes</h2><p class="cabinet-quote">« Le savoir ouvre des portes que la force ne saurait franchir. »</p><p>— L’Archiviste</p></div><div id="cabinetBody">Ouverture du registre…</div></div>';
 const root=document.getElementById('cabinetBody');
 try{
 const rows=await rpc('cabinet_list');if(!root.isConnected)return;
 const solved=rows.filter(x=>x.solved).length;
 root.innerHTML=`<p>Sans chronomètre. Résolvez les mystères à votre rythme.</p><div class="cabinet-status"><strong>${solved} / ${rows.length} énigmes résolues</strong><progress value="${solved}" max="${Math.max(1,rows.length)}"></progress></div><label>Registre<select id="cabinetFilter"><option value="">Tous les registres</option>${Object.entries(cabinetKinds).map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}</select></label><div class="cabinet-grid" id="cabinetCards"></div><button onclick="home()">Retour à l’accueil</button>`;
 const grid=root.querySelector('#cabinetCards'),filter=root.querySelector('#cabinetFilter');
 function draw(){grid.replaceChildren();const visible=rows.filter(x=>!filter.value||x.kind===filter.value);if(!visible.length)grid.textContent='Ce registre sera bientôt enrichi.';for(const q of visible){const a=document.createElement('article');a.innerHTML=`<small>${esc(cabinetKinds[q.kind]||q.kind)} · ${esc(levels[q.difficulty])}</small><h3>${esc(q.title)}</h3><p>${q.solved?'✓ Résolue':'À découvrir'} · ${Number(q.difficulty)*300} prestige</p><button class="primary">${q.solved?'Relire':'Ouvrir'}</button>`;a.querySelector('button').onclick=()=>cabinetOpen(q);grid.append(a)}}filter.onchange=draw;draw();
 }catch(e){if(root.isConnected){root.textContent='Le registre est momentanément indisponible.';fail(e)}}
}
function cabinetOpen(q){
 msg('');v.innerHTML=`<div class="cabinet"><small>${esc(cabinetKinds[q.kind]||q.kind)} · ${esc(levels[q.difficulty])}</small><h2>${esc(q.title)}</h2><p style="white-space:pre-wrap">${esc(q.prompt)}</p><div id="cabinetPlay"></div><button onclick="cabinetEnigmes()">Retour au registre</button></div>`;
 const root=document.getElementById('cabinetPlay');
 function solved(explanation,points=0){root.innerHTML=`<div class="cabinet-status"><strong class="good">✓ Énigme résolue${points>0?' · +'+points+' prestige':''}</strong><p>${esc(explanation)}</p></div>`}
 if(q.solved){solved(q.explanation);return}
 root.innerHTML='<form id="cabinetAnswer"><label>Votre réponse<input name="answer" required maxlength="200" autocomplete="off"></label><button class="primary" type="submit">Sceller ma réponse</button></form><p id="cabinetFeedback" role="status"></p><button id="cabinetHint" type="button">Demander un indice</button><p id="cabinetHintText" role="status"></p>';
 const f=root.querySelector('form'),b=f.querySelector('button'),feedback=root.querySelector('#cabinetFeedback'),hint=root.querySelector('#cabinetHint'),hintText=root.querySelector('#cabinetHintText');
 f.onsubmit=async e=>{e.preventDefault();b.disabled=true;feedback.textContent='';try{const r=await rpc('cabinet_submit',{p_id:q.id,p_answer:f.elements.answer.value});if(!root.isConnected)return;if(r.status==='solved')solved(r.explanation,Number(r.points)||0);else feedback.textContent=r.status==='wait'?'Patientez deux secondes avant de réessayer.':'Le mystère demeure. Vous pouvez réessayer.'}catch(e){if(root.isConnected)fail(e)}finally{b.disabled=false}};
 hint.onclick=async()=>{hint.disabled=true;try{const r=await rpc('cabinet_hint',{p_id:q.id});if(root.isConnected)hintText.textContent=r.hint}catch(e){if(root.isConnected)fail(e)}finally{hint.disabled=false}};
}
