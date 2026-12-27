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
function arcaneNew(){return {you:arcaneDeck(),bot:arcaneDeck(),history:[],a:0,b:0}}
function arcaneRound(s,a,b){
 if(!s.you.includes(a)||!s.bot.includes(b)||s.history.length>=7)throw Error('Carte déjà jouée');
 const result=arcaneResult(a,b);return {you:s.you.filter(i=>i!==a),bot:s.bot.filter(i=>i!==b),history:[...s.history,{a,b,result}],a:s.a+(result===1?1:0),b:s.b+(result===-1?1:0)};
}
function arcaneCard(parent,i,{button=false,selected=false,onClick,small=false}={}){
 const c=arcaneCards[i],el=miniNode(parent,button?'button':'div','arc-card arc-'+c.tone+(selected?' is-selected':'')+(small?' arc-small':''));
 if(button){el.type='button';el.setAttribute('aria-pressed',String(selected));el.setAttribute('aria-label',c.name+' bat '+arcaneWins(i).map(j=>arcaneCards[j].name).join(', '));el.onclick=onClick}
 miniNode(el,'span','arc-card-border');miniNode(el,'span','arc-card-sig',c.symbol).setAttribute('aria-hidden','true');miniNode(el,'span','arc-card-name',c.name);return el;
}
function arcaneBack(parent){const b=miniNode(parent,'div','arc-card arc-back');miniNode(b,'span','arc-card-border');miniNode(b,'span','arc-card-sig','✦');miniNode(b,'span','arc-card-name','Le Cercle');return b}
function arcaneGuard(root){if(user?.id&&profile&&!guestToken)return true;miniNode(root,'p','','Rejoignez le Cercle pour accéder aux Arcanes.');return false}
function arcaneRules(root){
 const d=miniNode(root,'details','arc-rules');miniNode(d,'summary','','Les sept Arcanes et leurs affinités');
 miniNode(d,'p','','Les deux joueurs disposent des mêmes sept cartes. Chacun en choisit une secrètement : elles sont révélées ensemble. Chaque carte domine trois autres, perd contre trois autres et fait égalité avec elle-même. La victoire rapporte un point. Une carte jouée est définitivement retirée de la main. Après sept manches, le plus grand score gagne.');
 const t=miniNode(d,'table','arc-table'),head=miniNode(t,'thead'),hr=miniNode(head,'tr');miniNode(hr,'th','','Arcane');miniNode(hr,'th','','Domine');const body=miniNode(t,'tbody');arcaneCards.forEach((card,i)=>{const r=miniNode(body,'tr');miniNode(r,'th','',card.symbol+' '+card.name);miniNode(r,'td','',arcaneWins(i).map(j=>arcaneCards[j].name).join(' · '))});
}
function arcaneMenu(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 miniNode(root,'p','arc-intro','Sept cartes, sept manches. Lisez votre adversaire, choisissez dans l’ombre et révélez votre destin.');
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
 function render(){root.textContent='';const l=lessons[step];miniNode(root,'small','arc-muted','Étape '+(step+1)+' / '+lessons.length);miniNode(root,'h3','',l.title);miniNode(root,'p','',l.instruction);const foe=miniNode(root,'div','arc-tutorial-foe');arcaneCard(foe,l.enemy);const hand=miniNode(root,'div','arc-hand arc-tutorial-hand');const feedback=miniNode(root,'p','arc-feedback','');feedback.setAttribute('role','status');const next=miniNode(root,'div','arc-actions');let done=false;for(const i of l.hand)arcaneCard(hand,i,{button:true,onClick:()=>{if(done)return;const r=arcaneResult(i,l.enemy);if(!l.test(r)){feedback.textContent='Pas encore : '+arcaneCards[i].name+' domine '+arcaneWins(i).map(j=>arcaneCards[j].name).join(', ')+'. Réessayez.';return;}done=true;feedback.textContent=l.success;feedback.classList.add('success');hand.querySelectorAll('button').forEach(b=>b.disabled=true);arenaButton(next,step===lessons.length-1?'Affronter le bot':'Étape suivante',()=>{if(step===lessons.length-1)arcaneBot();else{step++;render()}}).classList.add('primary')}});arcaneRules(root);arenaButton(root,'Retour aux Arcanes',arcaneMenu);}
 render();
}
function arcaneBot(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 const board=miniNode(root,'div','arc-board');let state=arcaneNew(),selected=null,committed=null,phase='choose',timer=null;
 // The opponent commits before the player sees the selection UI. Never receives the selected card.
 function commit(){committed=arcaneBotChoice(state.bot,state.you);selected=null;phase='choose'}
 function render(){
  if(!root.isConnected)return;board.textContent='';
  const finished=phase==='finished',last=state.history.at(-1),round=state.history.length+(phase==='choose'||phase==='reveal'?1:0);
  const score=miniNode(board,'div','arc-score');for(const [name,n] of [['Vous',state.a],['L’Oracle',state.b]]){const box=miniNode(score,'div','');miniNode(box,'span','',name);miniNode(box,'strong','',String(n))}
  miniNode(board,'div','arc-round','Manche '+Math.min(7,round)+' / 7 · entraînement sans Élo');
  const table=miniNode(board,'div','arc-tabletop');const yours=miniNode(table,'div','arc-seat'),theirs=miniNode(table,'div','arc-seat');miniNode(yours,'small','','Votre Arcane');miniNode(theirs,'small','','Arcane de l’Oracle');
  if(phase==='resolved'||finished){arcaneCard(yours,last.a);arcaneCard(theirs,last.b)}
  else{if(selected!==null)arcaneCard(yours,selected);else arcaneBack(yours);arcaneBack(theirs);}
  const status=miniNode(board,'p','arc-feedback');status.setAttribute('role','status');
  if(finished){status.textContent=state.a>state.b?'Victoire !':state.a<state.b?'L’Oracle remporte le duel.':'Égalité !';miniNode(board,'p','arc-muted','Votre Élo et votre prestige restent inchangés.');}
  else if(phase==='resolved'){status.textContent=last.result===1?'Vous remportez la manche !':last.result===-1?'L’Oracle remporte la manche.':'Égalité : aucun point.';}
  else if(phase==='reveal')status.textContent='Les Arcanes se révèlent…';
  else status.textContent=selected===null?'L’Oracle a choisi. Sélectionnez votre carte.':arcaneCards[selected].name+' domine '+arcaneWins(selected).map(i=>arcaneCards[i].name).join(', ')+'.';
  if(!finished){
   miniNode(board,'h3','arc-hand-title','Votre main · '+state.you.length+' carte'+(state.you.length===1?'':'s'));
   const hand=miniNode(board,'div','arc-hand');
   for(const i of arcaneDeck()){
    if(!state.you.includes(i)){const used=miniNode(hand,'div','arc-used');miniNode(used,'span','',arcaneCards[i].symbol);miniNode(used,'small','',arcaneCards[i].name+' · joué');continue;}
    const b=arcaneCard(hand,i,{button:phase==='choose',selected:selected===i,onClick:()=>{if(phase!=='choose')return;selected=i;render();const buttons=board.querySelectorAll('.arc-hand button');[...buttons].find(x=>x.getAttribute('aria-pressed')==='true')?.focus({preventScroll:true})}});if(phase!=='choose')b.setAttribute('aria-disabled','true')
   }
   miniNode(board,'p','arc-muted','Arcanes encore disponibles chez l’Oracle : '+state.bot.map(i=>arcaneCards[i].name).join(' · '));
  }
  const action=miniNode(board,'div','arc-actions');
  if(phase==='choose'){const b=arenaButton(action,'Sceller mon choix',()=>{if(phase!=='choose'||selected===null)return;phase='reveal';render();const a=selected,enemy=committed;timer=setTimeout(()=>{if(!root.isConnected||phase!=='reveal')return;state=arcaneRound(state,a,enemy);phase=state.history.length===7?'finished':'resolved';render();board.querySelector('.arc-actions button')?.focus({preventScroll:true})},650)});b.classList.add('primary');b.disabled=selected===null;}
  else if(phase==='resolved')arenaButton(action,'Manche suivante',()=>{commit();render()}).classList.add('primary');
  else if(finished)arenaButton(action,'Rejouer',arcaneBot).classList.add('primary');
  if(state.history.length){const hist=miniNode(board,'details','arc-history');hist.open=finished;miniNode(hist,'summary','','Historique des manches');const list=miniNode(hist,'ol','');state.history.forEach(h=>miniNode(list,'li','',arcaneCards[h.a].name+' / '+arcaneCards[h.b].name+' — '+(h.result===1?'victoire':h.result===-1?'défaite':'égalité')))}
 }
 commit();render();arcaneRules(root);arenaButton(root,'Retour aux Arcanes',()=>{if(phase==='finished'||confirm('Quitter cet entraînement ?')){clearTimeout(timer);arcaneMenu()}});
}
