# FINPILOT AI — ZIP Audit Report

## Scope and archive contents

The supplied ZIP contained 34,533 archive entries. Most were generated/dependency material: approximately 33,888 `node_modules` entries, 276 `.git` entries and 230 `.next` entries. The application source/configuration was comparatively small (about 104 non-generated files).

The reorganized archive intentionally excludes `node_modules`, `.next`, `.git`, `.bolt`, `.env.local` and TypeScript build cache files. These are either reinstallable, generated, repository internals, tool-specific state or local credentials.

## Validation performed

- `npm run typecheck`: **passed** in the extracted project before reorganization.
- `next build`: **not verified** in this audit environment. The Next.js 13.5.1 build attempted to download its Linux SWC binary, but network access to the npm registry was unavailable. This is an environment limitation, not proof that the Windows build fails.
- Live authentication, database mutations, CSV import, mobile/responsive behavior and browser interactions: **not end-to-end tested** because this environment does not have the user's authenticated Supabase session or browser account.

## Implemented features found

- Next.js App Router pages for landing, login, registration, onboarding, dashboard, transactions, import, budgets, goals, analytics, forecasting, assistant, knowledge hub and settings.
- Supabase Auth client and shared store.
- Supabase-backed financial profile, transaction, budget, savings-goal and contribution CRUD.
- CSV import flow with validation and preview.
- SQL schema migrations with RLS policies.
- Shared finance calculations and currency/formatting helpers.

## Important gaps and corrections

1. **Forecasting threshold mismatch:** the submitted project specification requires at least 30 observed daily expense points and `INSUFFICIENT_DATA` below that threshold. The uploaded frontend baseline service used 7. The reorganized copy changes the threshold to 30. The current forecast remains a moving-average baseline, not a trained Prophet/XGBoost model.
2. **Hardcoded Supabase configuration:** the uploaded `lib/supabase/client.ts` embedded the project URL and publishable key. The reorganized copy now reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` from environment variables and includes `.env.example`. A local `.env.local` is deliberately not included.
3. **AI Copilot:** the UI is present, but the service returns an explicit not-connected response. There is no connected LLM or LangGraph agent workflow in this ZIP.
4. **Knowledge Hub:** no verified RBI/SEBI/AMFI corpus, ingestion pipeline, embeddings or Qdrant retrieval service is included. The UI correctly has no verified articles to show.
5. **Backend architecture:** no FastAPI service or API routes were present in the ZIP. Supabase is currently called directly from the Next.js client/store. This is not the separate backend described in the final project specification.
6. **Database architecture difference:** current code uses Supabase PostgreSQL and SQL migrations. The final report proposes Neon PostgreSQL + Drizzle ORM and a separate FastAPI service. The code and report should be aligned deliberately; moving files alone cannot complete this migration.
7. **Authentication difference:** the current app uses Supabase Auth, not Better Auth.
8. **Model training:** no training dataset, feature pipeline, Prophet/XGBoost training script, saved model, train/test split or MAE/RMSE evaluation output was present.

## Recommended next implementation sequence

1. Confirm whether the final submission must use the report's Neon + Drizzle + Better Auth stack or retain Supabase as the PostgreSQL/Auth provider. Avoid mixing both architectures.
2. Implement the separate FastAPI service and authenticated API contract.
3. Implement forecasting with a strict 30-distinct-observed-day gate, chronological train/test split, Prophet/XGBoost candidates, MAE/RMSE reporting and model version metadata.
4. Implement the LangGraph planner and specialized finance tools with user-scoped data access.
5. Build verified RBI/SEBI/AMFI ingestion, source metadata, embeddings and Qdrant retrieval.
6. Add integration tests for ownership isolation, CRUD, imports, forecasts, assistant grounding and knowledge citations.
7. Run a real browser QA pass with test accounts and a configured database.

## Model-training guidance

Use a user-consented, de-identified transaction export or a clearly documented public dataset for development. Aggregate expenses by calendar day, retain true zero-spend days only when the date range is known to be complete, and never generate synthetic history to pass the minimum-data gate. Use a chronological holdout (not a random split), compare a simple baseline against Prophet and XGBoost, report MAE and RMSE on held-out dates, and save the model version, training range, feature definition and evaluation metrics. Do not claim a model is trained or accurate until those artifacts exist.

## Reorganized-copy checks

After moving the source into `frontend/` and the SQL migrations into `backend/`:

- `npm run typecheck`: passed.
- Next.js ESLint (`next lint`): passed with no warnings or errors after two React-hook dependency fixes.
- Production build: passed with test-only placeholder environment values for static compilation; do not use those placeholder values as real credentials.
- Local HTTP smoke test: all 15 app routes returned HTTP 200 from the production server. This confirms route rendering, not authenticated feature behavior.
- The build emitted a non-blocking Supabase Realtime dynamic-dependency warning and an outdated Browserslist database notice.
