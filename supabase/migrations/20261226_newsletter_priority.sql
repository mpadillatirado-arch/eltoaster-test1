-- Mario's own stories must reach the newsletter even when newer news posts
-- exist. Set blog_posts.newsletter_priority (1 = first) on both language rows
-- of a story; newsletter_create_send() then puts it first, in that order, in
-- the next issue that hasn't already included it. Unpinned posts keep the old
-- rule: newest since the last issue, up to 5 per language in total.

alter table public.blog_posts add column if not exists newsletter_priority smallint;

comment on column public.blog_posts.newsletter_priority is
  'If set, newsletter_create_send() puts this post first (lower = earlier) in the next issue that has not already included it, regardless of its published_at. Set it on both the es and en rows.';

create or replace function public.newsletter_create_send()
 returns newsletter_sends
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_since timestamptz;
  v_ids uuid[];
  v_through timestamptz;
  v_friday timestamptz := newsletter_next_friday();
  v_row newsletter_sends;
begin
  select coalesce(max(posts_through), '-infinity') into v_since
    from newsletter_sends where status in ('scheduled', 'sending', 'sent');

  with already as (
    select distinct unnest(post_ids) as id
      from newsletter_sends where status in ('scheduled', 'sending', 'sent')
  ), candidates as (
    select b.id, b.lang, b.published_at, b.newsletter_priority
      from blog_posts b
     where b.published and b.kind = 'news'
       and b.published_at <= v_friday + interval '1 hour'
       and (
         (b.newsletter_priority is not null and b.id not in (select id from already))
         or (b.newsletter_priority is null and b.published_at > v_since)
       )
  ), ranked as (
    select *, row_number() over (
             partition by lang
             order by newsletter_priority nulls last, published_at desc) as rn
      from candidates
  )
  select array_agg(id order by newsletter_priority nulls last, published_at desc, lang),
         coalesce(max(published_at) filter (where newsletter_priority is null), v_since)
    into v_ids, v_through
    from ranked
   where rn <= 5;

  if v_ids is null then
    raise exception 'No published posts newer than the last newsletter';
  end if;

  if v_through is null or v_through = '-infinity' then
    v_through := now();
  end if;

  insert into newsletter_sends (post_ids, posts_through, send_at, blog_publish_at)
  values (v_ids, v_through, v_friday, v_friday + interval '1 hour')
  returning * into v_row;
  return v_row;
end;
$function$;
