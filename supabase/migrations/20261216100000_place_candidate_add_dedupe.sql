-- AI-suggested places meet the Wikidata catalog: one place per Wikidata item.
--
-- catalog-import.sql allows only one place per Wikidata id. Before this, place_candidate_add (the nightly AI
-- places job) inserted by town + name only, so a candidate that Wikidata confirmed as an item already in the
-- catalog (imported under another name or town) failed with a duplicate-key error. Now it reuses that place,
-- or a place the shared dedupe rule (catalog_same_place) says is the same, and only adds a new one otherwise.
-- Either way the place is marked as checked now.
--
-- Needs place-candidates.sql and catalog-import.sql first. Safe to run more than once.

create or replace function public.place_candidate_add(p_id bigint, p_name text, p_google_id text, p_wikidata text)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  c place_candidates;
  v_name text;
  v_google text;
  v_wikidata text;
  hit record;
begin
  select * into c from place_candidates where id = p_id;
  if not found then return false; end if;
  v_name := left(coalesce(nullif(trim(p_name), ''), c.name), 160);
  v_google := case when p_google_id ~ '^[A-Za-z0-9_-]+$' and char_length(p_google_id) between 10 and 400 then p_google_id end;
  v_wikidata := case when p_wikidata ~ '^Q[0-9]{1,12}$' then p_wikidata end;

  -- Already in the catalog: same Wikidata item anywhere, else same town and the same name (either spelling).
  select * into hit from catalog_same_place(c.city_key, v_name, v_wikidata);
  if hit.slug is null and v_name <> c.name then
    select * into hit from catalog_same_place(c.city_key, c.name, null);
  end if;
  if hit.slug is not null then
    update places p set
      google_place_id = coalesce(p.google_place_id, v_google),
      wikidata_id = coalesce(p.wikidata_id,
        case when v_wikidata is not null and not exists (select 1 from places o where o.wikidata_id = v_wikidata) then v_wikidata end),
      last_checked_at = now(),
      updated_at = now()
    where p.city_key = hit.city_key and p.slug = hit.slug;
    return true;
  end if;

  insert into places (city_key, slug, name, category, subtype, location, google_place_id, source, wikidata_id, last_checked_at)
  values (c.city_key, left(public.place_slug(v_name), 120), v_name, c.category, c.subtype, c.location, v_google, 'ai',
          v_wikidata, now())
  on conflict (city_key, slug) do update
    set google_place_id = coalesce(places.google_place_id, excluded.google_place_id),
        last_checked_at = now();
  return true;
end;
$$;

revoke all on function public.place_candidate_add(bigint, text, text, text) from public, anon, authenticated;

notify pgrst, 'reload schema';
