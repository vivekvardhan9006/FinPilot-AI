# FINPILOT AI — Reorganized Project

The project is split into two clear areas:

- `frontend/` — Next.js 13.5.1 application, UI components, client-side state, Supabase client integration, calculations and TypeScript contracts.
- `backend/` — Supabase PostgreSQL schema migrations and backend setup notes.

## Run the frontend

Requirements: Node.js 18.17+ (Node 20 LTS recommended) and npm.

1. Open a terminal in `frontend/`.
2. Copy `.env.example` to `.env.local`.
3. Fill in your own Supabase project URL and publishable/anon key.
4. Install dependencies and validate:

   ```bash
   npm ci
   npm run typecheck
   npm run build
   npm run dev
   ```

5. Open http://localhost:3000.

## Database setup

Run the SQL files in `backend/supabase/migrations/` in filename order in your Supabase SQL editor.

## Important architecture status

This archive is a source-code reorganization and repair of the uploaded application. It does **not** claim that the planned FastAPI, LangGraph, Qdrant, LLM, or trained Prophet/XGBoost backend has been implemented. The current app uses Supabase Auth and Supabase PostgreSQL directly from the Next.js frontend.

See `backend/README.md` and `docs/PROJECT_AUDIT.md` for the exact implemented-vs-planned status and the next integration work.

## Secrets

Do not commit `.env.local`, service-role keys, database passwords, Gemini keys, Qdrant API keys, or model credentials. Only the public Supabase URL and publishable/anon key belong in `NEXT_PUBLIC_` variables.


## Run the ML-enabled application

The app now has a separate FastAPI model service under `backend/`. Start it first using the steps in `backend/README.md`, then run the Next.js frontend in `frontend/`. Configure `NEXT_PUBLIC_ML_API_URL=http://127.0.0.1:8000` in `frontend/.env.local`.

- Prophet forecasts are fitted per signed-in user's own expense history (minimum 30 distinct expense dates).
- XGBoost produces a provisional financial-health indicator in Analytics. The supplied target labels have undocumented provenance, so this score is clearly marked experimental and must not be treated as validated financial advice.


## Agentic chatbot setup

The `/assistant` page now calls the FastAPI `/api/chat` endpoint and stores conversations in Supabase. Apply `backend/supabase/migrations/20261221100000_create_chat_history.sql` in Supabase SQL Editor. Configure optional `GEMINI_API_KEY` for natural-language answers, optional Ollama + Qwen3 for model-based agent planning, and optional Qdrant + Sentence Transformers for trusted-source RAG. Full instructions: `backend/CHATBOT_SETUP.md`.
