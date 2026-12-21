# Campus Table — Open Seats

Campus Table is a Next.js and Supabase app for planning group meals. A host signs in with Google, creates a private table invitation, shares its link, and approves guest requests. Guests can track their requests in **My tables**.

## Run locally

```bash
npm ci
cp .env.example .env.local
npm run dev
```

Add the Supabase project URL and publishable key to `.env.local`, then open [http://localhost:3000](http://localhost:3000). The app uses Google OAuth through Supabase; allow the local and deployed app URLs in Supabase Auth redirect settings. The Google Cloud OAuth client must allow the Supabase callback URL. Keep provider secrets out of this repository. Invite links created on localhost only work on the same computer; deploy the app to a public URL before sharing them with other people.

## What works

- Search a typed location or use browser location to see nearby restaurants from OpenStreetMap via Photon.
- Choose **Host here** on a nearby restaurant to prefill a private table invitation.
- Create a plan with a time, party size, estimated price, and meetup theme; copy or share the invitation link. Plans stay private unless the host chooses to publish them in Explore.
- Browse published group plans, sign in with Google, confirm age eligibility, request a seat, and let the host accept or decline it.
- View hosted plans and guest requests in **My tables**. Status can be refreshed and also updates automatically.

Published group plans are real Supabase records. The separate meal idea cards use sample prices, times, and seat counts; they invite you to host a group plan, not request a seat. The restaurant page describes partner onboarding and does not claim live partner inventory. Nearby OpenStreetMap places are location based, but are not claimed as restaurant partners. Private table invitations organize guests only: they do not reserve a restaurant table or guarantee a menu price. The host should confirm those details with the venue.

## Database and pilot setup

`supabase/migrations` contains the schema, row level security policies, and transactional functions for campus listings and private invitations. The private table dashboard reads only plans hosted or requested by the signed-in user. Campus membership verification and partner offers require a trusted administrator and real partner agreements. Before a live campus pilot, verify students against an approved roster, establish venue terms, and run multi-account and concurrent seat-request tests.

The app uses a public Supabase key in the browser. Do not put a service role key or Google client secret in client code. The project is currently set to `noindex`.
