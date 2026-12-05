-- POS demo requests from eltoaster.com/demo. Same shape as the other lead
-- tables: the public site may only insert, admins may read.
create table if not exists public.demo_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  phone text not null check (char_length(phone) between 7 and 30),
  business_name text not null check (char_length(business_name) between 1 and 160),
  zip_code text not null check (zip_code ~ '^\d{5}$'),
  role text not null check (role in ('owner_switching', 'opening_new', 'manager', 'toast_customer', 'other')),
  preferred_language text not null default 'es' check (preferred_language in ('es', 'en')),
  notified_at timestamptz
);

alter table public.demo_requests enable row level security;

grant insert (name, email, phone, business_name, zip_code, role, preferred_language)
  on public.demo_requests to anon, authenticated;
create policy "Anyone can request a demo" on public.demo_requests
  for insert to anon, authenticated with check (notified_at is null);

grant select on public.demo_requests to authenticated;
create policy "Admin can read" on public.demo_requests
  for select to authenticated using ((select public.is_admin()));

-- Email Mario once per request. The function claims notified_at, so repeat
-- calls do nothing.
create or replace function public.demo_request_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://oichxzrvbvauazvvysll.supabase.co/functions/v1/demo-request-notify',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000);
  return new;
exception when others then
  raise warning 'demo request notify failed: %', sqlerrm;
  return new;
end;
$$;
revoke all on function public.demo_request_notify() from public, anon, authenticated;

create trigger demo_request_notify after insert on public.demo_requests
  for each row execute function public.demo_request_notify();
