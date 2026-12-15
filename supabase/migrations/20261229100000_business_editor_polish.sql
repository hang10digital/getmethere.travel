-- Business editor polish (2026-12-15): the owner picks the icon shown by their special offer.
-- Hours and phone need no change: hours stay 7 short lines ('Closed', 'Open', '09:00–17:00'), phone stays text.
-- Safe to run more than once. Needs business-logo-paid.sql first.
alter table public.businesses add column if not exists offer_icon text check (char_length(offer_icon) <= 8);

create or replace function public.place_business(p_key text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when b.status = 'active' then jsonb_build_object(
      'id', b.id, 'claimed', b.owner_id is not null, 'name', b.name, 'about', b.about, 'website', b.website,
      'phone', b.phone, 'contact_email', b.contact_email, 'photos', to_jsonb(b.photos),
      'cover_photo', b.cover_photo, 'logo_url', case when business_is_paid(b) then b.logo_url end,
      'highlights', to_jsonb(b.highlights), 'hours', to_jsonb(b.hours),
      'offer', business_offer(b), 'offer_until', case when business_offer(b) is not null then b.offer_until end,
      'offer_icon', case when business_offer(b) is not null then b.offer_icon end,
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

drop function if exists public.update_business(uuid, text, text, text, text, text, text[], text, text, text[], text[], text, date);
create or replace function public.update_business(
  p_id uuid, p_about text, p_website text, p_phone text, p_contact_email text, p_booking_url text, p_photos text[],
  p_cover_photo text default null, p_logo_url text default null, p_highlights text[] default null, p_hours text[] default null,
  p_offer text default null, p_offer_until date default null, p_offer_icon text default null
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
    offer_icon = case when p_offer_icon is null then offer_icon else nullif(left(trim(p_offer_icon), 8), '') end,
    updated_at = now()
  where id = p_id;
end;
$$;
revoke all on function public.update_business(uuid, text, text, text, text, text, text[], text, text, text[], text[], text, date, text) from public;
grant execute on function public.update_business(uuid, text, text, text, text, text, text[], text, text, text[], text[], text, date, text) to authenticated;
