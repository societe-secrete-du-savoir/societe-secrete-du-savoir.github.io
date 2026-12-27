
/* Encerclement — the offline bot uses the same board rules, but never calls the rating API. */
let miniTimer=null;
const miniRules='Placez un sceau à tour de rôle. Encerclez un sceau adverse par ses voisins haut, bas, gauche et droite : les bords du plateau font office de murs. Un sceau posé dans un piège est capturé si son placement ne le libère pas. Trois captures pour gagner ; à défaut, le meilleur score l’emporte à la fin du temps, après 50 coups ou sur un plateau plein.';
function miniStop(){clearInterval(miniTimer);miniTimer=null;clearInterval(arenaTimer);quizRun=null;}
function miniNode(parent,tag,cls,content){const e=document.createElement(tag);if(cls)e.className=cls;if(content!==undefined)e.textContent=content;parent.append(e);return e}
function miniRulesBox(root){const d=miniNode(root,'details','mini-rules');miniNode(d,'summary','','Règles de l’Encerclement');miniNode(d,'p','',miniRules);miniNode(d,'p','','Les duels entre membres comptent pour l’Élo existant, sans prestige. 45 secondes par tour ; un délai dépassé après le début du jeu donne la victoire à l’adversaire.');}
function miniCall(action,id=null,opponent=null,pos=null,move=null){return rpc('mini_game',{p_action:action,p_id:id,p_opponent:opponent,p_pos:pos,p_move:move})}
function miniOpponent(g){return g.player_a===user?.id?g.name_b:g.name_a}
function miniLayout(title){miniStop();msg('');v.innerHTML='';miniNode(v,'small','','MINI-JEUX À DEUX');miniNode(v,'h2','',title);return miniNode(v,'div','mini-root')}
async function miniGames(){
 const root=miniLayout('Les Mini-jeux');
 if(!user?.id||!profile||guestToken){miniNode(root,'p','','Rejoignez le Cercle pour accéder aux mini-jeux.');return;}
 const game=miniNode(root,'article','mini-feature');
 miniNode(game,'h3','','L’Encerclement');miniNode(game,'p','','Capturez les sceaux adverses en les entourant. Trois captures pour l’emporter.');
 const art=miniNode(game,'div','mini-preview');[0,1,0,1,2,1,0,1,0].forEach(n=>{const cell=miniNode(art,'span','mini-preview-cell');if(n)miniNode(cell,'span','mini-seal side-'+n,n===1?'◆':'✦')});
 arenaButton(game,'Apprendre à jouer',miniTutorial).classList.add('primary');
 arenaButton(game,'Défier un membre',miniMemberGames);
 arenaButton(game,'Jouer contre le bot',miniBot);
 miniNode(game,'small','','Entraînement contre le bot : aucun Élo, aucun prestige.');
 miniRulesBox(game);
 if(typeof arcaneMenu==='function'){
 const arc=miniNode(root,'article','mini-feature arc-feature');
 miniNode(arc,'h3','','Les Arcanes du Cercle');miniNode(arc,'p','','Deux présages, un choix secret. Anticipez les intentions de l’Oracle et utilisez vos deux sceaux au bon moment. Sept manches pour l’emporter.');
 const preview=miniNode(arc,'div','arc-showcase');[0,3,5].forEach(i=>arcaneCard(preview,i));
 arenaButton(arc,'Découvrir les Arcanes',arcaneMenu).classList.add('primary');
 arcaneRules(arc);
 }
}
async function miniMemberGames(){
 const root=miniLayout('L’Encerclement');
 miniNode(root,'p','','Défiez un membre du Cercle. Une victoire ou une défaite compte pour votre Élo habituel.');
 arenaButton(root,'Tutoriel : apprendre à jouer',miniTutorial);
 const f=miniNode(root,'form','mini-challenge');f.id='miniSearch';const label=miniNode(f,'label','','Pseudonyme exact');const input=miniNode(label,'input');input.name='name';input.required=true;input.maxLength=30;input.autocomplete='off';const submit=miniNode(f,'button','primary','Rechercher');submit.type='submit';
 const found=miniNode(root,'div','mini-found');const list=miniNode(root,'div','mini-list');
 form('miniSearch',async d=>{const target=await query(db.from('profiles').select('id,username').eq('username',d.name.trim()).maybeSingle());if(!root.isConnected)return;found.textContent='';if(!target||target.id===user.id){miniNode(found,'p','','Membre introuvable.');return;}miniNode(found,'strong','',target.username);arenaButton(found,'Envoyer un défi',async()=>{const g=await miniCall('invite',null,target.id);if(root.isConnected)miniOpen(g.id,g)}).classList.add('primary')});
 arenaButton(root,'Retour aux mini-jeux',miniGames);
 async function refresh(){try{const games=await miniCall('list');if(!root.isConnected)return;list.textContent='';miniNode(list,'h3','','Mes parties');
 const active=games.filter(g=>['active','pending'].includes(g.status));const past=games.filter(g=>g.status==='completed').slice(0,8);
 if(!active.length)miniNode(list,'p','','Aucun défi en cours.');
 for(const g of [...active,...past]){const e=miniNode(list,'article','arenaEntry');miniNode(e,'strong','',miniOpponent(g));const status=g.status==='pending'?(g.player_a===user.id?'Invitation envoyée':'Invitation reçue'):g.status==='active'?'Partie en cours':g.winner_id===user.id?'Victoire':g.winner_id?'Défaite':'Égalité';miniNode(e,'p','',status);arenaButton(e,g.status==='completed'?'Voir le résultat':'Ouvrir',()=>miniOpen(g.id));}
 }catch(e){if(root.isConnected){list.textContent='Registre indisponible.';fail(e)}}}
 await refresh();if(root.isConnected)miniTimer=setInterval(()=>{if(!root.isConnected){clearInterval(miniTimer);return;}refresh()},5000);
}
function miniFormatTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function miniBoard(root,board,enabled,onMove){
 const grid=miniNode(root,'div','mini-board');grid.setAttribute('role','group');grid.setAttribute('aria-label','Plateau de cinq cases sur cinq');
 board.forEach((value,i)=>{const cell=miniNode(grid,'button','mini-cell');cell.type='button';cell.disabled=!enabled||value!==0;cell.setAttribute('aria-label','Ligne '+(Math.floor(i/5)+1)+', colonne '+(i%5+1)+(value===1?' : sceau vert':value===2?' : sceau bordeaux':' : libre'));if(value)miniNode(cell,'span','mini-seal side-'+value,value===1?'◆':'✦');cell.onclick=()=>onMove(i+1);});
 return grid;
}
function miniScore(root,a,b,ca,cb){
 const row=miniNode(root,'div','mini-scores');
 for(const [side,name,num] of [[1,a,ca],[2,b,cb]]){const box=miniNode(row,'div','mini-score side-'+side);miniNode(box,'span','mini-player',name);miniNode(box,'strong','',num+' / 3');miniNode(box,'small','','captures');}
}
function miniVerdict(g){return !g.winner_id?'Égalité':g.winner_id===user.id?'Victoire':'Défaite'}
async function miniOpen(id,initial=null){
 const root=miniLayout('L’Encerclement');const content=miniNode(root,'div','mini-play');const clock=miniNode(root,'p','mini-clock');clock.setAttribute('role','timer');const controls=miniNode(root,'div','mini-controls');
 arenaButton(root,'Retour aux défis',miniMemberGames);miniQuickHelp(root);
 let busy=false,polling=false,state=null,key='',deadline=0,turnDeadline=0,lastSync=0,revision=0;
 const me=user?.id;
 function updateClock(){if(!state||state.status!=='active'){clock.textContent='';return;}const elapsed=performance.now()-lastSync;clock.textContent='Tour : '+miniFormatTime((turnDeadline-elapsed)/1000)+' · Partie : '+miniFormatTime((deadline-elapsed)/1000);}
 async function act(action,pos=null){if(busy)return;busy=true;revision++;controls.querySelectorAll('button').forEach(b=>b.disabled=true);content.querySelectorAll('button').forEach(b=>b.disabled=true);try{const g=await miniCall(action,id,null,pos,state?.move_no??null);if(root.isConnected){key='';render(g)}}catch(e){if(root.isConnected){fail(e);key='';if(state)render(state)}}finally{busy=false;if(root.isConnected&&state)render(state,true)}}
 function render(g,force=false){if(!root.isConnected||user?.id!==me)return;
  state=g;if(g.server_now&&!force){lastSync=performance.now();deadline=Date.parse(g.expires_at)-Date.parse(g.server_now);turnDeadline=Date.parse(g.turn_deadline)-Date.parse(g.server_now);}
  const nextKey=[g.status,g.move_no,g.turn_side,g.captures_a,g.captures_b,g.winner_id,g.finish_reason].join('|');
  updateClock();if(!force&&key===nextKey)return;key=nextKey;
  content.textContent='';controls.textContent='';
  const mySide=g.player_a===me?1:2;
  if(g.status==='pending'){
   miniNode(content,'h3','',miniOpponent(g));miniNode(content,'p','',mySide===1?'En attente de l’acceptation de votre adversaire.':'Vous avez reçu un défi.');
   if(mySide===1)arenaButton(controls,'Annuler le défi',()=>act('cancel'));else{arenaButton(controls,'Accepter',()=>act('accept')).classList.add('primary');arenaButton(controls,'Refuser',()=>act('decline'));}
  }else if(['active','completed'].includes(g.status)){
   miniScore(content,g.name_a+(mySide===1?' · vous':''),g.name_b+(mySide===2?' · vous':''),g.captures_a,g.captures_b);
   if(g.status==='active'){const yourTurn=g.turn_side===mySide;miniNode(content,'h3','mini-turn',yourTurn?'À vous de jouer':'Au tour de '+miniOpponent(g));miniBoard(content,g.board,yourTurn&&!busy,pos=>act('move',pos));arenaButton(controls,'Abandonner',()=>{if(confirm('Abandonner cette partie et perdre de l’Élo ?'))return act('resign')});}
   else{miniNode(content,'h3','mini-turn',miniVerdict(g));miniBoard(content,g.board,false,()=>{});const before=mySide===1?g.rating_a_before:g.rating_b_before,after=mySide===1?g.rating_a_after:g.rating_b_after;miniNode(content,'p','mini-rating','Élo : '+before+' → '+after+' ('+(after-before>=0?'+':'')+(after-before)+')');const reasons={timeout:'Délai de tour dépassé.',time:'Temps de partie écoulé.',resign:'Abandon.',captures:'Objectif de captures atteint.',board:'Fin du plateau ou limite de coups.'};miniNode(content,'p','',reasons[g.finish_reason]||'Partie terminée.');arenaButton(controls,'Revanche',async()=>{const next=await miniCall('invite',null,mySide===1?g.player_b:g.player_a);if(root.isConnected)miniOpen(next.id,next)}).classList.add('primary');}
  }else miniNode(content,'p','',({declined:'Défi refusé.',expired:'Invitation expirée.',cancelled:'Partie annulée.'})[g.status]||'Partie fermée.');
 }
 async function refresh(){if(busy||polling||!root.isConnected)return;polling=true;const observed=revision;try{const g=await miniCall('get',id);if(observed===revision&&!busy&&root.isConnected){render(g);if(g.status!=='active'&&g.status!=='pending'){clearInterval(miniTimer);miniTimer=null;}}}catch(e){if(root.isConnected)fail(e)}finally{polling=false}}
 if(initial)render(initial);else await refresh();
 if(root.isConnected&&(!state||['active','pending'].includes(state.status))){let ticks=0;miniTimer=setInterval(()=>{if(!root.isConnected||user?.id!==me){clearInterval(miniTimer);return;}updateClock();if(++ticks%3===0)refresh()},500);}
}
/* Local engine, equivalent to SQL. No network request or Elo update in this mode. */
function miniNeighbours(i){const n=[];if(i>=5)n.push(i-5);if(i<20)n.push(i+5);if(i%5!==0)n.push(i-1);if(i%5!==4)n.push(i+1);return n}
function miniSurrounded(board,i,enemy){return miniNeighbours(i).every(j=>board[j]===enemy)}
function miniPlace(board,pos,side){const b=board.slice();if(b[pos]!==0)throw Error('Case occupée');const enemy=3-side;b[pos]=side;const captured=[];let a=0,c=0;for(let i=0;i<25;i++)if(b[i]===enemy&&miniSurrounded(b,i,side))captured.push(i);for(const i of captured)b[i]=0;if(side===1)a+=captured.length;else c+=captured.length;if(miniSurrounded(b,pos,enemy)){b[pos]=0;if(side===1)c++;else a++}return {board:b,a,b:c};}
function miniBotChoice(board,ca,cb){
 // Practice opponent: occasionally overlook tactics, without changing the rules.
 const legal=board.map((cell,i)=>cell===0?i:-1).filter(i=>i>=0);
 if(!legal.length)return -1;
 if(Math.random()<0.45){
  const plausible=legal.filter(i=>miniPlace(board,i,2).a===0);
  const pool=plausible.length?plausible:legal;
  return pool[Math.floor(Math.random()*pool.length)];
 }
 let best=-Infinity,choices=[];for(let i=0;i<25;i++){if(board[i])continue;const r=miniPlace(board,i,2);let score=15*(r.b-r.a);if(cb+r.b>=3)score+=1000;if(ca+r.a>=3)score-=1000;
 let retaliation=0;for(let j=0;j<25;j++)if(!r.board[j]){const x=miniPlace(r.board,j,1);retaliation=Math.max(retaliation,14*(x.a-x.b)+(ca+r.a+x.a>=3?100:0));}
 score-=retaliation;for(let j=0;j<25;j++)if(r.board[j]===1){const n=miniNeighbours(j);score+=n.filter(k=>r.board[k]===2).length*0.25;}if(score>best+0.001){best=score;choices=[i]}else if(Math.abs(score-best)<0.001)choices.push(i)}
 return choices.length?choices[Math.floor(Math.random()*choices.length)]:-1;
}
function miniBot(){
 const root=miniLayout('L’Encerclement');miniNode(root,'p','mini-practice','Entraînement contre le bot · aucun impact sur l’Élo ni le prestige');arenaButton(root,'Apprendre à jouer',miniTutorial);
 const content=miniNode(root,'div','mini-play'),clock=miniNode(root,'p','mini-clock');clock.setAttribute('role','timer');const controls=miniNode(root,'div','mini-controls');arenaButton(root,'Retour aux mini-jeux',miniGames);miniQuickHelp(root);
 let board=Array(25).fill(0),ca=0,cb=0,turn=Math.random()<0.5?1:2,moves=0,finished=false;const end=performance.now()+300000;
 function finish(){finished=true;clearInterval(miniTimer);render();}
 function render(){if(!root.isConnected)return;content.textContent='';controls.textContent='';miniScore(content,'Vous · vert','Bot · bordeaux',ca,cb);miniNode(content,'h3','mini-turn',finished?(ca>cb?'Victoire':cb>ca?'Défaite':'Égalité'):turn===1?'À vous de jouer':'Le bot réfléchit…');miniBoard(content,board,!finished&&turn===1,pos=>play(pos-1,1));if(finished){clock.textContent='Entraînement terminé · Élo inchangé';arenaButton(controls,'Rejouer',miniBot).classList.add('primary')}else arenaButton(controls,'Recommencer',()=>{if(confirm('Recommencer l’entraînement ?'))miniBot()});}
 function play(pos,side){if(!root.isConnected||finished||turn!==side||board[pos]!==0)return;const x=miniPlace(board,pos,side);board=x.board;ca+=x.a;cb+=x.b;moves++;if(ca>=3||cb>=3||moves>=50||!board.includes(0)){finish();return}turn=3-side;render();if(turn===2)schedule();}
 function schedule(){setTimeout(()=>{if(!root.isConnected||finished||turn!==2)return;const p=miniBotChoice(board,ca,cb);if(p<0)finish();else play(p,2)},450);}
 render();miniTimer=setInterval(()=>{if(!root.isConnected){clearInterval(miniTimer);return;}const left=end-performance.now();clock.textContent='Partie : '+miniFormatTime(left/1000);if(left<=0)finish()},250);if(turn===2)schedule();
}


/* Short interactive practice. Uses only the local engine, with no RPC, no rating and no timer. */
function miniQuickHelp(root){
 const d=miniNode(root,'details','mini-quick-help');miniNode(d,'summary','','Comment capturer un sceau ?');
 const demo=miniNode(d,'div','mini-quick-demo');
 [0,1,0,1,2,1,0,0,0].forEach((side,i)=>{const cell=miniNode(demo,'span','mini-preview-cell'+(i===7?' mini-quick-target':''));if(side)miniNode(cell,'span','mini-seal side-'+side,side===1?'◆':'✦');else if(i===7)cell.textContent='+';});
 miniNode(d,'p','','Posez votre sceau sur la case « + ». Le sceau bordeaux est alors entouré sur ses quatre côtés et disparaît.');
 miniNode(d,'p','','Les bords du plateau font office de murs. Les diagonales ne comptent pas. Trois captures pour gagner.');
}
function miniLessonBoard(greens,reds){
 const board=Array(25).fill(0);for(const i of greens)board[i]=1;for(const i of reds)board[i]=2;return board;
}
const miniLessons=[
 {
  title:'Capturer un sceau', task:'Le sceau bordeaux au centre est déjà entouré sur trois côtés. Posez votre sceau sur la case « + » pour fermer le piège.',
  board:miniLessonBoard([7,11,13],[12]),target:17,mark:[12],a:0,b:0,hint:'Il manque le sceau placé juste sous le sceau bordeaux.',
  success:'Bravo ! Le sceau bordeaux disparaît. Vous venez de gagner votre première capture.',expectedA:1,expectedB:0,showHint:true
 },
 {
  title:'Utiliser les bords',task:'Le coin supérieur gauche est un piège : deux de ses côtés sont déjà fermés par les murs du plateau. Placez le sceau manquant.',
  board:miniLessonBoard([1],[0]),target:5,mark:[0],a:1,b:0,hint:'Il suffit de fermer la dernière case libre juste sous le sceau bordeaux.',
  success:'Deux sceaux verts suffisent dans un coin ! Votre deuxième capture est réussie.',expectedA:1,expectedB:0,showHint:true
 },
 {
  title:'Reconnaître un piège',task:'Observez le coin inférieur droit. Les deux sceaux bordeaux vous y tendent un piège. Essayez volontairement de poser votre sceau dans ce coin pour voir ce qui se passe.',
  board:miniLessonBoard([6,12],[19,23]),target:24,mark:[19,23],a:2,b:0,hint:'Touchez la toute dernière case, en bas à droite.',
  success:'Votre sceau est immédiatement capturé : il ne reste aucune issue. Dans une vraie partie, évitez ce placement !',expectedA:0,expectedB:1,showHint:true,trap:true
 },
 {
  title:'À vous de gagner',task:'Vous avez déjà deux captures. Trouvez vous-même le coup qui vous fera gagner : repérez le sceau bordeaux presque enfermé.',
  board:miniLessonBoard([7,13,17,20],[12,3,21]),target:11,mark:[],a:2,b:1,hint:'Le sceau bordeaux au centre est entouré sur trois côtés : il reste sa case de gauche.',
  success:'Troisième capture : victoire ! Vous connaissez maintenant les trois principes essentiels du jeu.',expectedA:1,expectedB:0,showHint:false
 }
];
function miniTutorial(){
 const root=miniLayout('Apprendre L’Encerclement');
 miniNode(root,'p','mini-practice','Tutoriel interactif · quatre étapes · aucun impact sur l’Élo');
 const body=miniNode(root,'div','mini-tutorial');let step=0;
 function render(){
  const lesson=miniLessons[step];body.textContent='';
  const progress=miniNode(body,'div','mini-tutorial-progress');miniNode(progress,'span','','Étape '+(step+1)+' / '+miniLessons.length);
  const bar=miniNode(progress,'progress','');bar.max=miniLessons.length;bar.value=step+1;bar.setAttribute('aria-label','Progression du tutoriel');
  const heading=miniNode(body,'h3','mini-tutorial-heading',lesson.title);
  miniNode(body,'p','mini-tutorial-task',lesson.task);
  const score=miniNode(body,'div','mini-tutorial-score');miniScore(score,'Vous · vert','Adversaire · bordeaux',lesson.a,lesson.b);
  const boardRoot=miniNode(body,'div','mini-tutorial-board');const feedback=miniNode(body,'p','mini-tutorial-feedback','');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');const actions=miniNode(body,'div','mini-tutorial-actions');
  let done=false,show=lesson.showHint,used=false;
  function paint(board,enabled,captured=[]){
   boardRoot.textContent='';const grid=miniBoard(boardRoot,board,enabled,play);
   grid.setAttribute('aria-label','Plateau du tutoriel');
   const cells=[...grid.querySelectorAll('.mini-cell')];
   if(!done){for(const i of lesson.mark)cells[i]?.classList.add('mini-tutorial-mark');if(show){const target=cells[lesson.target];target?.classList.add(lesson.trap?'mini-tutorial-trap':'mini-tutorial-target');if(target){miniNode(target,'span','mini-tutorial-plus',lesson.trap?'!':'+');target.setAttribute('aria-label',target.getAttribute('aria-label')+' — case à essayer');}}}
   for(const i of captured){const cell=cells[i];if(cell){cell.classList.add('mini-tutorial-captured');miniNode(cell,'span','mini-tutorial-captured-label','✓');}}
   return grid;
  }
  function play(pos){
   if(done)return;const i=pos-1;
   if(i!==lesson.target){feedback.className='mini-tutorial-feedback hint';feedback.textContent='Ce coup ne permet pas de réaliser l’exercice. '+lesson.hint;return;}
   const result=miniPlace(lesson.board,i,1);
   if(result.a!==lesson.expectedA||result.b!==lesson.expectedB){feedback.textContent='Le tutoriel est indisponible. Réessayez.';return;}
   done=true;score.textContent='';miniScore(score,'Vous · vert','Adversaire · bordeaux',lesson.a+result.a,lesson.b+result.b);
   const captured=lesson.board.map((v,k)=>v!==0&&result.board[k]===0?k:-1).filter(k=>k>=0);
   if(lesson.trap)captured.push(i);
   paint(result.board,false,captured);
   feedback.className='mini-tutorial-feedback '+(lesson.trap?'hint':'success');feedback.textContent=lesson.success;
   actions.textContent='';
   if(step<miniLessons.length-1){arenaButton(actions,'Étape suivante →',()=>{step++;render();body.querySelector('h3')?.focus()}).classList.add('primary');}
   else{arenaButton(actions,'Jouer contre le bot',miniBot).classList.add('primary');arenaButton(actions,'Défier un membre',miniMemberGames);arenaButton(actions,'Revoir le tutoriel',()=>{step=0;render()});}
  }
  heading.tabIndex=-1;
  paint(lesson.board,true);
  if(!lesson.showHint)arenaButton(actions,'Voir un indice',()=>{if(done||used)return;used=true;show=true;feedback.className='mini-tutorial-feedback hint';feedback.textContent=lesson.hint;paint(lesson.board,true)});
  if(step>0)arenaButton(actions,'Étape précédente',()=>{step--;render()});
 }
 render();arenaButton(root,'Retour aux mini-jeux',miniGames);
}
