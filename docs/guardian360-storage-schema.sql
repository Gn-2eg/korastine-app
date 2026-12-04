-- Reference of the applied Guardian 360 scan-history schema, 2026-12-04.
-- Already applied on the Korastine database; do not reapply blindly.
create table public.guardian_scan_runs (
 run_key text primary key check (run_key ~ '^[a-z0-9_-]{1,40}:[0-9]{1,24}:[0-9]{1,6}$'),
 generated_at timestamptz not null,
 received_at timestamptz not null default now(),
 status text not null check (status in ('healthy','warning','degraded')),
 report jsonb not null check (jsonb_typeof(report)='object' and pg_column_size(report)<=262144 and report->>'version'='1' and report->>'status'=status)
);
create index guardian_scan_runs_generated_idx on public.guardian_scan_runs (generated_at desc);
alter table public.guardian_scan_runs enable row level security;
revoke all on public.guardian_scan_runs from public, anon, authenticated, service_role;
grant select on public.guardian_scan_runs to authenticated;
grant select, insert on public.guardian_scan_runs to service_role;
create policy guardian_admin_read on public.guardian_scan_runs for select to authenticated using (
 (select auth.uid()) is not null and exists (select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
);
