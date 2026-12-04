-- Review only. Do not apply automatically.
begin;
create schema if not exists guardian_internal;
revoke all on schema guardian_internal from public, anon, authenticated;
create table if not exists guardian_internal.watchdog_state (
 id boolean primary key default true check (id),
 revision bigint not null default 0,
 state jsonb not null default '{}'::jsonb,
 updated_at timestamptz not null default now()
);
create table if not exists guardian_internal.watchdog_events (
 event_id text primary key,
 observed_at timestamptz not null,
 event jsonb not null
);
alter table guardian_internal.watchdog_state enable row level security;
alter table guardian_internal.watchdog_events enable row level security;
revoke all on all tables in schema guardian_internal from public, anon, authenticated;
-- No public API grants, no changes to existing tables.
commit;
