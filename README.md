# Getmethere.travel

Plan trips in a fun way, plan them together, and borrow from trips other travellers actually took.
Web first, built with Expo so the same code later ships to iOS and Android.

## Run it

```bash
npm install
npm run web
```

The site runs entirely on demo data stored in your browser, so no accounts or keys are needed yet.
Sign in with any email, or pick a demo account. "Reset demo data" on the account page starts over.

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
| `src/lib/store.ts` | Demo data store; function names match what the Supabase version will expose |
| `src/lib/types.ts` | Trip, itinerary item and user types |
| `src/lib/plans.ts` | Plans, prices and trip limits |
| `supabase/migrations/` | Postgres schema with row-level security, ready for Supabase |

## Next up

1. Connect Supabase: create a project, run the migration, set the keys from `.env.example`, swap the store for Supabase calls
2. Apple, Google and magic-link sign-in
3. Place search and maps (Google Maps Platform)
4. Stripe yearly subscriptions
5. Real flight data API

## Checks

```bash
npx tsc --noEmit
npx expo lint
```
