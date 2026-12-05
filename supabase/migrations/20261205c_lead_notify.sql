-- Email Mario on every calculator signup, ranking download and footer
-- newsletter signup, the same way demo requests already are. The lead-notify
-- function claims notified_at, so each row is emailed once at most.

alter table public.calculator_leads add column if not exists notified_at timestamptz;
alter table public.ranking_leads add column if not exists notified_at timestamptz;
alter table public.newsletter_subscribers add column if not exists notified_at timestamptz;

create or replace function public.lead_notify()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform net.http_post(
    url := 'https://oichxzrvbvauazvvysll.supabase.co/functions/v1/lead-notify',
    body := jsonb_build_object('table', tg_table_name, 'id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb,
    timeout_milliseconds := 15000);
  return new;
exception when others then
  raise warning 'lead notify failed: %', sqlerrm;
  return new;
end;
$$;
revoke all on function public.lead_notify() from public, anon, authenticated;

drop trigger if exists calculator_lead_notify on public.calculator_leads;
create trigger calculator_lead_notify after insert on public.calculator_leads
  for each row execute function public.lead_notify();

drop trigger if exists ranking_lead_notify on public.ranking_leads;
create trigger ranking_lead_notify after insert on public.ranking_leads
  for each row execute function public.lead_notify();

-- Ranking, calculator and diagnostic opt-ins also insert here and are already
-- notified through their own tables; only the footer form is its own signup.
drop trigger if exists newsletter_signup_notify on public.newsletter_subscribers;
create trigger newsletter_signup_notify after insert on public.newsletter_subscribers
  for each row when (new.source = 'footer' and new.is_test is not true)
  execute function public.lead_notify();
