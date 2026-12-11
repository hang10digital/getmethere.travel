-- Getmethere.travel: traveller ratings for airport lounges. Paste into Supabase SQL Editor and click Run.
-- Safe to run more than once.
--
-- One rating (1 to 5 stars) per person per lounge, with an optional short note. Ratings are public
-- (anyone can read them); only you can add, change or remove your own. Lounge ids come from the app's
-- built-in lounge list (e.g. 'san-chase-sapphire-lounge-by-the-club-terminal-2').

create table if not exists public.lounge_reviews (
  lounge_id text not null check (lounge_id ~ '^[a-z0-9-]{3,120}$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (lounge_id, user_id)
);

create index if not exists lounge_reviews_lounge on public.lounge_reviews (lounge_id, updated_at desc);

alter table public.lounge_reviews enable row level security;

drop policy if exists "anyone can read lounge ratings" on public.lounge_reviews;
create policy "anyone can read lounge ratings" on public.lounge_reviews for select to anon, authenticated using (true);

drop policy if exists "rate lounges as yourself" on public.lounge_reviews;
create policy "rate lounges as yourself" on public.lounge_reviews for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "change your own rating" on public.lounge_reviews;
create policy "change your own rating" on public.lounge_reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "remove your own rating" on public.lounge_reviews;
create policy "remove your own rating" on public.lounge_reviews for delete to authenticated using (user_id = auth.uid());

grant select on public.lounge_reviews to anon, authenticated;
grant insert, update, delete on public.lounge_reviews to authenticated;

-- Sample ratings from the sample travellers (only if those accounts exist). They are removed
-- automatically when the sample travellers are deleted.
insert into public.lounge_reviews (lounge_id, user_id, rating, note, created_at, updated_at)
select v.lounge_id, v.user_id::uuid, v.rating::smallint, v.note, v.created_at, v.updated_at from (values
  ('san-chase-sapphire-lounge-by-the-club-terminal-2', '05087503-6b91-5768-bd0c-b0a712a07f36', 5, 'Best way to start a trip out of San Diego. Order the breakfast tacos and grab a seat by the windows.', now() - interval '6 days', now() - interval '6 days'),
  ('san-chase-sapphire-lounge-by-the-club-terminal-2', 'c976764f-92a1-541a-b2c0-8e6de40ee96f', 4, 'Really good food for the size. Gets busy before the morning bank of flights.', now() - interval '20 days', now() - interval '20 days'),
  ('san-airspace-lounge-terminal-2', '28f1465b-7ff3-50d2-a489-4758a688b2fb', 3, 'Small and simple, but quieter than the gate and the coffee is fine.', now() - interval '34 days', now() - interval '34 days'),
  ('san-united-club-terminal-2', '1033bc1c-7e29-56d8-aa5c-a4057db5a036', 3, 'Fine for a quick drink. Kids were happy with the snacks.', now() - interval '41 days', now() - interval '41 days'),
  ('lax-the-centurion-lounge-tom-bradley-international', '05087503-6b91-5768-bd0c-b0a712a07f36', 5, 'Worth getting to the airport early for. Great cocktails and the hot food is a real meal.', now() - interval '3 days', now() - interval '3 days'),
  ('lax-the-centurion-lounge-tom-bradley-international', '606b4d22-716a-56a2-b19f-23ec836cb332', 4, 'Lovely before the long flight home. Expect a line at peak times.', now() - interval '15 days', now() - interval '15 days'),
  ('lax-star-alliance-lounge-tom-bradley-international', 'a504521f-1dfb-59c1-b542-62712c40953b', 5, 'The terrace is a nice surprise. Calm before my ANA flight.', now() - interval '27 days', now() - interval '27 days'),
  ('lax-qantas-business-lounge-tom-bradley-international', '606b4d22-716a-56a2-b19f-23ec836cb332', 4, 'Solid dinner before the overnight to Sydney. Showers were spotless.', now() - interval '12 days', now() - interval '12 days'),
  ('jfk-chase-sapphire-lounge-terminal-4', '28f1465b-7ff3-50d2-a489-4758a688b2fb', 5, 'My favourite at JFK. Proper sit-down food and room to spread out.', now() - interval '9 days', now() - interval '9 days'),
  ('jfk-the-centurion-lounge-terminal-4', '28f1465b-7ff3-50d2-a489-4758a688b2fb', 4, 'Good food, can feel crowded in the evening.', now() - interval '48 days', now() - interval '48 days'),
  ('lhr-british-airways-galleries-club-terminal-5', '214087b0-09fa-520b-a4e9-b48888e3d77b', 4, 'Big and reliable. Head to the quieter end away from the main bar.', now() - interval '18 days', now() - interval '18 days'),
  ('lhr-cathay-pacific-lounge-terminal-3', '214087b0-09fa-520b-a4e9-b48888e3d77b', 5, 'The noodle bar is the reason to fly from Terminal 3.', now() - interval '30 days', now() - interval '30 days'),
  ('hnd-ana-lounge-terminal-3', 'a504521f-1dfb-59c1-b542-62712c40953b', 5, 'Fresh noodles, great beer machine and very quiet. Classic Japan.', now() - interval '22 days', now() - interval '22 days'),
  ('syd-qantas-international-business-lounge-terminal-1-international', '606b4d22-716a-56a2-b19f-23ec836cb332', 4, 'Good coffee and a view of the planes. Busy before the evening US departures.', now() - interval '8 days', now() - interval '8 days'),
  ('lis-ana-lounge-terminal-1', 'b0d60a0f-d7ee-53bb-aba3-4b51af45118a', 3, 'Basic but handy before a long flight. Pastéis de nata in the morning.', now() - interval '11 days', now() - interval '11 days'),
  ('lis-tap-premium-lounge-terminal-1', 'b0d60a0f-d7ee-53bb-aba3-4b51af45118a', 4, 'Nice Portuguese wines and snacks. Can be busy at lunchtime.', now() - interval '25 days', now() - interval '25 days')
) as v(lounge_id, user_id, rating, note, created_at, updated_at)
where exists (select 1 from public.profiles p where p.id = v.user_id::uuid)
on conflict (lounge_id, user_id) do nothing;
