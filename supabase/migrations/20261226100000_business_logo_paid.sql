-- Business plan ($20/yr per listing): a logo on the page and on Featured cards is a paid perk.
-- A logo already uploaded on a free listing stays saved but is hidden publicly until the listing is paid.
-- Safe to run more than once. Needs business-owner-page.sql first.
create or replace function public.place_business(p_key text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when b.status = 'active' then jsonb_build_object(
      'id', b.id, 'claimed', b.owner_id is not null, 'name', b.name, 'about', b.about, 'website', b.website,
      'phone', b.phone, 'contact_email', b.contact_email, 'photos', to_jsonb(b.photos),
      'cover_photo', b.cover_photo, 'logo_url', case when business_is_paid(b) then b.logo_url end,
      'highlights', to_jsonb(b.highlights), 'hours', to_jsonb(b.hours),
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

-- Featured places are always paid, so their logo shows.
