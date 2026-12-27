-- Simpler waitlist form: address, country and Skool membership instead of
-- city, locations, AI level and goal. The old columns stay, now optional.
alter table public.program_waitlist
  add column if not exists address text check (address is null or char_length(address) between 1 and 200),
  add column if not exists country text check (country is null or country in ('US', 'MX', 'other')),
  add column if not exists skool_member boolean not null default false,
  alter column city drop not null,
  alter column locations drop not null,
  alter column ai_level drop not null;

revoke insert on public.program_waitlist from anon, authenticated;
grant insert (name, email, phone, restaurant_name, address, country, skool_member, preferred_language)
  on public.program_waitlist to anon, authenticated;
