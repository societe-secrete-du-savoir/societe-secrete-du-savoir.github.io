
create schema cercle_confessions;
revoke all on schema cercle_confessions from public, anon, authenticated;
grant usage on schema cercle_confessions to anon, authenticated;

create table cercle_confessions.prompts (
 id bigint generated always as identity primary key,
 mood text not null check(mood in ('bon','filtre','discorde')),
 prompt text not null unique
);
create table cercle_confessions.rooms (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check(code ~ '^S[A-Z0-9]{5}$'),
 host uuid not null,
 mood text not null check(mood in ('bon','filtre','discorde','all')),
 n int not null check(n in (10,20,30,50)),
 seconds int not null check(seconds in (20,30,45,60)),
 phase text not null default 'lobby' check(phase in ('lobby','question','review','finished')),
 pos int not null default 0,
 deadline timestamptz,
 expires_at timestamptz not null default now()+interval '24 hours'
);
create table cercle_confessions.players (
 room uuid not null references cercle_confessions.rooms(id) on delete cascade,
 id uuid not null default gen_random_uuid(),
 member_id uuid,
 guest_token uuid,
 name text not null,
 primary key(room,id),
 unique(room,member_id),
 unique(room,guest_token),
 check((member_id is null) <> (guest_token is null))
);
create table cercle_confessions.rounds (
 room uuid not null references cercle_confessions.rooms(id) on delete cascade,
 pos int not null,
 prompt text not null,
 results jsonb,
 votes_count int not null default 0,
 skipped boolean not null default false,
 primary key(room,pos)
);
create table cercle_confessions.votes (
 room uuid not null,
 pos int not null,
 player uuid not null,
 label text,
 name_key text,
 primary key(room,pos,player),
 foreign key(room,pos) references cercle_confessions.rounds(room,pos) on delete cascade,
 foreign key(room,player) references cercle_confessions.players(room,id) on delete cascade,
 check((label is null)=(name_key is null))
);
alter table cercle_confessions.prompts enable row level security;
alter table cercle_confessions.rooms enable row level security;
alter table cercle_confessions.players enable row level security;
alter table cercle_confessions.rounds enable row level security;
alter table cercle_confessions.votes enable row level security;
revoke all on all tables in schema cercle_confessions from public, anon, authenticated;
revoke all on all sequences in schema cercle_confessions from public, anon, authenticated;
insert into cercle_confessions.prompts(mood,prompt) values ('bon','Qui serait le plus susceptible de se perdre alors que le GPS est allumé ?'),
('bon','Qui serait le plus susceptible de oublier pourquoi il est entré dans une pièce ?'),
('bon','Qui serait le plus susceptible de rire au moment où tout le monde doit rester sérieux ?'),
('bon','Qui serait le plus susceptible de transformer une recette de dix minutes en aventure de trois heures ?'),
('bon','Qui serait le plus susceptible de acheter un objet inutile juste parce qu''il est mignon ?'),
('bon','Qui serait le plus susceptible de adopter un animal après avoir promis de ne pas craquer ?'),
('bon','Qui serait le plus susceptible de devenir ami avec le serveur en cinq minutes ?'),
('bon','Qui serait le plus susceptible de faire une valise pour deux jours comme pour un mois ?'),
('bon','Qui serait le plus susceptible de gagner un concours sans avoir compris les règles ?'),
('bon','Qui serait le plus susceptible de parler à son animal comme à un colocataire ?'),
('bon','Qui serait le plus susceptible de s''endormir devant le film qu''il a lui-même choisi ?'),
('bon','Qui serait le plus susceptible de se présenter à une fête avec un déguisement alors que personne n''en porte ?'),
('bon','Qui serait le plus susceptible de commander toujours le même plat après avoir étudié toute la carte ?'),
('bon','Qui serait le plus susceptible de perdre ses clés alors qu''elles sont dans sa poche ?'),
('bon','Qui serait le plus susceptible de se tromper de salle lors d''un événement ?'),
('bon','Qui serait le plus susceptible de inventer un surnom à chaque objet de la maison ?'),
('bon','Qui serait le plus susceptible de organiser un voyage sur un coup de tête ?'),
('bon','Qui serait le plus susceptible de se mettre à danser dès les premières notes d''une chanson ?'),
('bon','Qui serait le plus susceptible de devenir célèbre grâce à une vidéo complètement absurde ?'),
('bon','Qui serait le plus susceptible de arriver avec des snacks pour toute la bande ?'),
('bon','Qui serait le plus susceptible de connaître les paroles d''une chanson sans connaître son titre ?'),
('bon','Qui serait le plus susceptible de se tromper de date d''anniversaire puis improviser un cadeau génial ?'),
('bon','Qui serait le plus susceptible de monter un meuble sans lire la notice ?'),
('bon','Qui serait le plus susceptible de faire une imitation étonnamment convaincante ?'),
('bon','Qui serait le plus susceptible de passer deux heures à choisir un film ?'),
('bon','Qui serait le plus susceptible de se lancer dans un nouveau loisir avec tout le matériel dès le premier jour ?'),
('bon','Qui serait le plus susceptible de survivre le plus longtemps dans une émission d''aventure ?'),
('bon','Qui serait le plus susceptible de réussir à faire rire un contrôleur de train ?'),
('bon','Qui serait le plus susceptible de faire une sieste dans un endroit improbable ?'),
('bon','Qui serait le plus susceptible de devenir le porte-parole improvisé de la bande ?'),
('bon','Qui serait le plus susceptible de sauver la soirée grâce à une playlist ?'),
('bon','Qui serait le plus susceptible de porter des chaussettes dépareillées sans s''en rendre compte ?'),
('bon','Qui serait le plus susceptible de avoir trois conversations à la fois ?'),
('bon','Qui serait le plus susceptible de préparer une surprise que tout le monde finit par deviner ?'),
('bon','Qui serait le plus susceptible de garder un ticket de cinéma comme souvenir pendant dix ans ?'),
('bon','Qui serait le plus susceptible de être invité à un mariage simplement pour l''ambiance ?'),
('bon','Qui serait le plus susceptible de faire un discours émouvant sans l''avoir prévu ?'),
('bon','Qui serait le plus susceptible de raconter la même anecdote avec une nouvelle version à chaque fois ?'),
('bon','Qui serait le plus susceptible de revenir d''une brocante avec un objet mystérieux ?'),
('bon','Qui serait le plus susceptible de faire un détour immense pour acheter une pâtisserie ?'),
('bon','Qui serait le plus susceptible de devenir champion d''un sport improbable ?'),
('bon','Qui serait le plus susceptible de partir en randonnée avec beaucoup trop de nourriture ?'),
('bon','Qui serait le plus susceptible de se faire reconnaître dans la rue pour une histoire drôle ?'),
('bon','Qui serait le plus susceptible de gagner un blind test grâce à une chanson oubliée ?'),
('bon','Qui serait le plus susceptible de applaudir au mauvais moment ?'),
('bon','Qui serait le plus susceptible de proposer un pique-nique quand la météo annonce de la pluie ?'),
('bon','Qui serait le plus susceptible de oublier son propre mot de passe juste après l''avoir changé ?'),
('bon','Qui serait le plus susceptible de rendre géniale une soirée qui commençait mal ?'),
('bon','Qui serait le plus susceptible de se fabriquer un costume de dernière minute spectaculaire ?'),
('bon','Qui serait le plus susceptible de prendre le rôle de guide touristique sans connaître la ville ?'),
('filtre','Qui serait le plus susceptible de contester les règles uniquement quand il perd ?'),
('filtre','Qui serait le plus susceptible de faire semblant d''avoir compris une blague ?'),
('filtre','Qui serait le plus susceptible de dire « j''arrive » alors qu''il est encore chez lui ?'),
('filtre','Qui serait le plus susceptible de déclencher un débat sur un sujet complètement banal ?'),
('filtre','Qui serait le plus susceptible de faire une commande à emporter puis picorer dans l''assiette des autres ?'),
('filtre','Qui serait le plus susceptible de se vexer pour une remarque qu''il aurait faite lui-même ?'),
('filtre','Qui serait le plus susceptible de prendre une revanche au jeu avec beaucoup trop de sérieux ?'),
('filtre','Qui serait le plus susceptible de relancer une vieille discussion que tout le monde croyait terminée ?'),
('filtre','Qui serait le plus susceptible de se moquer de quelqu''un puis faire exactement la même chose ?'),
('filtre','Qui serait le plus susceptible de faire une promesse de rangement impossible à tenir ?'),
('filtre','Qui serait le plus susceptible de quitter une partie après avoir annoncé qu''elle était facile ?'),
('filtre','Qui serait le plus susceptible de déclarer qu''il n''a pas faim puis finir les restes de tout le monde ?'),
('filtre','Qui serait le plus susceptible de invoquer la malchance après chaque défaite ?'),
('filtre','Qui serait le plus susceptible de donner un conseil qu''il ne suit jamais ?'),
('filtre','Qui serait le plus susceptible de envoyer dix messages au lieu d''un seul ?'),
('filtre','Qui serait le plus susceptible de arriver en retard puis expliquer que tout est relatif ?'),
('filtre','Qui serait le plus susceptible de avoir le dernier mot même quand le sujet est clos ?'),
('filtre','Qui serait le plus susceptible de lancer un défi qu''il refuse ensuite de relever ?'),
('filtre','Qui serait le plus susceptible de changer de plan trois fois dans la même soirée ?'),
('filtre','Qui serait le plus susceptible de faire une montagne d''un choix de restaurant ?'),
('filtre','Qui serait le plus susceptible de prétendre ne pas être compétitif tout en tenant le score mentalement ?'),
('filtre','Qui serait le plus susceptible de prendre la télécommande et ne plus la rendre ?'),
('filtre','Qui serait le plus susceptible de parler plus fort pour convaincre plutôt que mieux argumenter ?'),
('filtre','Qui serait le plus susceptible de raconter un dossier gênant au moment le moins opportun ?'),
('filtre','Qui serait le plus susceptible de oublier la moitié d''une liste de courses ?'),
('filtre','Qui serait le plus susceptible de mettre une chanson insupportable juste pour embêter les autres ?'),
('filtre','Qui serait le plus susceptible de s''offusquer qu''on devine son plat préféré ?'),
('filtre','Qui serait le plus susceptible de s''improviser expert après un seul tutoriel ?'),
('filtre','Qui serait le plus susceptible de faire durer un au revoir pendant quarante minutes ?'),
('filtre','Qui serait le plus susceptible de refuser de demander son chemin par principe ?'),
('filtre','Qui serait le plus susceptible de défendre sa théorie même après avoir changé d''avis ?'),
('filtre','Qui serait le plus susceptible de annoncer qu''il fait une pause puis relancer immédiatement une partie ?'),
('filtre','Qui serait le plus susceptible de se faire rembourser un euro avec un sérieux administratif ?'),
('filtre','Qui serait le plus susceptible de transformer un petit défi sportif en compétition olympique ?'),
('filtre','Qui serait le plus susceptible de vouloir absolument réserver la meilleure place du canapé ?'),
('filtre','Qui serait le plus susceptible de arriver les mains vides et repartir avec les restes ?'),
('filtre','Qui serait le plus susceptible de faire des spoilers sans s''en apercevoir ?'),
('filtre','Qui serait le plus susceptible de écouter un vocal en accéléré puis ne rien comprendre ?'),
('filtre','Qui serait le plus susceptible de revenir défendre son argument le lendemain ?'),
('filtre','Qui serait le plus susceptible de choisir le restaurant puis critiquer le menu ?'),
('filtre','Qui serait le plus susceptible de avoir une théorie sur absolument tout ?'),
('filtre','Qui serait le plus susceptible de dire qu''il ne s''énerve jamais en s''énervant ?'),
('filtre','Qui serait le plus susceptible de blâmer le matériel quand il rate quelque chose ?'),
('filtre','Qui serait le plus susceptible de faire un classement des meilleurs snacks de la soirée ?'),
('filtre','Qui serait le plus susceptible de garder un objet emprunté en oubliant qu''il ne lui appartient pas ?'),
('filtre','Qui serait le plus susceptible de proposer une idée puis demander à quelqu''un d''autre de l''organiser ?'),
('filtre','Qui serait le plus susceptible de mettre trois alarmes et les ignorer toutes ?'),
('filtre','Qui serait le plus susceptible de lire une notification par-dessus l''épaule d''un ami avant de détourner le regard ?'),
('filtre','Qui serait le plus susceptible de faire une annonce solennelle pour une information insignifiante ?'),
('filtre','Qui serait le plus susceptible de commencer une phrase par « sans vouloir être pénible » puis l''être ?'),
('discorde','Qui serait le plus susceptible de créer une embrouille pour savoir qui a triché à un jeu de société ?'),
('discorde','Qui serait le plus susceptible de réclamer un recomptage des votes s''il est désigné ?'),
('discorde','Qui serait le plus susceptible de faire alliance avec son rival juste pour battre son meilleur ami à un jeu ?'),
('discorde','Qui serait le plus susceptible de s''auto-déclarer arbitre alors qu''il joue aussi ?'),
('discorde','Qui serait le plus susceptible de déclarer la guerre pour la dernière part de pizza ?'),
('discorde','Qui serait le plus susceptible de quitter un groupe de discussion pour y revenir cinq minutes plus tard ?'),
('discorde','Qui serait le plus susceptible de transformer un désaccord sur la musique en procès solennel ?'),
('discorde','Qui serait le plus susceptible de défendre un personnage de fiction comme s''il faisait partie de sa famille ?'),
('discorde','Qui serait le plus susceptible de donner des ordres au groupe pendant un escape game ?'),
('discorde','Qui serait le plus susceptible de faire une plaidoirie interminable pour conserver une règle inventée ?'),
('discorde','Qui serait le plus susceptible de prétendre que sa vengeance au jeu est purement stratégique ?'),
('discorde','Qui serait le plus susceptible de sacrifier sa propre victoire pour empêcher quelqu''un d''autre de gagner ?'),
('discorde','Qui serait le plus susceptible de accepter un pari absurde pour ne pas perdre la face ?'),
('discorde','Qui serait le plus susceptible de se proclamer capitaine sans demander l''avis de l''équipage ?'),
('discorde','Qui serait le plus susceptible de déclencher une dispute en choisissant la difficulté maximale ?'),
('discorde','Qui serait le plus susceptible de voter pour lui-même juste pour influencer le résultat ?'),
('discorde','Qui serait le plus susceptible de faire une campagne électorale pour choisir le film du soir ?'),
('discorde','Qui serait le plus susceptible de réclamer une prolongation après avoir perdu une partie ?'),
('discorde','Qui serait le plus susceptible de être capable de prendre personnellement une défaite au pierre-papier-ciseaux ?'),
('discorde','Qui serait le plus susceptible de organiser une revanche qui dure toute la nuit ?'),
('discorde','Qui serait le plus susceptible de essayer de négocier une règle en plein tour de jeu ?'),
('discorde','Qui serait le plus susceptible de refuser une alliance au jeu uniquement par fierté ?'),
('discorde','Qui serait le plus susceptible de faire une déclaration dramatique après avoir raté un lancer de dé ?'),
('discorde','Qui serait le plus susceptible de défendre son choix de garniture de pizza envers et contre tous ?'),
('discorde','Qui serait le plus susceptible de inventer une règle maison qui l''avantage mystérieusement ?'),
('discorde','Qui serait le plus susceptible de vouloir absolument prouver qu''il connaît mieux la série que les autres ?'),
('discorde','Qui serait le plus susceptible de réveler une stratégie secrète à force de vouloir se vanter ?'),
('discorde','Qui serait le plus susceptible de faire un conseil de guerre pour décider où sortir ?'),
('discorde','Qui serait le plus susceptible de se nommer responsable de la playlist sans élections ?'),
('discorde','Qui serait le plus susceptible de insister pour refaire une photo de groupe jusqu''à ce qu''elle lui plaise ?'),
('discorde','Qui serait le plus susceptible de négocier le partage d''une addition comme un traité international ?'),
('discorde','Qui serait le plus susceptible de refuser de céder la manette tant qu''il n''a pas gagné ?'),
('discorde','Qui serait le plus susceptible de lancer un débat philosophique à deux heures du matin ?'),
('discorde','Qui serait le plus susceptible de réserver une chaise en posant un objet dessus toute la soirée ?'),
('discorde','Qui serait le plus susceptible de faire une enquête digne d''un détective pour retrouver le dernier biscuit ?'),
('discorde','Qui serait le plus susceptible de établir un règlement intérieur pour un week-end entre amis ?'),
('discorde','Qui serait le plus susceptible de vouloir optimiser même une partie censée être détendue ?'),
('discorde','Qui serait le plus susceptible de réclamer des preuves vidéo d''une action contestée ?'),
('discorde','Qui serait le plus susceptible de faire croire qu''un défi était un entraînement après l''avoir perdu ?'),
('discorde','Qui serait le plus susceptible de proposer un tournoi uniquement parce qu''il excelle dans le jeu choisi ?'),
('discorde','Qui serait le plus susceptible de nommer officiellement son plus grand rival dans la bande ?'),
('discorde','Qui serait le plus susceptible de se battre verbalement pour savoir quel est le meilleur film de tous les temps ?'),
('discorde','Qui serait le plus susceptible de faire un discours de victoire avant que la partie soit terminée ?'),
('discorde','Qui serait le plus susceptible de ouvrir une négociation quand quelqu''un veut changer de musique ?'),
('discorde','Qui serait le plus susceptible de bouder cinq minutes parce que son équipe n''a pas suivi son plan ?'),
('discorde','Qui serait le plus susceptible de annoncer une revanche théâtrale après un simple quiz ?'),
('discorde','Qui serait le plus susceptible de vouloir imposer sa définition exacte d''un mot dans un jeu de lettres ?'),
('discorde','Qui serait le plus susceptible de déclencher une réunion exceptionnelle à cause des règles d''un jeu ?'),
('discorde','Qui serait le plus susceptible de faire une enquête sur le responsable d''un mauvais choix de restaurant ?'),
('discorde','Qui serait le plus susceptible de demander au Cercle de recommencer le vote parce que le verdict lui déplaît ?');

create function cercle_confessions.name_key(p_name text) returns text
language sql immutable strict set search_path = ''
as $$select replace(replace(translate(lower(normalize(btrim(regexp_replace(p_name,'[[:space:]]+',' ','g')),NFC)), 'àáâäãåçéèêëíìîïñóòôöõúùûüýÿ','aaaaaaceeeeiiiinooooouuuuyy'),'œ','oe'),'æ','ae')$$;
revoke all on function cercle_confessions.name_key(text) from public, anon, authenticated;

create function cercle_confessions.reveal(p_room uuid,p_pos int,p_skip boolean default false) returns void
language plpgsql set search_path=''
as $$
declare nr int; agg jsonb;
begin
 select count(*) into nr from cercle_confessions.votes where room=p_room and pos=p_pos and name_key is not null;
 if not p_skip and nr>0 then
   select jsonb_agg(jsonb_build_object('name',g.label,'key',g.name_key,'count',g.n,'percent',round(100.0*g.n/nr,1)) order by g.n desc,g.name_key)
   into agg from (select name_key,min(label) label,count(*) n from cercle_confessions.votes where room=p_room and pos=p_pos and name_key is not null group by name_key) g;
 end if;
 update cercle_confessions.rounds set results=coalesce(agg,'[]'::jsonb), votes_count=case when p_skip then 0 else nr end, skipped=p_skip where room=p_room and pos=p_pos;
 delete from cercle_confessions.votes where room=p_room and pos=p_pos;
 update cercle_confessions.rooms set phase='review',deadline=null where id=p_room;
end;
$$;
revoke all on function cercle_confessions.reveal(uuid,int,boolean) from public, anon, authenticated;

create function cercle_confessions.core(p_action text,p_code text default null,p_token uuid default null,p_name text default null,p_mood text default 'all',p_n int default 20,p_seconds int default 30,p_pos int default null,p_vote text default null) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 u uuid:=auth.uid(); r cercle_confessions.rooms%rowtype; pl cercle_confessions.players%rowtype;
 rr cercle_confessions.rounds%rowtype; pname text; label text; normalized text;
 nplayers int; submitted int; room_code text; result jsonb; attempts int:=0;
begin
 if p_action is null or p_action not in ('create','join','state','start','vote','abstain','skip','next') then raise exception 'Action inconnue'; end if;
 if u is not null then
   select username into pname from public.profiles where id=u;
   if not found then raise exception 'Compte membre requis'; end if;
   if p_token is not null then raise exception 'Utilisez votre compte membre'; end if;
 end if;
 if p_action='create' then
   if u is null then raise exception 'Seul un membre peut créer un salon'; end if;
   if p_mood is null or p_mood not in ('bon','filtre','discorde','all') or p_n is null or p_n not in (10,20,30,50) or p_seconds is null or p_seconds not in (20,30,45,60) then raise exception 'Paramètres invalides';end if;
   delete from cercle_confessions.rooms where expires_at<clock_timestamp();
   if (select count(*) from cercle_confessions.rooms where host=u and phase<>'finished')>=8 then raise exception 'Trop de salons ouverts';end if;
   loop
     attempts:=attempts+1;
     room_code:='S'||upper(substr(translate(encode(uuid_send(gen_random_uuid()),'base64'),'+/','XY'),1,5));
     insert into cercle_confessions.rooms(code,host,mood,n,seconds) values(room_code,u,p_mood,p_n,p_seconds) on conflict(code) do nothing returning * into r;
     exit when found;
     if attempts>=20 then raise exception 'Réessayez la création du salon';end if;
   end loop;
   insert into cercle_confessions.players(room,member_id,name) values(r.id,u,pname) returning * into pl;
 else
   if p_code is null or upper(btrim(p_code)) !~ '^S[A-Z0-9]{5}$' then raise exception 'Code du salon invalide';end if;
   select * into r from cercle_confessions.rooms where code=upper(btrim(p_code)) and expires_at>clock_timestamp() for update;
   if not found then raise exception 'Salon introuvable ou expiré';end if;
   if u is not null then
     select * into pl from cercle_confessions.players where room=r.id and member_id=u;
   elsif p_token is not null then
     select * into pl from cercle_confessions.players where room=r.id and guest_token=p_token;
     if not found then raise exception 'Session invitée invalide';end if;
   end if;
   if pl.id is null and p_action='join' then
     if r.phase<>'lobby' or (select count(*) from cercle_confessions.players where room=r.id)>=20 then raise exception 'Salon fermé ou complet';end if;
     if u is not null then
       insert into cercle_confessions.players(room,member_id,name) values(r.id,u,pname) returning * into pl;
     else
       pname:=btrim(regexp_replace(coalesce(p_name,''),'[[:space:]]+',' ','g'));
       if length(pname) not between 1 and 30 or pname ~ '[[:cntrl:]]' then raise exception 'Pseudonyme invalide';end if;
       insert into cercle_confessions.players(room,guest_token,name) values(r.id,gen_random_uuid(),pname) returning * into pl;
     end if;
   end if;
   if pl.id is null then raise exception 'Accès refusé';end if;
   if p_action in ('start','skip','next') and (u is null or u<>r.host) then raise exception 'Action réservée à l’hôte';end if;
   select count(*) into nplayers from cercle_confessions.players where room=r.id;
   if r.phase='question' and clock_timestamp()>=r.deadline then
     perform cercle_confessions.reveal(r.id,r.pos,false);
     select * into r from cercle_confessions.rooms where id=r.id;
   end if;
   if p_action='start' then
     if r.phase<>'lobby' or nplayers<2 then raise exception 'Deux joueurs minimum, dans un salon en attente';end if;
     insert into cercle_confessions.rounds(room,pos,prompt)
       select r.id,row_number() over ()::int,q.prompt from (select prompt from cercle_confessions.prompts where r.mood='all' or mood=r.mood order by random() limit r.n) q;
     if (select count(*) from cercle_confessions.rounds where room=r.id)<>r.n then raise exception 'Nombre de questions insuffisant';end if;
     update cercle_confessions.rooms set phase='question',pos=1,deadline=clock_timestamp()+make_interval(secs=>r.seconds) where id=r.id returning * into r;
   elsif p_action in ('vote','abstain') then
     if r.phase='question' and p_pos=r.pos then
       if p_action='vote' then
         label:=btrim(regexp_replace(coalesce(p_vote,''),'[[:space:]]+',' ','g'));
         if length(label) not between 1 and 40 or label ~ '[[:cntrl:]]' then raise exception 'Saisissez un prénom ou pseudo de 1 à 40 caractères';end if;
         normalized:=cercle_confessions.name_key(label);
       end if;
       insert into cercle_confessions.votes(room,pos,player,label,name_key) values(r.id,r.pos,pl.id,label,normalized) on conflict(room,pos,player) do nothing;
     end if;
   elsif p_action='skip' then
     if r.phase='question' and p_pos=r.pos then
       perform cercle_confessions.reveal(r.id,r.pos,true);
       select * into r from cercle_confessions.rooms where id=r.id;
     end if;
   elsif p_action='next' then
     if r.phase='review' and p_pos=r.pos then
       update cercle_confessions.rooms set phase=case when pos=n then 'finished' else 'question' end,pos=least(pos+1,n),deadline=case when pos=n then null else clock_timestamp()+make_interval(secs=>seconds) end where id=r.id returning * into r;
     end if;
   end if;
 end if;
 select count(*) into nplayers from cercle_confessions.players where room=r.id;
 select count(*) into submitted from cercle_confessions.votes where room=r.id and pos=r.pos;
 if r.phase='question' and submitted>=nplayers then
   perform cercle_confessions.reveal(r.id,r.pos,false);
   select * into r from cercle_confessions.rooms where id=r.id;
 end if;
 select * into rr from cercle_confessions.rounds where room=r.id and pos=r.pos;
 result:=jsonb_build_object('mode','confessions','code',r.code,'host',coalesce(u=r.host,false),'phase',r.phase,'pos',r.pos,'n',r.n,'seconds',r.seconds,'mood',r.mood,'remaining',case when r.phase='question' then greatest(0,ceil(extract(epoch from (r.deadline-clock_timestamp())))) else 0 end,
 'answered',case when r.phase='question' then submitted else coalesce(rr.votes_count,0) end,
 'submitted',case when r.phase='question' then exists(select 1 from cercle_confessions.votes where room=r.id and pos=r.pos and player=pl.id) else false end,
 'question',case when r.phase in ('question','review') then rr.prompt end,
 'results',case when r.phase='review' then rr.results end,
 'skipped',coalesce(rr.skipped,false),
 'players',(select jsonb_agg(jsonb_build_object('name',name,'host',coalesce(member_id=r.host,false)) order by (member_id=r.host) desc nulls last,name) from cercle_confessions.players where room=r.id));
 if r.phase='finished' then
   result:=result||jsonb_build_object('history',(select jsonb_agg(jsonb_build_object('pos',pos,'question',prompt,'results',results,'votes_count',votes_count,'skipped',skipped) order by pos) from cercle_confessions.rounds where room=r.id));
 end if;
 if u is null then result:=result||jsonb_build_object('guest_token',pl.guest_token);end if;
 return result;
end;
$$;
revoke all on function cercle_confessions.core(text,text,uuid,text,text,int,int,int,text) from public, anon, authenticated;
grant execute on function cercle_confessions.core(text,text,uuid,text,text,int,int,int,text) to anon,authenticated;
create function public.confessions(p_action text,p_code text default null,p_token uuid default null,p_name text default null,p_mood text default 'all',p_n int default 20,p_seconds int default 30,p_pos int default null,p_vote text default null) returns jsonb
language sql security invoker set search_path=''
as $$select cercle_confessions.core(p_action,p_code,p_token,p_name,p_mood,p_n,p_seconds,p_pos,p_vote)$$;
revoke all on function public.confessions(text,text,uuid,text,text,int,int,int,text) from public, anon, authenticated;
grant execute on function public.confessions(text,text,uuid,text,text,int,int,int,text) to anon,authenticated;
notify pgrst,'reload schema';
