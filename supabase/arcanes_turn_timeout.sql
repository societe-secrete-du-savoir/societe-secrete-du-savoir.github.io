
CREATE OR REPLACE FUNCTION arcane_server.timeout_play_v3(s jsonb, humans integer)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO '' AS $function$
DECLARE p jsonb:=s->'pending'; actor int:=(s->>'turn')::int; rk int:=(s->>'rank')::int; hand jsonb; cards int[]; ns jsonb;
BEGIN
 IF s->>'winner' IS NOT NULL THEN RETURN s; END IF;
 IF p<>'null'::jsonb THEN
   IF jsonb_array_length(s->'hands'->actor)=0 THEN
     RETURN arcane_server.step_v3(s,'accept');
   END IF;
   actor:=(actor+1)%(s->>'n')::int; rk:=(rk+1)%8;
 END IF;
 IF actor>=humans THEN RETURN arcane_server.bot_step_v3(s,humans); END IF;
 hand:=s->'hands'->actor;
 SELECT array_agg(x::int ORDER BY x::int) INTO cards FROM jsonb_array_elements_text(hand) x WHERE x::int/4=rk;
 IF cards IS NULL THEN
   SELECT array_agg(c) INTO cards FROM (SELECT x::int AS c FROM jsonb_array_elements_text(hand) x ORDER BY (SELECT count(*) FROM jsonb_array_elements_text(hand) y WHERE y::int/4=x::int/4) DESC,random() LIMIT 1) q;
 END IF;
 ns:=arcane_server.step_v3(s,'play',cards,actor);
 IF ns->'pending'<>'null'::jsonb THEN ns:=jsonb_set(ns,'{pending,auto}', 'true'::jsonb); END IF;
 RETURN ns;
END $function$;
REVOKE ALL ON FUNCTION arcane_server.timeout_play_v3(jsonb,integer) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION arcane_server.step_v3(s jsonb, act text, cards integer[] DEFAULT NULL::integer[], challenger integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare n int:=(s->>'n')::int; actor int:=(s->>'turn')::int; rk int:=(s->>'rank')::int;
 p jsonb:=s->'pending'; reactor int; left_n int; acc int; liar boolean; loser int; amount int:=0; archived int:=0;
 hand jsonb; h jsonb; waiting jsonb; cnt int; best int; leader int; winners int; i int;
begin
 if s->>'winner' is not null then raise exception 'Partie terminée'; end if;
 if act='play' then
   if p<>'null'::jsonb then actor:=(actor+1)%n; if challenger is distinct from actor then raise exception 'Ce n’est pas votre tour';end if;end if;
   if cards is null or cardinality(cards) not between 1 and 4 or array_position(cards,null) is not null or (select count(distinct c) from unnest(cards) c)<>cardinality(cards) or not (s->'hands'->actor @> to_jsonb(cards)) then raise exception 'Sélection invalide : une à quatre cartes'; end if;
   if p<>'null'::jsonb then
     s:=arcane_server.step_v3(s,'accept');if s->>'winner' is not null then return s;end if;rk:=(s->>'rank')::int;
   end if;
   select coalesce(jsonb_agg(x), '[]'::jsonb) into hand from jsonb_array_elements(s->'hands'->actor) x where not (x::text::int=any(cards));
   s:=jsonb_set(s,array['hands',actor::text],hand);
   s:=jsonb_set(s,'{pile}',(s->'pile')||to_jsonb(cards));
   select coalesce(jsonb_agg(x),'[]'::jsonb) into waiting from generate_series(0,n-1) x where x<>actor and (s->'seals'->>x)::int>0;
   return jsonb_set(s,'{pending}',jsonb_build_object('actor',actor,'cards',to_jsonb(cards),'count',cardinality(cards),'rank',rk,'waiting',waiting,'move_id',jsonb_array_length(s->'history')+1));
 end if;
 if p='null'::jsonb or act not in ('pass','accuse','accept') then raise exception 'Réaction invalide'; end if;
 if act in ('pass','accuse') then
   if challenger is null or not (p->'waiting' @> jsonb_build_array(challenger)) then raise exception 'Annonce déjà résolue ou réaction indisponible'; end if;
   reactor:=challenger;
 end if;
 if act='pass' then
   select coalesce(jsonb_agg(x),'[]'::jsonb) into waiting from jsonb_array_elements(p->'waiting') x where x<>to_jsonb(reactor);
   return jsonb_set(s,'{pending,waiting}',waiting);
 end if;
 if act='accuse' then
   if (s->'seals'->>reactor)::int<1 then raise exception 'Aucun sceau disponible'; end if;
   acc:=reactor; liar:=exists(select 1 from jsonb_array_elements_text(p->'cards') c where c::int/4<>rk); loser:=case when liar then actor else acc end;
   if not liar then s:=jsonb_set(s,array['seals',acc::text],to_jsonb((s->'seals'->>acc)::int-1)); end if;
   amount:=jsonb_array_length(s->'pile');
   s:=jsonb_set(s,array['hands',loser::text],(s->'hands'->loser)||(s->'pile'));
   s:=s||jsonb_build_object('pile','[]'::jsonb,'uncontested',0);
 else
   s:=jsonb_set(s,'{uncontested}',to_jsonb((s->>'uncontested')::int+1));
 end if;
 h:=jsonb_build_object('actor',actor,'rank',rk,'accuser',acc,'lie',liar,'loser',loser,'amount',amount,'archived',archived,'count',(p->>'count')::int,'revealed',case when acc is not null then p->'cards' else null end,'auto',coalesce((p->>'auto')::boolean,false));
 s:=jsonb_set(s,'{history}',(s->'history')||jsonb_build_array(h));
 if jsonb_array_length(s->'hands'->actor)=0 then s:=jsonb_set(s,'{winner}',to_jsonb(actor));
 
 end if;
 return s||jsonb_build_object('turn',case when liar then acc else (actor+1)%n end,'rank',case when liar then rk else (rk+1)%8 end,'pending',null);
end $function$
;
CREATE OR REPLACE FUNCTION arcane_server.room_v3(p_action text, p_code text, p_bots integer, p_cards integer[], p_version integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid:=auth.uid(); username text; room arcane_server.rooms%rowtype; code_in text:=upper(trim(coalesce(p_code,'')));
 who int; humans int; n int; i int; s jsonb; ns jsonb; seats jsonb:='[]'; is_host boolean; changed boolean:=false; name text; pending jsonb; visible jsonb; previous_move text; previous_turn_key text; next_turn_key text; deadline timestamptz; active_actor int;
begin
 if uid is null then raise exception 'Connexion requise'; end if;
 select p.username into username from public.profiles p where p.id=uid;
 if username is null then raise exception 'Profil membre requis'; end if;
 if p_action='create' then
   if p_bots is null or p_bots not between 0 and 3 then raise exception 'Nombre de bots invalide'; end if;
   -- An unfinished lobby for this host is reused, preventing duplicate creation.
   perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
   select * into room from arcane_server.rooms r where r.host=uid and r.state is null and r.bots=p_bots and r.updated_at>now()-interval '5 seconds' order by r.updated_at desc limit 1 for update;
   if not found then
     loop code_in:=upper(substr(replace(gen_random_uuid()::text,'-',''),1,8));
       insert into arcane_server.rooms(code,host,members,bots) values(code_in,uid,jsonb_build_array(jsonb_build_object('id',uid,'name',username)),p_bots) on conflict do nothing returning * into room;
       exit when found;
     end loop;
   end if;
 else
   if code_in !~ '^[A-F0-9]{8}$' then raise exception 'Code invalide'; end if;
   select * into room from arcane_server.rooms r where r.code=code_in for update;
   if not found then raise exception 'Salon introuvable'; end if;
 end if;
 humans:=jsonb_array_length(room.members);
 select (ord-1)::int into who from jsonb_array_elements(room.members) with ordinality a(x,ord) where x->>'id'=uid::text;
 is_host:=room.host=uid;
 if p_action='join' and who is null then
   if room.state is not null or humans+room.bots>=4 then raise exception 'Salon complet ou partie déjà commencée'; end if;
   room.members:=room.members||jsonb_build_array(jsonb_build_object('id',uid,'name',username)); who:=humans; humans:=humans+1;changed:=true;
 end if;
 if who is null then raise exception 'Accès réservé aux participants'; end if;
 if p_action='leave' then
   if room.state is not null then return jsonb_build_object('left',true); end if;
   if is_host then delete from arcane_server.rooms r where r.code=room.code;
   else update arcane_server.rooms r set members=room.members-who,version=room.version+1,updated_at=now() where r.code=room.code; end if;
   return jsonb_build_object('left',true);
 end if;
 previous_move:=room.state->'pending'->>'move_id';
 if room.state is not null then
   previous_turn_key:=concat(room.state->>'turn',':',coalesce(previous_move,'-'),':',jsonb_array_length(room.state->'history'));
   deadline:=(room.state->>'turn_deadline')::timestamptz;
   active_actor:=case when room.state->'pending'='null'::jsonb then (room.state->>'turn')::int else ((room.state->>'turn')::int+1)%(room.state->>'n')::int end;
 end if;
 if p_action in ('configure','start') and p_version is distinct from room.version then raise exception 'État actualisé, réessayez'; end if;
 if p_action='configure' then
   if not is_host or room.state is not null or p_bots is null or p_bots not between 0 and 4-humans then raise exception 'Configuration impossible'; end if;
   room.bots:=p_bots;changed:=true;
 elsif p_action='start' then
   if not is_host or room.state is not null or humans+room.bots not between 2 and 4 then raise exception 'Table non disponible'; end if;
   room.state:=arcane_server.new_state(humans+room.bots); changed:=true;
 elsif p_action in ('play','pass','accuse','confirm') then
   s:=room.state;
   if s is null or s->>'winner' is not null then raise exception 'Partie inactive'; end if;
   if p_action='play' then
     if s->'pending'='null'::jsonb then
       if (s->>'turn')::int<>who or p_version is distinct from room.version then raise exception 'Ce n’est pas votre tour ou l’état a changé';end if;
     else
       if ((s->>'turn')::int+1)%(s->>'n')::int<>who or p_version is distinct from -((s->'pending'->>'move_id')::int) then raise exception 'Ce n’est pas votre tour ou l’annonce a changé';end if;
     end if;
   elsif p_action='confirm' then
     if s->'pending'='null'::jsonb or ((s->>'turn')::int+1)%(s->>'n')::int<>who or jsonb_array_length(s->'hands'->(s->>'turn')::int)<>0 or p_version is distinct from (s->'pending'->>'move_id')::int then raise exception 'Confirmation indisponible';end if;
   else
     if s->'pending'='null'::jsonb or not (s->'pending'->'waiting' @> jsonb_build_array(who)) or (s->'seals'->>who)::int<1 or p_version is distinct from (s->'pending'->>'move_id')::int then raise exception 'Réaction indisponible'; end if;
   end if;
   if p_action in ('play','confirm') and deadline is not null and clock_timestamp()>=deadline then
     room.state:=arcane_server.timeout_play_v3(s,humans);
   else
     room.state:=arcane_server.step_v3(s,case when p_action='confirm' then 'accept' else p_action end,p_cards,who);
   end if;
   changed:=true;
 elsif p_action='status' then
   if room.state is not null and room.state->>'winner' is null then
     if deadline is not null and clock_timestamp()>=deadline and active_actor<humans then
       ns:=arcane_server.timeout_play_v3(room.state,humans);
     elsif clock_timestamp()>=room.next_at then
       ns:=arcane_server.bot_step_v3(room.state,humans);
     else ns:=room.state; end if;
     if ns<>room.state then room.state:=ns;changed:=true;end if;
   end if;
 elsif p_action not in ('create','join') then raise exception 'Action inconnue';
 end if;
 if room.state is not null and room.state->>'winner' is null then
   next_turn_key:=concat(room.state->>'turn',':',coalesce(room.state->'pending'->>'move_id','-'),':',jsonb_array_length(room.state->'history'));
   if deadline is null or next_turn_key is distinct from previous_turn_key then
     room.state:=jsonb_set(room.state,'{turn_deadline}',to_jsonb(clock_timestamp()+interval '20 seconds'));
     changed:=true;
   end if;
 end if;
 if changed then
   room.version:=room.version+1; room.next_at:=case when room.state is not null and room.state->'pending'<>'null'::jsonb then clock_timestamp()+case when previous_move is distinct from room.state->'pending'->>'move_id' then interval '5 seconds' else interval '2 seconds' end else clock_timestamp()+interval '3 seconds' end; room.updated_at:=now();
   update arcane_server.rooms r set members=room.members,bots=room.bots,state=room.state,version=room.version,next_at=room.next_at,updated_at=room.updated_at where r.code=room.code;
 end if;
 s:=room.state; n:=humans+room.bots;
 for i in 0..n-1 loop
   name:=case when i<humans then room.members->i->>'name' else (array['L’Oracle','Le Renard','La Sibylle'])[i-humans+1] end;
   seats:=seats||jsonb_build_array(jsonb_build_object('name',name,'bot',i>=humans,'count',case when s is null then null else jsonb_array_length(s->'hands'->i) end,'seals',case when s is null then null else (s->'seals'->>i)::int end));
 end loop;
 if s is not null then
   pending:=s->'pending'; if pending<>'null'::jsonb then pending:=pending-'cards'-'deadline'; end if;
   visible:=jsonb_build_object('hand',s->'hands'->who,'turn',s->'turn','rank',s->'rank','pending',pending,'winner',s->'winner','history',s->'history','pile_count',jsonb_array_length(s->'pile'),'archive_count',jsonb_array_length(s->'archive'),'turn_deadline',s->'turn_deadline','server_now',to_jsonb(clock_timestamp()));
 end if;
 return jsonb_build_object('code',room.code,'host',is_host,'me',who,'human_count',humans,'bots',room.bots,'version',room.version,'seats',seats,'game',visible);
end $function$
;
