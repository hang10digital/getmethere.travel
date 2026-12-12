-- Lists: travellers' own "Top 10 breakfast spots in San Diego" style lists, which are also how guides
-- work (an intro, a note on each place). See src/lib/lists.ts.
--
-- * A list belongs to one person and one city. Its items point at existing place pages by their place
--   key ("san diego/cafe-coyote"), so a list never creates a new place.
-- * Public lists can be read by anyone (unless the owner is suspended); private ones only by the owner.
-- * Only the owner can write a list or its items.
--
-- * thing_stats(): a place's hearts now count people who hearted it or put it on a list, once each.
--
-- Run after plan-places.sql. Safe to run more than once.

create table if not exists public.lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  city_key text not null check (char_length(city_key) between 1 and 80),
  title text not null check (char_length(title) between 1 and 120),
  intro text check (char_length(intro) <= 4000),
  ranked boolean not null default true,
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.list_items (
  list_id uuid not null references public.lists (id) on delete cascade,
  place_key text not null check (char_length(place_key) between 3 and 220),
  position smallint not null check (position between 0 and 99),
  name text not null check (char_length(name) between 1 and 160),
  category text check (category in ('stay', 'activity')),
  subtype text check (char_length(subtype) <= 40),
  location text check (char_length(location) <= 120),
  photo_url text check (char_length(photo_url) <= 1000),
  note text check (char_length(note) <= 1000),
  primary key (list_id, place_key)
);

create index if not exists lists_city on public.lists (city_key, updated_at desc) where visibility = 'public';
create index if not exists lists_owner on public.lists (owner_id, updated_at desc);
create index if not exists list_items_place on public.list_items (place_key);

-- At most 50 places on a list, and 100 lists per person.
create or replace function public.list_limits() returns trigger
language plpgsql security definer set search_path to '' as $$
begin
  if tg_table_name = 'lists' then
    if (select count(*) from public.lists l where l.owner_id = new.owner_id) >= 100 then
      raise exception 'You can have up to 100 lists.';
    end if;
  elsif (select count(*) from public.list_items i where i.list_id = new.list_id) >= 50 then
    raise exception 'A list can hold up to 50 places.';
  end if;
  return new;
end;
$$;

drop trigger if exists lists_limit on public.lists;
create trigger lists_limit before insert on public.lists for each row execute function public.list_limits();
drop trigger if exists list_items_limit on public.list_items;
create trigger list_items_limit before insert on public.list_items for each row execute function public.list_limits();

-- Who can see a list: its owner, or anyone when it's public and the owner isn't suspended.
create or replace function public.can_view_list(p_list uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.lists l
    where l.id = p_list
      and (l.owner_id = auth.uid()
           or (l.visibility = 'public' and l.owner_id not in (select public.suspended_user_ids())))
  )
$$;

create or replace function public.owns_list(p_list uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.lists l where l.id = p_list and l.owner_id = auth.uid())
$$;

alter table public.lists enable row level security;
alter table public.list_items enable row level security;

drop policy if exists "see lists" on public.lists;
create policy "see lists" on public.lists for select to anon, authenticated
  using (owner_id = auth.uid() or (visibility = 'public' and owner_id not in (select public.suspended_user_ids())));
drop policy if exists "make lists" on public.lists;
create policy "make lists" on public.lists for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "change own lists" on public.lists;
create policy "change own lists" on public.lists for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "delete own lists" on public.lists;
create policy "delete own lists" on public.lists for delete to authenticated using (owner_id = auth.uid());

drop policy if exists "see list items" on public.list_items;
create policy "see list items" on public.list_items for select to anon, authenticated using (public.can_view_list(list_id));
drop policy if exists "add list items" on public.list_items;
create policy "add list items" on public.list_items for insert to authenticated with check (public.owns_list(list_id));
drop policy if exists "change list items" on public.list_items;
create policy "change list items" on public.list_items for update to authenticated using (public.owns_list(list_id)) with check (public.owns_list(list_id));
drop policy if exists "remove list items" on public.list_items;
create policy "remove list items" on public.list_items for delete to authenticated using (public.owns_list(list_id));

grant select on public.lists, public.list_items to anon, authenticated;
grant insert, update, delete on public.lists, public.list_items to authenticated;
grant execute on function public.can_view_list(uuid), public.owns_list(uuid) to anon, authenticated;

-- Replaces a list's places in one go (the editor saves the whole list), and bumps updated_at.
create or replace function public.save_list_items(p_list uuid, p_items jsonb) returns void
language plpgsql security invoker set search_path to '' as $$
begin
  if not public.owns_list(p_list) then
    raise exception 'Not your list.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'A list can hold up to 50 places.';
  end if;
  delete from public.list_items where list_id = p_list;
  insert into public.list_items (list_id, place_key, position, name, category, subtype, location, photo_url, note)
  select p_list, x.place_key, (x.n - 1)::smallint, x.name, x.category, x.subtype, x.location, x.photo_url, nullif(trim(x.note), '')
  from rows from (jsonb_to_recordset(p_items)
       as (place_key text, name text, category text, subtype text, location text, photo_url text, note text)) with ordinality
       as x(place_key, name, category, subtype, location, photo_url, note, n)
  on conflict (list_id, place_key) do nothing;
  update public.lists set updated_at = now() where id = p_list;
end;
$$;

grant execute on function public.save_list_items(uuid, jsonb) to authenticated;


-- A place's heart count (thing_stats) now counts people who hearted it OR put it on any of their lists,
-- once each. Otherwise the same as plan-places.sql.
create or replace function public.thing_stats(p_kind text, p_keys text[])
returns table(key text, hearts integer, trips integer, rating numeric, ratings integer)
language plpgsql stable security definer
set search_path to ''
as $_$
declare
  keys text[] := p_keys[1:300];
  trips_q text;
  reviews_q text := 'select null::text as key, null::numeric as avg, 0 as n where false';
  -- Hearts: one per person. For places, putting it on one of your lists counts as a heart too.
  hearts_q text := $q$select h.key, count(*)::integer as n from public.hearts h where h.kind = $2 and h.key = any($1) group by h.key$q$;
begin
  if p_kind not in ('place', 'lounge') or keys is null then
    return;
  end if;

  if p_kind = 'place' then
    hearts_q := $q$
      select u.key, count(distinct u.user_id)::integer as n
      from (
        select h.key, h.user_id from public.hearts h where h.kind = 'place' and h.key = any($1)
        union
        select i.place_key, l.owner_id from public.list_items i join public.lists l on l.id = i.list_id where i.place_key = any($1)
      ) u
      group by u.key $q$;
    trips_q := $q$
      select p.key, count(distinct p.trip_id)::integer as n
      from (
        select i.trip_id,
               coalesce(public.place_city_key(i.details ->> 'location'), 'anywhere') || '/' ||
                 public.place_slug(coalesce(nullif(trim(i.details ->> 'placeName'), ''), i.title)) as key
        from public.itinerary_items i
        where i.category in ('stay', 'activity')
          and coalesce(i.details ->> 'idea', 'false') <> 'true'
      ) p
      where p.key = any($1)
      group by 1 $q$;
    if to_regclass('public.place_reviews') is not null then
      reviews_q := $q$
        select r.city_key || '/' || r.slug as key, round(avg(r.rating), 1) as avg, count(*)::integer as n
        from public.place_reviews r where (r.city_key || '/' || r.slug) = any($1) group by 1 $q$;
    end if;
  else
    trips_q := $q$
      select i.details ->> 'loungeId' as key, count(distinct i.trip_id)::integer as n
      from public.itinerary_items i
      where i.details ? 'loungeId' and (i.details ->> 'loungeId') = any($1)
      group by 1 $q$;
    if to_regclass('public.lounge_reviews') is not null then
      reviews_q := $q$
        select r.lounge_id as key, round(avg(r.rating), 1) as avg, count(*)::integer as n
        from public.lounge_reviews r where r.lounge_id = any($1) group by 1 $q$;
    end if;
  end if;

  return query execute format($q$
    with k as (select distinct x as key from unnest($1) as x where x is not null),
         h as (%s),
         t as (%s),
         r as (%s)
    select k.key, coalesce(h.n, 0), coalesce(t.n, 0), r.avg, coalesce(r.n, 0)
    from k left join h on h.key = k.key left join t on t.key = k.key left join r on r.key = k.key
  $q$, hearts_q, trips_q, reviews_q) using keys, p_kind;
end;
$_$;
