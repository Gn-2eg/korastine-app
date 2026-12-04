\set ON_ERROR_STOP on
create schema auth;
create role anon nologin;
create role authenticated nologin;
grant usage on schema public,auth to anon,authenticated;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create table public.profiles(id uuid primary key);
insert into public.profiles values ('00000000-0000-4000-8000-000000000001'),('00000000-0000-4000-8000-000000000002');
\i supabase/account-favorites.sql
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
insert into public.korastine_favorites(items) values ('[{"k":"a"}]');
do $$ begin if (select count(*) from public.korastine_favorites)<>1 then raise exception 'own row missing'; end if; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$ begin if (select count(*) from public.korastine_favorites)<>0 then raise exception 'foreign row visible'; end if; update public.korastine_favorites set items='[]'; if found then raise exception 'foreign row mutated'; end if; begin insert into public.korastine_favorites(user_id,items) values ('00000000-0000-4000-8000-000000000001','[]'); raise exception 'cross-owner insert allowed'; exception when insufficient_privilege then null; end; end $$;
insert into public.korastine_favorites(items) values ('[{"k":"b"}]');
update public.korastine_favorites set items='[]', revision=2 where revision=1;
do $$ begin if (select revision from public.korastine_favorites)<>2 then raise exception 'own update failed'; end if; end $$;
reset role;
set role anon;
do $$ begin begin perform * from public.korastine_favorites; raise exception 'anonymous read allowed'; exception when insufficient_privilege then null; end; end $$;
reset role;
do $$ begin if (select items from public.korastine_favorites where user_id='00000000-0000-4000-8000-000000000001')<>'[{"k":"a"}]'::jsonb then raise exception 'foreign account modified'; end if; end $$;
select 'ACCOUNT_FAVORITES_RLS_PASS';
