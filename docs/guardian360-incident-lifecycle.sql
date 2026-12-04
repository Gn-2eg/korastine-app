-- Guardian 360: durable, admin-only incident lifecycle for verified current-commit scans.
-- Does not change existing user, prediction, broadcast or fixture tables or privileges.
create table public.guardian_incidents (
 incident_id text primary key check(incident_id ~ '^KS-[A-Z]+-[0-9a-f]{12}$'),
 code text not null,
 severity text not null check(severity in ('info','warning','error','critical')),
 peak_severity text not null check(peak_severity in ('info','warning','error','critical')),
 status text not null check(status in ('open','resolved')),
 message text not null check(char_length(message)<=2000),
 first_seen_at timestamptz not null,
 last_seen_at timestamptz not null,
 opened_at timestamptz not null,
 resolved_at timestamptz,
 occurrences bigint not null check(occurrences>0),
 last_run_key text not null,
 check((status='open' and resolved_at is null) or (status='resolved' and resolved_at is not null))
);
create index guardian_incidents_status_idx on public.guardian_incidents(status,last_seen_at desc);
create table public.guardian_incident_events (
 run_key text not null,
 incident_id text not null references public.guardian_incidents(incident_id),
 event_type text not null check(event_type in ('opened','reopened','escalated','resolved')),
 severity text not null check(severity in ('info','warning','error','critical')),
 observed_at timestamptz not null,
 notify boolean not null,
 primary key(run_key,incident_id,event_type)
);
create index guardian_incident_events_observed_idx on public.guardian_incident_events(observed_at desc);
alter table public.guardian_incidents enable row level security;
alter table public.guardian_incident_events enable row level security;
revoke all on public.guardian_incidents,public.guardian_incident_events from public,anon,authenticated,service_role;
grant select on public.guardian_incidents,public.guardian_incident_events to authenticated,service_role;
create policy guardian_incidents_admin_read on public.guardian_incidents for select to authenticated using(
 (select auth.uid()) is not null and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
);
create policy guardian_incident_events_admin_read on public.guardian_incident_events for select to authenticated using(
 (select auth.uid()) is not null and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
);
create schema if not exists guardian_internal;
create table guardian_internal.scan_lifecycle_cursor(
 id boolean primary key default true check(id),
 last_generated_at timestamptz not null,
 last_run_key text not null
);
alter table guardian_internal.scan_lifecycle_cursor enable row level security;
revoke all on guardian_internal.scan_lifecycle_cursor from public,anon,authenticated,service_role;
create function guardian_internal.reconcile_scan_incidents() returns trigger
 language plpgsql security definer set search_path=pg_catalog as $$
declare
 item jsonb; old public.guardian_incidents%rowtype; closed public.guardian_incidents%rowtype;
 ident text; sev text; event_kind text; peak text; last_generated timestamptz;
 levels text[]:=array['info','warning','error','critical']; complete boolean:=false;
begin
 -- Legacy or historical reruns without source provenance never alter the incident lifecycle.
 if coalesce(new.report->>'sourceCommit','') !~ '^[a-f0-9]{40}$' then return new; end if;
 if jsonb_typeof(new.report->'findings') is distinct from 'array' then return new; end if;
 perform pg_advisory_xact_lock(360043);
 select last_generated_at into last_generated from guardian_internal.scan_lifecycle_cursor where id=true;
 if last_generated is not null and new.generated_at<=last_generated then return new; end if;
 -- No false resolutions when source coverage is incomplete or any audit has failed.
 complete := coalesce(new.report->'metrics'->>'calendarDays'='61'
   and new.report->'metrics'->>'independentSources'='39'
   and jsonb_typeof(new.report->'checks')='array',false);
 if complete then
  complete := (select count(distinct c->>'name') from jsonb_array_elements(new.report->'checks') c
     where c->>'name' in ('approved-logos','compact-parity','calendar-freshness','independent-fixture-audit')
       and c->>'ok'='true')=4
    and not exists(select 1 from jsonb_array_elements(new.report->'checks') c where c->>'ok' is distinct from 'true')
    and not exists(select 1 from jsonb_array_elements(new.report->'findings') f where split_part(f->>'id','-',2) in ('CHECK','AUDIT','COVERAGE','SOURCE'));
 end if;
 for item in select value from jsonb_array_elements(new.report->'findings') loop
  ident:=item->>'id'; sev:=item->>'severity'; event_kind:=null;
  if coalesce(ident,'') !~ '^KS-[A-Z]+-[0-9a-f]{12}$' or sev is null or not(sev=any(levels))
     or jsonb_typeof(item->'message') is distinct from 'string' or char_length(item->>'message')>2000 then
   raise exception 'Invalid incident payload';
  end if;
  select * into old from public.guardian_incidents where incident_id=ident;
  if not found then event_kind:='opened'; peak:=sev;
  elsif old.status='resolved' then event_kind:='reopened'; peak:=sev;
  else
   peak:=case when array_position(levels,sev)>array_position(levels,old.peak_severity) then sev else old.peak_severity end;
   if array_position(levels,sev)>array_position(levels,old.peak_severity) then event_kind:='escalated'; end if;
  end if;
  insert into public.guardian_incidents(incident_id,code,severity,peak_severity,status,message,first_seen_at,last_seen_at,opened_at,resolved_at,occurrences,last_run_key)
    values(ident,split_part(ident,'-',2),sev,peak,'open',item->>'message',new.generated_at,new.generated_at,new.generated_at,null,1,new.run_key)
    on conflict(incident_id) do update set severity=excluded.severity,peak_severity=excluded.peak_severity,status='open',
      message=excluded.message,last_seen_at=excluded.last_seen_at,opened_at=case when guardian_incidents.status='resolved' then excluded.opened_at else guardian_incidents.opened_at end,
      resolved_at=null,occurrences=guardian_incidents.occurrences+1,last_run_key=excluded.last_run_key;
  if event_kind is not null then
   insert into public.guardian_incident_events(run_key,incident_id,event_type,severity,observed_at,notify)
      values(new.run_key,ident,event_kind,sev,new.generated_at,sev<>'info') on conflict do nothing;
  end if;
 end loop;
 if complete then
  for closed in update public.guardian_incidents set status='resolved',resolved_at=new.generated_at,last_run_key=new.run_key
    where status='open' and last_seen_at<new.generated_at returning * loop
    insert into public.guardian_incident_events(run_key,incident_id,event_type,severity,observed_at,notify)
      values(new.run_key,closed.incident_id,'resolved',closed.severity,new.generated_at,false) on conflict do nothing;
  end loop;
 end if;
 insert into guardian_internal.scan_lifecycle_cursor(id,last_generated_at,last_run_key) values(true,new.generated_at,new.run_key)
  on conflict(id) do update set last_generated_at=excluded.last_generated_at,last_run_key=excluded.last_run_key;
 return new;
end $$;
revoke all on function guardian_internal.reconcile_scan_incidents() from public,anon,authenticated,service_role;
create trigger guardian_scan_incident_lifecycle after insert on public.guardian_scan_runs for each row execute function guardian_internal.reconcile_scan_incidents();
comment on table public.guardian_incidents is 'Admin-only current state of Guardian scan findings. Resolved means no longer observed in a completed scan scope, not proof of a repair outside that scope.';
comment on table public.guardian_incident_events is 'Deduplicated lifecycle transitions; notify marks a new in-console notification candidate, no external delivery.';
