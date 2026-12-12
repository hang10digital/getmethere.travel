# Getmethere.travel

Plan trips in a fun way, plan them together, and borrow from trips other travellers actually took.
Web first, built with Expo so the same code later ships to iOS and Android.

## Run it

```bash
npm install
npm run web
```

The site talks to Supabase using the public settings in `.env`. Create an account with an email and password.

To work without Supabase, set `EXPO_PUBLIC_DEMO_MODE=true` in `.env`. The site then runs on sample trips stored in
your browser; sign in with any email or pick a demo account, and "Reset demo data" on the account page starts over.

## Supabase setup (once per project)

1. In the Supabase dashboard, open **SQL Editor** and run `supabase/migrations/20261212010000_baseline.sql` once (see `supabase/README.md`).
2. In **Authentication → URL Configuration**, set Site URL to `http://localhost:8081` and add
   `http://localhost:8081/**` to Redirect URLs. Add the live site's address here too once it's deployed.
3. For local testing, turn off **Authentication → Sign In / Providers → Email → Confirm email** so new accounts can
   sign in straight away. Turn it back on, and add your own SMTP provider under **Authentication → Emails**, before
   launch.

## Google Maps (optional)

Place pages and the item form use Google Places when `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` is set (in Vercel:
Project → Settings → Environment Variables, then redeploy). Enable **Places API (New)** and **Maps Embed API** on
the key and restrict it to the site's domains. We store only Google place ids; hours, phone, address and photos
load live, as Google's terms require. Without a key, place pages use Wikipedia and OpenStreetMap.

## What works today

- **Discover:** public trips ranked by likes and copies, with "Copy to my trips" and likes
- **My trips:** trips you own or co-plan; the Free plan stops at 2 owned trips
- **Trip page:** a trip starts with just a name. Add items in four categories (travel, stay, activity, other), each
  with subtypes. Dates and places fill in from the items; anything without a date sits under Ideas. Invite
  co-planners by email; set the trip to private, link-only or public; countdown to departure
- **Flights:** "Look up" fills in sample flight details from the flight number (`src/lib/flights.ts`).
  Swap that function for a real flight data API later
- **Place pages:** every hotel and activity in a trip links to `/places/<town>/<name>`: photos, description,
  hours and contact (with a Google key), a map, traveller star ratings, tips and the trips that include it.
  Shared places and ratings live in the `places` and `place_reviews` tables (`places.sql`)
- **Pricing:** Free (2 trips), Traveller $19/yr, Explorer $39/yr, Planner $99/yr. No payments yet; choosing a plan
  switches it in the demo

## Layout

| Path | What |
| --- | --- |
| `src/app/` | Screens (Expo Router: each file is a route) |
| `src/components/` | Shared UI |
| `src/lib/api.ts` | Everything the screens call: Supabase queries, or the demo store in demo mode |
| `src/lib/store.ts` | Client cache the screens read from; also the whole backend in demo mode |
| `src/lib/types.ts` | Trip, itinerary item and user types |
| `src/lib/plans.ts` | Plans, prices and trip limits |
| `supabase/migrations/` | Postgres schema with row-level security, ready for Supabase |

## Next up

1. Apple, Google and magic-link sign-in (email and password works today)
2. Profile editing and photo uploads
3. Place search and maps (Google Maps Platform)
4. Stripe yearly subscriptions
5. Real flight data API

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
