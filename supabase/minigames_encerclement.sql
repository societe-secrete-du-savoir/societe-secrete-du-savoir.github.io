
create schema cercle_minigames;
revoke all on schema cercle_minigames from public,anon,authenticated;
grant usage on schema cercle_minigames to authenticated;
create table cercle_minigames.encerclement (
 id uuid primary key default gen_random_uuid(),
 player_a uuid not null references public.profiles(id),
 player_b uuid not null references public.profiles(id),
 status text not null default 'pending' check(status in ('pending','active','completed','declined','cancelled','expired')),
 board smallint[] not null default array_fill(0::smallint,array[25]) check(cardinality(board)=25),
 turn_side smallint not null default 1 check(turn_side in (1,2)),
 move_no integer not null default 0 check(move_no>=0),
 captures_a integer not null default 0 check(captures_a>=0),
 captures_b integer not null default 0 check(captures_b>=0),
 created_at timestamptz not null default clock_timestamp(),
 expires_at timestamptz not null default clock_timestamp()+interval '24 hours',
 turn_deadline timestamptz,
 winner_id uuid,
 finish_reason text,
 rating_a_before integer,rating_a_after integer,rating_b_before integer,rating_b_after integer,
 check(player_a<>player_b),check(winner_id is null or winner_id in(player_a,player_b))
);
alter table cercle_minigames.encerclement enable row level security;
revoke all on cercle_minigames.encerclement from public,anon,authenticated;
create unique index encerclement_open_pair on cercle_minigames.encerclement(least(player_a,player_b),greatest(player_a,player_b)) where status in('pending','active');
create index encerclement_pa on cercle_minigames.encerclement(player_a,created_at desc);
create index encerclement_pb on cercle_minigames.encerclement(player_b,created_at desc);
create index encerclement_timeout on cercle_minigames.encerclement(turn_deadline) where status='active';

create function cercle_minigames.surrounded(b smallint[], pos integer, enemy integer)
returns boolean language sql immutable set search_path='' as $$
 select (pos<=5 or b[pos-5]=enemy)
 and (pos>20 or b[pos+5]=enemy)
 and ((pos-1)%5=0 or b[pos-1]=enemy)
 and (pos%5=0 or b[pos+1]=enemy);
$$;
-- Pure board engine. Edges count as walls; only orthogonal neighbours count.
create function cercle_minigames.place(b smallint[], pos integer, side integer)
returns jsonb language plpgsql immutable set search_path='' as $$
declare enemy int:=3-side; i int; captured int[]:='{}'; ca int:=0; cb int:=0;
begin
 if pos is null or pos not between 1 and 25 or side not in(1,2) or b[pos]<>0 then raise exception 'Case indisponible'; end if;
 b[pos]:=side;
 for i in 1..25 loop
  if b[i]=enemy and cercle_minigames.surrounded(b,i,side) then captured:=array_append(captured,i); end if;
 end loop;
 foreach i in array captured loop b[i]:=0;end loop;
 if side=1 then ca:=cardinality(captured);else cb:=cardinality(captured);end if;
 if cercle_minigames.surrounded(b,pos,enemy) then b[pos]:=0;if side=1 then cb:=cb+1;else ca:=ca+1;end if;end if;
 return jsonb_build_object('board',b,'a',ca,'b',cb);
end;$$;

-- Exactly the existing arena Elo formula; use the same locked rating rows.
create function cercle_minigames.finish(p_id uuid,p_winner uuid,p_reason text)
returns void language plpgsql set search_path='' as $$
declare g cercle_minigames.encerclement%rowtype; r1 int;r2 int;delta int;actual numeric;
begin
 select * into g from cercle_minigames.encerclement where id=p_id for update;
 if not found or g.status<>'active' then return;end if;
 if p_winner is not null and p_winner not in(g.player_a,g.player_b) then raise exception 'Vainqueur invalide';end if;
 insert into public.duel_ratings(player_id) select x from unnest(array[g.player_a,g.player_b]) x order by x on conflict do nothing;
 perform player_id from public.duel_ratings where player_id in(g.player_a,g.player_b) order by player_id for update;
 select rating into r1 from public.duel_ratings where player_id=g.player_a;
 select rating into r2 from public.duel_ratings where player_id=g.player_b;
 actual:=case when p_winner is null then 0.5 when p_winner=g.player_a then 1 else 0 end;
 delta:=round(32*(actual-1/(1+power(10::numeric,(r2-r1)/400.0))));
 update public.duel_ratings set rating=rating+case when player_id=g.player_a then delta else -delta end,
 wins=wins+case when player_id=p_winner then 1 else 0 end,
 losses=losses+case when p_winner is not null and player_id<>p_winner then 1 else 0 end,
 draws=draws+case when p_winner is null then 1 else 0 end where player_id in(g.player_a,g.player_b);
 update cercle_minigames.encerclement set status='completed',winner_id=p_winner,finish_reason=p_reason,
 rating_a_before=r1,rating_a_after=r1+delta,rating_b_before=r2,rating_b_after=r2-delta where id=p_id;
end;$$;
create function cercle_minigames.expire_game(p_id uuid)
returns void language plpgsql set search_path='' as $$
declare g cercle_minigames.encerclement%rowtype; t timestamptz:=clock_timestamp();
begin
 select * into g from cercle_minigames.encerclement where id=p_id for update;
 if not found then return;end if;
 if g.status='pending' and t>=g.expires_at then update cercle_minigames.encerclement set status='expired' where id=p_id;
 elsif g.status='active' and (t>=g.expires_at or t>=g.turn_deadline) then
  if g.move_no=0 then update cercle_minigames.encerclement set status='cancelled',finish_reason='no_move' where id=p_id;
  elsif g.turn_deadline<g.expires_at and t>=g.turn_deadline then
   perform cercle_minigames.finish(g.id,case when g.turn_side=1 then g.player_b else g.player_a end,'timeout');
  else perform cercle_minigames.finish(g.id,case when g.captures_a>g.captures_b then g.player_a when g.captures_b>g.captures_a then g.player_b else null end,'time');end if;
 end if;
end;$$;
create function cercle_minigames.expire_all()
returns void language plpgsql set search_path='' as $$
declare g record;
begin
 for g in select id from cercle_minigames.encerclement where (status='pending' and expires_at<=clock_timestamp()) or (status='active' and least(expires_at,turn_deadline)<=clock_timestamp()) order by id for update skip locked loop
  perform cercle_minigames.expire_game(g.id);
 end loop;
end;$$;
create function cercle_minigames.rpc_action(p_action text,p_id uuid,p_opponent uuid,p_pos integer,p_move integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();g cercle_minigames.encerclement%rowtype; x record; t timestamptz; z jsonb; b smallint[];ca int;cb int; winner uuid;
begin
 if u is null or not exists(select 1 from public.profiles p join auth.users a on a.id=p.id where p.id=u and not coalesce(a.is_anonymous,false)) then raise exception 'Membre requis' using errcode='42501';end if;
 if p_action='list' then
  for x in select id from cercle_minigames.encerclement where u in(player_a,player_b) and ((status='pending' and expires_at<=clock_timestamp()) or (status='active' and least(expires_at,turn_deadline)<=clock_timestamp())) order by id loop perform cercle_minigames.expire_game(x.id);end loop;
  return coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc) from (select d.*,a.username name_a,bp.username name_b from (select * from cercle_minigames.encerclement where u in(player_a,player_b) order by created_at desc limit 60) d join public.profiles a on a.id=d.player_a join public.profiles bp on bp.id=d.player_b) r),'[]'::jsonb);
 elsif p_action='invite' then
  if p_opponent is null or p_opponent=u or not exists(select 1 from public.profiles p join auth.users a on a.id=p.id where p.id=p_opponent and not coalesce(a.is_anonymous,false)) then raise exception 'Membre introuvable';end if;
  perform pg_advisory_xact_lock(hashtextextended('minigame:'||least(u,p_opponent)::text||greatest(u,p_opponent)::text,0));
  for x in select id from cercle_minigames.encerclement where player_a in(u,p_opponent) and player_b in(u,p_opponent) and status in('pending','active') loop perform cercle_minigames.expire_game(x.id);end loop;
  if exists(select 1 from cercle_minigames.encerclement where player_a in(u,p_opponent) and player_b in(u,p_opponent) and status in('pending','active')) then raise exception 'Un défi est déjà en cours';end if;
  insert into cercle_minigames.encerclement(player_a,player_b) values(u,p_opponent) returning * into g;
  insert into public.member_notifications(recipient,actor,kind,target) values(p_opponent,u,'mini_invite',g.id) on conflict do nothing;
 else
  select * into g from cercle_minigames.encerclement where id=p_id and u in(player_a,player_b) for update;
  if not found then raise exception 'Partie inaccessible' using errcode='42501';end if;
  perform cercle_minigames.expire_game(g.id);
  select * into g from cercle_minigames.encerclement where id=g.id;
  t:=clock_timestamp();
  if p_action='get' then null;
  elsif p_action='accept' or p_action='decline' then
   if g.status<>'pending' or u<>g.player_b then raise exception 'Invitation indisponible';end if;
   if p_action='decline' then update cercle_minigames.encerclement set status='declined' where id=g.id returning * into g;
   else update cercle_minigames.encerclement set status='active',turn_side=case when random()<0.5 then 1 else 2 end,expires_at=t+interval '5 minutes',turn_deadline=t+interval '45 seconds' where id=g.id returning * into g;end if;
  elsif p_action='cancel' then
   if g.status<>'pending' or u<>g.player_a then raise exception 'Invitation indisponible';end if;
   update cercle_minigames.encerclement set status='cancelled' where id=g.id returning * into g;
  elsif p_action='resign' then
   if g.status='active' then perform cercle_minigames.finish(g.id,case when u=g.player_a then g.player_b else g.player_a end,'resign');end if;
  elsif p_action='move' then
   if g.status='active' then
    if u<>(case when g.turn_side=1 then g.player_a else g.player_b end) or p_move is distinct from g.move_no then raise exception 'Ce n’est pas votre tour ou le plateau a changé';end if;
    z:=cercle_minigames.place(g.board,p_pos,g.turn_side);
    select array_agg(value::smallint order by ord) into b from jsonb_array_elements_text(z->'board') with ordinality as j(value,ord);
    ca:=g.captures_a+(z->>'a')::int; cb:=g.captures_b+(z->>'b')::int;
    update cercle_minigames.encerclement set board=b,captures_a=ca,captures_b=cb,move_no=move_no+1,turn_side=3-turn_side,turn_deadline=t+interval '45 seconds' where id=g.id returning * into g;
    if ca>=3 or cb>=3 or not (0=any(b)) or g.move_no>=50 then
     winner:=case when ca>cb then g.player_a when cb>ca then g.player_b else null end;
     perform cercle_minigames.finish(g.id,winner,case when ca>=3 or cb>=3 then 'captures' else 'board' end);
    end if;
   end if;
  else raise exception 'Action invalide';end if;
 end if;
 return (select to_jsonb(d)||jsonb_build_object('name_a',a.username,'name_b',bp.username,'server_now',clock_timestamp()) from cercle_minigames.encerclement d join public.profiles a on a.id=d.player_a join public.profiles bp on bp.id=d.player_b where d.id=g.id);
end;$$;
revoke all on all functions in schema cercle_minigames from public,anon,authenticated;
grant execute on function cercle_minigames.rpc_action(text,uuid,uuid,integer,integer) to authenticated;
create function public.mini_game(p_action text,p_id uuid default null,p_opponent uuid default null,p_pos integer default null,p_move integer default null)
returns jsonb language sql set search_path='' as $$select cercle_minigames.rpc_action(p_action,p_id,p_opponent,p_pos,p_move)$$;
revoke all on function public.mini_game(text,uuid,uuid,integer,integer) from public,anon;
grant execute on function public.mini_game(text,uuid,uuid,integer,integer) to authenticated;
select cron.schedule('cercle-mini-games-expire','* * * * *','select cercle_minigames.expire_all();');
