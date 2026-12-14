-- Business accounts for places (2026-12-14).
--
-- Owners and managers of a hotel, restaurant or sight claim its place page for free. Once verified, they
-- can add a description, their own photos and contact details. The paid business plan (about $19 a year)
-- adds a direct booking link, a stats page, and turns in the Featured spots on city pages.
--
-- * business_claims: one request to run a place's page. Verified one of two ways: a 6-digit code sent to
--   an email address on the place's own website domain (api/business-claim.ts sends it), or an admin
--   approves it in Admin → Businesses.
-- * businesses: a claimed place (one owner each). Every write goes through the functions below.
-- * place_events: how many times each place page was viewed, its links tapped, and its Featured card
--   shown or tapped, one row per place, day and kind. Counted for every place, so a new owner sees what
--   happened before they claimed it.
-- * Featured: paid businesses take turns at random (max one per section, picked in the app); never pay
--   to rank. Votes, saves and the order of every list are never touched by any of this.
--
-- Needs the baseline (places, hearts, itinerary_items, admins, admin_log). Safe to run more than once.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Claims ----------

create table if not exists public.business_claims (
  id uuid primary key default gen_random_uuid(),
  city_key text not null check (char_length(city_key) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9-]{1,120}$'),
  place_name text not null check (char_length(place_name) between 1 and 160),
  location text check (char_length(location) <= 120),
  category text check (category in ('stay', 'activity')),
  subtype text check (char_length(subtype) <= 40),
  user_id uuid not null references auth.users (id) on delete cascade,
  contact_name text not null check (char_length(contact_name) between 1 and 80),
  role text check (char_length(role) <= 60),
  phone text check (char_length(phone) <= 40),
  note text check (char_length(note) <= 1000),
  -- The email-code path: where the code went, its hash (never the code), and limits.
  work_email text check (char_length(work_email) <= 254),
  code_hash text check (char_length(code_hash) = 64),
  code_sent_at timestamptz,
  code_sends integer not null default 0,
  code_tries integer not null default 0,
  -- Whether the code went to the domain of the website we have on file (then the code alone approves).
  code_for_site boolean not null default false,
  -- They proved they read that address. Without a website on file, an admin still checks the domain is theirs.
  email_verified_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  verified_by text check (verified_by in ('email', 'admin')),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  reason text check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
create unique index if not exists business_claims_one_open on public.business_claims (city_key, slug, user_id) where status = 'pending';
create index if not exists business_claims_status on public.business_claims (status, created_at);
create index if not exists business_claims_user on public.business_claims (user_id);
alter table public.business_claims enable row level security;
-- Claimants read their own (the code hash is never selected by the app; it's useless without the code).
drop policy if exists "own claims" on public.business_claims;
create policy "own claims" on public.business_claims for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- ---------- Businesses ----------

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  city_key text not null check (char_length(city_key) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9-]{1,120}$'),
  name text not null check (char_length(name) between 1 and 160),
  location text check (char_length(location) <= 120),
  category text check (category in ('stay', 'activity')),
  subtype text check (char_length(subtype) <= 40),
  owner_id uuid references auth.users (id) on delete set null,
  status text not null default 'active' check (status in ('active', 'suspended')),
  plan text not null default 'free' check (plan in ('free', 'paid')),
  paid_until date,
  featured_ok boolean not null default true,
  about text check (char_length(about) <= 1000),
  booking_url text check (booking_url ~ '^https://' and char_length(booking_url) <= 600),
  website text check (website ~ '^https?://' and char_length(website) <= 600),
  phone text check (char_length(phone) <= 40),
  contact_email text check (char_length(contact_email) <= 254 and contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  photos text[] not null default '{}' check (cardinality(photos) <= 8),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (city_key, slug)
);
create index if not exists businesses_owner on public.businesses (owner_id);
create index if not exists businesses_city on public.businesses (city_key) where plan = 'paid';
alter table public.businesses enable row level security;
drop policy if exists "own businesses" on public.businesses;
create policy "own businesses" on public.businesses for select to authenticated using (owner_id = auth.uid() or public.is_admin());
-- The public sees a business through place_business() and featured_places() only.

-- Which section of a city page a place belongs to: stays, eat & drink (food, nightlife), or see & do.
create or replace function public.business_section(p_category text, p_subtype text) returns text
  language sql immutable as $$
  select case when p_category = 'stay' then 'stay' when p_subtype in ('food', 'nightlife') then 'eat' else 'do' end;
$$;

-- On the paid plan right now.
create or replace function public.business_is_paid(b public.businesses) returns boolean
  language sql stable as $$
  select b.status = 'active' and b.plan = 'paid' and (b.paid_until is null or b.paid_until >= current_date);
$$;

-- ---------- Views and taps ----------

create table if not exists public.place_events (
  city_key text not null,
  slug text not null,
  day date not null,
  kind text not null check (kind in ('view', 'booking_click', 'direct_click', 'website_click', 'phone_click', 'featured_view', 'featured_click')),
  n integer not null default 0,
  primary key (city_key, slug, day, kind)
);
create index if not exists place_events_day on public.place_events (day);
alter table public.place_events enable row level security;
-- No policies: read through business_stats(), written through log_place_event().

create or replace function public.log_place_event(p_key text, p_kind text) returns void
  language plpgsql volatile security definer set search_path = public as $$
declare
  c text := split_part(p_key, '/', 1);
  s text := substr(p_key, length(split_part(p_key, '/', 1)) + 2);
begin
  if p_kind not in ('view', 'booking_click', 'direct_click', 'website_click', 'phone_click', 'featured_view', 'featured_click') then return; end if;
  if char_length(c) not between 1 and 80 or s !~ '^[a-z0-9-]{1,120}$' then return; end if;
  insert into place_events (city_key, slug, day, kind, n) values (c, s, current_date, p_kind, 1)
  on conflict (city_key, slug, day, kind) do update set n = place_events.n + 1;
end;
$$;
revoke all on function public.log_place_event(text, text) from public;
grant execute on function public.log_place_event(text, text) to anon, authenticated;

-- ---------- Claiming ----------

-- The public facts about who runs a place, for its page. Claimed or not; the booking link only on paid.
-- A paused business shows nothing of its own (and can't be claimed by someone else meanwhile).
create or replace function public.place_business(p_key text) returns jsonb
  language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when b.status = 'active' then jsonb_build_object(
      'id', b.id, 'claimed', b.owner_id is not null, 'name', b.name, 'about', b.about, 'website', b.website,
      'phone', b.phone, 'contact_email', b.contact_email, 'photos', to_jsonb(b.photos),
      'paid', business_is_paid(b), 'booking_url', case when business_is_paid(b) then b.booking_url end,
      'mine', b.owner_id = auth.uid())
    else jsonb_build_object('id', b.id, 'claimed', b.owner_id is not null, 'paused', true, 'name', b.name, 'photos', '[]'::jsonb,
      'paid', false, 'mine', b.owner_id = auth.uid()) end
    from businesses b
    where b.city_key || '/' || b.slug = p_key
  ), jsonb_build_object('claimed', false, 'pending', exists (
    select 1 from business_claims c where c.city_key || '/' || c.slug = p_key and c.user_id = auth.uid() and c.status = 'pending')));
$$;
revoke all on function public.place_business(text) from public;
grant execute on function public.place_business(text) to anon, authenticated;

-- Start a claim. Returns its id. The place must not have an owner already.
create or replace function public.claim_place(
  p_key text, p_name text, p_location text, p_category text, p_subtype text,
  p_contact_name text, p_role text, p_phone text, p_note text
) returns uuid
  language plpgsql volatile security definer set search_path = public as $$
declare
  c text := split_part(p_key, '/', 1);
  s text := substr(p_key, length(split_part(p_key, '/', 1)) + 2);
  existing uuid;
  new_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  if s !~ '^[a-z0-9-]{1,120}$' or char_length(c) not between 1 and 80 then raise exception 'That place link isn''t right.'; end if;
  if p_category not in ('stay', 'activity') then raise exception 'Only hotels, restaurants and places to visit can be claimed.'; end if;
  if exists (select 1 from businesses b where b.city_key = c and b.slug = s and b.owner_id is not null) then
    raise exception 'Someone already runs this page. If that''s wrong, contact us through Help & support.';
  end if;
  select id into existing from business_claims where city_key = c and slug = s and user_id = auth.uid() and status = 'pending';
  if existing is not null then return existing; end if;
  if (select count(*) from business_claims where user_id = auth.uid() and status = 'pending') >= 5 then
    raise exception 'You have 5 claims waiting already. Finish or cancel one first.';
  end if;
  insert into business_claims (city_key, slug, place_name, location, category, subtype, user_id, contact_name, role, phone, note)
  values (c, s, left(trim(p_name), 160), nullif(left(trim(p_location), 120), ''), p_category, nullif(left(p_subtype, 40), ''),
          auth.uid(), left(trim(p_contact_name), 80), nullif(left(trim(p_role), 60), ''), nullif(left(trim(p_phone), 40), ''), nullif(left(trim(p_note), 1000), ''))
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.claim_place(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.claim_place(text, text, text, text, text, text, text, text, text) to authenticated;

create or replace function public.cancel_claim(p_claim uuid) returns void
  language sql volatile security definer set search_path = public as $$
  update business_claims set status = 'cancelled', decided_at = now()
  where id = p_claim and user_id = auth.uid() and status = 'pending';
$$;
revoke all on function public.cancel_claim(uuid) from public;
grant execute on function public.cancel_claim(uuid) to authenticated;

-- Turns an approved claim into the place's business (or hands an unowned one to this owner).
create or replace function public.approve_claim_internal(p_claim uuid, p_by text, p_admin uuid) returns uuid
  language plpgsql volatile security definer set search_path = public as $$
declare
  cl business_claims;
  bid uuid;
begin
  select * into cl from business_claims where id = p_claim for update;
  if cl.id is null or cl.status <> 'pending' then raise exception 'That claim isn''t waiting any more.'; end if;
  if exists (select 1 from businesses b where b.city_key = cl.city_key and b.slug = cl.slug and b.owner_id is not null and b.owner_id <> cl.user_id) then
    raise exception 'Someone else already runs this page.';
  end if;
  insert into businesses (city_key, slug, name, location, category, subtype, owner_id, phone, website)
  values (cl.city_key, cl.slug, cl.place_name, cl.location, cl.category, cl.subtype, cl.user_id, cl.phone,
          (select nullif(p.info -> 'osm' ->> 'website', '') from places p where p.city_key = cl.city_key and p.slug = cl.slug and (p.info -> 'osm' ->> 'website') ~ '^https?://' and char_length(p.info -> 'osm' ->> 'website') <= 600))
  on conflict (city_key, slug) do update set owner_id = excluded.owner_id, status = 'active', updated_at = now()
  returning id into bid;
  update business_claims set status = 'approved', verified_by = p_by, decided_by = p_admin, decided_at = now(), code_hash = null where id = cl.id;
  -- Anyone else waiting on the same place is told it's taken.
  update business_claims set status = 'rejected', decided_at = now(), reason = 'Another person verified as the owner first.'
  where city_key = cl.city_key and slug = cl.slug and status = 'pending' and id <> cl.id;
  return bid;
end;
$$;
revoke all on function public.approve_claim_internal(uuid, text, uuid) from public;

-- Called by api/business-claim.ts (service role) after it checked the email's domain and sent the code.
drop function if exists public.set_claim_code(uuid, text, text);
create or replace function public.set_claim_code(p_claim uuid, p_email text, p_hash text, p_for_site boolean) returns void
  language sql volatile security definer set search_path = public as $$
  update business_claims
  set work_email = left(lower(trim(p_email)), 254), code_hash = p_hash, code_sent_at = now(), code_sends = code_sends + 1,
      code_tries = 0, code_for_site = coalesce(p_for_site, false), email_verified_at = null
  where id = p_claim and status = 'pending';
$$;
revoke all on function public.set_claim_code(uuid, text, text, boolean) from public;
grant execute on function public.set_claim_code(uuid, text, text, boolean) to service_role;

-- The claimant types the code from the email. Five tries, 30 minutes. When the address was on the domain of
-- the place's website on file, that approves the claim: {"status": "approved", "business_id": ...}.
-- Otherwise it marks the email as verified for the admin who checks the claim: {"status": "email_verified"}.
-- A wrong code answers {"status": "wrong", "tries_left": n} instead of raising, so the try is counted.
drop function if exists public.confirm_claim_code(uuid, text);
create function public.confirm_claim_code(p_claim uuid, p_code text) returns jsonb
  language plpgsql volatile security definer set search_path = public as $$
declare
  cl business_claims;
begin
  select * into cl from business_claims where id = p_claim and user_id = auth.uid() for update;
  if cl.id is null or cl.status <> 'pending' then raise exception 'That claim isn''t waiting any more.'; end if;
  if cl.code_hash is null then raise exception 'Send yourself a code first.'; end if;
  if cl.code_sent_at < now() - interval '30 minutes' then raise exception 'That code has expired. Send a new one.'; end if;
  if cl.code_tries >= 5 then raise exception 'Too many tries. Send a new code.'; end if;
  if encode(extensions.digest(regexp_replace(coalesce(p_code, ''), '\D', '', 'g'), 'sha256'), 'hex') <> cl.code_hash then
    update business_claims set code_tries = code_tries + 1 where id = cl.id;
    return jsonb_build_object('status', 'wrong', 'tries_left', greatest(0, 4 - cl.code_tries));
  end if;
  if not cl.code_for_site then
    update business_claims set email_verified_at = now(), code_hash = null where id = cl.id;
    return jsonb_build_object('status', 'email_verified');
  end if;
  return jsonb_build_object('status', 'approved', 'business_id', approve_claim_internal(cl.id, 'email', null));
end;
$$;
revoke all on function public.confirm_claim_code(uuid, text) from public;
grant execute on function public.confirm_claim_code(uuid, text) to authenticated;

-- ---------- Owners ----------

create or replace function public.my_businesses() returns jsonb
  language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'businesses', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object('paid', business_is_paid(b)) order by b.name)
                            from businesses b where b.owner_id = auth.uid()), '[]'),
    'claims', coalesce((select jsonb_agg(jsonb_build_object(
                          'id', c.id, 'city_key', c.city_key, 'slug', c.slug, 'place_name', c.place_name, 'location', c.location,
                          'category', c.category, 'status', c.status, 'work_email', c.work_email, 'code_sent_at', c.code_sent_at,
                          'email_verified_at', c.email_verified_at,
                          'reason', c.reason, 'created_at', c.created_at) order by c.created_at desc)
                        from business_claims c where c.user_id = auth.uid() and c.status in ('pending', 'rejected')
                          and c.created_at > now() - interval '60 days'), '[]'));
$$;
revoke all on function public.my_businesses() from public;
grant execute on function public.my_businesses() to authenticated;

-- What an owner can change. The booking link is kept on any plan but only shown while paid.
create or replace function public.update_business(
  p_id uuid, p_about text, p_website text, p_phone text, p_contact_email text, p_booking_url text, p_photos text[]
) returns void
  language plpgsql volatile security definer set search_path = public as $$
declare
  b businesses;
begin
  select * into b from businesses where id = p_id;
  if b.id is null or (b.owner_id is distinct from auth.uid() and not is_admin()) then raise exception 'Only the owner can edit this.'; end if;
  if b.status <> 'active' then raise exception 'This business is paused. Contact us through Help & support.'; end if;
  if p_photos is not null and exists (select 1 from unnest(p_photos) u where u !~ '^https://' or char_length(u) > 600) then
    raise exception 'Photos must be uploaded here.';
  end if;
  update businesses set
    about = nullif(left(trim(p_about), 1000), ''),
    website = nullif(left(trim(p_website), 600), ''),
    phone = nullif(left(trim(p_phone), 40), ''),
    contact_email = nullif(left(lower(trim(p_contact_email)), 254), ''),
    booking_url = nullif(left(trim(p_booking_url), 600), ''),
    photos = coalesce(p_photos[1:8], '{}'),
    updated_at = now()
  where id = p_id;
end;
$$;
revoke all on function public.update_business(uuid, text, text, text, text, text, text[]) from public;
grant execute on function public.update_business(uuid, text, text, text, text, text, text[]) to authenticated;

-- Stats for one business, last p_days days. Paid: every number by day. Free: page views in the last 30 days only.
create or replace function public.business_stats(p_id uuid, p_days integer default 30) returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  b businesses;
  k text;
  days integer := least(greatest(coalesce(p_days, 30), 7), 365);
  since date;
  full_stats boolean;
  result jsonb;
begin
  select * into b from businesses where id = p_id;
  if b.id is null or (b.owner_id is distinct from auth.uid() and not is_admin()) then raise exception 'Only the owner can see these.'; end if;
  k := b.city_key || '/' || b.slug;
  full_stats := business_is_paid(b) or is_admin();
  if not full_stats then days := 30; end if;
  since := current_date - (days - 1);

  with
  ev as (select day, kind, n from place_events where city_key = b.city_key and slug = b.slug and day >= since),
  saves as (select (created_at at time zone 'UTC')::date as day, count(*)::integer as n from hearts
            where kind = 'place' and key = k and created_at >= since group by 1),
  adds as (
    select (i.created_at at time zone 'UTC')::date as day, count(*)::integer as n
    from itinerary_items i
    where i.category in ('stay', 'activity') and i.created_at >= since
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
    from generate_series(since, current_date, interval '1 day') d)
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

-- Paid businesses in a city that can take a Featured spot. The app picks one at random per section.
create or replace function public.featured_places(p_city text) returns table(
  key text, name text, category text, subtype text, location text, section text, about text, photo_url text
)
  language sql stable security definer set search_path = public as $$
  select b.city_key || '/' || b.slug, b.name, b.category, b.subtype, b.location, business_section(b.category, b.subtype),
         left(b.about, 160), coalesce(b.photos[1], p.photo_url)
  from businesses b left join places p on p.city_key = b.city_key and p.slug = b.slug
  where b.city_key = p_city and b.featured_ok and business_is_paid(b);
$$;
revoke all on function public.featured_places(text) from public;
grant execute on function public.featured_places(text) to anon, authenticated;

-- ---------- Paid plan ----------

-- No payments yet: the app shows "Coming soon". This records interest so admins can follow up.
create table if not exists public.business_upgrade_requests (
  business_id uuid primary key references public.businesses (id) on delete cascade,
  requested_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.business_upgrade_requests enable row level security;

create or replace function public.request_business_upgrade(p_id uuid) returns void
  language plpgsql volatile security definer set search_path = public as $$
begin
  if not exists (select 1 from businesses where id = p_id and owner_id = auth.uid()) then raise exception 'Only the owner can do this.'; end if;
  insert into business_upgrade_requests (business_id, requested_by) values (p_id, auth.uid()) on conflict do nothing;
end;
$$;
revoke all on function public.request_business_upgrade(uuid) from public;
grant execute on function public.request_business_upgrade(uuid) to authenticated;

-- ---------- Admin ----------

create or replace function public.admin_business_claims(p_status text default 'pending') returns jsonb
  language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'city_key', c.city_key, 'slug', c.slug, 'place_name', c.place_name, 'location', c.location, 'category', c.category,
      'contact_name', c.contact_name, 'role', c.role, 'phone', c.phone, 'note', c.note, 'work_email', c.work_email,
      'code_sent_at', c.code_sent_at, 'email_verified_at', c.email_verified_at, 'code_for_site', c.code_for_site, 'status', c.status, 'verified_by', c.verified_by, 'reason', c.reason,
      'decided_at', c.decided_at, 'created_at', c.created_at,
      'user_id', c.user_id, 'user_name', pr.name, 'user_email', u.email,
      'website', (select p.info -> 'osm' ->> 'website' from places p where p.city_key = c.city_key and p.slug = c.slug),
      'owned_by_other', exists (select 1 from businesses b where b.city_key = c.city_key and b.slug = c.slug and b.owner_id is not null and b.owner_id <> c.user_id))
      order by c.created_at desc)
    from business_claims c left join profiles pr on pr.id = c.user_id left join auth.users u on u.id = c.user_id
    where p_status = 'all' or c.status = p_status
  ), '[]');
end;
$$;
revoke all on function public.admin_business_claims(text) from public;
grant execute on function public.admin_business_claims(text) to authenticated;

create or replace function public.admin_decide_claim(p_claim uuid, p_approve boolean, p_reason text default null) returns void
  language plpgsql volatile security definer set search_path = public as $$
declare
  cl business_claims;
begin
  perform require_admin();
  select * into cl from business_claims where id = p_claim;
  if cl.id is null or cl.status <> 'pending' then raise exception 'That claim isn''t waiting any more.'; end if;
  if p_approve then
    perform approve_claim_internal(cl.id, 'admin', auth.uid());
  else
    update business_claims set status = 'rejected', decided_by = auth.uid(), decided_at = now(), reason = nullif(left(trim(p_reason), 500), '')
    where id = cl.id;
  end if;
  insert into admin_log (admin_id, action, target_user, detail)
  values (auth.uid(), case when p_approve then 'business_claim_approved' else 'business_claim_rejected' end, cl.user_id,
          cl.place_name || coalesce(' · ' || nullif(trim(p_reason), ''), ''));
end;
$$;
revoke all on function public.admin_decide_claim(uuid, boolean, text) from public;
grant execute on function public.admin_decide_claim(uuid, boolean, text) to authenticated;

create or replace function public.admin_businesses(p_search text default '') returns jsonb
  language plpgsql stable security definer set search_path = public as $$
begin
  perform require_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(b) || jsonb_build_object(
      'paid', business_is_paid(b), 'owner_name', pr.name, 'owner_email', u.email,
      'upgrade_requested_at', r.created_at,
      'views_30', coalesce((select sum(n) from place_events e where e.city_key = b.city_key and e.slug = b.slug and e.kind = 'view' and e.day > current_date - 30), 0))
      order by r.created_at desc nulls last, b.created_at desc)
    from businesses b
    left join profiles pr on pr.id = b.owner_id
    left join auth.users u on u.id = b.owner_id
    left join business_upgrade_requests r on r.business_id = b.id
    where coalesce(trim(p_search), '') = '' or b.name ilike '%' || trim(p_search) || '%' or b.city_key ilike '%' || trim(p_search) || '%' or u.email ilike '%' || trim(p_search) || '%'
  ), '[]');
end;
$$;
revoke all on function public.admin_businesses(text) from public;
grant execute on function public.admin_businesses(text) to authenticated;

-- Plan, paid-until date, paused or active, whether it can be Featured, and removing the owner.
create or replace function public.admin_set_business(
  p_id uuid, p_plan text, p_paid_until date, p_status text, p_featured_ok boolean, p_remove_owner boolean default false
) returns void
  language plpgsql volatile security definer set search_path = public as $$
declare
  b businesses;
begin
  perform require_admin();
  select * into b from businesses where id = p_id;
  if b.id is null then raise exception 'Business not found.'; end if;
  update businesses set
    plan = coalesce(p_plan, plan),
    paid_until = case when coalesce(p_plan, plan) = 'free' then null else coalesce(p_paid_until, paid_until) end,
    status = coalesce(p_status, status),
    featured_ok = coalesce(p_featured_ok, featured_ok),
    owner_id = case when p_remove_owner then null else owner_id end,
    updated_at = now()
  where id = p_id;
  if coalesce(p_plan, b.plan) = 'paid' then delete from business_upgrade_requests where business_id = p_id; end if;
  insert into admin_log (admin_id, action, target_user, detail)
  values (auth.uid(), 'business_updated', b.owner_id,
          b.name || ' · ' || concat_ws(', ', 'plan ' || coalesce(p_plan, b.plan), 'until ' || p_paid_until::text, coalesce(p_status, b.status),
                                      case when p_featured_ok = false then 'not featured' end, case when p_remove_owner then 'owner removed' end));
end;
$$;
revoke all on function public.admin_set_business(uuid, text, date, text, boolean, boolean) from public;
grant execute on function public.admin_set_business(uuid, text, date, text, boolean, boolean) to authenticated;
