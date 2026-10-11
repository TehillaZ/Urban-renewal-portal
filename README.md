# Renewal — פורטל פינוי-בינוי

Resident portal for urban-renewal (Pinuy-Binuy) projects, with resident, developer and admin views.
Next.js 16, React 19, Three.js, backed by Supabase (Postgres + RLS). Data comes from Supabase when
`NEXT_PUBLIC_DATA_SOURCE=supabase`, otherwise from the mock data in `lib/mock/data.ts` (see [Supabase](#supabase-real-database)).
See [UI.md](./UI.md) for the screen spec and [PLAN.md](./PLAN.md) for the Supabase build plan.

## Deploy (Vercel)

Import the GitHub repo into Vercel (framework: Next.js) and add the env vars from the Supabase section below
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_DATA_SOURCE=supabase`,
`RESEND_API_KEY` and, once you have a domain, `EMAIL_FROM`).
`SUPABASE_DB_URL` is only needed locally for `npm run db:push`.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000 → `/login`. With Supabase: log in with a registered email (see [Login](#login-supabase-auth-email-code)).
In mock mode the phone number is prefilled, the SMS code is always **123456** and you pick the role (דייר / יזם / אדמין) on the login screen.

## Dev toolbar (bottom-left, `npm run dev` only)

| Control | Effect |
|---------|--------|
| Role (mock mode) | Jumps to that role's home: resident `/dashboard`, developer `/developer`, admin `/admin` |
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
RESEND_API_KEY=re_...                            # login emails (see Login below)
```

| Command | What it does |
|---------|--------------|
| `npm run db:push` | Applies new files in `supabase/migrations/` to the Supabase project |
| `npm run db:seed:generate` | Rebuilds `supabase/seed.sql` from `lib/mock/data.ts` |
| `npm run db:push:seed` | Migrations + seed. **The seed truncates and refills all tables** (demo data only; resident emails are cleared, `staff` is kept) |
| `npm run user:add -- <email> <role> [phone]` | Registers an email that may log in (see below) |

What's in the database: schema, triggers (signature % recalculated from residents; a signature marks the resident signed
and writes an audit event; new resident / stage change are logged) and RLS policies for resident / developer / admin.

## Login (Supabase Auth, email code)

With `NEXT_PUBLIC_DATA_SOURCE=supabase` the login screen asks for an email and sends a one-time code (the email also has a
link). Only registered emails can log in, and the role comes from the database:

| Role | Where the email is registered |
|------|-------------------------------|
| resident | `residents.email` — the developer fills it in when adding a resident, or `npm run user:add -- <email> resident <phone>` |
| developer | `staff` table — an admin adds it in **צוות והרשאות** (`/admin/staff`) with its company, or `npm run user:add -- <email> developer` (first company) |
| admin | `staff` table — added in `/admin/staff`, or `npm run user:add -- <email> admin` (needed for the very first admin) |

Tip: Gmail ignores `+anything`, so `you+dev@gmail.com` and `you+resident@gmail.com` reach your inbox but are separate logins.

On first login the server links the auth user (`profiles` row + `residents.user_id`, see `lib/auth/session.ts`).
`proxy.ts` sends logged-out visitors to `/login` and keeps each role on its own screens; pages query Supabase as the
logged-in user, so RLS decides what each one sees. The secret key is only used for the login allow-list, linking, and
the dev-toolbar signature reset.

**Login emails are sent by the app through [Resend](https://resend.com)**, not by Supabase: Supabase creates the
one-time code (admin `generateLink`, nothing sent) and `lib/email/templates.ts` renders the Hebrew email with the code and
a login link. (Editing Supabase's own email templates needs the Pro plan.)

```env
RESEND_API_KEY=re_...                          # resend.com → API Keys
EMAIL_FROM="Renewal <login@your-domain.com>"   # optional; default onboarding@resend.dev
```

- Sending is rate-limited (`login_code_requests` table): one code per email per minute, 5 per email per hour, and
  80 login emails per day for the whole app (Resend free plan: 100/day, 3,000/month). Unregistered emails never get one.
- Until a domain is verified in Resend, `onboarding@resend.dev` can only send to the email of the Resend account
  owner. To log in with any address, verify a domain in Resend (DNS records) and set `EMAIL_FROM` on it.
  In `npm run dev`, if Resend refuses to send, the code (and link) is printed in the dev-server terminal instead.
- Without `RESEND_API_KEY` the app falls back to Supabase's built-in email: link only (no code), a few emails per hour.
  The link needs Supabase → Authentication → **URL Configuration** → Redirect URLs `http://localhost:3000/**`
  (and your Vercel URL).

**No-code demo login** (for presentations): emails in `DEMO_LOGIN_EMAILS` pick a role (resident / developer / admin) and
enter without a code — only until `DEMO_LOGIN_UNTIL` (ISO date-time, e.g. `2026-10-12T23:59:00+03:00`); without a valid
date it's off. Anyone who types the email gets in, so set it in Vercel just for the presentation (`lib/auth/demoLogin.ts`).

**Personal login links** (no email needed): developer → residents → ··· → "קישור כניסה (וואטסאפ)", or admin → צוות והרשאות →
same item for staff. The link is sent by WhatsApp/SMS; opening it shows a "כניסה לפורטל" button (so link previews don't use
it up) and one click logs the person in. A link works once, expires after 7 days, and a new link cancels the previous one;
only its SHA-256 hash is stored (`login_links`, `lib/auth/loginLinks.ts`). Useful while Resend can only email the owner.

**Project emails** (`lib/email/notify.ts`, templates in `lib/email/templates.ts`) — resident invitation, project-stage
update, signature request/reminder, signature confirmation + developer alert. They follow the company's notification
switches (developer → הגדרות), go out after the action has answered, and each send is logged as an `email` event
(who got it, who didn't and why) that shows in the developer's activity list. They share the daily cap with login codes
(90/day in total, login codes first).

```env
EMAIL_ONLY_TO=you@gmail.com   # while there is no verified domain: only this address gets project emails
```

Set `EMAIL_ONLY_TO` (in Vercel too) to the Resend account owner's email until a domain is verified; other recipients are
then logged as "not sent (no domain)" instead of being refused by Resend. Remove it once `EMAIL_FROM` is on a verified
domain, and everyone gets their emails.

**Picking a role at login (demo)**
Emails listed in `MULTI_ROLE_EMAILS` (comma-separated, set in Vercel and/or `.env.local`) get a "היכנס בתור" picker
(resident / developer / admin) next to the code field. The pick is applied after the code is verified: developer/admin
upsert the `staff` row (developer → first company); resident removes it and uses the email's resident row, or takes the
first unsigned resident with no email. One role at a time per email: log out and log in again to switch.

**Demo notes**
- Sign on `/sign` as a resident → the project % goes up and the developer dashboard shows the event under "פעילות אחרונה".
- Dev toolbar → **↺ reset signature** (logged in as a resident) undoes your signature so it can be signed again.
- If the network or Supabase fails during a demo: set `NEXT_PUBLIC_DATA_SOURCE=mock` and restart — mock mode keeps the
  old demo login (code `123456`, role picked on the login screen).

## 3D models

The standard apartment types (`lib/apartment/layouts.ts`) are four different plans: 3 rooms around a corridor, a 4-room
L-shape, a 5-room penthouse with a roof terrace and a garden apartment. Each apartment also has a design style
(`lib/apartment/styles.ts`: warm / modern / scandi / classic — floors, walls and furniture colours), chosen by the
developer per apartment; each type has a default. To change a type, edit `layouts.ts` and write a migration with the
new plan (existing apartments keep the copy they were saved with).

A resident's future apartment can have a GLB model (developer → residents → ··· → דירה עתידית); without one, the 3D view
and tour are built from the apartment plan. While a model downloads, the viewer shows the render image with the progress.

- Compress models before uploading — the form warns above 10MB:
  `npx @gltf-transform/cli optimize in.glb out.glb --compress draco` (Meshopt works too).
- The Draco decoder is served from this site (`public/draco/`, copied from `three/examples/jsm/libs/draco/gltf`), not
  from Google's CDN, so network filters that block the CDN don't break compressed models. After a `three` upgrade, copy
  the three files again.
- NetFree blocks GLB downloads from Supabase Storage: behind it the viewer falls back to the render image.

## Checks

```bash
npm run typecheck
npm run lint
npm run build && npm start   # production build on http://localhost:3000
```
