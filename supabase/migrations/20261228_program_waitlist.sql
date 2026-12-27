-- Waitlist for the 6-month Claude program (eltoaster.com/programa-ia).
-- Same shape as the other lead tables: the public site may only insert,
-- admins may read. A trigger emails Mario once per signup.
create table if not exists public.program_waitlist (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  phone text not null check (char_length(phone) between 7 and 30),
  restaurant_name text not null check (char_length(restaurant_name) between 1 and 160),
  city text not null check (char_length(city) between 1 and 80),
  locations text not null check (locations in ('1', '2-3', '4+', 'none')),
  ai_level text not null check (ai_level in ('never', 'sometimes', 'weekly')),
  goal text check (goal is null or char_length(goal) <= 500),
  preferred_language text not null default 'es' check (preferred_language in ('es', 'en')),
  notified_at timestamptz
);

alter table public.program_waitlist enable row level security;

grant insert (name, email, phone, restaurant_name, city, locations, ai_level, goal, preferred_language)
  on public.program_waitlist to anon, authenticated;
create policy "Anyone can join the waitlist" on public.program_waitlist
  for insert to anon, authenticated with check (notified_at is null);

grant select on public.program_waitlist to authenticated;
create policy "Admin can read" on public.program_waitlist
  for select to authenticated using ((select public.is_admin()));

create or replace function public.program_waitlist_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://oichxzrvbvauazvvysll.supabase.co/functions/v1/program-waitlist-notify',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000);
  return new;
exception when others then
  raise warning 'program waitlist notify failed: %', sqlerrm;
  return new;
end;
$$;
revoke all on function public.program_waitlist_notify() from public, anon, authenticated;

create trigger program_waitlist_notify after insert on public.program_waitlist
  for each row execute function public.program_waitlist_notify();
