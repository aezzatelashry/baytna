-- Notes from the family to whoever looks after the app (a problem, an idea, a question).
-- Each signed-in phone can add its own notes and read them back; nobody else's.
-- The person who runs the project reads all of them from the Supabase dashboard.
-- Applied as the migrations `feedback` and `feedback_daily_cap_trigger`.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bug', 'idea', 'question')),
  message text not null check (char_length(btrim(message)) between 3 and 1000),
  app_version text not null default '' check (char_length(app_version) <= 20),
  created_at timestamptz not null default now()
);

create index if not exists feedback_user_day on public.feedback (user_id, created_at desc);

alter table public.feedback enable row level security;

create policy feedback_insert_own on public.feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy feedback_read_own on public.feedback
  for select to authenticated
  using (user_id = (select auth.uid()));

-- At most 10 notes a day from one phone, so a stuck button cannot fill the table.
-- This is a trigger, not part of the policy: a policy that counts its own table recurses.
create or replace function public.feedback_daily_cap() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  if (
    select count(*) from public.feedback f
    where f.user_id = new.user_id and f.created_at > now() - interval '1 day'
  ) >= 10 then
    raise exception 'daily feedback limit' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.feedback_daily_cap() from public, anon, authenticated;

create trigger feedback_daily_cap before insert on public.feedback
  for each row execute function public.feedback_daily_cap();
