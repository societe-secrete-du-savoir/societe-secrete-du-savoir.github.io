/* Les Arcanes du Cercle — original hidden-card bluff game, local practice. */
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

const arcanePowers=Object.freeze([
 {name:'Vérité',short:'Révèle un ancien pli',detail:'Révèle la plus ancienne carte adverse encore cachée, jouée lors d’une manche précédente.'},
 {name:'Larcin',short:'Vole 1 influence',detail:'Prend un point d’influence à l’adversaire s’il en possède, sauf si le Voile le protège.'},
 {name:'Protection',short:'Bloque le vol',detail:'Empêche l’adversaire de vous voler de l’influence pendant cette manche.'},
 {name:'Sabotage',short:'Annule le pouvoir adverse',detail:'Neutralise le pouvoir adverse cette manche. Deux Clefs se neutralisent.'},
 {name:'Patience',short:'+1 si vous êtes derrière',detail:'Gagne un point d’influence si vous étiez derrière votre adversaire au début de la manche.'},
 {name:'Ambition',short:'+2 influence',detail:'Gagne deux points d’influence.'},
 {name:'Usurpation',short:'Copie votre dernier pouvoir',detail:'Reproduit votre dernier pouvoir effectivement activé. Sans précédent, le Grimoire reste sans effet.'}
]);
function arcaneNew(){return {you:arcaneDeck(),bot:arcaneDeck(),claimsA:[],claimsB:[],history:[],a:0,b:0,suspA:2,suspB:2,lastA:null,lastB:null}}
function arcaneResolve(s,a,claimA,b,claimB,accA=false,accB=false){
 if(s.history.length>=7||!s.you.includes(a)||!s.bot.includes(b)||!arcaneDeck().includes(claimA)||!arcaneDeck().includes(claimB)||s.claimsA.includes(claimA)||s.claimsB.includes(claimB))throw Error('Choix invalide');
 if((accA&&s.suspA<1)||(accB&&s.suspB<1))throw Error('Soupçon indisponible');
 const n={...s,you:s.you.filter(i=>i!==a),bot:s.bot.filter(i=>i!==b),claimsA:[...s.claimsA,claimA],claimsB:[...s.claimsB,claimB],history:s.history.map(h=>({...h})),suspA:s.suspA-(accA&&b===claimB?1:0),suspB:s.suspB-(accB&&a===claimA?1:0)};
 const events=[];let cancelledA=false,cancelledB=false;
 if(accA){if(b!==claimB){n.a++;cancelledB=true;events.push('Vous démasquez l’Oracle : +1 influence, son pouvoir est annulé et votre sceau revient.')}else{n.b++;events.push('L’Oracle disait vrai : +1 influence pour lui, vous perdez définitivement un sceau.');}}
 if(accB){if(a!==claimA){n.b++;cancelledA=true;events.push('L’Oracle vous démasque : +1 influence pour lui, votre pouvoir est annulé et il conserve son sceau.')}else{n.a++;events.push('L’Oracle vous accuse à tort : +1 influence pour vous, il perd définitivement un sceau.');}}
 let pa=cancelledA?null:claimA===6?s.lastA:claimA,pb=cancelledB?null:claimB===6?s.lastB:claimB;
 if(!cancelledA&&claimA===6&&pa===null)events.push('Votre Grimoire n’a pas encore de pouvoir à copier.');
 if(!cancelledB&&claimB===6&&pb===null)events.push('Le Grimoire de l’Oracle n’a pas encore de pouvoir à copier.');
 const keyA=pa===3,keyB=pb===3;if(keyA){pb=null;events.push('Votre Clef neutralise le pouvoir de l’Oracle.')}if(keyB){pa=null;events.push('La Clef de l’Oracle neutralise votre pouvoir.')}
 if(pa===5){n.a+=2;events.push('Votre Couronne : +2 influence.')}if(pb===5){n.b+=2;events.push('Couronne de l’Oracle : +2 influence.')}
 const stealA=pa===1&&pb!==2&&n.b>0,stealB=pb===1&&pa!==2&&n.a>0;
 if(stealA){n.a++;n.b--;events.push('Votre Lune vole 1 influence.')}else if(pa===1)events.push(pb===2?'Le Voile de l’Oracle bloque votre vol.':'L’Oracle ne possède rien à voler.');
 if(stealB){n.b++;n.a--;events.push('La Lune de l’Oracle vole 1 influence.')}else if(pb===1)events.push(pa===2?'Votre Voile bloque le vol.':'Vous ne possédez rien à voler.');
 if(pa===2&&pb!==1)events.push('Votre Voile vous protège cette manche.');if(pb===2&&pa!==1)events.push('Le Voile de l’Oracle le protège cette manche.');
 if(pa===4){if(s.a<s.b){n.a++;events.push('Votre Sablier : +1 influence, vous étiez derrière.')}else events.push('Votre Sablier ne rapporte rien : vous n’étiez pas derrière.');}
 if(pb===4){if(s.b<s.a){n.b++;events.push('Sablier de l’Oracle : +1 influence, il était derrière.')}else events.push('Le Sablier de l’Oracle ne rapporte rien.');}
 if(pa===0){const h=n.history.find(x=>!x.revealB);if(h){h.revealB=true;events.push('Votre Astre dévoile un ancien pli adverse : '+arcaneCards[h.b].name+'.')}else events.push('Votre Astre ne trouve aucun ancien pli caché.')}
 if(pb===0){const h=n.history.find(x=>!x.revealA);if(h){h.revealA=true;events.push('L’Astre de l’Oracle dévoile un de vos anciens plis.')}else events.push('L’Astre de l’Oracle ne trouve aucun ancien pli caché.')}
 if(pa!==null)n.lastA=pa;if(pb!==null)n.lastB=pb;
 if(!events.length)events.push('Aucune accusation : les pouvoirs annoncés s’appliquent normalement.');
 n.history.push({a,b,claimA,claimB,accA,accB,revealA:accB,revealB:accA,events,deltaA:n.a-s.a,deltaB:n.b-s.b});
 return n;
}
function arcaneBotPlan(s,rng=Math.random){
 const options=arcaneDeck().filter(i=>!s.claimsB.includes(i));if(!options.length)throw Error('Pas d’annonce');
 const score=i=>[s.history.some(h=>!h.revealA)?1.7:.25,s.a>0?2.3:.45,s.b>0?1.05:.3,1.3,s.b<s.a?1.8:.35,3,s.lastB===5?2.75:s.lastB===null?.1:1.75][i];
 const claim=rng()<.34?options[Math.floor(rng()*options.length)]:options.reduce((best,i)=>score(i)+(s.bot.includes(i)?.45:0)>score(best)+(s.bot.includes(best)?.45:0)?i:best,options[0]);
 const other=s.bot.filter(i=>i!==claim);const actual=s.bot.includes(claim)&&(!other.length||rng()<.66)?claim:(other.length?other[Math.floor(rng()*other.length)]:s.bot[0]);
 return {actual,claim};
}
function arcaneBotAccuse(s,claim,rng=Math.random){
 if(!s.suspB)return false;
 // Only previously revealed cards and public announcements are used. No access to the actual hidden choice.
 if(s.history.some(h=>h.revealA&&h.a===claim))return true;
 const high=claim===5||claim===6&&s.lastA===5;
 return rng()<(high?.43:.22)+(s.history.length>=5?.16:0);
}
function arcaneCard(parent,i,{button=false,selected=false,onClick,small=false}={}){
 const c=arcaneCards[i],p=arcanePowers[i],el=miniNode(parent,button?'button':'div','arc-card arc-'+c.tone+(selected?' is-selected':'')+(small?' arc-small':''));
 if(button){el.type='button';el.setAttribute('aria-pressed',String(selected));el.setAttribute('aria-label',c.name+' : '+p.detail);el.onclick=onClick}
 const art=miniNode(el,'span','arc-card-art');miniNode(art,'span','arc-card-sig',c.symbol).setAttribute('aria-hidden','true');
 miniNode(el,'span','arc-card-name',c.name);const dom=miniNode(el,'span','arc-card-dom');miniNode(dom,'span','arc-dom-label',p.name);miniNode(dom,'span','arc-dom-names',p.short);return el;
}
function arcaneBack(parent){const b=miniNode(parent,'div','arc-card arc-back');miniNode(b,'span','arc-card-border');miniNode(b,'span','arc-card-sig','✦');miniNode(b,'span','arc-card-name','Le Cercle');return b}
function arcaneGuard(root){if(user?.id&&profile&&!guestToken)return true;miniNode(root,'p','','Rejoignez le Cercle pour accéder aux Arcanes.');return false}

function arcaneRules(root){
 const d=miniNode(root,'details','arc-rules');miniNode(d,'summary','','Règles de la bataille menteuse');
 miniNode(d,'p','','Sept cartes, deux sceaux de suspicion et zéro influence au départ. Votre objectif : avoir plus d’influence que l’Oracle après sept manches.');
 const steps=miniNode(d,'ol','arc-rules-steps');
 miniNode(steps,'li','','Les deux joueurs posent une carte face cachée. Ensuite, chacun annonce son nom véritable ou celui d’un autre Arcane encore jamais annoncé par lui.');
 miniNode(steps,'li','','Les annonces sont dévoilées ensemble, mais les cartes restent cachées. Croyez votre adversaire ou criez « Menteur ! » si vous avez encore un sceau.');
 miniNode(steps,'li','','Accusation juste : le menteur perd son pouvoir, l’accusateur gagne 1 influence et récupère son sceau. Accusation fausse : l’accusé gagne 1 influence et conserve son pouvoir ; l’accusateur perd définitivement un sceau. Après deux erreurs, plus aucune accusation n’est possible. Sans accusation, le pouvoir annoncé s’applique, même si c’est un mensonge.');
 miniNode(steps,'li','','Les pouvoirs restants s’appliquent ensemble. Les Clefs annulent d’abord les pouvoirs adverses, puis les Couronnes et les vols sont résolus. Le Voile bloque le vol ; les autres pouvoirs agissent ensuite.');
 miniNode(steps,'li','','Chaque carte posée et chaque annonce sont consommées après la manche. Les cartes non démasquées restent cachées. Les scores ne descendent pas sous zéro. Le meilleur score après sept manches l’emporte.');
 miniNode(d,'h4','','Pouvoirs des Arcanes');
 for(let i=0;i<arcaneCards.length;i++){const p=miniNode(d,'p','arc-power-rule');miniNode(p,'strong','',arcaneCards[i].name+' · '+arcanePowers[i].name+' — ');miniNode(p,'span','',arcanePowers[i].detail);}
 miniNode(d,'p','','Entraînement contre l’Oracle : aucun Élo ni prestige.');
}
function arcaneAdvancedMenu(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 miniNode(root,'p','arc-intro','Sept cartes, sept annonces. Dites la vérité ou bluffez, démasquez l’Oracle et accumulez de l’influence.');
 const sample=miniNode(root,'div','arc-showcase');[0,3,5].forEach(i=>arcaneCard(sample,i));
 arenaButton(root,'Apprendre à jouer',arcaneTutorial).classList.add('primary');
 arenaButton(root,'Affronter l’Oracle',arcaneBot);
 miniNode(root,'p','arc-muted','Entraînement sans Élo ni prestige. Le duel compétitif sera disponible après validation du serveur.');
 arcaneRules(root);arenaButton(root,'Retour aux mini-jeux',miniGames);
}
function arcaneTutorial(){
 const root=miniLayout('Initiation aux Arcanes');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 let step=0;
 function render(){root.textContent='';miniNode(root,'small','arc-muted','Étape '+(step+1)+' / 3');const row=miniNode(root,'div','arc-showcase'),text=miniNode(root,'p','arc-feedback');text.setAttribute('role','status');const actions=miniNode(root,'div','arc-actions');
  if(step===0){miniNode(root,'h3','','Un mensonge utile');arcaneCard(row,3);arcaneCard(row,5);text.textContent='Vous avez posé la Clef. Annoncez la Couronne pour tenter de gagner deux points à la place.';arenaButton(actions,'Annoncer la Couronne',()=>{text.textContent='L’Oracle vous croit : le pouvoir de la Couronne s’applique. +2 influence !';actions.textContent='';arenaButton(actions,'Étape suivante',()=>{step++;render()}).classList.add('primary')}).classList.add('primary');}
  else if(step===1){miniNode(root,'h3','','Démasquer un mensonge');arcaneBack(row);arcaneCard(row,5);text.textContent='L’Oracle prétend jouer la Couronne. Votre Astre avait révélé sa Couronne dans un ancien pli : il ne peut plus l’avoir.';arenaButton(actions,'Menteur !',()=>{row.textContent='';arcaneCard(row,1);text.textContent='C’était la Lune : vous gagnez 1 influence, récupérez votre sceau et annulez son pouvoir annoncé.';actions.textContent='';arenaButton(actions,'Étape suivante',()=>{step++;render()}).classList.add('primary')}).classList.add('primary');}
  else{miniNode(root,'h3','','Attention aux accusations');arcaneBack(row);arcaneCard(row,4);text.textContent='L’Oracle annonce le Sablier. Il vous reste un sceau, mais aucun indice de mensonge. Croire ou accuser ?';for(const [label,acc] of [['Croire',false],['Menteur !',true]])arenaButton(actions,label,()=>{row.textContent='';arcaneCard(row,4);text.textContent=acc?'Le Sablier était bien joué : l’Oracle reçoit 1 influence. Votre sceau est définitivement perdu.':'Le Sablier était bien joué. Vous conservez votre sceau pour plus tard.';actions.textContent='';arenaButton(actions,'Affronter l’Oracle',arcaneBot).classList.add('primary')});}
  arcaneRules(root);arenaButton(root,'Retour aux Arcanes',arcaneMenu);
 }render();
}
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
 const board=miniNode(root,'div','arc-board');let state=arcaneNew(),selected=null,claim=null,plan=null,botAcc=false,phase='prepare',timer=null;
 function startRound(){selected=null;claim=null;botAcc=false;phase='prepare';plan=arcaneBotPlan(state);}
 function focusCard(i){board.querySelector('.arc-hand button[data-arcane="'+i+'"],.arc-player-fan button[data-arcane="'+i+'"]')?.focus({preventScroll:true})}
 function render(){
  if(!root.isConnected)return;const previousScroll=board.querySelector('.arc-player-fan .arc-fan-shell')?.scrollLeft||0;board.textContent='';
  const done=phase==='finished',resolved=phase==='resolved'||done,last=state.history.at(-1),round=state.history.length+(resolved?0:1);
  const score=miniNode(board,'div','arc-score');for(const [name,n,sus] of [['Vous',state.a,state.suspA],['L’Oracle',state.b,state.suspB]]){const box=miniNode(score,'div','');miniNode(box,'span','',name+' · influence');miniNode(box,'strong','',String(n));const tokens=miniNode(box,'span','arc-seal-count',('✦ '.repeat(sus)+'◇ '.repeat(2-sus)).trim());tokens.setAttribute('aria-label',sus+' sceaux de suspicion disponibles');}
  miniNode(board,'div','arc-round','Manche '+Math.min(7,round)+' / 7 · entraînement sans Élo');
  if(!done&&state.bot.length)arcaneOpponentFan(board,state.bot.length);
  miniNode(board,'h3','arc-phase',phase==='prepare'?'1. Posez votre carte':phase==='declare'?'2. Faites votre annonce':phase==='accuse'?'3. Croire ou accuser ?':phase==='reveal'?'4. Le verdict':done?'Fin du duel':'4. Les pouvoirs');
  const status=miniNode(board,'p','arc-feedback');status.setAttribute('role','status');
  if(phase==='prepare')status.textContent='Choisissez une carte dans votre main. L’Oracle a déjà posé la sienne face cachée.';
  else if(phase==='declare')status.textContent='Les cartes sont posées. Annoncez maintenant un Arcane : la vérité… ou un mensonge.';
  else if(phase==='accuse')status.textContent='L’Oracle annonce '+arcaneCards[plan.claim].name+'. Il peut mentir : croyez-le ou criez « Menteur ! ». Votre sceau revient si vous avez raison.';
  else if(phase==='reveal')status.textContent='Les accusations se résolvent…';
  else if(done)status.textContent=state.a>state.b?'Victoire !':state.a<state.b?'L’Oracle remporte le duel.':'Égalité !';
  else status.textContent='La manche est résolue.';
  if(phase==='accuse'||phase==='reveal'||resolved){
   const table=miniNode(board,'div','arc-tabletop'),yours=miniNode(table,'div','arc-seat'),theirs=miniNode(table,'div','arc-seat');
   const ca=resolved?last.claimA:claim,cb=resolved?last.claimB:plan.claim;
   miniNode(yours,'small','','Votre annonce');arcaneCard(yours,ca);
   miniNode(theirs,'small','','Annonce de l’Oracle');arcaneCard(theirs,cb);
   if(resolved){miniNode(yours,'small','arc-private-result','Votre carte : '+arcaneCards[last.a].name+(last.revealA?' · dévoilée':' · restée cachée'));miniNode(theirs,'small','arc-private-result',last.revealB?'Carte dévoilée : '+arcaneCards[last.b].name:'Carte réelle restée cachée');}
  }
  if(phase==='prepare'){
   miniNode(board,'h3','arc-hand-title','Votre main · '+state.you.length+' carte(s)');
   const fan=arcaneFan(board,state.you.length,'player','Votre main de cartes');
   state.you.forEach((i,index)=>{const b=arcaneCard(fan.fan,i,{button:true,selected:selected===i,onClick:()=>{if(phase!=='prepare')return;selected=i;render();focusCard(i)}});b.dataset.arcane=String(i);fan.add(b,index,arcaneShort[i]);});
   fan.shell.scrollLeft=previousScroll;
   if(selected!==null)miniNode(board,'p','arc-muted','Carte réellement posée : '+arcaneCards[selected].name+'. Vous pouvez annoncer autre chose.');
   const pose=arenaButton(miniNode(board,'div','arc-actions'),'Poser ma carte',()=>{if(phase!=='prepare'||selected===null)return;phase='declare';render()});pose.classList.add('primary');pose.disabled=selected===null;
  }
  if(phase==='declare'){
   const table=miniNode(board,'div','arc-tabletop'),yours=miniNode(table,'div','arc-seat'),theirs=miniNode(table,'div','arc-seat');miniNode(yours,'small','','Votre carte posée');arcaneBack(yours);miniNode(theirs,'small','','Carte de l’Oracle');arcaneBack(theirs);miniNode(board,'p','arc-muted','Vous seul connaissez votre carte : '+arcaneCards[selected].name+'.');
   miniNode(board,'h3','arc-hand-title','Votre annonce');
   const declarations=miniNode(board,'div','arc-declarations');for(const i of arcaneDeck()){
    const used=state.claimsA.includes(i);const b=miniNode(declarations,'button','arc-declaration'+(claim===i?' is-selected':''));b.type='button';b.disabled=used;b.setAttribute('aria-pressed',String(claim===i));miniNode(b,'strong','',arcaneCards[i].symbol+' '+arcaneCards[i].name);miniNode(b,'span','',used?'Déjà annoncé':arcanePowers[i].short);b.onclick=()=>{if(phase==='declare'&&!used){claim=i;render();board.querySelector('.arc-declaration.is-selected')?.focus({preventScroll:true})}};
   }if(claim!==null){miniNode(board,'p','arc-muted',arcanePowers[claim].detail);if(selected!==null)miniNode(board,'p','arc-bluff-marker',selected===claim?'Vous dites la vérité.':'Votre annonce est un mensonge.');}
   const action=miniNode(board,'div','arc-actions');const b=arenaButton(action,'Sceller mon annonce',()=>{if(phase!=='declare'||selected===null||claim===null)return;botAcc=arcaneBotAccuse(state,claim);phase='accuse';render()});b.classList.add('primary');b.disabled=selected===null||claim===null;
  }
  if(phase==='accuse'){
   const action=miniNode(board,'div','arc-actions');function decide(acc){if(phase!=='accuse'||acc&&state.suspA<1)return;const a=selected,ca=claim,b=plan.actual,cb=plan.claim,ab=botAcc;phase='reveal';render();timer=setTimeout(()=>{if(!root.isConnected||phase!=='reveal')return;state=arcaneResolve(state,a,ca,b,cb,acc,ab);phase=state.history.length===7?'finished':'resolved';render()},650)}
   arenaButton(action,'Croire l’Oracle',()=>decide(false)).classList.add('primary');const accuse=arenaButton(action,'✦ Menteur ! ('+state.suspA+')',()=>decide(true));accuse.disabled=state.suspA<1;
  }
  if(resolved){const events=miniNode(board,'ul','arc-verdict-events');last.events.forEach(e=>miniNode(events,'li','',e));const action=miniNode(board,'div','arc-actions');if(done){miniNode(board,'p','arc-muted','Votre Élo et votre prestige restent inchangés.');arenaButton(action,'Rejouer',arcaneBot).classList.add('primary')}else arenaButton(action,'Manche suivante',()=>{startRound();render()}).classList.add('primary');}
  const known=miniNode(board,'details','arc-history');miniNode(known,'summary','','Annonces et cartes dévoilées');const list=miniNode(known,'ol','');state.history.forEach(h=>miniNode(list,'li','', 'Vous : '+arcaneShort[h.claimA]+' (carte réelle : '+arcaneShort[h.a]+') · Oracle : '+arcaneShort[h.claimB]+' (carte réelle : '+(h.revealB?arcaneShort[h.b]:'cachée')+')'));if(!state.history.length)miniNode(known,'p','','Aucun pli joué.');
 }
 startRound();render();arcaneRules(root);arenaButton(root,'Retour aux Arcanes',()=>{if(phase==='finished'||confirm('Quitter cet entraînement ?')){clearTimeout(timer);arcaneMenu()}});
}

/* Les Arcanes — 32-card ascending bluff table; local play, no rating. */
const arcTableRanks=[
 ['La Lune','lune','☾'],['L’Astre','astre','☀'],['La Clef','clef','⚿'],['Le Voile','voile','✧'],
 ['Le Sablier','sablier','⌛'],['La Couronne','couronne','♛'],['Le Grimoire','grimoire','✥'],['L’Oracle','oracle','✦']
];
const arcTableShort=['Lune','Astre','Clef','Voile','Sablier','Couronne','Grimoire','Oracle'];
const arcTableRankName=i=>(i+1)+' · '+arcTableRanks[i][0];
const arcTableSuits=[['Or','✦'],['Argent','◇'],['Encre','♠'],['Cire','◆']];
const arcTableNames=['Vous','L’Oracle','Le Renard','La Sibylle','Le Scribe','Le Veilleur','L’Alchimiste','Le Corbeau'];
const arcTableRank=id=>Math.floor(id/4);
const arcTableLabel=id=>arcTableRankName(arcTableRank(id))+' · '+arcTableSuits[id%4][0];
function arcTableNew(n,rng=Math.random){
 if(![2,3,4,5,6,7,8].includes(n))throw Error('Table invalide');
 const deck=Array.from({length:32},(_,i)=>i);
 for(let i=31;i>0;i--){const j=Math.floor(rng()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const count=Math.floor(32/n),hands=Array.from({length:n},()=>deck.splice(0,count).sort((a,b)=>a-b));
 return {n,hands,seals:Array(n).fill(2),pile:deck,archive:[],uncontested:0,rank:0,turn:Math.floor(rng()*n),pending:null,winner:null,history:[]};
}
function arcTablePlay(s,cards,auto=false){
 if(!Array.isArray(cards)||cards.length<1||cards.length>4||new Set(cards).size!==cards.length||s.winner!==null||s.pending||cards.some(c=>!s.hands[s.turn].includes(c)))throw Error('Sélection invalide');
 const actor=s.turn;s.hands[actor]=s.hands[actor].filter(x=>!cards.includes(x));s.pile.push(...cards);
 s.pending={actor,cards:[...cards],count:cards.length,rank:s.rank,auto,queue:Array.from({length:s.n-1},(_,i)=>(actor+i+1)%s.n)};
}
function arcTableResolve(s,accuser=null){
 const p=s.pending;if(!p||accuser!==null&&(!p.queue.includes(accuser)||s.seals[accuser]<1))throw Error('Accusation invalide');
 let loser=null,lie=null,amount=0;
 if(accuser!==null){lie=p.cards.some(c=>arcTableRank(c)!==p.rank);loser=lie?p.actor:accuser;if(!lie)s.seals[accuser]--;
 amount=s.pile.length;s.hands[loser].push(...s.pile);s.hands[loser].sort((a,b)=>a-b);s.pile=[];s.uncontested=0;}
 let archived=0;if(accuser===null)s.uncontested++;
 const result={actor:p.actor,rank:p.rank,accuser,lie,loser,amount,archived,count:p.count,auto:!!p.auto,revealed:accuser===null?null:p.cards};
 s.history.push(result);if(!s.hands[p.actor].length)s.winner=p.actor;
 
 s.turn=lie?accuser:(p.actor+1)%s.n;s.rank=lie?p.rank:(p.rank+1)%8;s.pending=null;return result;
}
function arcTableBotCard(hand,rank,bot,rng=Math.random,otherSeals=null){
 if(otherSeals&&otherSeals.every(x=>x===0))return hand.slice(0,4);
 const matching=hand.filter(id=>arcTableRank(id)===rank),others=hand.filter(id=>arcTableRank(id)!==rank);
 const bluffChance=[0,.09,.28,.14][bot]??.14;
 if(matching.length&&(!others.length||hand.length===1||rng()>bluffChance))return matching;
 // Prefer discarding duplicates, then ranks whose next turn is furthest away.
 const options=others.length?others:hand;
 const scores=options.map(id=>({id,score:hand.filter(h=>arcTableRank(h)===arcTableRank(id)).length*2+((arcTableRank(id)-rank+8)%8)/8+rng()}));
 scores.sort((a,b)=>b.score-a.score);return scores.slice(0,bot===2&&rng()<.45?2:1).map(x=>x.id);
}
function arcTableBotAccuse(view,bot,rng=Math.random){
 const {hand,rank,actorCount,pileCount,seals,history,count}=view;if(!seals)return false;
 const own=hand.filter(id=>arcTableRank(id)===rank).length;if(own+count>4)return actorCount===0||rng()<.8;
 const previous=history.filter(h=>h.actor===view.actor&&h.accuser!==null).slice(-5);
 const liar=previous.length?previous.filter(h=>h.lie).length/previous.length:.5;
 // Only one's own cards, public history and visible counts: no secret opponent cards.
 const base=[0,.10,.23,.15][bot]??.15;
 let chance=base+own*.055+(actorCount<=1?.29:actorCount<=3?.13:0)+(liar-.5)*.16;
 if(pileCount>6)chance-=.07;if(seals===1)chance-=.05;
 return rng()<Math.max(.02,Math.min(.85,chance));
}
function arcTablePublic(s,bot){
 const p=s.pending;return {hand:[...s.hands[bot]],rank:p.rank,count:p.count,actor:p.actor,actorCount:s.hands[p.actor].length,pileCount:s.pile.length,seals:s.seals[bot],history:s.history.map(h=>({...h}))};
}
function arcTableCard(parent,id,options={}){
 const rank=arcTableRank(id),[name,tone,symbol]=arcTableRanks[rank],[family,suit]=arcTableSuits[id%4];
 const el=miniNode(parent,options.onClick?'button':'div','arc-card arc-'+tone+' arc32-card'+(options.selected?' is-selected':''));
 if(options.onClick){el.type='button';el.setAttribute('aria-label',arcTableLabel(id));el.setAttribute('aria-pressed',String(!!options.selected));el.onclick=options.onClick;}
 const art=miniNode(el,'span','arc-card-art');if(rank===7)miniNode(art,'span','arc32-oracle-mark',symbol);
 miniNode(art,'span','arc32-corner',String(rank+1)+' '+suit);
 miniNode(el,'span','arc-card-name',String(rank+1)+' · '+name);miniNode(el,'span','arc32-family',suit+' '+family);return el;
}
function arcTableRules(root){
 const d=miniNode(root,'details','arc-rules');miniNode(d,'summary','','Règles des Arcanes · 32 cartes');
 const list=miniNode(d,'ol','arc-rules-steps');
 ['Le premier à vider sa main gagne. À trois, deux cartes cachées commencent dans la pile : chacun reçoit dix cartes.',
 'À chaque tour, posez une à quatre cartes face cachée et annoncez obligatoirement le même Arcane demandé pour toutes. L’ordre est numéroté de 1 à 8 : Lune, Astre, Clef, Voile, Sablier, Couronne, Grimoire, Oracle ; puis on revient à 1. Vous avez 60 secondes pour jouer, sinon l’IA pose des cartes à votre place pour ce tour.',
 'Vous pouvez poser des cartes différentes de celle annoncée. Une seule carte incorrecte suffit pour démasquer le bluff. Tous les adversaires qui ont un sceau peuvent dire « Menteur ! » dès l’annonce, même si ce n’est pas à eux de jouer. Le premier à accuser déclenche le verdict. Sinon, l’annonce reste contestable jusqu’au moment où le joueur suivant pose ses cartes.',
 'Si le joueur ment, il ramasse toute la pile ; l’accusateur conserve son sceau et joue immédiatement le tour suivant. Si le joueur dit vrai, l’accusateur ramasse la pile et perd définitivement un sceau.',
 'Avec deux erreurs, vous pouvez encore jouer, mais plus accuser. Sans accusation, les cartes restent cachées dans la pile. Si un mensonge est démasqué, l’accusateur rejoue le même Arcane. Sinon, l’ordre des Arcanes avance. Après une accusation injustifiée, le tour passe au joueur suivant dans l’ordre de la table.',
 'Toute la pile reste en jeu jusqu’à une accusation. L’ultime annonce peut être contestée avant de déclarer la victoire : le premier joueur avec zéro carte à l’issue du verdict gagne, sans limite de tours. Les quatre familles distinguent les exemplaires ; aucun pouvoir spécial en mode classique.'].forEach(t=>miniNode(list,'li','',t));
 miniNode(d,'p','','Entraînement contre les bots : aucun Élo, aucun prestige.');
}
function arcaneMenu(){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 miniNode(root,'p','arc-intro','32 cartes. Des annonces imposées, deux sceaux de suspicion et une seule règle pour gagner : vider votre main.');
 const preview=miniNode(root,'div','arc-showcase');[0,9,21].forEach(id=>arcTableCard(preview,id));
 arenaButton(root,'Jouer avec des amis',arcMultiMenu).classList.add('primary');
 miniNode(root,'h3','','Entraînement contre les bots');
 const actions=miniNode(root,'div','arc-actions arc32-menu');
 [[8,'8 joueurs · 7 bots'],[7,'7 joueurs · 6 bots'],[6,'6 joueurs · 5 bots'],[5,'5 joueurs · 4 bots'],[4,'4 joueurs · 3 bots'],[3,'3 joueurs · 2 bots'],[2,'Duel · 1 bot']].forEach(([n,label])=>{const b=arenaButton(actions,label,()=>arcTableGame(n));if(n===4)b.classList.add('primary')});
 miniNode(root,'p','arc-muted','L’Oracle est prudent, le Renard bluffe davantage, la Sibylle observe. Les bots ne voient pas votre main.');
 arcTableRules(root);arenaButton(root,'Variante avancée · sept cartes',arcaneAdvancedMenu);arenaButton(root,'Retour aux mini-jeux',miniGames);
}
function arcTableAnnouncement(name,rank,count){return (name==='Vous'?'Vous annoncez':name+' annonce')+' « '+count+' × '+arcTableRanks[rank][0]+' ».';}
function arcTableResultText(h,names=arcTableNames){
 const actor=names[h.actor],claimed=arcTableAnnouncement(actor,h.rank,h.count||1)+(h.auto?' (coup automatique après expiration du délai)':'');
 if(h.accuser===null)return claimed+' Personne ne conteste.'+(h.archived?' '+h.archived+' cartes sont mises de côté.':'');
 const acc=names[h.accuser],loser=names[h.loser],revealed=Array.isArray(h.revealed)?h.revealed:[h.revealed];
 return acc+' : « Menteur ! » '+actor+' : '+revealed.map(arcTableLabel).join(', ')+'. '+(h.lie?'Mensonge démasqué, sceau conservé et l’accusateur prend la main sur le même Arcane.':'Accusation injustifiée, un sceau perdu.')+' '+(loser==='Vous'?'Vous ramassez':loser+' ramasse')+' '+h.amount+' carte'+(h.amount===1?'':'s')+'.';
}
function arcTableRevealed(parent,ids){const r=miniNode(parent,'div','arc32-revealed');miniNode(r,'small','','Cartes dévoilées');const row=miniNode(r,'div','arc32-reveal-row');(Array.isArray(ids)?ids:[ids]).forEach(id=>arcTableCard(row,id));}
// Balanced, overlapping rows: the rank/suit rail always remains exposed.
function arcTableFanPlan(count,width){
 const mobile=width<530,card=mobile?(count<=10?(width<310?80:88):count<=20?(width<340?70:76):66):(count<=10?112:count<=20?102:88);
 const overlap=Math.round(card*(count<=10?.30:count<=20?(width<340?.55:.52):.48));
 const capacity=Math.max(1,Math.floor((Math.max(1,width-16)-card)/(card-overlap))+1);
 const rows=Math.max(1,Math.ceil(count/capacity)),base=Math.floor(count/rows),extra=count%rows;
 return {card,overlap,rows:Array.from({length:rows},(_,i)=>base+(i<extra?1:0)).filter(Boolean)};
}
function arcTableHand(parent,hand,selected,canPlay,onSelect){
 const sorted=[...hand].sort((a,b)=>arcTableRank(a)-arcTableRank(b)||a%4-b%4);
 const density=hand.length>20?' arc32-hand-dense':hand.length>12?' arc32-hand-medium':'';
 const grid=miniNode(parent,'div','arc32-illustrated-hand arc32-fanned-hand'+density);
 grid.setAttribute('role','group');grid.setAttribute('aria-label','Toutes les cartes de votre main, triées par Arcane');
 let measured=0,observer;
 function draw(width){
  const plan=arcTableFanPlan(sorted.length,width);measured=width;grid.textContent='';
  grid.style.setProperty('--arc32-card-width',plan.card+'px');grid.style.setProperty('--arc32-overlap',plan.overlap+'px');
  grid.style.setProperty('--arc32-exposed',(plan.card-plan.overlap-2)+'px');let pos=0;
  plan.rows.forEach(count=>{
   const row=miniNode(grid,'div','arc32-fan-row');
   for(let j=0;j<count;j++){
    const id=sorted[pos++],rank=arcTableRank(id),tile=arcTableCard(row,id,{selected:selected.includes(id),onClick:canPlay?()=>onSelect(id):null});
    tile.dataset.card=String(id);tile.dataset.rank=String(rank);
    const offset=j-(count-1)/2,angle=offset*Math.min(2.4,10/Math.max(1,count-1));
    tile.style.setProperty('--arc32-angle',angle+'deg');tile.style.setProperty('--arc32-rise',Math.min(6,Math.abs(offset)*1.55)+'px');tile.style.setProperty('--arc32-layer',String(j+1));
    const short=arcTableShort[rank];
    const label=tile.querySelector('.arc-card-name');if(label&&hand.length>12)label.textContent=(rank+1)+' · '+short;
    const rail=miniNode(tile,'span','arc32-fan-rail');miniNode(rail,'strong','',String(rank+1)+' '+arcTableSuits[id%4][1]);miniNode(rail,'span','',short);
    rail.setAttribute('aria-hidden','true');
   }
  });
 }
 draw(grid.clientWidth||parent.clientWidth||360);
 if(typeof ResizeObserver==='function'){
  observer=new ResizeObserver(()=>{if(!grid.isConnected){observer.disconnect();return}const w=grid.clientWidth;if(w&&Math.abs(w-measured)>12)draw(w);});
  observer.observe(grid);
 }
 return grid;
}
/* Short original, non-musical sound cues; unlocked by a player interaction. */
let arcSoundEnabled=true,arcAudio=null;
try{arcSoundEnabled=localStorage.getItem('arcane_sound')!=='off'}catch(e){}
function arcSoundUnlock(){
 if(!arcSoundEnabled)return;
 try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;if(!arcAudio)arcAudio=new Audio();if(arcAudio.state==='suspended')arcAudio.resume().catch(()=>{});}catch(e){}
}
function arcSound(kind){
 if(!arcSoundEnabled)return;
 try{
  if(arcAudio?.state==='running'){
   const t=arcAudio.currentTime,seconds=kind==='deal'?.17:.32,buffer=arcAudio.createBuffer(1,Math.floor(arcAudio.sampleRate*seconds),arcAudio.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);
   const src=arcAudio.createBufferSource(),filter=arcAudio.createBiquadFilter(),gain=arcAudio.createGain();src.buffer=buffer;filter.type='lowpass';filter.frequency.value=kind==='deal'?2700:800;gain.gain.value=kind==='deal'?.18:.24;src.connect(filter).connect(gain).connect(arcAudio.destination);src.start(t);
   if(kind==='accuse'){const osc=arcAudio.createOscillator(),g=arcAudio.createGain();osc.type='triangle';osc.frequency.setValueAtTime(175,t);osc.frequency.exponentialRampToValueAtTime(55,t+.18);g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);osc.connect(g).connect(arcAudio.destination);osc.start(t);osc.stop(t+.23);}
  }
  if(kind==='accuse'&&typeof speechSynthesis!=='undefined'&&typeof SpeechSynthesisUtterance==='function'){
   const voice=new SpeechSynthesisUtterance('Menteur !');voice.lang='fr-FR';voice.rate=1.12;voice.pitch=.86;voice.volume=.55;speechSynthesis.speak(voice);
  }
 }catch(e){}
}
function arcSoundToggle(parent){
 const b=miniNode(parent,'button','arc32-sound-toggle');b.type='button';
 function update(){b.textContent=arcSoundEnabled?'🔊':'🔇';b.title=arcSoundEnabled?'Couper les sons':'Activer les sons';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(arcSoundEnabled));}
 b.onclick=()=>{arcSoundEnabled=!arcSoundEnabled;try{localStorage.setItem('arcane_sound',arcSoundEnabled?'on':'off')}catch(e){}if(arcSoundEnabled){arcSoundUnlock();arcSound('deal')}else if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();update()};update();
}
function arcTableRefreshClock(root,deadline){
 const timer=root.querySelector('.arc32-turn-clock');if(!timer)return;
 const left=Number.isFinite(deadline)&&deadline>0?Math.max(0,deadline-Date.now()):null;
 const seconds=left===null?null:Math.ceil(left/1000);timer.querySelector('strong').textContent=seconds===null?'—':seconds+' s';
 timer.classList.toggle('urgent',seconds!==null&&seconds<=10);
 timer.style.setProperty('--arc32-time',left===null?'0%':Math.min(100,left/600)+'%');
}
function arcTableTurn(parent,name,upcoming=false,deadline=0,own=name==='Vous'){
 const bar=miniNode(parent,'div','arc32-turn-banner'+(own?' is-yours':''));
 const label=miniNode(bar,'div','arc32-turn-label');label.setAttribute('role','status');
 miniNode(label,'small','',upcoming?'Prochain tour':own?'À vous de jouer':'Au tour de');
 miniNode(label,'strong','',name);
 if(!upcoming){const clock=miniNode(bar,'div','arc32-turn-clock');clock.setAttribute('role','timer');clock.setAttribute('aria-label','Temps restant');miniNode(clock,'strong','','—');miniNode(clock,'span','','');}
 arcSoundToggle(bar);arcTableRefreshClock(parent,deadline);return bar;
}
function arcTableActivity(parent,history,pending,names){
 const last=[...history].reverse().find(h=>h.accuser!==null);
 if(pending?.auto){const note=miniNode(parent,'p','arc32-auto-note',names[pending.actor]==='Vous'?'Temps écoulé : l’IA a joué à votre place.':'Temps écoulé : l’IA a joué à la place de '+names[pending.actor]+'.');note.setAttribute('role','status');}
 if(last){const row=miniNode(parent,'div','arc32-accusation-note');row.setAttribute('role','status');miniNode(row,'strong','',names[last.accuser]==='Vous'?'Vous avez accusé '+names[last.actor]+' de mentir.':names[last.accuser]+' a accusé '+names[last.actor]+' de mentir.');miniNode(row,'span','',arcTableShortVerdict(last,names)+(last.auto?' L’annonce était un coup automatique.':''));}
}
/* Relative seats keep your own hand at the bottom on every screen. */
function arcTableFelt(parent,seats,me,active,done){
 const table=miniNode(parent,'div','arc32-felt arc32-felt-'+seats.length);const n=seats.length;if(n>4){table.style.display='grid';table.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';table.style.gridTemplateRows='repeat(3,minmax(95px,auto))';table.style.gap='6px';table.style.height='auto';table.style.minHeight='350px';}
 seats.forEach((seat,i)=>{
  const offset=(i-me+n)%n,position=offset===0?'south':n===2?'north':n===3?(offset===1?'west':'east'):['south','west','north','east'][offset];
  const el=miniNode(table,'div','arc32-chair arc32-'+position+(!done&&i===active?' active':''));el.setAttribute('aria-label',seat.name+' · '+seat.count+' cartes');el.dataset.arcSeat=String(i);if(n>4){const pos=[[3,2],[3,1],[2,1],[1,1],[1,2],[1,3],[2,3],[3,3]][Math.round(offset*8/n)%8];Object.assign(el.style,{position:'relative',inset:'auto',transform:'none',gridRow:String(pos[0]),gridColumn:String(pos[1]),width:'auto',minWidth:'0',maxWidth:'100%'});}
  if(i!==me&&seat.count>0){const fan=miniNode(el,'div','arc32-hidden-fan');for(let j=0;j<Math.min(3,seat.count);j++)arcaneBack(fan);}
  const name=miniNode(el,'strong','arc32-chair-name',seat.name);name.title=seat.name;if(!done&&i===active){el.setAttribute('aria-current','true');miniNode(el,'span','arc32-chair-turn',i===me?'À vous':'Joue');}else if(i===me)miniNode(el,'span','arc32-chair-self','Vous');miniNode(el,'span','arc32-chair-count',seat.count+' carte'+(seat.count===1?'':'s'));
  const tokens=miniNode(el,'span','arc-seal-count',('✦ '.repeat(seat.seals)+'◇ '.repeat(2-seat.seals)).trim());tokens.setAttribute('aria-label',seat.seals+' sceaux disponibles');
 });
 const center=miniNode(table,'div','arc32-felt-center');if(n>4)Object.assign(center.style,{position:'relative',inset:'auto',transform:'none',gridRow:'2',gridColumn:'2',width:'auto',minWidth:'0'});return center;
}
function arcTableCenter(stage,rank,pile,mode,count,revealed=null,announcer=null){
 if(mode==='pending'&&announcer)miniNode(stage,'small','arc32-center-label',announcer==='Vous'?'Votre annonce':announcer+' annonce');
 else miniNode(stage,'small','arc32-center-label',mode==='result'?'Arcane joué':'À annoncer');
 miniNode(stage,'h3','arc32-center-rank',(mode==='pending'?count+' × ':'')+arcTableRankName(rank));
 const pileRow=miniNode(stage,'div','arc32-pile-meter');const pileArt=miniNode(pileRow,'div','arc32-pile-art'+(pile>1?' stacked':''));
 if(pile)arcaneBack(pileArt);else miniNode(pileArt,'div','arc32-empty','✧');
 const meter=miniNode(pileRow,'div','arc32-pile-number');miniNode(meter,'strong','',String(pile));miniNode(meter,'span','','Défausse');
 if(revealed){arcTableRevealed(stage,revealed);}
 else if(count>0){const group=miniNode(stage,'div','arc32-played-group'+(mode==='select'?' is-preview':''));if(mode==='select')miniNode(group,'small','','À poser');const row=miniNode(group,'div','arc32-played-row');for(let i=0;i<count;i++)arcaneBack(row);}
 else {const slot=miniNode(stage,'div','arc32-play-slot');miniNode(slot,'span','','✧');}
}
function arcTableOrder(parent,rank){
 const order=miniNode(parent,'div','arc32-order');order.setAttribute('role','group');order.setAttribute('aria-label','Ordre des Arcanes de 1 à 8');arcTableRanks.forEach((r,i)=>{const chip=miniNode(order,'span',i===rank?'active':'');chip.title=r[0];if(i===rank)chip.setAttribute('aria-current','true');miniNode(chip,'b','',String(i+1));miniNode(chip,'span','',arcTableShort[i]);});
}
function arcTableShortVerdict(h,names=arcTableNames){
 if(!h||h.accuser===null)return '';
 const loser=names[h.loser],acc=names[h.accuser],take=loser==='Vous'?'Vous ramassez':loser+' ramasse';
 return h.lie?(acc==='Vous'?'Vous avez démasqué le bluff !':acc+' démasque le bluff.')+' '+take+' '+h.amount+' carte(s).':(acc==='Vous'?'Vous vous êtes trompé.':acc+' se trompe.')+' '+take+' '+h.amount+' carte(s), −1 sceau.';
}
function arcTablePlayControl(parent,rank,selected,play){
 const panel=miniNode(parent,'div','arc32-play-control');
 const prompt=miniNode(panel,'div','arc32-play-prompt');miniNode(prompt,'small','','À jouer');miniNode(prompt,'strong','',arcTableRankName(rank));
 const b=arenaButton(panel,selected.length?'Poser '+selected.length+' carte'+(selected.length===1?'':'s'):'Poser les cartes',play);b.classList.add('primary');b.disabled=!selected.length;
 return panel;
}
function arcTablePreview(parent,count){
 if(!count)return;const group=miniNode(parent,'div','arc32-played-group is-preview');miniNode(group,'small','','Prêtes à poser');const row=miniNode(group,'div','arc32-played-row');for(let i=0;i<count;i++)arcaneBack(row);
}
/* Animations use only public verdicts, never the hidden hand or client guesses. */
function arcTableDealCue(center){
 arcSound('deal');const row=center.querySelector('.arc32-played-row');if(row)row.classList.add('arc32-deal-fx');
}
function arcTableVerdictCue(center,h,names){
 if(!h||h.accuser===null||h.revealed===null)return;
 arcSound('accuse');const table=center.parentElement||center,receiver=table.querySelector('[data-arc-seat="'+h.loser+'"]');
 const overlay=miniNode(table,'div','arc32-verdict-fx '+(h.lie?'is-caught':'is-false'));overlay.setAttribute('aria-hidden','true');
 const shout=miniNode(overlay,'div','arc32-shout');miniNode(shout,'span','arc32-shout-who',names[h.accuser]==='Vous'?'Vous accusez '+names[h.actor]:names[h.accuser]+' accuse '+names[h.actor]);miniNode(shout,'strong','','MENTEUR !');
 const outcome=miniNode(overlay,'div','arc32-verdict-stamp');miniNode(outcome,'strong','',h.lie?'Bluff démasqué !':'Accusation ratée !');
 const line=miniNode(outcome,'div','arc32-verdict-detail');miniNode(line,'span','arc32-transfer-text',h.amount+' carte'+(h.amount===1?'':'s')+' → '+names[h.loser]);
 const seal=miniNode(line,'span','arc32-verdict-seal'+(h.lie?'':' is-broken'),h.lie?'✦ Sceau conservé':'✧ −1 sceau');
 if(!h.lie){const shard=miniNode(seal,'span','arc32-seal-shard','✦');shard.setAttribute('aria-hidden','true');}
 const revealed=center.querySelector('.arc32-reveal-row');if(revealed)revealed.classList.add('arc32-reveal-fx');
 if(receiver){
  receiver.classList.add('arc32-pile-receiver');if(!h.lie)receiver.classList.add('arc32-seal-lost');
  if(typeof table.getBoundingClientRect==='function'&&typeof receiver.getBoundingClientRect==='function'){
   const t=table.getBoundingClientRect(),r=receiver.getBoundingClientRect();
   const chip=miniNode(overlay,'span','arc32-fx-transfer','▤ '+h.amount);chip.style.setProperty('--arc32-dx',(r.left+r.width/2-t.left-t.width/2)+'px');chip.style.setProperty('--arc32-dy',(r.top+r.height/2-t.top-t.height/2)+'px');
  }
 }
 setTimeout(()=>{if(overlay.isConnected)overlay.remove();if(receiver){receiver.classList.remove('arc32-pile-receiver','arc32-seal-lost');}},3000);
}
function arcTableGame(n){
 const root=miniLayout('Les Arcanes du Cercle');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 const board=miniNode(root,'div','arc-board arc32-board');const s=arcTableNew(n);
 let selected=[],phase='turn',notice='',last=null,timer=null,closed=false,reactionIndex=0,verdictCue=null,dealCue=false,idleTimer=null,clockTimer=null,deadline=0;
 arcSoundUnlock();
 function later(fn,ms){clearTimeout(timer);timer=setTimeout(()=>{if(!closed&&root.isConnected)fn()},ms)}
 function nextActor(){return s.pending?(s.pending.actor+1)%n:s.turn}
 function nextRank(){return s.pending?(s.pending.rank+1)%8:s.rank}
 function stopClock(){clearTimeout(idleTimer);deadline=0;}
 function startClock(){stopClock();deadline=Date.now()+60000;if(nextActor()===0)idleTimer=setTimeout(()=>{if(closed||!root.isConnected||!['turn','pending'].includes(phase)||nextActor()!==0)return;if(s.pending&&!s.hands[s.pending.actor].length){finish(null);return;}play(arcTableBotCard(s.hands[0],nextRank(),1,Math.random,s.seals.slice(1)),0,true)},60000);}
 function close(){closed=true;clearTimeout(timer);stopClock();clearInterval(clockTimer);}
 function finish(accuser){
  if(phase!=='pending'||!s.pending)return;clearTimeout(timer);stopClock();last=arcTableResolve(s,accuser);verdictCue=accuser===null?null:last;selected=[];notice=arcTableResultText(last);phase=s.winner===null?'result':'finished';render();
  if(phase==='result')later(next,3500);
 }
 function next(){if(phase!=='result')return;selected=[];phase='turn';notice='';startClock();render();scheduleBot()}
 function advance(){
  if(phase!=='pending'||!s.pending)return;const p=s.pending;
  while(reactionIndex<p.queue.length){
   const b=p.queue[reactionIndex++];if(b===0||!s.seals[b])continue;
   if(arcTableBotAccuse(arcTablePublic(s,b),b)){finish(b);return;}
  }
  if(nextActor()!==0)later(()=>{if(phase!=='pending'||!s.pending)return;const i=nextActor();if(!s.hands[s.pending.actor].length){finish(null);return;}play(arcTableBotCard(s.hands[i],nextRank(),i,Math.random,s.seals.filter((_,j)=>j!==i)),i)},2400);
  // The previous announcement stays open until the next play or accusation.
 }
 function play(cards,actor,auto=false){
  if(!['turn','pending'].includes(phase)||actor!==nextActor())return;
  clearTimeout(timer);stopClock();
  if(s.pending){last=arcTableResolve(s,null);if(s.winner!==null){selected=[];phase='finished';notice=arcTableResultText(last);render();return;}}
  arcTablePlay(s,cards,auto);dealCue=true;selected=[];reactionIndex=0;phase='pending';startClock();
  notice=arcTableAnnouncement(arcTableNames[s.pending.actor],s.pending.rank,s.pending.count);render();later(advance,5000);
 }
 function scheduleBot(){if(phase==='turn'&&s.turn!==0)later(()=>play(arcTableBotCard(s.hands[s.turn],s.rank,s.turn,Math.random,s.seals.filter((_,i)=>i!==s.turn)),s.turn),2400)}
 function render(){
  if(closed||!root.isConnected)return;const wasOpen=board.querySelector('.arc-history')?.open;board.textContent='';
  const pending=s.pending,done=phase==='finished',rank=pending?.rank??(phase==='result'||done?last?.rank??s.rank:s.rank),active=nextActor(),playRank=nextRank();
  const canPlay=(phase==='turn'||phase==='pending')&&active===0;
  const canReact=phase==='pending'&&pending.actor!==0&&s.seals[0]>0;
  if(!done){arcTableTurn(board,arcTableNames[active],phase==='result',deadline);arcTableOrder(board,playRank);}
  const center=arcTableFelt(board,arcTableNames.slice(0,n).map((name,i)=>({name,bot:i!==0,count:s.hands[i].length,seals:s.seals[i]})),0,active,done);
  const mode=pending?'pending':phase==='result'||done?'result':selected.length?'select':'turn';
  arcTableCenter(center,rank,s.pile.length,mode,pending?.count??(mode==='select'?selected.length:mode==='result'?last?.count??0:0),mode==='result'?last?.revealed:null,pending?arcTableNames[pending.actor]:null);
  if(dealCue){arcTableDealCue(center);dealCue=false;}if(verdictCue){arcTableVerdictCue(center,verdictCue,arcTableNames);verdictCue=null;}
  const stage=miniNode(board,'div','arc32-below-felt');
   
  if(done||phase==='result'){const status=miniNode(stage,'p','arc-feedback',done?(s.winner===0?'Victoire !':arcTableNames[s.winner]+' remporte la partie.'):arcTableShortVerdict(last));status.setAttribute('role','status');}
  const controls=miniNode(stage,'div','arc-actions');
  if(canReact)arenaButton(controls,'✦ Menteur ! ('+s.seals[0]+')',()=>{if(phase==='pending'&&s.pending?.actor!==0&&s.seals[0])finish(0)}).classList.add('arc32-accuse');
  if(phase==='result')arenaButton(controls,'Continuer',next).classList.add('primary');
  if(done){arenaButton(controls,'Rejouer',()=>{close();arcTableGame(n)}).classList.add('primary')}
  if(canPlay)arcTablePlayControl(stage,playRank,selected,()=>{if(selected.length&&nextActor()===0)play([...selected],0)});
  arcTableActivity(stage,s.history,pending,arcTableNames);
   miniNode(board,'h3','arc-hand-title','Votre main');
   if(s.hands[0].length)arcTableHand(board,s.hands[0],selected,canPlay,id=>{if(!['turn','pending'].includes(phase)||nextActor()!==0)return;if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<4)selected.push(id);render();board.querySelector('[data-card="'+id+'"]')?.focus({preventScroll:true});});
  const history=miniNode(board,'details','arc-history');history.open=!!wasOpen;miniNode(history,'summary','','Historique des annonces et révélations ('+s.history.length+')');const log=miniNode(history,'ol','');s.history.slice().reverse().forEach(h=>miniNode(log,'li','',arcTableResultText(h)));
 }
 startClock();render();scheduleBot();clockTimer=setInterval(()=>{if(!root.isConnected){close();return;}arcTableRefreshClock(board,deadline)},200);arcTableRules(root);arenaButton(root,'Retour aux Arcanes',()=>{if(phase==='finished'||confirm('Quitter la partie ?')){close();arcaneMenu()}});
}

/* Online Arcanes: server-authoritative room and bot turns, public projection only. */
function arcMultiCall(action,code=null,bots=null,cards=null,version=null){
 return rpc('arcane_room_v3',{p_action:action,p_code:code,p_bots:bots,p_cards:cards,p_version:version});
}
function arcMultiBotSelect(parent,current,max,onChange){
 const label=miniNode(parent,'label','arc32-bot-select','Nombre de bots');
 const sel=miniNode(label,'select','');for(let i=0;i<=max;i++){const o=miniNode(sel,'option','',i===0?'0 · Aucun':i+' bot'+(i===1?'':'s'));o.value=String(i);}
 sel.value=String(current);if(onChange)sel.onchange=()=>onChange(Number(sel.value));return sel;
}
function arcMultiMenu(){
 const root=miniLayout('Les Arcanes · Multijoueur');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 miniNode(root,'p','arc-intro','Créez une table privée et invitez vos amis. Vous pouvez compléter les places libres par des bots, jusqu’à huit joueurs au total.');
 const error=miniNode(root,'p','arc-feedback');error.setAttribute('role','status');let busy=false;
 async function enter(action,code,bots){if(busy)return;arcSoundUnlock();busy=true;error.textContent='Connexion au salon…';try{const data=await arcMultiCall(action,code,bots);if(root.isConnected)arcMultiOpen(data)}catch(e){if(root.isConnected)error.textContent=e.message||String(e)}finally{busy=false}}
 const create=miniNode(root,'div','arc32-lobby-box');miniNode(create,'h3','','Créer un salon');const sel=arcMultiBotSelect(create,2,7);
 arenaButton(create,'Créer et inviter',()=>enter('create',null,Number(sel.value))).classList.add('primary');
 const join=miniNode(root,'div','arc32-lobby-box');miniNode(join,'h3','','Rejoindre / reprendre');const label=miniNode(join,'label','','Code du salon');const input=miniNode(label,'input','');input.maxLength=8;input.autocapitalize='characters';input.autocomplete='off';input.placeholder='Ex. ABC123DE';
 try{input.value=localStorage.getItem('arcane_room_resume')||''}catch(e){}
 const go=()=>{const code=input.value.trim().toUpperCase();if(!/^[A-F0-9]{8}$/.test(code)){error.textContent='Saisissez un code de 8 caractères.';return}enter('join',code,null)};
 arenaButton(join,'Rejoindre le salon',go);input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
 miniNode(root,'p','arc-muted','Mode amical entre membres : aucun Élo ni prestige.');arcTableRules(root);arenaButton(root,'Retour aux Arcanes',arcaneMenu);
}
function arcMultiOpen(initial){
 const root=miniLayout('Les Arcanes · Multijoueur');if(!arcaneGuard(root))return;root.classList.add('arc-root');
 const board=miniNode(root,'div','arc32-online');const error=miniNode(root,'p','arc-feedback');error.setAttribute('role','status');
 let s=initial,selected=[],busy=false,currentAction='',queued=null,closed=false,timer=null,clockTimer=null,verdictCue=null,dealCue=false,deadline=0;
 function syncClock(data){const g=data.game,remaining=Date.parse(g?.turn_deadline)-Date.parse(g?.server_now);deadline=Number.isFinite(remaining)?Date.now()+Math.max(0,remaining):0;arcTableRefreshClock(board,deadline);}
 syncClock(s);
 try{localStorage.setItem('arcane_room_resume',s.code)}catch(e){}
 function stop(){closed=true;clearInterval(timer);clearInterval(clockTimer)}
 async function act(action,extra={}){
  if(closed||!root.isConnected)return;
  if(busy){if(currentAction==='status'&&action!=='status'&&!queued)queued={action,extra};return;}
  busy=true;currentAction=action;
  try{
   const next=await arcMultiCall(action,s.code,extra.bots??null,extra.cards??null,action==='play'&&extra.move_id!=null?-extra.move_id:['pass','accuse','confirm'].includes(action)?extra.move_id??s.game?.pending?.move_id:s.version);
   if(closed||!root.isConnected)return;
   if(next.left){stop();try{localStorage.removeItem('arcane_room_resume')}catch(e){}arcMultiMenu();return}
   const changed=next.version!==s.version;
    function visual(data){const g=data.game,p=g?.pending;if(!g)return String(data.version);return JSON.stringify([g.turn,g.rank,g.winner,g.hand,g.pile_count,g.history.length,p?.move_id,p?.waiting?.includes(data.me),data.seats.map(x=>[x.count,x.seals])]);}
    const visualChanged=visual(next)!==visual(s);
   const fresh=(next.game?.history||[]).slice(s.game?.history?.length||0).filter(h=>h.accuser!==null);if(fresh.length)verdictCue=fresh.at(-1);
   if(next.game?.pending&&next.game.pending.move_id!==s.game?.pending?.move_id)dealCue=true;
   s=next;syncClock(s);
   if(action!=='status'||changed)error.textContent='';
   if(action==='play'||action==='confirm')selected=[];
   if(visualChanged||action!=='status')render();
  }catch(e){if(root.isConnected&&!closed){error.textContent=e.message||String(e);if(action!=='status')queued={action:'status',extra:{}}}}
  finally{busy=false;currentAction='';if(queued&&!closed&&root.isConnected){const q=queued;queued=null;act(q.action,q.extra)}}
 }
 function render(){
  if(!root.isConnected||closed)return;
  const wasOpen=board.querySelector('.arc-history')?.open;
  board.textContent='';
  const names=s.seats.map(p=>p.name);
  if(!s.game){
   miniNode(board,'h3','','Salle d’attente');
   const code=miniNode(board,'p','arc32-code','Code : '+s.code);
   arenaButton(board,'Copier le code',async()=>{try{await navigator.clipboard.writeText(s.code);error.textContent='Code copié.'}catch(e){error.textContent='Copiez le code affiché.'}});
   miniNode(board,'p','',s.human_count+' membre'+(s.human_count===1?'':'s')+' · '+s.bots+' bot'+(s.bots===1?'':'s')+' · '+(8-s.seats.length)+' place(s) libre(s)');
   const seats=miniNode(board,'div','arc32-seats');
   s.seats.forEach((p,i)=>{const box=miniNode(seats,'div','arc32-seat');miniNode(box,'strong','',names[i]+(i===s.me?' (vous)':''));miniNode(box,'span','',p.bot?'Bot':i===0?'Hôte':'Membre')});
   if(s.host){arcMultiBotSelect(board,s.bots,8-s.human_count,bots=>act('configure',{bots}));const b=arenaButton(board,'Lancer la partie',()=>act('start'));b.classList.add('primary');b.disabled=s.seats.length<2;miniNode(board,'p','arc-muted','Ajustez les bots lorsque vos amis rejoignent. Le salon peut accueillir de deux à huit participants.');}
   else miniNode(board,'p','','En attente de l’hôte…');
   arenaButton(board,s.host?'Fermer le salon':'Quitter le salon',()=>{if(!s.host||confirm('Fermer la salle d’attente ?'))act('leave')});
   return;
  }
  const g=s.game,done=g.winner!==null,p=g.pending,rank=p?.rank??g.rank,active=p?(p.actor+1)%s.seats.length:g.turn,playRank=p?(p.rank+1)%8:g.rank,canPlay=!done&&active===s.me,canReact=!done&&p&&p.waiting.includes(s.me)&&s.seats[s.me].seals>0;
  selected=selected.filter(id=>g.hand.includes(id));if(!canPlay)selected=[];
  const surface=miniNode(board,'div','arc-board arc32-board');
  const last=g.history.at(-1);
  if(!done){arcTableTurn(surface,names[active],false,deadline,active===s.me);arcTableOrder(surface,playRank);}
  const center=arcTableFelt(surface,s.seats.map((seat,i)=>({...seat,name:names[i]})),s.me,active,done);
  const mode=p?'pending':selected.length?'select':last?.revealed?'verdict':'turn';
  arcTableCenter(center,rank,g.pile_count,mode,p?.count??(mode==='select'?selected.length:mode==='verdict'?last?.count??0:0),mode==='verdict'?last?.revealed:null,p?names[p.actor]:null);
  if(dealCue){arcTableDealCue(center);dealCue=false;}if(verdictCue){arcTableVerdictCue(center,verdictCue,names);verdictCue=null;}
  const stage=miniNode(surface,'div','arc32-below-felt');
   
  if(done){const status=miniNode(stage,'p','arc-feedback',g.winner===s.me?'Victoire !':names[g.winner]+' remporte la partie.');status.setAttribute('role','status');}
  if(canReact){const actions=miniNode(stage,'div','arc-actions');arenaButton(actions,'✦ Menteur ! ('+s.seats[s.me].seals+')',()=>act('accuse',{move_id:p.move_id})).classList.add('arc32-accuse');}
  
  if(done){arenaButton(stage,'Retour aux salons',()=>{stop();try{localStorage.removeItem('arcane_room_resume')}catch(e){}arcMultiMenu()}).classList.add('primary');}
  if(canPlay&&p&&s.seats[p.actor].count===0){arenaButton(stage,'Terminer la partie',()=>act('confirm',{move_id:p.move_id})).classList.add('primary');}else if(canPlay)arcTablePlayControl(stage,playRank,selected,()=>{if(selected.length)act('play',{cards:[...selected],move_id:p?.move_id})});
  arcTableActivity(stage,g.history,p,names);
  miniNode(surface,'h3','arc-hand-title','Votre main');
  if(g.hand.length)arcTableHand(surface,g.hand,selected,canPlay,id=>{if(selected.includes(id))selected=selected.filter(x=>x!==id);else if(selected.length<4)selected.push(id);render();board.querySelector('[data-card="'+id+'"]')?.focus({preventScroll:true});});
  const history=miniNode(surface,'details','arc-history');history.open=!!wasOpen;miniNode(history,'summary','','Historique ('+g.history.length+')');const log=miniNode(history,'ol','');g.history.slice().reverse().forEach(h=>miniNode(log,'li','',arcTableResultText(h,names)));
 }
 render();timer=setInterval(()=>{if(!root.isConnected){stop();return}if(!s.game||s.game.winner===null){if(document.hidden&&s.game) return;act('status')}},1500);clockTimer=setInterval(()=>{if(!root.isConnected){stop();return}arcTableRefreshClock(board,deadline)},1000);
 arcTableRules(root);arenaButton(root,'Quitter l’écran',()=>{stop();arcMultiMenu()});
}
