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
function arcaneMenu(){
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
