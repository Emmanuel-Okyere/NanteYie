# Hearse booking

Two apps that share one database:

| Folder | What it is | On this computer |
| --- | --- | --- |
| `apps/web` | The families' website: prices, booking, payment, their account | http://localhost:3300 |
| `apps/admin` | Staff only: bookings, payments, hearses, places, staff, settings | http://localhost:3301 |
| `packages/core` | What both use: database, prices, booking rules, sign-in, forms, styles | |

Next.js 16, Prisma on Neon Postgres, Tailwind 4. Storage, email and SMS work as in StewardFlow.

## Run it

```bash
npm install
cp .env.example .env.local   # one file for both apps: set DATABASE_URL and AUTH_SECRET (openssl rand -hex 32)
npm run db:deploy        # creates the tables
npm run db:seed          # optional: the silver van, plus hidden example hearses and services
npm run dev:web          # the website
npm run dev:admin        # the admin, in a second terminal
```

Open the admin once to create the owner's account. **The example prices are made up.** Set your own under Hearses.

With one hearse shown, the site asks families to choose a day. Show a second one under Hearses and the choice of hearse returns by itself.

## Go live (Vercel + Neon)

One GitHub repository, two Vercel projects.

1. Create a Neon project and copy its pooled connection string.
2. Push this folder to a private GitHub repository.
3. In Vercel, import the repository **twice**. Leave the build settings alone and change only **Root Directory**:
   - the website: `apps/web`
   - the admin: `apps/admin`
4. Add the settings from `.env.example` to **both** projects with the same values. The exceptions:

   | Setting | Website | Admin |
   | --- | --- | --- |
   | `AUTH_SECRET` | its own value | a different value |
   | `SETUP_CODE` | leave out | required |
   | everything else | same | same |

   `APP_ORIGIN` is the website's address and `ADMIN_ORIGIN` is the admin's, in both projects. Links in messages use them.
5. Deploy both. Each build updates the tables first, and it is safe for them to run together.
6. Open the admin's address, enter the setup code and create the owner's account.
7. In Paystack, set the webhook to `https://<the website>/api/paystack/webhook`. Test with `sk_test_…` before using `sk_live_…`.

Set `DATABASE_URL` for Vercel's **Production** environment only, or give Preview its own Neon branch. Otherwise a preview build changes the live tables.

## How it works

- **Sign-in:** 15-minute JWT access tokens and 30-day refresh tokens that change on each use. Browsers keep them in httpOnly cookies. Apps send `Authorization: Bearer <accessToken>`.
  `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, and `GET /api/auth/me`.
- **Two sign-ins:** each app has its own cookies, tokens and sessions, so a website sign-in never opens the admin. Customer accounts are refused there, and only the owner can add staff. Staff and customers share one accounts table, so a password change applies in both.
- **Roles:** `CUSTOMER`, `STAFF`, `OWNER` (also places, settings and staff).
- **Double booking:** each hearse is one vehicle, and the database allows one booking per hearse per day.
- **Holds:** an unpaid booking holds its date for 45 minutes, or 48 hours when online payment is off. Change both in Settings → Booking and distance, along with the deposit, notice, longest booking and how distance is counted.
- **Price:** day price × days, plus a rate per km beyond the included distance, plus services (`packages/core/src/lib/quote.ts`). The server works out the road distance itself (`packages/core/src/lib/maps.ts`) and remembers it, so the price shown is the price charged. If the map service is down, it uses straight-line distance × 1.3 and marks the booking as estimated.
- **Maps:** place search (Photon), road distance (OSRM) and map pictures come from free OpenStreetMap services by default. These are for light use, so set `PLACES_URL`, `ROUTING_URL` and `NEXT_PUBLIC_MAP_TILES` before the site gets busy. "Use my location" works only on https or localhost.
- **Words:** the home page text, questions and sections are in Settings → Home page words. The standard words are in `packages/core/src/lib/wording.ts`.
- **Files:** images go to Cloudinary, PDFs to Vercel Blob, and to the database when those aren't set. Family documents open only for that family and staff.

## Tests

`npm test` uses the database in `.env.local` and refuses to run unless it is on this computer.
