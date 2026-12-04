\set ON_ERROR_STOP on
-- Run after isolated prediction engine QA.
alter table public.profiles add column display_name text not null default 'QA'; 
alter table public.profiles add column name_confirmed boolean not null default false;
update public.profiles set display_name='First',name_confirmed=true where id='00000000-0000-4000-8000-000000000001';
update public.profiles set display_name='Second',name_confirmed=true where id='00000000-0000-4000-8000-000000000002';
insert into public.profiles(id,xp,display_name,name_confirmed) values ('00000000-0000-4000-8000-000000000003',999,'Nonparticipant',true);
\i supabase/account-leaderboard.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ declare j jsonb:=public.korastine_account_leaderboard(); begin
 if (j->>'total')::int<>2 or j->'top'->0->>'name'<>'First' or (j->'me'->>'rank')::int<>2 or (j->'me'->>'xp')::int<>1 then raise exception 'rank incorrect';end if;
 if j::text like '%00000000-0000%' or j::text like '%Nonparticipant%' then raise exception 'privacy violation';end if;
 if (select count(*) from public.korastine_account_predictions)<>1 then raise exception 'RLS regression';end if;
end $$;
reset role;
update public.profiles set xp=3 where id='00000000-0000-4000-8000-000000000002';
set role authenticated;
do $$ declare j jsonb:=public.korastine_account_leaderboard();begin if (j->'me'->>'rank')::int<>1 then raise exception 'tie rank incorrect';end if;end $$;
reset role;
update public.profiles set name_confirmed=false where id='00000000-0000-4000-8000-000000000001';
set role authenticated;
do $$ declare j jsonb:=public.korastine_account_leaderboard();begin if (j->>'total')::int<>1 or j::text like '%First%' then raise exception 'unconfirmed name exposed';end if;end $$;
reset role;
set role anon;
do $$ begin begin perform public.korastine_account_leaderboard();raise exception 'anonymous access allowed';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'ACCOUNT_LEADERBOARD_PRIVACY_PASS';
