# FINPILOT AI — repaired project copy

## What changed in this repair pass

- Removed references to the missing demo-store/service modules by adding a Supabase-backed compatibility adapter and explicit service boundaries.
- Added missing shared TypeScript contracts used by Budgets, Goals, Assistant, Forecasting, and Knowledge Hub.
- Added a CSV Import page with header validation, row validation, preview, and Supabase persistence.
- Reworked Settings copy/actions so it no longer claims real records are demo data. Profile updates use Supabase; email/phone and notification preferences are shown as unavailable rather than falsely reported as saved.
- Added a Supabase password-reset email flow and reset-password page.
- Changed the assistant fallback to clearly report that the AI backend is not connected; it does not fabricate answers.
- Made Knowledge Hub empty until verified sources are ingested; it does not display invented articles or citations.
- Added a transparent moving-average forecasting baseline that uses only observed expense dates and refuses to forecast with insufficient data. It is not represented as a trained ML model.
- Scoped data reads and mutations to the authenticated user. Fixed the dangerous all-data deletion filter, which previously could target other users' rows and used the wrong key for financial_profiles.
- Corrected initial goal contribution bookkeeping and improved rollback/error handling for goal contributions.
- Removed the uploaded `.env` file from this distributable copy and added `.env.example`.

## Setup

1. Install Node.js 18 or 20 (recommended for this Next.js 13.5.1 project).
2. Copy `.env.example` to `.env.local`.
3. Fill in your Supabase project URL and anon/public key. Do not put a service-role key in any `NEXT_PUBLIC_` variable or browser code.
4. In Supabase SQL Editor, run the migrations in `supabase/migrations/` in filename order.
5. Run `npm ci`.
6. Run `npm run typecheck` and `npm run build`.
7. Start locally with `npm run dev`.

## Current integration boundaries

- Transactions, budgets, goals, contributions, profile data, authentication, and CSV import use Supabase.
- Forecasting is a transparent moving-average baseline, not Prophet/XGBoost or another trained model.
- The AI Assistant UI is present but the AI backend is not connected; it reports that honestly instead of inventing a reply.
- Knowledge Hub remains empty until official, verified RBI/SEBI/AMFI sources are ingested and connected to retrieval.
- Notification preferences, phone number persistence, and in-browser auth-account deletion are not implemented. These controls are disabled or described as unavailable rather than pretending to work.

## Validation note

All local TypeScript/TSX files passed a syntax-transpilation check and all local relative/alias imports resolve in this source tree. A full TypeScript check and production build could not be completed in the audit environment because the ZIP's `node_modules` directory was incomplete and dependency installation did not finish. Run the setup checks above in your local project after `npm ci`.
