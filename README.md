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
