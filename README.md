# Renewal — פורטל פינוי-בינוי

Resident portal for urban-renewal (Pinuy-Binuy) projects, with resident, developer and admin views.
Next.js 16, React 19, Three.js, backed by Supabase (Postgres + RLS). Data comes from Supabase when
`NEXT_PUBLIC_DATA_SOURCE=supabase`, otherwise from the mock data in `lib/mock/data.ts` (see [Supabase](#supabase-real-database)).
See [UI.md](./UI.md) for the screen spec and [PLAN.md](./PLAN.md) for the Supabase build plan.

## Deploy (Vercel)

Import the GitHub repo into Vercel (framework: Next.js) and add the env vars from the Supabase section below
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_DATA_SOURCE=supabase`).
`SUPABASE_DB_URL` is only needed locally for `npm run db:push`.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 → `/login`. The phone number is prefilled; the SMS code is always **123456**.
Pick the role (דייר / יזם / אדמין) on the login screen.

## Dev toolbar (bottom-left, `npm run dev` only)

| Control | Effect |
|---------|--------|
| Role | Jumps to that role's home: resident `/dashboard`, developer `/developer`, admin `/admin` |
| State | `unsigned` / `signed` — resident signing status · `empty` — no documents / residents · `loading` / `error` — resident page states |

The mock session is kept in `localStorage` (`renewal.mock-session`). Signing on `/sign` switches it to `signed`;
choose `unsigned` in the toolbar to sign again.

## Supabase (real database)

Every page reads through `lib/data/queries.ts` and writes through the server actions in `lib/data/actions.ts`.
`NEXT_PUBLIC_DATA_SOURCE` picks the source: `supabase` = the real database, `mock` (or unset) = `lib/mock/data.ts`.
After changing it, restart `npm run dev`.

`.env.local` (never committed):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...          # server only — bypasses RLS
SUPABASE_DB_URL=postgresql://...pooler.supabase.com:5432/postgres   # Connect → Session pooler; password URL-encoded
NEXT_PUBLIC_DATA_SOURCE=supabase
```

| Command | What it does |
|---------|--------------|
| `npm run db:push` | Applies new files in `supabase/migrations/` to the Supabase project |
| `npm run db:seed:generate` | Rebuilds `supabase/seed.sql` from `lib/mock/data.ts` |
| `npm run db:push:seed` | Migrations + seed. **The seed truncates and refills all tables** (demo data only) |

What's in the database: schema, triggers (signature % recalculated from residents; a signature marks the resident signed
and writes an audit event; new resident / stage change are logged) and RLS policies for resident / developer / admin.

**Demo notes**
- Login is still the mock OTP (`123456`); the server treats the demo resident (יוסי כהן, `050-1234567`) as logged in.
  The server uses the secret key, so RLS is enforced only for direct client access until Supabase Auth is wired in.
- Sign on `/sign` → dashboard goes 68% → 70% and the developer dashboard shows the event under "פעילות אחרונה".
- Dev toolbar → **↺ reset signature** undoes the demo signature so it can be signed again.
- If the network or Supabase fails during a demo: set `NEXT_PUBLIC_DATA_SOURCE=mock` and restart.

## Checks

```bash
npm run typecheck
npm run lint
npm run build && npm start   # production build on http://localhost:3000
```
