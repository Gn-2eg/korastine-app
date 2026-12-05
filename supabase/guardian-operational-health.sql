-- Admin-only operational facts; never expose cron commands, account IDs or report contents.
begin;
create schema if not exists korastine_ops_private;
revoke all on schema korastine_ops_private from public,anon,authenticated;
grant usage on schema korastine_ops_private to authenticated;
create function korastine_ops_private.health()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); t timestamptz:=now(); j bigint; enabled boolean; last_start timestamptz; last_end timestamptz; last_state text; last_ok timestamptz; last_scan timestamptz; last_observed timestamptz; open_fresh bigint; open_stale bigint;
begin
 if u is null or not exists(select 1 from public.profiles where id=u and role='admin') then raise exception 'admin required' using errcode='42501'; end if;
 select jobid,active into j,enabled from cron.job where jobname='guardian360-independent-watchdog';
 select start_time,end_time,status into last_start,last_end,last_state from cron.job_run_details where jobid=j order by start_time desc nulls last limit 1;
 select max(end_time) into last_ok from cron.job_run_details where jobid=j and status='succeeded';
 select max(received_at) into last_scan from public.guardian_scan_runs;
 select max(observed_at),count(*) filter(where status='upcoming' and lock_at>t and observed_at>=t-interval '45 minutes' and observed_at<=t+interval '2 minutes'),count(*) filter(where status='upcoming' and lock_at>t and (observed_at<t-interval '45 minutes' or observed_at>t+interval '2 minutes')) into last_observed,open_fresh,open_stale from public.korastine_prediction_fixtures;
 return jsonb_build_object('checkedAt',t,'watchdog',jsonb_build_object('enabled',coalesce(enabled,false),'lastStart',last_start,'lastEnd',last_end,'lastSuccess',last_ok,'lastRunStatus',last_state,'state',case when j is null then 'missing' when not enabled then 'disabled' when last_state='failed' then 'failed' when last_ok is null then 'missing' when t-last_ok>interval '35 minutes' then 'stale' else 'healthy' end),'scan',jsonb_build_object('lastReceived',last_scan,'state',case when last_scan is null then 'missing' when t-last_scan>interval '2 hours' then 'stale' else 'healthy' end),'predictions',jsonb_build_object('lastObservation',last_observed,'openFresh',open_fresh,'openStale',open_stale,'state',case when last_observed is null then 'missing' when open_stale>0 and open_fresh=0 then 'stale' when open_stale>0 then 'partial' when open_fresh=0 then 'no_open_fixtures' else 'healthy' end));
end $$;
revoke all on function korastine_ops_private.health() from public,anon,authenticated;
grant execute on function korastine_ops_private.health() to authenticated;
create function public.korastine_admin_operational_health()
returns jsonb language sql stable security invoker set search_path='' as $$ select korastine_ops_private.health() $$;
revoke all on function public.korastine_admin_operational_health() from public,anon,authenticated;
grant execute on function public.korastine_admin_operational_health() to authenticated;
commit;
