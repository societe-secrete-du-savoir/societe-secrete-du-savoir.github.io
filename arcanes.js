/* Les Arcanes du Cercle — seven distinct cards, simultaneous selection. Local practice only. */
const arcaneCards=Object.freeze([
 {name:'L’Astre',symbol:'☀',tone:'astre',motto:'La lumière dévoile les secrets.'},
 {name:'La Lune',symbol:'☾',tone:'lune',motto:'Les ombres protègent les mystères.'},
 {name:'Le Voile',symbol:'✧',tone:'voile',motto:'Tout secret a deux visages.'},
 {name:'La Clef',symbol:'⚿',tone:'clef',motto:'Nulle porte ne demeure close.'},
 {name:'Le Sablier',symbol:'⌛',tone:'sablier',motto:'Le temps triomphe des certitudes.'},
 {name:'La Couronne',symbol:'♛',tone:'couronne',motto:'Le pouvoir commande aux destins.'},
 {name:'Le Grimoire',symbol:'✥',tone:'grimoire',motto:'Le savoir transcende le pouvoir.'}
]);
const arcaneShort=['Astre','Lune','Voile','Clef','Sablier','Couronne','Grimoire'];
const arcaneDeck=()=>arcaneCards.map((_,i)=>i);
function arcaneResult(a,b){if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>6||b>6)throw Error('Arcane invalide');const gap=(b-a+7)%7;return gap===0?0:gap<=3?1:-1}
function arcaneWins(i){return arcaneDeck().filter(j=>arcaneResult(i,j)===1)}
function arcaneBotChoice(hand,opponent,random=Math.random){
 if(!hand.length||!opponent.length)throw Error('Main vide');
 if(random()<.38)return hand[Math.floor(random()*hand.length)];
 const values=hand.map(i=>opponent.reduce((s,j)=>s+arcaneResult(i,j),0));
 const max=Math.max(...values),best=hand.filter((_,k)=>values[k]===max);
 return best[Math.floor(random()*best.length)];
}
function arcanePresage(hand,opponent,random=Math.random){
 const first=arcaneBotChoice(hand,opponent,random);
 if(hand.length===1)return [first];
 // Diversify the prediction: the second card covers different adversary responses.
 const remaining=hand.filter(i=>i!==first);
 if(random()<.35)return [first,remaining[Math.floor(random()*remaining.length)]];
 const values=remaining.map(i=>opponent.reduce((total,j)=>total+Math.max(arcaneResult(first,j),arcaneResult(i,j)),0));
 const max=Math.max(...values),best=remaining.filter((_,k)=>values[k]===max);
 return [first,best[Math.floor(random()*best.length)]];
}
function arcanePairValid(hand,pair){return Array.isArray(pair)&&pair.length===Math.min(2,hand.length)&&new Set(pair).size===pair.length&&pair.every(i=>hand.includes(i))}
function arcaneBotSeal(card,opposing,seals,round,random=Math.random){
 if(!seals)return false;
 const chance=opposing.filter(i=>arcaneResult(card,i)===1).length/opposing.length;
 return chance>0&&(round===7||random()<(chance===1?.93:chance>=.5?.6:.08));
}
function arcaneNew(){return {you:arcaneDeck(),bot:arcaneDeck(),history:[],a:0,b:0,sealsA:2,sealsB:2}}
function arcaneRound(s,a,b,useA=false,useB=false){
 if(!s.you.includes(a)||!s.bot.includes(b)||s.history.length>=7)throw Error('Carte déjà jouée');
 if((useA&&s.sealsA<1)||(useB&&s.sealsB<1))throw Error('Sceau indisponible');
 const result=arcaneResult(a,b),gainA=result===1?(useA?2:1):0,gainB=result===-1?(useB?2:1):0;
 return {you:s.you.filter(i=>i!==a),bot:s.bot.filter(i=>i!==b),history:[...s.history,{a,b,result,useA,useB,gainA,gainB}],a:s.a+gainA,b:s.b+gainB,sealsA:s.sealsA-(useA?1:0),sealsB:s.sealsB-(useB?1:0)};
}
function arcaneCard(parent,i,{button=false,selected=false,onClick,small=false}={}){
 const c=arcaneCards[i],el=miniNode(parent,button?'button':'div','arc-card arc-'+c.tone+(selected?' is-selected':'')+(small?' arc-small':''));
 if(button){el.type='button';el.setAttribute('aria-pressed',String(selected));el.setAttribute('aria-label',c.name+' bat '+arcaneWins(i).map(j=>arcaneCards[j].name).join(', '));el.onclick=onClick}
 const art=miniNode(el,'span','arc-card-art');miniNode(art,'span','arc-card-sig',c.symbol).setAttribute('aria-hidden','true');miniNode(el,'span','arc-card-name',c.name);const dom=miniNode(el,'span','arc-card-dom');miniNode(dom,'span','arc-dom-label','Domine');miniNode(dom,'span','arc-dom-names',arcaneWins(i).map(j=>arcaneShort[j]).join(' · '));return el;
}
function arcaneBack(parent){const b=miniNode(parent,'div','arc-card arc-back');miniNode(b,'span','arc-card-border');miniNode(b,'span','arc-card-sig','✦');miniNode(b,'span','arc-card-name','Le Cercle');return b}
function arcaneGuard(root){if(user?.id&&profile&&!guestToken)return true;miniNode(root,'p','','Rejoignez le Cercle pour accéder aux Arcanes.');return false}
function arcaneRules(root){
 const d=miniNode(root,'details','arc-rules');miniNode(d,'summary','','Règles des Arcanes');
 miniNode(d,'p','','Vous et l’Oracle commencez avec les mêmes sept cartes et deux sceaux de puissance.');
 const steps=miniNode(d,'ol','arc-rules-steps');
 miniNode(steps,'li','','Présages : sélectionnez deux cartes de votre main. Les deux joueurs révèlent leurs présages.');
 miniNode(steps,'li','','Choix secret : jouez l’une des deux cartes annoncées. Vous pouvez engager un sceau. La carte non jouée retourne dans votre main.');
 miniNode(steps,'li','','Révélation : chaque carte domine les trois noms inscrits sur sa face. Une victoire vaut 1 point, ou 2 avec un sceau. Une défaite ou une égalité vaut 0 ; un sceau engagé est alors perdu.');
 miniNode(steps,'li','','Fin : les cartes jouées quittent la main. Après sept manches, le meilleur score gagne. À la dernière carte, passez directement au choix secret.');
 miniNode(d,'p','','Entraînement contre l’Oracle : aucun Élo, aucun prestige.');miniNode(d,'h4','','Affinités des sept cartes');
 const t=miniNode(d,'table','arc-table'),head=miniNode(t,'thead'),hr=miniNode(head,'tr');miniNode(hr,'th','','Arcane');miniNode(hr,'th','','Domine');const body=miniNode(t,'tbody');arcaneCards.forEach((card,i)=>{const r=miniNode(body,'tr');miniNode(r,'th','',card.symbol+' '+card.name);miniNode(r,'td','',arcaneWins(i).map(j=>arcaneCards[j].name).join(' · '))});
}
function arcaneMenu(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 miniNode(root,'p','arc-intro','Sept cartes, deux sceaux, sept manches. Annoncez vos présages, lisez ceux de l’Oracle et scellez votre choix.');
 const sample=miniNode(root,'div','arc-showcase');[0,3,5].forEach(i=>arcaneCard(sample,i));
 arenaButton(root,'Apprendre à jouer',arcaneTutorial).classList.add('primary');
 arenaButton(root,'Affronter le bot',arcaneBot);
 miniNode(root,'p','arc-muted','Entraînement sans Élo ni prestige. Le duel compétitif sera disponible après validation du serveur.');
 arcaneRules(root);arenaButton(root,'Retour aux mini-jeux',miniGames);
}
function arcaneTutorial(){
 const root=miniLayout('Initiation aux Arcanes');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 const lessons=[{title:'Lire une carte',instruction:'Le Voile est révélé. Choisissez une carte qui le domine.',enemy:2,hand:[0,2,4],test:r=>r===1,success:'L’Astre domine le Voile : vous gagnez un point.'},{title:'Éviter le piège',instruction:'La Couronne se prépare. Sélectionnez une carte qui la bat.',enemy:5,hand:[1,3,5],test:r=>r===1,success:'La Clef domine la Couronne. Observer les affinités permet de choisir sans hasard.'},{title:'Préserver votre main',instruction:'Le Sablier est la dernière carte adverse. Sélectionnez-la aussi pour obtenir une égalité.',enemy:4,hand:[0,4,5],test:r=>r===0,success:'Deux cartes identiques ne donnent aucun point. Chaque carte ne peut être jouée qu’une fois.'}];
 let step=0;
 function render(){root.textContent='';const l=lessons[step];miniNode(root,'small','arc-muted','Étape '+(step+1)+' / '+lessons.length);miniNode(root,'h3','',l.title);miniNode(root,'p','',l.instruction);const foe=miniNode(root,'div','arc-tutorial-foe');arcaneCard(foe,l.enemy);const hand=miniNode(root,'div','arc-hand arc-tutorial-hand');const feedback=miniNode(root,'p','arc-feedback','');feedback.setAttribute('role','status');const next=miniNode(root,'div','arc-actions');let done=false;for(const i of l.hand)arcaneCard(hand,i,{button:true,onClick:()=>{if(done)return;const r=arcaneResult(i,l.enemy);if(!l.test(r)){feedback.textContent='Pas encore : '+arcaneCards[i].name+' domine '+arcaneWins(i).map(j=>arcaneCards[j].name).join(', ')+'. Réessayez.';return;}done=true;feedback.textContent=l.success;feedback.classList.add('success');hand.querySelectorAll('button').forEach(b=>b.disabled=true);arenaButton(next,step===lessons.length-1?'Découvrir les présages':'Étape suivante',()=>{if(step===lessons.length-1)arcaneStrategyLesson(root);else{step++;render()}}).classList.add('primary')}});arcaneRules(root);arenaButton(root,'Retour aux Arcanes',arcaneMenu);}
 render();
}
function arcaneMatchups(parent,card,opponents){
 const row=miniNode(parent,'div','arc-matchups');for(const j of opponents){const result=arcaneResult(card,j);const label=result===1?'Domine':result===-1?'Perd contre':'Égalité avec';miniNode(row,'span','arc-match '+(result===1?'win':result===-1?'loss':'tie'),label+' '+arcaneShort[j]);}return row
}
function arcaneSealButton(parent,enabled,on,click){
 const b=arenaButton(parent,on?'✦ Sceau engagé · retirer':'✦ Engager un sceau',click);b.classList.add('arc-seal-button');b.setAttribute('aria-pressed',String(on));b.disabled=!enabled;return b
}
function arcaneStrategyLesson(root){
 let pair=[],selected=null,seal=false,phase='pair';const hand=[0,2,4],enemy=[1,5];
 function paint(){root.textContent='';miniNode(root,'h3','','Présages et sceaux');miniNode(root,'p','',phase==='pair'?'Choisissez deux cartes : votre adversaire connaîtra seulement ces deux possibilités.':phase==='choice'?'L’adversaire annonce Lune et Couronne. Choisissez votre carte finale et décidez si vous engagez un sceau.':'Le choix adverse était la Couronne. Le sceau double seulement vos points en cas de victoire.');
  if(phase==='done'){const result=arcaneResult(selected,5);const row=miniNode(root,'div','arc-tabletop');arcaneCard(row,selected);arcaneCard(row,5);miniNode(root,'p','arc-feedback',result===1?'Victoire : '+(seal?'2 points !':'1 point !'):result===-1?'Défaite : aucun point.':'Égalité : aucun point.');arenaButton(root,'Affronter le bot',arcaneBot).classList.add('primary');arenaButton(root,'Recommencer l’exercice',()=>arcaneStrategyLesson(root));return;}
  if(phase==='choice'){const row=miniNode(root,'div','arc-offer-row');for(const i of enemy)arcaneCard(row,i);}
  const row=miniNode(root,'div','arc-hand arc-tutorial-hand');for(const i of phase==='pair'?hand:pair){arcaneCard(row,i,{button:true,selected:phase==='pair'?pair.includes(i):selected===i,onClick:()=>{if(phase==='pair'){if(pair.includes(i))pair=pair.filter(j=>j!==i);else if(pair.length<2)pair=[...pair,i];}else selected=i;paint()}});}
  const actions=miniNode(root,'div','arc-actions');
  if(phase==='pair'){const btn=arenaButton(actions,'Révéler les présages',()=>{if(pair.length===2){phase='choice';paint()}});btn.classList.add('primary');btn.disabled=pair.length!==2;}
  else{if(selected!==null)arcaneMatchups(root,selected,enemy);arcaneSealButton(actions,true,seal,()=>{seal=!seal;paint()});const btn=arenaButton(actions,'Sceller mon choix',()=>{if(selected!==null){phase='done';paint()}});btn.classList.add('primary');btn.disabled=selected===null;}
  arenaButton(root,'Retour aux Arcanes',arcaneMenu);
 }paint();
}
/* A real hand is a fan of overlapping cards. Only the player's cards show their faces. */
function arcaneFan(parent,count,kind,label){
 const wrap=miniNode(parent,'div','arc-fan-wrap arc-'+kind+'-fan');const shell=miniNode(wrap,'div','arc-fan-shell');
 const fan=miniNode(shell,'div','arc-fan');fan.setAttribute('role','group');fan.setAttribute('aria-label',label);
 fan.style.setProperty('--fan-count',String(count));
 return {wrap,shell,fan,add:(card,index,name)=>{const centered=index-(count-1)/2;const angle=count<2?0:centered*Math.min(6,24/Math.max(1,count-1));card.classList.add('arc-fan-card');card.style.setProperty('--fan-angle',angle+'deg');card.style.setProperty('--fan-lift',(Math.abs(centered)*3)+'px');card.style.setProperty('--fan-order',String(index+1));if(name)miniNode(card,'span','arc-fan-tab',name).setAttribute('aria-hidden','true');}}
}
function arcaneOpponentFan(parent,count){
 const wrap=miniNode(parent,'div','arc-opponent-hand');miniNode(wrap,'small','arc-offer-title','Main de l’Oracle · '+count+' carte'+(count===1?'':'s'));
 const fan=arcaneFan(wrap,count,'opponent','Cartes cachées de l’Oracle');for(let i=0;i<count;i++)fan.add(arcaneBack(fan.fan),i);return fan;
}
function arcaneBot(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 const board=miniNode(root,'div','arc-board');let state=arcaneNew(),selected=null,offered=[],botOffer=[],committed=null,botSeal=false,seal=false,phase='presage',timer=null;
 // Bot announces two before seeing the player's pair, then commits to one before seeing their final choice.
 function revealOffers(){
  if(phase!=='presage'||!arcanePairValid(state.you,offered))return;
  committed=arcaneBotChoice(botOffer,offered);botSeal=arcaneBotSeal(committed,offered,state.sealsB,state.history.length+1);selected=offered.length===1?offered[0]:null;seal=false;phase='choose';
 }
 function startRound(){
  offered=[];selected=null;committed=null;seal=false;botSeal=false;phase='presage';botOffer=arcanePresage(state.bot,state.you);
  if(state.you.length===1){offered=state.you.slice();revealOffers();}
 }
 function announce(i){if(phase!=='presage'||!state.you.includes(i))return;if(offered.includes(i))offered=offered.filter(j=>j!==i);else if(offered.length<2)offered=[...offered,i];render();focusCard(i)}
 function focusCard(i){board.querySelector('.arc-hand button[data-arcane="'+i+'"]')?.focus({preventScroll:true})}
 function render(){
  if(!root.isConnected)return;const previousScroll=board.querySelector('.arc-player-fan .arc-fan-shell')?.scrollLeft||0;board.textContent='';
  const finished=phase==='finished',last=state.history.at(-1),resolved=phase==='resolved'||finished;
  const round=state.history.length+(resolved?0:1);
  const score=miniNode(board,'div','arc-score');
  for(const [name,n,seals] of [['Vous',state.a,state.sealsA],['L’Oracle',state.b,state.sealsB]]){const box=miniNode(score,'div','');miniNode(box,'span','',name);miniNode(box,'strong','',String(n));const tokens=miniNode(box,'span','arc-seal-count',('✦ '.repeat(seals)+'◇ '.repeat(2-seals)).trim());tokens.setAttribute('aria-label',seals+' sceaux disponibles');}
  miniNode(board,'div','arc-round','Manche '+Math.min(7,round)+' / 7 · entraînement sans Élo');if(!finished)arcaneOpponentFan(board,state.bot.length);miniNode(board,'h3','arc-phase',phase==='presage'?'1. Les Présages':phase==='choose'?'2. Le Choix':phase==='reveal'?'3. La Révélation':finished?'Fin du duel':'3. Résultat');
  const status=miniNode(board,'p','arc-feedback');status.setAttribute('role','status');
  if(phase==='presage'){
   status.textContent='Choisissez deux cartes dans votre main. L’Oracle a déjà choisi les siennes.';
  }else if(phase==='choose'){
   status.textContent='Les présages sont révélés. Choisissez une seule de vos deux cartes.';
   miniNode(board,'small','arc-offer-title','Présages de l’Oracle');const row=miniNode(board,'div','arc-offer-row');botOffer.forEach(i=>arcaneCard(row,i));
   if(selected!==null){miniNode(board,'small','arc-offer-title','Votre confrontation');arcaneMatchups(board,selected,botOffer);}
  }else{
   const table=miniNode(board,'div','arc-tabletop'),yours=miniNode(table,'div','arc-seat'),theirs=miniNode(table,'div','arc-seat');miniNode(yours,'small','','Votre Arcane');miniNode(theirs,'small','','Arcane de l’Oracle');
   if(resolved){arcaneCard(yours,last.a);arcaneCard(theirs,last.b);if(last.useA)miniNode(yours,'small','arc-seal-count','✦ Sceau utilisé');if(last.useB)miniNode(theirs,'small','arc-seal-count','✦ Sceau utilisé');}
   else{arcaneBack(yours);arcaneBack(theirs);}
   if(finished)status.textContent=state.a>state.b?'Victoire !':state.a<state.b?'L’Oracle remporte le duel.':'Égalité !';
   else if(resolved)status.textContent=last.result===1?'Vous remportez '+last.gainA+' point'+(last.gainA>1?'s':'')+' !':last.result===-1?'L’Oracle remporte '+last.gainB+' point'+(last.gainB>1?'s':'')+'.':'Égalité : aucun point.';
   else status.textContent='Les Arcanes se révèlent…';
  }
  if(!finished){
   if(resolved){miniNode(board,'p','arc-muted',state.you.length+' carte(s) restantes. La carte annoncée mais non jouée est revenue dans votre main.')}
   miniNode(board,'h3','arc-hand-title','Votre main · '+state.you.length+' carte'+(state.you.length===1?'':'s'));
   const fan=arcaneFan(board,state.you.length,'player','Votre main de cartes');const hand=fan.fan;
   state.you.forEach((i,index)=>{
    const selectable=phase==='presage'||(phase==='choose'&&offered.includes(i));const active=phase==='presage'?offered.includes(i):selected===i;
    const b=arcaneCard(hand,i,{button:selectable,selected:active,onClick:()=>{if(phase==='presage'){announce(i);return;}if(phase!=='choose'||!offered.includes(i))return;selected=i;render();focusCard(i)}});
    if(selectable)b.dataset.arcane=String(i);else{b.setAttribute('aria-disabled','true');if(phase==='choose')b.classList.add('arc-unavailable')}
    fan.add(b,index,arcaneShort[i]);
   });
   fan.shell.scrollLeft=previousScroll;
   // The fan exposes the titles even when overlapping. The selected cards' matchups remain fully readable.
   const inspect=miniNode(board,'div','arc-hand-readout');const chosen=phase==='presage'?offered:phase==='choose'&&selected!==null?[selected]:[];
   if(chosen.length){chosen.forEach(i=>{const line=miniNode(inspect,'div','');miniNode(line,'strong','',arcaneCards[i].name);miniNode(line,'span','','Domine : '+arcaneWins(i).map(j=>arcaneShort[j]).join(' · '));})}
   else if(phase==='presage')miniNode(inspect,'p','arc-muted','Touchez une carte pour la soulever et lire ses affinités.');
   if(phase==='presage'||phase==='choose')miniNode(board,'p','arc-fan-hint','Faites glisser la main si nécessaire pour voir toutes les cartes.');

  }
  const action=miniNode(board,'div','arc-actions');
  if(phase==='presage'){
   const b=arenaButton(action,'Révéler mes présages ('+offered.length+'/2)',()=>{revealOffers();render()});b.classList.add('primary');b.disabled=!arcanePairValid(state.you,offered);
  }else if(phase==='choose'){
   arcaneSealButton(action,state.sealsA>0,seal,()=>{if(phase==='choose'&&state.sealsA>0){seal=!seal;render();board.querySelector('.arc-seal-button')?.focus({preventScroll:true})}});
   if(seal)miniNode(board,'p','arc-muted','Sceau engagé : une victoire rapporte 2 points ; une égalité ou une défaite consomme le sceau sans bonus.');
   const b=arenaButton(action,'Sceller mon choix',()=>{if(phase!=='choose'||selected===null||!offered.includes(selected))return;phase='reveal';const a=selected,enemy=committed,useA=seal,useB=botSeal;render();timer=setTimeout(()=>{if(!root.isConnected||phase!=='reveal')return;state=arcaneRound(state,a,enemy,useA,useB);phase=state.history.length===7?'finished':'resolved';render();board.querySelector('.arc-actions button')?.focus({preventScroll:true})},650)});b.classList.add('primary');b.disabled=selected===null;
  }else if(phase==='resolved')arenaButton(action,'Manche suivante',()=>{startRound();render()}).classList.add('primary');
  else if(finished){miniNode(board,'p','arc-muted','Votre Élo et votre prestige restent inchangés.');arenaButton(action,'Rejouer',arcaneBot).classList.add('primary');}
  if(state.history.length){const hist=miniNode(board,'details','arc-history');hist.open=finished;miniNode(hist,'summary','','Historique des manches');const list=miniNode(hist,'ol','');state.history.forEach(h=>miniNode(list,'li','',arcaneCards[h.a].name+(h.useA?' ✦':'')+' / '+arcaneCards[h.b].name+(h.useB?' ✦':'')+' — '+(h.result===1?'victoire +'+h.gainA:h.result===-1?'défaite, adversaire +'+h.gainB:'égalité')))}
 }
 startRound();render();arcaneRules(root);arenaButton(root,'Retour aux Arcanes',()=>{if(phase==='finished'||confirm('Quitter cet entraînement ?')){clearTimeout(timer);arcaneMenu()}});
}
