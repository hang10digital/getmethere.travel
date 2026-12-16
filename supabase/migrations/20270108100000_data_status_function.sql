-- Data health follow-up: Supabase's security advisor flags public.data_status_public as a "Security Definer
-- View". It was on purpose (it only shows records taken down and confirmed fixes, no names or emails), but a
-- view that runs as its owner skips row level security for anyone who can query it, and any column added to
-- it later would leak the same way. So it becomes a function with a fixed, public-only result instead.
-- Run once in the Supabase SQL editor after data-health.sql (safe to run again).

drop view if exists public.data_status_public;

create or replace function public.data_status_public()
  returns table (kind text, key text, removed boolean, fixes jsonb)
  language sql stable security definer set search_path to 'public'
as $$
  select r.kind, r.key, r.status = 'removed' as removed,
    coalesce((
      select jsonb_agg(jsonb_build_object('field', d.field, 'value', d.value, 'source', d.confirmed_url, 'at', d.checked_at::date) order by d.checked_at desc)
      from data_reports d
      where d.kind = r.kind and d.key = r.key and d.status = 'confirmed' and d.value is not null
    ), '[]'::jsonb) as fixes
  from data_records r
  where r.status = 'removed'
     or exists (select 1 from data_reports d where d.kind = r.kind and d.key = r.key and d.status = 'confirmed' and d.value is not null);
$$;
revoke all on function public.data_status_public() from public;
grant execute on function public.data_status_public() to anon, authenticated, service_role;
