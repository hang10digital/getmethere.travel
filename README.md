# Getmethere.travel

Plan trips in a fun way, plan them together, and borrow from trips other travellers actually took.
Web first, built with Expo so the same code later ships to iOS and Android.

## Run it

```bash
npm install
npm run web
```

The site talks to Supabase using the public settings in `.env`. Sign in with your email and you'll get a
magic link (no password).

To work without Supabase, set `EXPO_PUBLIC_DEMO_MODE=true` in `.env`. The site then runs on sample trips stored in
your browser; sign in with any email or pick a demo account, and "Reset demo data" on the account page starts over.

## Supabase setup (once per project)

1. In the Supabase dashboard, open **SQL Editor** and run each file in `supabase/migrations/`, oldest first.
2. In **Authentication → URL Configuration**, set Site URL to `http://localhost:8081` and add
   `http://localhost:8081/**` to Redirect URLs. Add the live site's address here too once it's deployed.
3. Supabase's built-in email sender is rate-limited and meant for testing. Add your own SMTP provider under
   **Authentication → Emails** before real users sign up.

## What works today

- **Discover:** public trips ranked by likes and copies, with "Copy to my trips" and likes
- **My trips:** trips you own or co-plan; the Free plan stops at 2 owned trips
- **Trip page:** day-by-day itinerary with flights, hotels, transport and activities; invite co-planners by email;
  set the trip to private, link-only or public; countdown to departure
- **Flights:** "Look up" fills in sample flight details from the flight number (`src/lib/flights.ts`).
  Swap that function for a real flight data API later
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

1. Apple and Google sign-in (magic link works today)
2. Profile editing and photo uploads
3. Place search and maps (Google Maps Platform)
4. Stripe yearly subscriptions
5. Real flight data API

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
