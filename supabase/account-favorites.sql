-- Additive, owner-only account favorites. No changes to existing user or score data.
begin;
create table public.korastine_favorites (
 user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 items jsonb not null default '[]'::jsonb,
 revision integer not null default 1 check(revision between 1 and 2147483646),
 constraint favorites_bounded check(jsonb_typeof(items)='array' and jsonb_array_length(items)<=100 and octet_length(items::text)<=65536)
);
alter table public.korastine_favorites enable row level security;
revoke all on public.korastine_favorites from public,anon,authenticated;
grant select,insert,update on public.korastine_favorites to authenticated;
create policy favorites_self_select on public.korastine_favorites for select to authenticated using(user_id=(select auth.uid()));
create policy favorites_self_insert on public.korastine_favorites for insert to authenticated with check(user_id=(select auth.uid()));
create policy favorites_self_update on public.korastine_favorites for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
commit;
