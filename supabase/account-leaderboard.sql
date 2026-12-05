-- Authenticated participants only. Public display names, no account identifiers.
begin;
create function korastine_prediction_private.leaderboard()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if u is null then raise exception 'AUTH_REQUIRED'; end if;
 with eligible as (
  select p.id,p.display_name,p.xp
  from public.profiles p
  where p.name_confirmed and exists(select 1 from public.korastine_account_predictions a where a.user_id=p.id and a.settled_at is not null)
 ), ranked as (
  select id,display_name,xp,rank() over(order by xp desc) as position from eligible
 ), top_rows as (
  select * from ranked order by position,id limit 50
 )
 select jsonb_build_object(
  'top',coalesce((select jsonb_agg(jsonb_build_object('rank',position,'name',display_name,'xp',xp,'me',id=u) order by position,id) from top_rows),'[]'::jsonb),
  'me',(select jsonb_build_object('rank',position,'name',display_name,'xp',xp,'me',true) from ranked where id=u),
  'total',(select count(*) from ranked)
 ) into result;
 return result;
end $$;
revoke all on function korastine_prediction_private.leaderboard() from public,anon,authenticated;
grant execute on function korastine_prediction_private.leaderboard() to authenticated;
create function public.korastine_account_leaderboard()
returns jsonb language sql stable security invoker set search_path='' as $$ select korastine_prediction_private.leaderboard() $$;
revoke all on function public.korastine_account_leaderboard() from public,anon,authenticated;
grant execute on function public.korastine_account_leaderboard() to authenticated;
commit;
