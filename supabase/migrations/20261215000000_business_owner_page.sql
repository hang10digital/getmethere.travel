-- Business owner page, round 2 (2026-12-15): cover photo, logo, highlights, opening hours, a special offer,
-- and the previous period in business_stats so the owner home can show change.
-- Needs business-accounts.sql first. Safe to run more than once.
--
-- * cover_photo leads the place page; photos[] stays the gallery (up to 8).
-- * logo_url shows by the name in "From the owner" and on Featured cards.
-- * highlights: up to 6 short lines ("Rooftop pool", "Dogs welcome").
-- * hours: 7 lines, Monday first ("7 am – 10 pm", "Closed", or empty for not given).
-- * offer (+ offer_until): one line shown on the page while on the Business plan and not expired.
-- None of these touch votes, saves or rankings.

alter table public.businesses add column if not exists cover_photo text check (cover_photo ~ '^https://' and char_length(cover_photo) <= 600);
alter table public.businesses add column if not exists logo_url text check (logo_url ~ '^https://' and char_length(logo_url) <= 600);
alter table public.businesses add column if not exists highlights text[] not null default '{}' check (cardinality(highlights) <= 6);
alter table public.businesses add column if not exists hours text[] not null default '{}' check (cardinality(hours) in (0, 7));
alter table public.businesses add column if not exists offer text check (char_length(offer) <= 120);
alter table public.businesses add column if not exists offer_until date;

-- An offer only shows while paid and not past its end date.
create or replace function public.business_offer(b public.businesses) returns text
  language sql stable as $$
  select case when business_is_paid(b) and b.offer is not null and (b.offer_until is null or b.offer_until >= current_date)
              then b.offer end;
$$;

create or replace function public.place_business(p_key text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when b.status = 'active' then jsonb_build_object(
      'id', b.id, 'claimed', b.owner_id is not null, 'name', b.name, 'about', b.about, 'website', b.website,
      'phone', b.phone, 'contact_email', b.contact_email, 'photos', to_jsonb(b.photos),
      'cover_photo', b.cover_photo, 'logo_url', b.logo_url, 'highlights', to_jsonb(b.highlights), 'hours', to_jsonb(b.hours),
      'offer', business_offer(b), 'offer_until', case when business_offer(b) is not null then b.offer_until end,
      'paid', business_is_paid(b), 'booking_url', case when business_is_paid(b) then b.booking_url end,
      'mine', b.owner_id = auth.uid())
    else jsonb_build_object('id', b.id, 'claimed', b.owner_id is not null, 'paused', true, 'name', b.name, 'photos', '[]'::jsonb,
      'highlights', '[]'::jsonb, 'hours', '[]'::jsonb, 'paid', false, 'mine', b.owner_id = auth.uid()) end
    from businesses b
    where b.city_key || '/' || b.slug = p_key
  ), jsonb_build_object('claimed', false, 'pending', exists (
    select 1 from business_claims c where c.city_key || '/' || c.slug = p_key and c.user_id = auth.uid() and c.status = 'pending')));
$$;
revoke all on function public.place_business(text) from public;
grant execute on function public.place_business(text) to anon, authenticated;

-- The new fields are optional: null keeps what's there, '' (or an empty array) clears it.
drop function if exists public.update_business(uuid, text, text, text, text, text, text[]);
create or replace function public.update_business(
  p_id uuid, p_about text, p_website text, p_phone text, p_contact_email text, p_booking_url text, p_photos text[],
  p_cover_photo text default null, p_logo_url text default null, p_highlights text[] default null, p_hours text[] default null,
  p_offer text default null, p_offer_until date default null
) returns void
  language plpgsql volatile security definer set search_path = public as $$
declare
  b businesses;
  hl text[];
  hrs text[];
begin
  select * into b from businesses where id = p_id;
  if b.id is null or (b.owner_id is distinct from auth.uid() and not is_admin()) then raise exception 'Only the owner can edit this.'; end if;
  if b.status <> 'active' then raise exception 'This business is paused. Contact us through Help & support.'; end if;
  if exists (select 1 from unnest(coalesce(p_photos, '{}') || array[p_cover_photo, p_logo_url]) u
             where u is not null and u <> '' and (u !~ '^https://' or char_length(u) > 600)) then
    raise exception 'Photos must be uploaded here.';
  end if;
  if p_highlights is not null then
    select coalesce(array_agg(left(trim(h), 40) order by o), '{}') into hl
    from unnest(p_highlights) with ordinality as x(h, o) where trim(h) <> '';
    if cardinality(hl) > 6 then raise exception 'Up to 6 highlights.'; end if;
  end if;
  if p_hours is not null then
    select array_agg(left(trim(coalesce(h, '')), 40) order by o) into hrs from unnest(p_hours) with ordinality as x(h, o);
    if hrs is not null and cardinality(hrs) <> 7 then raise exception 'Opening hours need one line per day.'; end if;
    if hrs is not null and not exists (select 1 from unnest(hrs) h where h <> '') then hrs := '{}'; end if;
  end if;
  update businesses set
    about = nullif(left(trim(p_about), 1000), ''),
    website = nullif(left(trim(p_website), 600), ''),
    phone = nullif(left(trim(p_phone), 40), ''),
    contact_email = nullif(left(lower(trim(p_contact_email)), 254), ''),
    booking_url = nullif(left(trim(p_booking_url), 600), ''),
    photos = coalesce(p_photos[1:8], '{}'),
    cover_photo = case when p_cover_photo is null then cover_photo else nullif(trim(p_cover_photo), '') end,
    logo_url = case when p_logo_url is null then logo_url else nullif(trim(p_logo_url), '') end,
    highlights = coalesce(hl, highlights),
    hours = case when p_hours is null then hours else coalesce(hrs, '{}') end,
    offer = case when p_offer is null then offer else nullif(left(trim(p_offer), 120), '') end,
    offer_until = case when p_offer is null then offer_until when nullif(trim(p_offer), '') is null then null else p_offer_until end,
    updated_at = now()
  where id = p_id;
end;
$$;
revoke all on function public.update_business(uuid, text, text, text, text, text, text[], text, text, text[], text[], text, date) from public;
grant execute on function public.update_business(uuid, text, text, text, text, text, text[], text, text, text[], text[], text, date) to authenticated;

-- Featured cards: the cover leads, and the logo comes along.
drop function if exists public.featured_places(text);
create or replace function public.featured_places(p_city text) returns table(
  key text, name text, category text, subtype text, location text, section text, about text, photo_url text, logo_url text
)
  language sql stable security definer set search_path = public as $$
  select b.city_key || '/' || b.slug, b.name, b.category, b.subtype, b.location, business_section(b.category, b.subtype),
         left(b.about, 160), coalesce(b.cover_photo, b.photos[1], p.photo_url), b.logo_url
  from businesses b left join places p on p.city_key = b.city_key and p.slug = b.slug
  where b.city_key = p_city and b.featured_ok and business_is_paid(b);
$$;
revoke all on function public.featured_places(text) from public;
grant execute on function public.featured_places(text) to anon, authenticated;

-- Stats now also return the previous period of the same length ('previous'), for change vs before.
create or replace function public.business_stats(p_id uuid, p_days integer default 30) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  b businesses;
  k text;
  days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  since date;
  before date;
  full_stats boolean;
  result jsonb;
begin
  select * into b from businesses where id = p_id;
  if b.id is null or (b.owner_id is distinct from auth.uid() and not is_admin()) then raise exception 'Only the owner can see these.'; end if;
  k := b.city_key || '/' || b.slug;
  full_stats := business_is_paid(b) or is_admin();
  if not full_stats then days := 30; end if;
  since := current_date - (days - 1);
  before := since - days;

  with
  ev_all as (select day, kind, n from place_events where city_key = b.city_key and slug = b.slug and day >= before),
  ev as (select * from ev_all where day >= since),
  saves as (select (created_at at time zone 'UTC')::date as day, count(*)::integer as n from hearts
            where kind = 'place' and key = k and created_at >= before group by 1),
  adds as (
    select (i.created_at at time zone 'UTC')::date as day, count(*)::integer as n
    from itinerary_items i
    where i.category in ('stay', 'activity') and i.created_at >= before
      and coalesce(place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
          place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) = k
    group by 1),
  series as (
    select d::date as day,
      coalesce((select sum(n) from ev where ev.day = d and kind = 'view'), 0)::integer as views,
      coalesce((select n from saves where saves.day = d), 0) as saves,
      coalesce((select n from adds where adds.day = d), 0) as trip_adds,
      coalesce((select sum(n) from ev where ev.day = d and kind in ('booking_click', 'direct_click', 'website_click', 'phone_click')), 0)::integer as clicks,
      coalesce((select sum(n) from ev where ev.day = d and kind = 'featured_view'), 0)::integer as featured_views,
      coalesce((select sum(n) from ev where ev.day = d and kind = 'featured_click'), 0)::integer as featured_clicks
    from generate_series(since, current_date, interval '1 day') d),
  prev as (
    select
      coalesce((select sum(n) from ev_all where day < since and kind = 'view'), 0)::integer as views,
      coalesce((select sum(n) from saves where day < since), 0)::integer as saves,
      coalesce((select sum(n) from adds where day < since), 0)::integer as trip_adds,
      coalesce((select sum(n) from ev_all where day < since and kind in ('booking_click', 'direct_click', 'website_click', 'phone_click')), 0)::integer as clicks,
      coalesce((select sum(n) from ev_all where day < since and kind = 'featured_view'), 0)::integer as featured_views,
      coalesce((select sum(n) from ev_all where day < since and kind = 'featured_click'), 0)::integer as featured_clicks,
      -- Whether the page was being counted for the whole previous period (else a change would mislead).
      exists (select 1 from ev_all where day <= before + 2) as complete)
  select jsonb_build_object(
    'full', full_stats,
    'days', days,
    'totals', case when not full_stats then jsonb_build_object('views', (select coalesce(sum(views), 0) from series)) else jsonb_build_object(
      'views', (select coalesce(sum(views), 0) from series),
      'saves', (select coalesce(sum(saves), 0) from series),
      'trip_adds', (select coalesce(sum(trip_adds), 0) from series),
      'clicks', (select coalesce(sum(clicks), 0) from series),
      'featured_views', (select coalesce(sum(featured_views), 0) from series),
      'featured_clicks', (select coalesce(sum(featured_clicks), 0) from series)) end,
    'previous', (select case when full_stats then to_jsonb(prev) else jsonb_build_object('views', prev.views, 'complete', prev.complete) end from prev),
    'clicks_by_kind', case when full_stats then (select coalesce(jsonb_object_agg(kind, total), '{}') from (
        select kind, sum(n)::integer as total from ev where kind like '%_click' and kind <> 'featured_click' group by kind) x) end,
    'all_time', case when full_stats then jsonb_build_object(
        'saves', (select count(*) from hearts where kind = 'place' and key = k),
        'trips', coalesce((select t.trips from thing_stats('place', array[k]) t limit 1), 0)) end,
    'series', case when full_stats then (select jsonb_agg(to_jsonb(series) order by day) from series) end
  ) into result;
  return result;
end;
$$;
revoke all on function public.business_stats(uuid, integer) from public;
grant execute on function public.business_stats(uuid, integer) to authenticated;

-- ---------- Featured ----------

revoke all on function public.business_stats(uuid, integer) from public;
grant execute on function public.business_stats(uuid, integer) to authenticated;
