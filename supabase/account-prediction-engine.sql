-- Isolated account prediction engine. Existing predictions and guest records are untouched.
begin;
create schema if not exists korastine_prediction_private;
revoke all on schema korastine_prediction_private from public,anon,authenticated;
grant usage on schema korastine_prediction_private to authenticated;
create table public.korastine_prediction_fixtures (
 fixture_key text primary key check(fixture_key ~ '^(international|regional):[a-z0-9._-]{1,40}:[0-9]{1,20}$'),
 competition text not null check(competition ~ '^[a-z0-9._-]{1,40}$'),
 home_id text not null check(home_id ~ '^[0-9]{1,20}$'),
 away_id text not null check(away_id ~ '^[0-9]{1,20}$' and away_id<>home_id),
 home_name text not null check(length(home_name) between 1 and 150),
 away_name text not null check(length(away_name) between 1 and 150),
 kickoff timestamptz not null,
 lock_at timestamptz not null check(lock_at<=kickoff),
 observed_at timestamptz not null,
 status text not null check(status in ('upcoming','live','final','closed')),
 home_goals integer, away_goals integer,
 first_final_at timestamptz,
 confirmed_final boolean not null default false,
 constraint fixture_score_valid check(
  (status='final' and home_goals is not null and away_goals is not null and home_goals between 0 and 30 and away_goals between 0 and 30 and observed_at>=kickoff and first_final_at is not null)
  or (status<>'final' and home_goals is null and away_goals is null and first_final_at is null and not confirmed_final)
 )
);
create table public.korastine_account_predictions (
 user_id uuid not null references public.profiles(id) on delete cascade,
 fixture_key text not null references public.korastine_prediction_fixtures(fixture_key),
 outcome text not null check(outcome in ('home','draw','away')),
 home_score integer, away_score integer,
 created_at timestamptz not null default clock_timestamp(),
 updated_at timestamptz not null default clock_timestamp(),
 points integer not null default 0 check(points in (0,1,3)),
 settled_at timestamptz,
 primary key(user_id,fixture_key),
 check((home_score is null and away_score is null) or (home_score is not null and away_score is not null and home_score between 0 and 20 and away_score between 0 and 20 and outcome=case when home_score>away_score then 'home' when home_score<away_score then 'away' else 'draw' end))
);
create index korastine_prediction_pending on public.korastine_account_predictions(fixture_key) where settled_at is null;
alter table public.korastine_prediction_fixtures enable row level security;
alter table public.korastine_account_predictions enable row level security;
revoke all on public.korastine_prediction_fixtures,public.korastine_account_predictions from public,anon,authenticated;
grant select on public.korastine_prediction_fixtures,public.korastine_account_predictions to authenticated;
grant select,insert,update on public.korastine_prediction_fixtures,public.korastine_account_predictions to service_role;
create policy prediction_fixture_read on public.korastine_prediction_fixtures for select to authenticated using (true);
create policy prediction_own_read on public.korastine_account_predictions for select to authenticated using(user_id=(select auth.uid()));
create function korastine_prediction_private.save_pick(p_key text,p_outcome text,p_home integer,p_away integer)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); f public.korastine_prediction_fixtures%rowtype; t timestamptz;
begin
 if u is null then raise exception 'AUTH_REQUIRED'; end if;
 if p_outcome is null or p_outcome not in ('home','draw','away') or (p_home is null)<>(p_away is null) or (p_home is not null and (p_home not between 0 and 20 or p_away not between 0 and 20 or p_outcome<>case when p_home>p_away then 'home' when p_home<p_away then 'away' else 'draw' end)) then raise exception 'INVALID_PICK'; end if;
 -- Serialize writes per account before checking the authoritative clock.
 perform 1 from public.profiles where id=u for update;
 if not found then raise exception 'PROFILE_REQUIRED'; end if;
 select * into f from public.korastine_prediction_fixtures where fixture_key=p_key for share;
 t:=clock_timestamp();
 if not found or f.status<>'upcoming' or f.lock_at<=t or f.observed_at<t-interval '45 minutes' or f.observed_at>t+interval '2 minutes' then raise exception 'FIXTURE_CLOSED_OR_STALE'; end if;
 insert into public.korastine_account_predictions(user_id,fixture_key,outcome,home_score,away_score,created_at,updated_at)
 values(u,p_key,p_outcome,p_home,p_away,t,t)
 on conflict(user_id,fixture_key) do update set outcome=excluded.outcome,home_score=excluded.home_score,away_score=excluded.away_score,updated_at=excluded.updated_at
 where public.korastine_account_predictions.settled_at is null;
 if not found then raise exception 'PICK_LOCKED'; end if;
end $$;
revoke all on function korastine_prediction_private.save_pick(text,text,integer,integer) from public,anon,authenticated;
grant execute on function korastine_prediction_private.save_pick(text,text,integer,integer) to authenticated;
create function public.korastine_save_account_pick(p_key text,p_outcome text,p_home integer default null,p_away integer default null)
returns void language sql security invoker set search_path='' as $$ select korastine_prediction_private.save_pick(p_key,p_outcome,p_home,p_away) $$;
revoke all on function public.korastine_save_account_pick(text,text,integer,integer) from public,anon,authenticated;
grant execute on function public.korastine_save_account_pick(text,text,integer,integer) to authenticated;
-- Only the trusted server role can import observations. Do not trust client fixture metadata.
create function public.korastine_import_prediction_fixtures(p_rows jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare r record; f public.korastine_prediction_fixtures%rowtype; t timestamptz:=clock_timestamp(); imported integer:=0; ignored integer:=0;
begin
 if jsonb_typeof(p_rows)<>'array' or jsonb_array_length(p_rows)>1000 then raise exception 'INVALID_BATCH'; end if;
 for r in select * from jsonb_to_recordset(p_rows) as x(fixture_key text,competition text,home_id text,away_id text,home_name text,away_name text,kickoff timestamptz,observed_at timestamptz,status text,home_goals integer,away_goals integer) order by fixture_key loop
  if r.observed_at is null or r.observed_at>t+interval '2 minutes' or r.observed_at<t-interval '6 hours' or r.kickoff is null or r.kickoff<t-interval '35 days' or r.kickoff>t+interval '35 days' or r.fixture_key is null or split_part(r.fixture_key,':',2)<>r.competition then raise exception 'INVALID_OBSERVATION'; end if;
  select * into f from public.korastine_prediction_fixtures where fixture_key=r.fixture_key for update;
  if not found then
   insert into public.korastine_prediction_fixtures(fixture_key,competition,home_id,away_id,home_name,away_name,kickoff,lock_at,observed_at,status,home_goals,away_goals,first_final_at)
   values(r.fixture_key,r.competition,r.home_id,r.away_id,r.home_name,r.away_name,r.kickoff,r.kickoff,r.observed_at,r.status,r.home_goals,r.away_goals,case when r.status='final' then r.observed_at end) on conflict do nothing;
   if found then imported:=imported+1; else ignored:=ignored+1; end if;
  elsif f.competition<>r.competition or f.home_id<>r.home_id or f.away_id<>r.away_id or f.confirmed_final or r.observed_at<=f.observed_at or (f.status in ('live','final','closed') and r.status='upcoming') then
   ignored:=ignored+1;
  else
   update public.korastine_prediction_fixtures set
    home_name=r.home_name,away_name=r.away_name,kickoff=r.kickoff,lock_at=least(f.lock_at,r.kickoff),observed_at=r.observed_at,status=r.status,home_goals=r.home_goals,away_goals=r.away_goals,
    first_final_at=case when r.status='final' then case when f.status='final' and f.home_goals=r.home_goals and f.away_goals=r.away_goals and f.kickoff=r.kickoff then f.first_final_at else r.observed_at end end,
    confirmed_final=(r.status='final' and f.status='final' and f.home_goals=r.home_goals and f.away_goals=r.away_goals and f.kickoff=r.kickoff and r.observed_at>=f.first_final_at+interval '5 minutes')
   where fixture_key=r.fixture_key;
   imported:=imported+1;
  end if;
 end loop;
 return jsonb_build_object('imported',imported,'ignored',ignored);
end $$;
revoke all on function public.korastine_import_prediction_fixtures(jsonb) from public,anon,authenticated;
grant execute on function public.korastine_import_prediction_fixtures(jsonb) to service_role;
create function public.korastine_settle_account_picks()
returns integer language plpgsql security invoker set search_path='' as $$
declare u uuid; affected integer:=0; n integer;
begin
 -- Lock profile rows in a deterministic order. Recompute totals, never increment.
 for u in select distinct p.user_id from public.korastine_account_predictions p join public.korastine_prediction_fixtures f using(fixture_key) where p.settled_at is null and f.confirmed_final order by p.user_id loop
  perform 1 from public.profiles where id=u for update;
  update public.korastine_account_predictions p set
   points=case when p.home_score=f.home_goals and p.away_score=f.away_goals then 3 when p.outcome=case when f.home_goals>f.away_goals then 'home' when f.home_goals<f.away_goals then 'away' else 'draw' end then 1 else 0 end,
   settled_at=clock_timestamp()
  from public.korastine_prediction_fixtures f
  where p.user_id=u and p.fixture_key=f.fixture_key and p.settled_at is null and f.confirmed_final and p.updated_at<f.lock_at;
  get diagnostics n=row_count;
  affected:=affected+n;
  if n>0 then
   update public.profiles set xp=(coalesce((select sum(points) from public.korastine_account_predictions where user_id=u and settled_at is not null),0)+coalesce((select sum(points) from public.predictions where user_id=u and settled),0))::integer where id=u;
  end if;
 end loop;
 return affected;
end $$;
revoke all on function public.korastine_settle_account_picks() from public,anon,authenticated;
grant execute on function public.korastine_settle_account_picks() to service_role;
commit;
