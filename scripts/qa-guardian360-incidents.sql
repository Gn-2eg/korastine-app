\set ON_ERROR_STOP on
create role anon;
create role authenticated;
create role service_role;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth to authenticated;
grant execute on function auth.uid() to authenticated;
create table public.profiles(id uuid primary key,role text);
alter table public.profiles enable row level security;
grant select on public.profiles to authenticated;
create policy own_profile on public.profiles for select to authenticated using(id=auth.uid());
insert into public.profiles values('11111111-1111-4111-8111-111111111111','admin'),('22222222-2222-4222-8222-222222222222','fan');
create table public.guardian_scan_runs(run_key text primary key,generated_at timestamptz not null,status text not null,report jsonb not null);
grant insert on public.guardian_scan_runs to service_role;
\i docs/guardian360-incident-lifecycle.sql
create function public.test_scan(k text,t timestamptz,sev text,complete boolean,provenance boolean default true) returns void language plpgsql as $$
declare findings jsonb:='[]';checks jsonb;
begin
 if sev is not null then findings:=jsonb_build_array(jsonb_build_object('id','KS-FRESHNESS-123456789abc','severity',sev,'message','QA finding')); end if;
 select jsonb_agg(jsonb_build_object('name',n,'ok',true)) into checks from unnest(array['approved-logos','compact-parity','calendar-freshness','independent-fixture-audit']) n;
 insert into public.guardian_scan_runs values(k,t,'warning',jsonb_build_object('version',1,'sourceCommit',case when provenance then repeat('a',40) else null end,'findings',findings,'checks',checks,'metrics',jsonb_build_object('calendarDays',61,'independentSources',case when complete then 39 else 38 end)));
end $$;
grant execute on function public.test_scan(text,timestamptz,text,boolean,boolean) to service_role;
set role service_role;
select public.test_scan('github:1:1','2026-12-04T20:00Z','warning',true,false);
reset role;
do $$begin if exists(select 1 from public.guardian_incidents) then raise exception 'legacy affected lifecycle';end if;end$$;
set role service_role;
select public.test_scan('github:2:1','2026-12-04T20:01Z','warning',true);
select public.test_scan('github:3:1','2026-12-04T20:02Z','warning',true);
select public.test_scan('github:4:1','2026-12-04T20:03Z',null,false);
reset role;
do $$begin if (select count(*) from public.guardian_incident_events)<>1 or (select status from public.guardian_incidents)<>'open' or (select occurrences from public.guardian_incidents)<>2 then raise exception 'dedupe or incomplete resolution';end if;end$$;
set role service_role;
select public.test_scan('github:5:1','2026-12-04T20:04Z','critical',true);
select public.test_scan('github:6:1','2026-12-04T20:05Z','warning',true);
select public.test_scan('github:7:1','2026-12-04T20:06Z','critical',true);
select public.test_scan('github:8:1','2026-12-04T20:05Z',null,true);
reset role;
do $$begin if (select count(*) from public.guardian_incident_events)<>2 or (select occurrences from public.guardian_incidents)<>5 or (select status from public.guardian_incidents)<>'open' then raise exception 'oscillation, escalation or out-of-order failed';end if;end$$;
set role service_role;
select public.test_scan('github:9:1','2026-12-04T20:07Z',null,true);
select public.test_scan('github:10:1','2026-12-04T20:08Z','info',true);
reset role;
do $$begin
 if (select count(*) from public.guardian_incident_events)<>4 or (select count(*) from public.guardian_incident_events where notify)<>2 or (select status from public.guardian_incidents)<>'open' or (select peak_severity from public.guardian_incidents)<>'info' then raise exception 'resolve/reopen lifecycle failed';end if;
 if has_table_privilege('anon','public.guardian_incidents','SELECT') or has_table_privilege('authenticated','public.guardian_incidents','INSERT') or has_table_privilege('service_role','public.guardian_incidents','UPDATE') then raise exception 'unsafe grant';end if;
end$$;
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$begin if exists(select 1 from public.guardian_incidents) or exists(select 1 from public.guardian_incident_events) then raise exception 'fan sees reports';end if;end$$;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
do $$begin if (select count(*) from public.guardian_incidents)<>1 or (select count(*) from public.guardian_incident_events)<>4 then raise exception 'admin cannot read';end if;end$$;
reset role;
select 'GUARDIAN_INCIDENT_LIFECYCLE_SQL_PASS' as result;
