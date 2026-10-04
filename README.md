# Renewal — פורטל פינוי-בינוי

Mock-first UI (Next.js 16, React 19, Three.js). All data comes from `lib/mock/data.ts`; no backend yet.
See [UI.md](./UI.md) for the screen spec and [PLAN.md](./PLAN.md) for the Supabase build plan.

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

## Checks

```bash
npm run typecheck
npm run lint
npm run build && npm start   # production build on http://localhost:3000
```
