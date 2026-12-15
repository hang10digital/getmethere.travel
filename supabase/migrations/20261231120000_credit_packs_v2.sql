-- Travel credits v2: bigger packs and bigger monthly credits per plan.
-- Updates the packs inside the stored 'ai' setting and keeps every other key (model, monthly, limits...).
-- If an admin never saved the setting there is no row, and the built-in defaults in ai-settings.ts apply.
-- Safe to run more than once.

update public.site_content
set data = jsonb_set(data, '{packs}', '[
  {"price": 5, "credits": 12000},
  {"price": 10, "credits": 25000},
  {"price": 20, "credits": 55000},
  {"price": 50, "credits": 150000}
]'::jsonb)
where kind = 'setting' and key = 'ai';

-- Monthly Travel credits per plan: Free 0, Traveller 2,500, Explorer 5,000, Jetsetter 12,500, Professional 25,000.
-- Updates the monthly values inside the stored 'ai' setting, keeping every other key, and moves the built-in
-- fallbacks in ai_monthly_allowance (used when an admin never saved the setting) to the same numbers.
update public.site_content
set data = jsonb_set(
  data, '{monthly}',
  coalesce(data -> 'monthly', '{}'::jsonb)
    || '{"free": 0, "traveller": 2500, "explorer": 5000, "jetsetter": 12500, "planner": 25000}'::jsonb)
where kind = 'setting' and key = 'ai';

create or replace function public.ai_monthly_allowance(p public.plan_id) returns int
language sql stable security definer set search_path = public as $$
  select case p::text
    when 'traveller' then public.ai_setting_int(array['monthly', 'traveller'], 2500, 0, 1000000)
    when 'explorer' then public.ai_setting_int(array['monthly', 'explorer'], 5000, 0, 1000000)
    when 'jetsetter' then public.ai_setting_int(array['monthly', 'jetsetter'], 12500, 0, 1000000)
    when 'planner' then public.ai_setting_int(array['monthly', 'planner'], 25000, 0, 1000000)
    else public.ai_setting_int(array['monthly', 'free'], 0, 0, 1000000)
  end
$$;
