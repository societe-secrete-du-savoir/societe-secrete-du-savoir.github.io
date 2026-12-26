
create table cercle_leaderboards.monthly_podium (
 month date not null references cercle_leaderboards.monthly_champions(month) on delete restrict,
 place smallint not null check(place between 1 and 3),
 user_id uuid references public.profiles(id) on delete set null,
 username text not null,
 prestige bigint not null check(prestige>0),
 correct_answers bigint not null check(correct_answers>0),
 primary key(month,place), unique(month,user_id)
);
alter table cercle_leaderboards.monthly_podium enable row level security;
revoke all on cercle_leaderboards.monthly_podium from public,anon,authenticated;
alter table cercle_private.room_answers alter column prestige_month set default (date_trunc('month',(clock_timestamp() at time zone 'Europe/Paris')-interval '18 hours')::date);
CREATE OR REPLACE FUNCTION cercle_leaderboards.monthly_rows(p_month date)
 RETURNS TABLE(rank bigint, user_id uuid, username text, total_points bigint, correct_answers bigint)
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
with bounds as (
 select (p_month::timestamp + interval '18 hours') at time zone 'Europe/Paris' as from_at,
        (p_month::timestamp+interval '1 month 18 hours') at time zone 'Europe/Paris' as until_at
),
events as (
 select a.user_id,(a.points+a.streak_bonus)::bigint points,1::bigint correct
 from public.quiz_attempts a cross join bounds b
 where a.is_correct and a.answered_at>=b.from_at and a.answered_at<b.until_at
 union all
 select a.uid,((q.question->>'difficulty')::integer*100+a.streak_bonus)::bigint,1::bigint
 from cercle_private.room_answers a
 join cercle_private.room_questions q on q.room=a.room and q.pos=a.pos
 where a.score>0 and a.prestige_month=p_month
 union all
 select r.user_id,(d.difficulty*300)::bigint,1::bigint
 from cercle_private.riddle_progress r
 join cercle_private.riddle_drafts d on d.id=r.riddle_id cross join bounds b
 where r.solved_at>=b.from_at and r.solved_at<b.until_at
),
totals as (
 select p.id user_id,p.username,sum(e.points)::bigint total_points,sum(e.correct)::bigint correct_answers
 from events e join public.profiles p on p.id=e.user_id
 join auth.users u on u.id=p.id and not coalesce(u.is_anonymous,false)
 group by p.id,p.username
 having sum(e.points)>0
)
select row_number() over(order by t.total_points desc,t.correct_answers desc,t.username,t.user_id),t.user_id,t.username,t.total_points,t.correct_answers
from totals t order by t.total_points desc,t.correct_answers desc,t.username,t.user_id limit 100;
$function$;

CREATE OR REPLACE FUNCTION cercle_leaderboards.get_monthly_pantheon()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 m date := date_trunc('month', (now() at time zone 'Europe/Paris') - interval '18 hours')::date;
begin
 if auth.uid() is null or not exists(
   select 1 from public.profiles p join auth.users u on u.id=p.id
   where p.id=auth.uid() and not coalesce(u.is_anonymous,false)
 ) then raise exception 'Accès réservé aux membres' using errcode='42501'; end if;
 return jsonb_build_object(
   'month', m,
   'next_reset_at', (m::timestamp+interval '1 month 18 hours') at time zone 'Europe/Paris',
   'server_now', now(),
   'archives', (select coalesce(jsonb_agg(jsonb_build_object('month',c.month,'rows',(select coalesce(jsonb_agg(jsonb_build_object('rank',p.place,'user_id',p.user_id,'username',p.username,'total_points',p.prestige,'correct_answers',p.correct_answers) order by p.place),'[]'::jsonb) from cercle_leaderboards.monthly_podium p where p.month=c.month)) order by c.month desc),'[]'::jsonb) from cercle_leaderboards.monthly_champions c),
   'rows', (select coalesce(jsonb_agg(to_jsonb(r) order by r.rank),'[]'::jsonb) from cercle_leaderboards.monthly_rows(m) r)
 );
end;
$function$;

create or replace function cercle_leaderboards.get_monthly_champions()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.profiles p join auth.users u on u.id=p.id where p.id=auth.uid() and not coalesce(u.is_anonymous,false)) then raise exception 'Accès réservé aux membres' using errcode='42501';end if;
 return (select coalesce(jsonb_agg(to_jsonb(r) order by r.latest_month desc,r.username),'[]'::jsonb) from (
 select p.id user_id,p.username,max(c.month) latest_month,
  (array_agg(c.place order by c.month desc))[1] latest_rank,
  coalesce(array_agg(c.month order by c.month desc) filter(where c.place=1),'{}'::date[]) months,
  jsonb_agg(jsonb_build_object('month',c.month,'rank',c.place) order by c.month desc) awards,
  coalesce(o.champion_ornament,false) champion_ornament
 from cercle_leaderboards.monthly_podium c join public.profiles p on p.id=c.user_id
 join auth.users u on u.id=p.id and not coalesce(u.is_anonymous,false)
 left join cercle_leaderboards.champion_portrait_preferences o on o.user_id=p.id
 group by p.id,p.username,o.champion_ornament
 ) r);
end;$$;
create function cercle_leaderboards.finalize_monthly_at(p_now timestamptz)
returns integer language plpgsql set search_path='' as $$
declare m date; closed_count integer:=0; inserted integer; podium jsonb;
begin
 perform pg_advisory_xact_lock(491827561);
 if not exists(select 1 from generate_series(timestamp '2026-12-01',date_trunc('month',(p_now at time zone 'Europe/Paris')-interval '18 hours')-interval '1 month',interval '1 month') x where not exists(select 1 from cercle_leaderboards.monthly_champions c where c.month=x::date)) then return 0;end if;
 -- Wait for any scoring transaction that was in flight at the cutoff.
 lock table public.quiz_attempts,cercle_private.room_answers,cercle_private.riddle_progress in share mode;
 for m in select x::date from generate_series(timestamp '2026-12-01',date_trunc('month',(p_now at time zone 'Europe/Paris')-interval '18 hours')-interval '1 month',interval '1 month') x where not exists(select 1 from cercle_leaderboards.monthly_champions c where c.month=x::date) order by x loop
   select coalesce(jsonb_agg(to_jsonb(r) order by r.rank),'[]'::jsonb) into podium from (select * from cercle_leaderboards.monthly_rows(m) where rank<=3) r;
   insert into cercle_leaderboards.monthly_champions(month,winner_id,prestige) values(m,(podium->0->>'user_id')::uuid,(podium->0->>'total_points')::bigint) on conflict(month) do nothing;
   get diagnostics inserted=row_count;
   if inserted=1 then
     insert into cercle_leaderboards.monthly_podium(month,place,user_id,username,prestige,correct_answers)
       select m,(r->>'rank')::smallint,(r->>'user_id')::uuid,r->>'username',(r->>'total_points')::bigint,(r->>'correct_answers')::bigint from jsonb_array_elements(podium) r;
     insert into public.member_notifications(recipient,actor,kind,target)
       select user_id,user_id,'distinction:season_'||place||':'||m::text,md5('pantheon:'||m::text)::uuid from cercle_leaderboards.monthly_podium where month=m and user_id is not null on conflict do nothing;
     closed_count:=closed_count+1;
   end if;
 end loop;
 return closed_count;
end;$$;
revoke all on function cercle_leaderboards.finalize_monthly_at(timestamptz) from public,anon,authenticated;
create or replace function cercle_leaderboards.finalize_monthly_champions() returns integer language sql set search_path='' as $$select cercle_leaderboards.finalize_monthly_at(clock_timestamp())$$;
select cron.schedule('cercle-finalize-monthly-pantheon','* * * * *','select cercle_leaderboards.finalize_monthly_champions();');

CREATE OR REPLACE FUNCTION cercle_leaderboards.get_monthly_pantheon()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 m date := date_trunc('month', (now() at time zone 'Europe/Paris') - interval '18 hours')::date;
begin
 if auth.uid() is null or not exists(
   select 1 from public.profiles p join auth.users u on u.id=p.id
   where p.id=auth.uid() and not coalesce(u.is_anonymous,false)
 ) then raise exception 'Accès réservé aux membres' using errcode='42501'; end if;
 return jsonb_build_object(
   'month', m,
   'next_reset_at', (m::timestamp+interval '1 month 18 hours') at time zone 'Europe/Paris',
   'server_now', now(),
   'season_start_at', (m::timestamp+interval '18 hours') at time zone 'Europe/Paris',
   'archives', (select coalesce(jsonb_agg(jsonb_build_object('month',c.month,'rows',(select coalesce(jsonb_agg(jsonb_build_object('rank',p.place,'user_id',p.user_id,'username',p.username,'total_points',p.prestige,'correct_answers',p.correct_answers) order by p.place),'[]'::jsonb) from cercle_leaderboards.monthly_podium p where p.month=c.month)) order by c.month desc),'[]'::jsonb) from cercle_leaderboards.monthly_champions c),
   'rows', (select coalesce(jsonb_agg(to_jsonb(r) order by r.rank),'[]'::jsonb) from cercle_leaderboards.monthly_rows(m) r)
 );
end;
$function$;