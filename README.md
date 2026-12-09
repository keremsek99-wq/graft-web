# graft-web

GRAFT clinic panel and the browser demo of the patient app.

GRAFT is the 12-month recovery app hair transplant clinics give their patients: a day-by-day guide and a standard-angle photo diary for the patient; follow-up, consented before/afters and a review flow for the clinic.

## Status: phase A (sales demo)

- All data is fictional (`src/lib/data/fixtures.ts`): one demo clinic, 24 invented patients, a fixed demo date (`DEMO_TODAY`). No real patient data or photos; patient images are stylised illustrations.
- Medical copy in `src/content/phases.ts` is a draft: **KLİNİK ONAYI GEREKLİ**.
- Consent wording is a draft: **HUKUK ONAYI GEREKİR**.
- Phase B swaps `FixtureRepository` for a Supabase (EU Frankfurt) implementation of the same `Repository` interface, with RLS on `clinic_id`.

## Run

```bash
npm ci
npm run dev        # http://localhost:3000 → /tr
npm test           # domain tests + row level security tests (PGlite, no Docker)
npm run lint
npm run typecheck
npm run build
```

Node 22. Next.js 16 (App Router, Cache Components), TypeScript, Tailwind v4. Fonts are self-hosted from npm (`@fontsource`), so no request goes to Google Fonts.

## Layout

```
src/app/[lang]/            root layout (tr, en) + landing
src/app/[lang]/(panel)/    clinic panel: patients, invite, brand, content, reports
src/app/[lang]/demo/       patient app demo (phase A)
src/content/               default phase cards and symptom list (draft)
src/lib/domain/            phase engine, shot schedule, attention rules, dates
src/lib/data/              Repository interface + fixtures
src/lib/branding/          clinic colour guard (contrast, safety colours)
src/lib/i18n/              tr / en dictionaries
supabase/migrations/       Postgres schema, RLS policies, storage buckets
supabase/tests/            RLS tests: run the real migrations in PGlite as each kind of user
```

## Database (phase B)

Supabase, EU (Frankfurt). Every patient-related table carries `clinic_id`, filled from the patient by a trigger, never from the client.

| Who | Can see | Can change |
|---|---|---|
| Patient | own rows, own clinic's settings and text overrides | own procedure, sessions, photos, consents (grant / revoke), ratings, alerts |
| Coordinator | own clinic's patients; photos only while consent (a) is active | invites, text overrides, alert resolution |
| Owner | as coordinator + audit log | branding, staff, clinic logo |
| Anonymous | nothing | referral click counter only |

- Photos: private bucket `patient-photos/<clinic>/<patient>/<file>`; upload needs active consent (a). Revoking (a) cuts staff access at once.
- Consents: versioned, server-timestamped, only revocation can change a row; grant and revoke go to `audit_log`.
- Sign-up only through `redeem_invite(token)` or `join_clinic(code)`; no open patient insert.
- Account deletion: deleting the auth user cascades all personal rows; `engagement_events` and referral counts stay with `patient_id = null`. The API route that also removes storage files comes with the panel/auth PR.
- Ratings are never filtered by score (no review gating).

### Demo and live mode

- **Demo** (no Supabase variables): fictional fixtures, no sign-in.
- **Live** (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set): panel pages need a staff sign-in with a 6-digit email code (`/[lang]/login`); `src/middleware.ts` refreshes the session and sends signed-out visitors to the sign-in page. Data comes from `SupabaseRepository`, scoped by RLS. The landing page and `/[lang]/demo` always use the demo data.
- Staff accounts are not self-service: create the user in Supabase Auth, then add a `clinic_staff` row (owner or coordinator).
- Sign-in email: with Supabase's built-in email the message carries a link; it lands on `/auth/callback`, which sets the session in the same browser. Once a custom SMTP sender is set, the template can also show `{{ .Token }}`, and the 6-digit code field works too. The built-in email only reaches members of the Supabase organization, so real clinics need custom SMTP.
- Supabase → Authentication → URL Configuration: Site URL = the production address, Redirect URLs include `<production>/**` and `graft://**`.
- Sales demo: the Worker **graft-demo** builds the same repo with no Supabase variables, so it always shows the fictional clinic.

### Hosting: Cloudflare Workers

The app runs on Cloudflare Workers through the OpenNext adapter (`wrangler.jsonc`, `open-next.config.ts`). `.github/workflows/deploy-cloudflare.yml` deploys two Workers from main: **graft-web** (live) and **graft-demo** (`--env demo`). CI also bundles every PR for Workers, so an incompatible change fails before merge.

- Cache Components are off: the adapter does not support them yet. Pages render per request or at build time.
- Session refresh is edge `middleware.ts`, not Node.js `proxy.ts`: the adapter's Node.js middleware support is experimental. Next 16 prints a deprecation notice for it; move back to `proxy.ts` once the adapter supports it.
- Workers Free allows 10 ms CPU per request; watch Workers → graft-web → Metrics → CPU time after deploy. Pages over the limit fail with error 1102; the fix is the $5/month Workers Paid plan.
- Local check: `npm run cf:preview` (builds, then serves the Worker on localhost:8787).

### Public routes and app endpoints

| Route | What it does |
|---|---|
| `/i/<token>` | Invite link from the panel. Opens the app through universal links (`/.well-known/apple-app-site-association`); otherwise an install page. The token is not looked up there. |
| `/r/<code>` | A patient's referral link. Counts the click (`follow_referral`) and shows the clinic's name and WhatsApp button. No rewards. |
| `POST /api/account/delete` | In-app account deletion: `Authorization: Bearer <access token>`. Removes the patient's photo files, then the auth user; the database cascades the rest. Refuses staff accounts. Needs `SUPABASE_SECRET_KEY` (server only, never `NEXT_PUBLIC_`). |

Migrations reach the hosted project through `.github/workflows/db-migrate.yml` after a merge to main, once the repository variable `SUPABASE_ENABLED=true` and the secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_ID` are set.
