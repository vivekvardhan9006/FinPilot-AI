# FINPILOT AI — Final Project Handover

This is the consolidated FINPILOT AI Next.js project. Open this folder (the folder containing `package.json`) directly in VS Code.

## Architecture used in this deliverable

This project uses **Supabase** for authentication, PostgreSQL data storage, and row-level security. The uploaded implementation already used the Supabase client, Supabase SQL migrations, and Supabase-backed page/store integrations. Keeping one provider avoids a risky partial migration across every page.

The project report describes Neon PostgreSQL, Drizzle ORM, and Better Auth as the proposed architecture. Those are not the provider choices implemented in this codebase. If your academic submission requires those exact technologies, that is a separate backend migration and must be reflected consistently in the code and report. Do not add Neon credentials to this Supabase build.

## Requirements

- Node.js 18.17+ (Node 20 LTS recommended)
- npm
- A Supabase project

## Setup

1. Extract the ZIP.
2. Open the extracted `FINPILOT_AI` folder in VS Code.
3. Copy `.env.example` to `.env.local`.
4. Add your Supabase project URL and anon/public key to `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

5. In the Supabase SQL Editor, run the SQL files in `supabase/migrations/` in filename order.
6. In the VS Code terminal, run:

   ```bash
   npm ci
   npm run typecheck
   npm run build
   npm run dev
   ```

7. Open `http://localhost:3000`.

## Important security notes

- Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable or browser code.
- `.env.local` is intentionally not included in this ZIP. Keep your own credentials private.
- Keep Supabase Row Level Security enabled and apply the included migrations.
- The app's database tables store monetary amounts as integer paise/cents to avoid floating-point storage errors.

## Feature and integration boundaries

- Authentication and financial records use the configured Supabase project.
- Transactions, budgets, goals, contributions, profile data, and CSV import are database-backed.
- Forecasting is a transparent moving-average baseline using observed expenses; it is not a trained Prophet/XGBoost model. It avoids presenting a forecast when the available history is insufficient.
- The Assistant UI does not fabricate AI answers when an AI model service is not configured.
- Knowledge Hub does not invent official RBI/SEBI/AMFI articles or citations. It needs a verified-source ingestion/retrieval integration before it can return sourced knowledge.
- Notification preferences and some account-management capabilities are not backed by database fields/services in this version; the UI must not imply that unsupported settings were saved.

## Validation performed for this handover

- Checked 83 TypeScript/TSX source files with the TypeScript transpiler: **0 syntax diagnostics**.
- Checked local relative and `@/` imports: **0 unresolved local imports**.
- A full `tsc --noEmit` and `next build` could not be verified in the packaging environment because dependency installation did not complete and the extracted dependency tree was incomplete. Run the commands above on your machine after `npm ci`. Do not treat the syntax/import checks as a substitute for a successful full build.
