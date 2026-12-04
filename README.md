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
npm test           # domain tests (phase engine, shot schedule, attention rules, brand guard)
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
```
