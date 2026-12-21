# FINPILOT AI — Windows quick start

## 1. Supabase setup (one-time)
1. Open your Supabase project.
2. Open SQL Editor.
3. Run the existing migrations in `backend/supabase/migrations/` if not already applied.
4. Run `20261221100000_create_chat_history.sql` to enable saved chatbot conversations.

## 2. Frontend environment
Create `frontend/.env.local` from `frontend/.env.example` and enter your existing Supabase project URL and anon/publishable key. Keep `NEXT_PUBLIC_ML_API_URL=http://127.0.0.1:8000`.

## 3. Backend environment
Create `backend/.env` from `backend/.env.example`. Enter the same Supabase URL and anon/publishable key. Optionally enter Gemini, Ollama and Qdrant settings as described in `backend/CHATBOT_SETUP.md`. Never use the Supabase service-role key here for these endpoints.

## 4. Start backend (Terminal 1)
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
python run.py
```
Open http://127.0.0.1:8000/health to confirm the backend is running.

## 5. Start frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:3000 and sign in using your existing account.

## 6. Enable the full chatbot
- Add `GEMINI_API_KEY` to `backend/.env` for natural-language generation.
- Optional local planner: install Ollama, run `ollama pull qwen3:8b`, start Ollama, and keep the default `OLLAMA_PLANNER_MODEL`.
- Optional verified knowledge: configure Qdrant and ingest permitted RBI/SEBI/AMFI documents using `backend/app/rag/ingest.py`.

Without Gemini, the chatbot uses limited deterministic answers for basic spending, budgets and goals. Without Ollama, deterministic intent routing is used. Without Qdrant documents, the chatbot does not claim to have verified source citations.

## 7. Production checks
Frontend:
```powershell
npm run typecheck
npm run lint
npm run build
```
Backend (from `backend` with its virtual environment activated):
```powershell
python -m compileall app
```

Run both servers in separate terminals during local development. The FastAPI backend must remain running for chatbot and ML endpoints.
