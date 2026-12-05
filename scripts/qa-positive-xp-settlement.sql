\set ON_ERROR_STOP on
create schema auth;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
grant usage on schema public,auth to anon,authenticated,service_role;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.profiles(id uuid primary key,xp integer not null default 0);
create table public.predictions(user_id uuid,points integer,settled boolean);
grant select on public.profiles to service_role;
grant select on public.predictions to service_role;
insert into public.profiles(id) values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
\i supabase/account-prediction-engine.sql
set role service_role;
select public.korastine_import_prediction_fixtures(jsonb_build_array(jsonb_build_object('fixture_key','international:eng.1:123','competition','eng.1','home_id','1','away_id','2','home_name','Home','away_name','Away','kickoff',now()+interval '2 hours','observed_at',now(),'status','upcoming')));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
select public.korastine_save_account_pick('international:eng.1:123','home',2,1);
select public.korastine_save_account_pick('international:eng.1:123','draw',1,1);
do $$ begin
 if (select count(*) from public.korastine_account_predictions)<>1 or (select outcome from public.korastine_account_predictions)<>'draw' then raise exception 'edit failed'; end if;
 begin perform public.korastine_save_account_pick('international:eng.1:123','away',2,1);raise exception 'bad score accepted';exception when raise_exception then if sqlerrm<>'INVALID_PICK' then raise; end if;end;
 begin update public.korastine_account_predictions set points=3;raise exception 'direct points update allowed';exception when insufficient_privilege then null;end;
 begin perform public.korastine_settle_account_picks();raise exception 'untrusted settlement';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin if (select count(*) from public.korastine_account_predictions)<>0 then raise exception 'foreign prediction exposed';end if;end $$;
select public.korastine_save_account_pick('international:eng.1:123','draw');
reset role;
-- Simulate kickoff passing in this isolated database only.
update public.korastine_prediction_fixtures set kickoff=now()-interval '2 hours',lock_at=now()-interval '2 hours',observed_at=now()-interval '20 minutes';
update public.korastine_account_predictions set created_at=now()-interval '3 hours',updated_at=now()-interval '3 hours';
set role authenticated;
do $$ begin begin perform public.korastine_save_account_pick('international:eng.1:123','home');raise exception 'late pick accepted';exception when raise_exception then if sqlerrm<>'FIXTURE_CLOSED_OR_STALE' then raise;end if;end;end $$;
reset role;
set role service_role;
select public.korastine_import_prediction_fixtures(jsonb_build_array(jsonb_build_object('fixture_key','international:eng.1:123','competition','eng.1','home_id','1','away_id','2','home_name','Home','away_name','Away','kickoff',(select kickoff from public.korastine_prediction_fixtures),'observed_at',now()-interval '10 minutes','status','final','home_goals',1,'away_goals',1)));
reset role;
do $$ begin if public.korastine_settle_account_picks()<>0 then raise exception 'single final observation settled';end if;end $$;
set role service_role;
select public.korastine_import_prediction_fixtures(jsonb_build_array(jsonb_build_object('fixture_key','international:eng.1:123','competition','eng.1','home_id','1','away_id','2','home_name','Home','away_name','Away','kickoff',(select kickoff from public.korastine_prediction_fixtures),'observed_at',now(),'status','final','home_goals',1,'away_goals',1)));
reset role;
do $$ begin
 if public.korastine_settle_account_picks()<>2 then raise exception 'settlement failed';end if;
 if public.korastine_settle_account_picks()<>0 then raise exception 'duplicate settlement';end if;
 if (select sum(xp) from public.profiles)<>4 then raise exception 'wrong points';end if;
 if (select xp from public.profiles where id='00000000-0000-4000-8000-000000000001')<>3 or (select xp from public.profiles where id='00000000-0000-4000-8000-000000000002')<>1 then raise exception 'wrong per-account XP';end if;
 if exists(select 1 from public.korastine_account_predictions where settled_at is null) then raise exception 'unsettled pick';end if;
 if has_table_privilege('service_role','public.profiles','UPDATE') then raise exception 'unexpected broad XP permission';end if;
 if (select sum(points) from public.korastine_account_predictions)<>4 then raise exception 'wrong settlement';end if;
end $$;
reset role;
set role anon;
do $$ begin begin perform * from public.korastine_account_predictions;raise exception 'anonymous read allowed';exception when insufficient_privilege then null;end;begin perform public.korastine_save_account_pick('international:eng.1:123','draw');raise exception 'anonymous write allowed';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'POSITIVE_XP_SETTLEMENT_PASS: exact=3, outcome=1, repeated=0; no production writes';
