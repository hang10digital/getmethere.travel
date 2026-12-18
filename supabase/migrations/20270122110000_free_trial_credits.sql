-- Free's one-time welcome credits: 1,500 (was 2,500), about one AI trip draft plus a few questions (Mark, 2026-12-17).
-- Only new accounts get the new amount; people who already got their welcome credits keep them.
-- The database reads the trial from the stored 'ai' setting (Admin → AI), so this sets it there and keeps every
-- other key. With no saved setting yet, it saves one holding just the trial (the rest keeps the built-in defaults).
-- Keep in step with DEFAULT_AI_SETTINGS.trial in src/lib/ai-settings.ts. Safe to run more than once.

insert into public.site_content (kind, key, data)
values ('setting', 'ai', '{"trial": 1500}'::jsonb)
on conflict (kind, key) do update
  set data = public.site_content.data || '{"trial": 1500}'::jsonb, updated_at = now();
