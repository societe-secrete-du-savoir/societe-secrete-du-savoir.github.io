/* A deliberately independent public trial. No Supabase, authentication or member points. */
(() => {
  'use strict';
  const questions = [
    {category:'Histoire', prompt:'Quel volcan a enseveli Pompéi en l’an 79 ?', options:['L’Etna','Le Vésuve','Le Stromboli','Le Krakatoa'], correct:1, fact:'L’éruption du Vésuve a recouvert Pompéi de cendres et de débris volcaniques, préservant une partie exceptionnelle de la ville romaine.'},
    {category:'Sciences', prompt:'Combien de cœurs possède une pieuvre ?', options:['Un','Deux','Quatre','Trois'], correct:3, fact:'Deux cœurs envoient le sang vers les branchies, tandis que le troisième assure la circulation dans le reste du corps.'},
    {category:'Arts', prompt:'Qui a peint La Nuit étoilée en 1889 ?', options:['Vincent van Gogh','Claude Monet','Paul Cézanne','Gustav Klimt'], correct:0, fact:'Van Gogh a peint cette célèbre toile pendant son séjour à Saint-Rémy-de-Provence. On peut aujourd’hui l’admirer au MoMA, à New York.'},
    {category:'Géographie', prompt:'Dans quel pays se trouve la ville historique de Tombouctou ?', options:['Au Maroc','Au Niger','Au Mali','En Mauritanie'], correct:2, fact:'Tombouctou fut un grand centre de commerce et de savoir en Afrique de l’Ouest, célèbre notamment pour ses manuscrits.'},
    {category:'Gastronomie', prompt:'Quel fromage italien entre traditionnellement dans la préparation du tiramisu ?', options:['La ricotta','Le mascarpone','La mozzarella','Le pecorino'], correct:1, fact:'Le mascarpone, préparé à partir de crème, donne à ce dessert italien sa texture onctueuse. En italien, « tiramisù » signifie littéralement « tire-moi vers le haut ».'},
    {category:'Musique', prompt:'Lequel de ces instruments appartient à la famille des bois, même lorsqu’il est fabriqué en métal ?', options:['La trompette','Le trombone','Le cor','Le saxophone'], correct:3, fact:'Le saxophone utilise une anche simple pour produire le son. Cette manière de faire vibrer l’air le classe parmi les bois, malgré son corps généralement en laiton.'},
    {category:'Littérature', prompt:'Quel écrivain a imaginé le capitaine Nemo ?', options:['Jules Verne','Alexandre Dumas','Victor Hugo','H. G. Wells'], correct:0, fact:'Le mystérieux capitaine du Nautilus apparaît notamment dans Vingt mille lieues sous les mers, le roman d’aventures de Jules Verne.'},
    {category:'Mythologie', prompt:'Dans la mythologie grecque, quel héros a vaincu le Minotaure ?', options:['Héraclès','Persée','Thésée','Ulysse'], correct:2, fact:'Thésée a pu retrouver la sortie du labyrinthe grâce au fil donné par Ariane. C’est de ce récit que vient l’expression « fil d’Ariane ».'}
  ];
  const TOTAL = questions.length, KEY = 'cercle-premiere-epreuve-v1';
  const root = document.getElementById('trial');
  const storage = (() => {
    for (const kind of ['localStorage','sessionStorage']) {
      try { const s=window[kind]; s.setItem(KEY+'-test','1'); s.removeItem(KEY+'-test'); return {s,kind}; } catch {}
    }
    return {s:null,kind:'memory'};
  })();
  function valid(s) {
    return s && s.v===1 && Array.isArray(s.answers) && Number.isInteger(s.step) &&
      s.step>=0 && s.step<=TOTAL && s.answers.length<=TOTAL &&
      (s.answers.length===s.step || (s.step<TOTAL && s.answers.length===s.step+1)) &&
      s.answers.every((a,i)=>Number.isInteger(a)&&a>=0&&a<questions[i].options.length);
  }
  function read() {
    try {const s=JSON.parse(storage.s?.getItem(KEY)||'null'); return valid(s)?s:null;} catch {return null;}
  }
  let state=read();
  function save() {try {storage.s?.setItem(KEY,JSON.stringify(state));} catch {}}
  function sync() {
    const saved=read();
    if(saved && JSON.stringify(saved)!==JSON.stringify(state)){state=saved;render();return true;}
    return false;
  }
  function stats() {
    let count=0,streak=0,best=0;
    state.answers.forEach((a,i)=>{if(a===questions[i].correct){count++;streak++;best=Math.max(best,streak);}else{streak=0;}});
    return {count,best};
  }
  function intro() {
    return `<div class="intro center"><div class="seal" aria-hidden="true">✦</div><p class="eyebrow">Découverte gratuite · Sans compte</p><h1 tabindex="-1">La Première Épreuve</h1>
      <p class="lead">Le savoir se partage, il ne s’achète pas. Découvrez huit questions de culture générale, en toute liberté.</p>
      <div class="facts"><div><strong>8</strong><span>questions variées</span></div><div><strong>~ 3 min</strong><span>à votre rythme</span></div><div><strong>1</strong><span>bilan personnel</span></div></div>
      <p>Chaque réponse révèle une anecdote. À la fin, découvrez votre résultat et les disciplines que vous avez réussies.</p>
      <div class="actions"><button type="button" class="primary" data-start>Jouer gratuitement</button></div>
      <p class="note">Une partie de découverte par navigateur. Pour continuer, créez un compte gratuit. Vos réponses restent sur cet appareil et ne comptent pas au Panthéon.${storage.kind!=='localStorage'?' La sauvegarde durable est indisponible dans ce navigateur.':''}</p></div>`;
  }
  function questionView() {
    const i=state.step, q=questions[i], selected=state.answers[i], answered=selected!==undefined, ok=selected===q.correct;
    return `<div class="progress-label"><span>Question ${i+1} sur ${TOTAL}</span><span>${state.answers.length} réponse${state.answers.length!==1?'s':''} donnée${state.answers.length!==1?'s':''}</span></div>
      <progress max="${TOTAL}" value="${state.answers.length}" aria-label="Progression de l’épreuve"></progress><p class="eyebrow">${q.category}</p><h2 tabindex="-1">${q.prompt}</h2>
      <div class="answers">${q.options.map((o,j)=>`<button type="button" class="answer${answered&&j===q.correct?' correct':answered&&j===selected?' wrong':''}" data-answer="${j}" ${answered?'disabled':''}><span class="letter">${'ABCD'[j]}</span><span>${o}${answered&&j===q.correct?' — bonne réponse':answered&&j===selected?' — votre réponse':''}</span></button>`).join('')}</div>
      ${answered?`<div class="feedback ${ok?'good':'bad'}" role="status"><strong>${ok?'Bien joué !':'Un savoir de plus à retenir !'}</strong><p>${q.fact}</p></div><div class="actions"><button type="button" class="primary" data-next>${i===TOTAL-1?'Découvrir mon bilan':'Question suivante'} <span aria-hidden="true">→</span></button></div>`:''}`;
  }
  function result() {
    const {count,best}=stats(), wrong=TOTAL-count, percent=Math.round(count/TOTAL*100);
    const rank=count===TOTAL?['L’Archonte en herbe','Un parcours sans faute ! Le Cercle regorge encore de défis à votre mesure.']:
       count>=6?['L’Érudit en herbe','Une très belle maîtrise ! Il vous reste encore des disciplines à explorer.']:
       count>=3?['L’Initié en herbe','De belles connaissances et de nouvelles découvertes : votre curiosité vous mènera loin.']:
       ['L’Esprit curieux','Le savoir se construit une question à la fois. Vous avez déjà fait huit découvertes !'];
    const successes=questions.filter((q,i)=>state.answers[i]===q.correct).map(q=>q.category);
    return `<div class="center"><p class="eyebrow">Épreuve accomplie</p><h1 tabindex="-1">Votre bilan</h1><div class="result-ring" style="--score:${percent}%"><div class="ring-inner"><strong>${count}/${TOTAL}</strong><small>bonnes réponses</small></div></div>
      <div class="result-label">${rank[0]}</div><p>${rank[1]}</p></div>
      <div class="result-stats"><div><strong>${best}</strong><span>Meilleure série</span></div><div><strong>${wrong}</strong><span>${wrong===0?'Erreur':wrong===1?'Réponse à découvrir':'Réponses à découvrir'}</span></div></div>
      ${successes.length?`<p><strong style="color:var(--gold)">Disciplines réussies :</strong> ${successes.join(' · ')}</p>`:'<p>Chaque correction vous permet de repartir avec de nouvelles connaissances.</p>'}
      <div class="join-panel"><h3>Le savoir se partage, il ne s’achète pas.</h3><p>Le Cercle est entièrement gratuit. Créez votre carte de membre pour explorer les Épreuves, gagner du prestige et défier vos amis. Sans abonnement payant, sans carte bancaire et sans publicité.</p>
        <div class="actions"><a class="button primary" href="./?access=signup">Créer mon compte gratuit</a><a class="button" href="./?access=login">Déjà membre ?</a></div>
        <p class="note">Votre partie de découverte est terminée, mais l’aventure reste gratuite. Ce bilan ne compte pas dans le classement ; le prestige commence avec votre compte.</p></div>
      <details><summary>Revoir les ${TOTAL} questions et leurs anecdotes</summary><ol class="review">${questions.map((q,i)=>`<li><strong>${i+1}. ${q.prompt}</strong>
      <p class="${state.answers[i]===q.correct?'mark-good':'mark-bad'}">${state.answers[i]===q.correct?'✓ Bonne réponse':'Votre réponse : '+q.options[state.answers[i]]}</p>
      <p><b>Réponse :</b> ${q.options[q.correct]}</p><p>${q.fact}</p></li>`).join('')}</ol></details><div class="actions"><a href="./">Retour à l’accueil</a></div>`;
  }
  function render(focus=false,feedback=false) {
    root.innerHTML=!state?intro():state.step===TOTAL?result():questionView();
    if(focus){const target=feedback?root.querySelector('[data-next]'):root.querySelector('h1,h2'); target?.focus({preventScroll:true}); if(!feedback)window.scrollTo({top:0,behavior:'auto'});}
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled||sync())return;
    if(button.hasAttribute('data-start')&&!state){state={v:1,step:0,answers:[]};save();render(true);return;}
    if(!state||state.step>=TOTAL)return;
    const i=state.step;
    if(button.hasAttribute('data-answer')&&state.answers.length===i){
      const choice=Number(button.dataset.answer);
      if(!Number.isInteger(choice)||choice<0||choice>=questions[i].options.length)return;
      state.answers.push(choice);save();render(true,true);return;
    }
    if(button.hasAttribute('data-next')&&state.answers.length===i+1){state.step++;save();render(true);}
  });
  window.addEventListener('storage',e=>{if(e.key===KEY)sync();});
  window.addEventListener('pageshow',()=>sync());
  render();
})();
