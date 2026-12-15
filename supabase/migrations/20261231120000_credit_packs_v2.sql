-- Travel credit packs v2: $5 = 12,000, $10 = 25,000, $20 = 55,000, $50 = 150,000.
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
