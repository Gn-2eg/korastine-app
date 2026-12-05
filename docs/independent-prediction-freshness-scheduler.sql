-- Independent scheduler for the EXISTING trusted data refresh, not a new importer.
-- Apply only after review and a repository-scoped Actions:write credential has
-- been saved in Vault as korastine_github_dispatch_token. Never store a token here.
-- No prediction records, permissions, scores, or observed_at are changed.
begin;
create extension if not exists pg_net;
create schema if not exists korastine_scheduler;
revoke all on schema korastine_scheduler from public, anon, authenticated;
create table if not exists korastine_scheduler.refresh_state (
  singleton boolean primary key default true check (singleton),
  last_attempt timestamptz,
  request_id bigint,
  last_http_status integer,
  last_outcome text not null default 'not_started'
);
revoke all on table korastine_scheduler.refresh_state from public, anon, authenticated;
insert into korastine_scheduler.refresh_state(singleton) values(true) on conflict do nothing;
create or replace function korastine_scheduler.check_refresh()
returns text language plpgsql security invoker set search_path='' as $$
declare
  s korastine_scheduler.refresh_state%rowtype;
  token text;
  rid bigint;
  code integer;
  timedout boolean;
  due boolean;
  now_at timestamptz := clock_timestamp();
begin
  if not pg_try_advisory_xact_lock(734193,1) then return 'busy'; end if;
  select * into strict s from korastine_scheduler.refresh_state where singleton for update;
  if s.request_id is not null then
    select r.status_code,r.timed_out into code,timedout from net._http_response r where r.id=s.request_id order by r.created desc limit 1;
    if found then
      update korastine_scheduler.refresh_state set last_http_status=code,
        last_outcome=case when code between 200 and 299 then 'dispatch_accepted_not_verified' else 'dispatch_failed' end,
        request_id=null where singleton;
    elsif s.last_attempt>now_at-interval '5 minutes' then return 'request_pending';
    else
      update korastine_scheduler.refresh_state set last_outcome='dispatch_response_missing',request_id=null where singleton;
    end if;
  end if;
  select coalesce(max(observed_at)<now_at-interval '20 minutes',true)
    or coalesce(bool_or(status='upcoming' and kickoff>now_at and kickoff<=now_at+interval '2 days'
       and observed_at<=now_at-interval '20 minutes'),false)
    or coalesce(bool_or(status='live' and kickoff>=now_at-interval '8 hours'
       and observed_at<=now_at-interval '20 minutes'),false)
    into due from public.korastine_prediction_fixtures;
  if not due then return 'observations_current'; end if;
  -- A successful HTTP dispatch is not proof of a completed import. Recheck
  -- actual observation timestamps on every invocation.
  if s.last_attempt>now_at-interval '15 minutes' then return 'cooldown'; end if;
  select decrypted_secret into token from vault.decrypted_secrets
    where name='korastine_github_dispatch_token' limit 1;
  if token is null or length(token)<20 then
    update korastine_scheduler.refresh_state set last_outcome='credential_missing' where singleton;
    return 'credential_missing';
  end if;
  rid:=net.http_post(
    url:='https://api.github.com/repos/Gn-2eg/korastine-app/actions/workflows/freshness-fallback.yml/dispatches',
    body:='{"ref":"main"}'::jsonb,
    headers:=jsonb_build_object('Authorization','Bearer '||token,'Accept','application/vnd.github+json','Content-Type','application/json','X-GitHub-Api-Version','2022-11-28','User-Agent','KORASTINE-Scheduler'),
    timeout_milliseconds:=10000);
  update korastine_scheduler.refresh_state set last_attempt=now_at, request_id=rid,last_http_status=null,last_outcome='dispatch_queued' where singleton;
  return 'dispatch_queued';
end $$;
revoke all on function korastine_scheduler.check_refresh() from public, anon, authenticated;
-- Only install the recurring job if a credential exists. Never expose the token.
do $$
begin
  if not exists(select 1 from vault.secrets where name='korastine_github_dispatch_token') then
    raise exception 'Add repository-scoped dispatch credential in Vault first';
  end if;
end $$;
select cron.schedule('korastine-independent-freshness','*/5 * * * *',
  'select korastine_scheduler.check_refresh()');
commit;
-- Verify after deployment: select last_attempt,last_http_status,last_outcome from korastine_scheduler.refresh_state;
-- Verify actual freshness separately; HTTP acceptance is not a completed import.
-- Rollback schedule only: select cron.unschedule('korastine-independent-freshness');
