-- Site search (the 🔍 in the header): name matches only, quick.
--
-- list_cities also finds a city by its things to do, so "rome" listed Baltimore (Hippodrome Theatre), Rio
-- (the Sambadrome) and Nice (Promenade des Anglais). search_places matches look-alike words and counts trips
-- for every row, which is slow enough to time out for signed-out visitors. These two match the name only,
-- at the start of a word, best match first. Safe to run more than once.

-- Cities whose name (or country) has every typed word; the name matching best first, then the most trips.
create or replace function public.site_search_cities(p_q text, p_limit integer default 5)
returns table(city_key text, name text, country text, trips bigint)
language sql stable security definer set search_path = '' as $$
  with q as (select lower(extensions.unaccent(trim(regexp_replace(left(coalesce(p_q, ''), 80), '\s+', ' ', 'g')))) as t),
  pats as (select array(select '%' || w || '%' from regexp_split_to_table((select t from q), ' ') w where w <> '') as p)
  select c.city_key, c.name, c.country, c.trips::bigint
  from public.explore_cities c, q
  where length(q.t) >= 2
    and c.has_page and c.things > 0
    and c.search like all ((select p from pats)::text[])
  order by
    lower(extensions.unaccent(c.name)) = q.t desc,
    lower(extensions.unaccent(c.name)) like q.t || '%' desc,
    ' ' || lower(extensions.unaccent(c.name)) like '% ' || q.t || '%' desc,
    c.trips desc, c.things desc, c.city_key
  limit least(greatest(coalesce(p_limit, 5), 1), 30)
$$;
revoke all on function public.site_search_cities(text, integer) from public;
grant execute on function public.site_search_cities(text, integer) to anon, authenticated;

-- Places with a word starting with what was typed ("rome" finds "Catacombs of Rome", not "Promenade"), using
-- the slug's trigram index. Hidden everyday stops and "Lunch at X" rows are left out.
create or replace function public.site_search_places(p_q text, p_limit integer default 10)
returns table(city_key text, slug text, name text, category text, subtype text, location text, google_place_id text)
language plpgsql stable security definer set search_path = '' as $fn$
declare
  s text := public.place_slug(left(trim(coalesce(p_q, '')), 80));
  n int := least(greatest(coalesce(p_limit, 10), 1), 20);
begin
  if length(s) < 3 then
    return;
  end if;
  -- Dynamic SQL so the plan is made for these letters (the trigram index needs that).
  return query execute $q$
    with hit as (
      select p.city_key, p.slug, p.name, p.category, p.subtype, p.location, p.google_place_id
      from public.places p
      where p.slug like '%' || $1 || '%'
        and ('-' || p.slug) like '%-' || $1 || '%'
      limit 300
    )
    select h.city_key, h.slug, h.name, h.category, h.subtype, h.location, h.google_place_id
    from hit h
    where not exists (
        select 1 from public.site_content c
        where c.kind = 'place' and c.key = h.city_key || '/' || h.slug and (c.data ->> 'hidden') = 'true')
      and not (h.category = 'activity' and public.place_plan_title(h.name))
    order by
      h.slug = $1 desc,
      h.slug like $1 || '-%' desc,
      ('-' || h.slug || '-') like '%-' || $1 || '-%' desc,
      h.google_place_id is null,
      length(h.name), h.name
    limit $2
  $q$ using s, n;
end;
$fn$;
revoke all on function public.site_search_places(text, integer) from public;
grant execute on function public.site_search_places(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';
