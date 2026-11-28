-- AI calls are for Google-signed members of a household only (decided by the owner, 28 Nov 2026).
-- Before this, any anonymous session made from the public anon key could use up the whole
-- project's daily AI cap. Run after price-search.sql and family.sql. No drops: safe to re-run.

create or replace function public.ai_caller_allowed()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_permanent_user()
     and exists (
       select 1 from public.household_members m
        where m.user_id = auth.uid() and m.status = 'member' and m.removed_at is null
     );
$$;

revoke execute on function public.ai_caller_allowed() from public, anon;
grant execute on function public.ai_caller_allowed() to authenticated;

create or replace function public.claim_price_search()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  per_user_limit constant int := 20;
  project_limit constant int := 100;
  day_start constant timestamptz := date_trunc('day', now());
  mine int;
  everyone int;
begin
  if auth.uid() is null or not public.ai_caller_allowed() then
    return false;
  end if;

  -- One claim at a time, so two phones cannot both slip under the cap.
  perform pg_advisory_xact_lock(hashtext('price_search_claim'));

  select count(*) filter (where user_id = auth.uid()), count(*)
    into mine, everyone
    from public.price_searches
   where created_at >= day_start;

  if mine >= per_user_limit or everyone >= project_limit then
    return false;
  end if;

  insert into public.price_searches (user_id) values (auth.uid());
  return true;
end $$;

revoke execute on function public.claim_price_search() from public, anon;
grant execute on function public.claim_price_search() to authenticated;

-- Sync pull stamp: the moment the row is written, not when its transaction began, so a slow
-- write that commits after a quicker one is not left behind the pull cursor.
create or replace function public.touch_server_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end $$;
