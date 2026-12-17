# Campus Table — Open Seats

A mobile-first Next.js and Supabase prototype for Swiggy Dineout's campus group dining concept. The default screen is a **simulated judging demo**; its sample identities, bookings, and transactions are fictional. Live actions require an authenticated, campus-verified adult account.

## Run

```bash
npm install
cp .env.example .env.local # add the project's publishable key
npm run dev
```

Open http://localhost:3000. No privileged Supabase key belongs in the browser. The project is set to `noindex`.

## Pilot setup

The SQL migration in `supabase/migrations` defines the schema, RLS, and transactional seat functions. Configure Supabase email auth, create a campus and partner offer through a trusted admin workflow, and verify campus memberships after checking the approved roster. The public demo intentionally does **not** grant itself verification, seed fictional users into production, charge payments, or claim inventory at a restaurant. Before a live pilot, assign a moderator, agree on restaurant billing and cutoff terms, configure email redirect URLs, and run multi-account concurrency and RLS checks.

## Product flow

Explore open seats → request → organizer reviews → guest confirms a meal → restaurant sees confirmed covers. Demo controls let judges step through those states. Prices use integer paise in the database and are displayed in rupees. The UI renders times in Asia/Kolkata.

## Location and Google sign-in

The location picker accepts a typed area/city or browser coordinates. Nearby restaurant names and distances are loaded from OpenStreetMap through the public Photon API and cached. These places are **not** Open Seats partners and have no implied offer, price, or availability. The separate concept demo remains fictional. For a production rollout, use a contracted places provider or hosted geocoder with a service guarantee.

Google sign-in uses Supabase `signInWithOAuth({ provider: 'google' })`. The Google provider is currently disabled in this Supabase project. To enable it, create a Google OAuth web client, add `https://gvjsbydjdbcdmrkyrkfb.supabase.co/auth/v1/callback` as an authorized redirect URI, enter the client ID and secret in Supabase Authentication → Providers → Google, and add your local/deployed app URL to Supabase redirect URLs. No Google client secret belongs in this repository.
