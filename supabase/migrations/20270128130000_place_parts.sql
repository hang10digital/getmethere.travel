-- Ways to visit: a landmark gets ONE page. Rows that are really a way of visiting it ("Eiffel Tower summit",
-- "Colosseum kids tour", "Alhambra and Nasrid Palaces") point at it with part_of, drop out of site search,
-- and show on the landmark's page under "Ways to visit". Their own pages keep working and link back.
-- Run landmark-rows.sql first (it creates the Eiffel Tower, Space Needle... rows these point at).

alter table public.places add column if not exists part_of text;
create index if not exists places_part_of on public.places (part_of) where part_of is not null;

-- A wrong Wikipedia match ("Eiffel Tower replicas and derivatives") on the summit row.
update public.places set info = info - 'wiki' where city_key = 'paris' and slug = 'eiffel-tower-summit' and info -> 'wiki' ->> 'title' = 'Eiffel Tower replicas and derivatives';

update public.places set part_of = 'paris/eiffel-tower' where city_key = 'paris' and slug in ('eiffel-tower-second-floor', 'eiffel-tower-summit')
  and exists (select 1 from public.places p where p.city_key = 'paris' and p.slug = 'eiffel-tower');
update public.places set part_of = 'rome/colosseum' where city_key = 'rome' and slug in ('colosseum-and-roman-forum', 'colosseum-kids-tour')
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'colosseum');
update public.places set part_of = 'paris/louvre' where city_key = 'paris' and slug in ('louvre-family-trail', 'louvre-highlights')
  and exists (select 1 from public.places p where p.city_key = 'paris' and p.slug = 'louvre');
update public.places set part_of = 'new york/rockefeller-center' where city_key = 'new york' and slug in ('rockefeller-center-christmas-tree', 'rockefeller-center-tree')
  and exists (select 1 from public.places p where p.city_key = 'new york' and p.slug = 'rockefeller-center');
update public.places set part_of = 'granada/alhambra' where city_key = 'granada' and slug in ('alhambra-and-generalife', 'alhambra-and-nasrid-palaces', 'alhambra-and-the-nasrid-palaces')
  and exists (select 1 from public.places p where p.city_key = 'granada' and p.slug = 'alhambra');
update public.places set part_of = 'toronto/cn-tower' where city_key = 'toronto' and slug in ('cn-tower-edgewalk')
  and exists (select 1 from public.places p where p.city_key = 'toronto' and p.slug = 'cn-tower');
update public.places set part_of = 'seoul/gyeongbokgung' where city_key = 'seoul' and slug in ('gyeongbokgung-in-hanbok', 'gyeongbokgung-palace-in-hanbok', 'gyeongbokgung-palace-and-guard-ceremony')
  and exists (select 1 from public.places p where p.city_key = 'seoul' and p.slug = 'gyeongbokgung');
update public.places set part_of = 'seoul/changdeokgung' where city_key = 'seoul' and slug in ('changdeokgung-palace-and-secret-garden')
  and exists (select 1 from public.places p where p.city_key = 'seoul' and p.slug = 'changdeokgung');
update public.places set part_of = 'new york/central-park' where city_key = 'new york' and slug in ('central-park-bike-ride')
  and exists (select 1 from public.places p where p.city_key = 'new york' and p.slug = 'central-park');
update public.places set part_of = 'hamburg/elbphilharmonie' where city_key = 'hamburg' and slug in ('elbphilharmonie-plaza')
  and exists (select 1 from public.places p where p.city_key = 'hamburg' and p.slug = 'elbphilharmonie');
update public.places set part_of = 'stockholm/skansen' where city_key = 'stockholm' and slug in ('skansen-open-air-museum')
  and exists (select 1 from public.places p where p.city_key = 'stockholm' and p.slug = 'skansen');
update public.places set part_of = 'seattle/space-needle' where city_key = 'seattle' and slug in ('space-needle-and-chihuly-garden-and-glass')
  and exists (select 1 from public.places p where p.city_key = 'seattle' and p.slug = 'space-needle');
update public.places set part_of = 'rome/vatican-museums' where city_key = 'rome' and slug in ('vatican-museums-and-sistine-chapel')
  and exists (select 1 from public.places p where p.city_key = 'rome' and p.slug = 'vatican-museums');
update public.places set part_of = 'philadelphia/independence-hall' where city_key = 'philadelphia' and slug in ('independence-hall-and-the-liberty-bell')
  and exists (select 1 from public.places p where p.city_key = 'philadelphia' and p.slug = 'independence-hall');
update public.places set part_of = 'jaipur/hawa-mahal' where city_key = 'jaipur' and slug in ('hawa-mahal-and-city-palace')
  and exists (select 1 from public.places p where p.city_key = 'jaipur' and p.slug = 'hawa-mahal');
update public.places set part_of = 'budapest/buda-castle' where city_key = 'budapest' and slug in ('buda-castle-and-fisherman-s-bastion')
  and exists (select 1 from public.places p where p.city_key = 'budapest' and p.slug = 'buda-castle');
update public.places set part_of = 'beijing/tiananmen-square' where city_key = 'beijing' and slug in ('tiananmen-square-and-the-forbidden-city')
  and exists (select 1 from public.places p where p.city_key = 'beijing' and p.slug = 'tiananmen-square');
update public.places set part_of = 'bangkok/grand-palace' where city_key = 'bangkok' and slug in ('grand-palace-and-wat-pho')
  and exists (select 1 from public.places p where p.city_key = 'bangkok' and p.slug = 'grand-palace');
update public.places set part_of = 'bratislava/bratislava-castle' where city_key = 'bratislava' and slug in ('bratislava-castle-and-old-town')
  and exists (select 1 from public.places p where p.city_key = 'bratislava' and p.slug = 'bratislava-castle');
update public.places set part_of = 'lisbon/jeronimos-monastery' where city_key = 'lisbon' and slug in ('jeronimos-monastery-and-belem-tower')
  and exists (select 1 from public.places p where p.city_key = 'lisbon' and p.slug = 'jeronimos-monastery');
update public.places set part_of = 'amsterdam/rijksmuseum' where city_key = 'amsterdam' and slug in ('rijksmuseum-and-van-gogh-museum')
  and exists (select 1 from public.places p where p.city_key = 'amsterdam' and p.slug = 'rijksmuseum');
update public.places set part_of = 'munich/englischer-garten' where city_key = 'munich' and slug in ('englischer-garten-and-the-eisbach-surfers')
  and exists (select 1 from public.places p where p.city_key = 'munich' and p.slug = 'englischer-garten');
update public.places set part_of = 'vienna/belvedere' where city_key = 'vienna' and slug in ('belvedere-and-the-kiss')
  and exists (select 1 from public.places p where p.city_key = 'vienna' and p.slug = 'belvedere');
update public.places set part_of = 'clermont-ferrand/puy-de-dome' where city_key = 'clermont-ferrand' and slug in ('puy-de-dome-volcano-summit')
  and exists (select 1 from public.places p where p.city_key = 'clermont-ferrand' and p.slug = 'puy-de-dome');

-- Site search: one result per landmark (its ways to visit stay off the list).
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
        and p.part_of is null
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

-- A place's family: the landmark it belongs to ('parent') and its ways to visit ('part'). Key is "city/slug".
create or replace function public.place_family(p_key text)
returns table(role text, city_key text, slug text, name text, subtype text, photo_url text)
language sql stable security definer set search_path = '' as $fn$
  select 'parent', p.city_key, p.slug, p.name, p.subtype, p.photo_url
  from public.places me
  join public.places p on p.city_key = split_part(me.part_of, '/', 1) and p.slug = substr(me.part_of, strpos(me.part_of, '/') + 1)
  where me.city_key = split_part(p_key, '/', 1) and me.slug = substr(p_key, strpos(p_key, '/') + 1)
  union all
  select 'part', p.city_key, p.slug, p.name, p.subtype, p.photo_url
  from public.places p
  where p.part_of = left(p_key, 200)
    and not exists (select 1 from public.site_content c
                    where c.kind = 'place' and c.key = p.city_key || '/' || p.slug and (c.data ->> 'hidden') = 'true')
$fn$;
revoke all on function public.place_family(text) from public;
grant execute on function public.place_family(text) to anon, authenticated;

notify pgrst, 'reload schema';
