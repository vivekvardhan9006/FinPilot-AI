# FINPILOT AI chatbot setup

## What is implemented

- `/api/chat` protected by Supabase Auth access-token validation.
- LangGraph workflow: planner -> account context -> optional RAG retrieval -> response.
- Optional Qwen3 planner via local Ollama (`qwen3:8b` default).
- Gemini conversational response (`gemini-2.5-flash` default).
- Account context fetched server-side from Supabase REST with the user's own bearer token; RLS remains in force.
- Deterministic fallback answers for basic expense, budget and goal questions when Gemini is not configured.
- Optional Qdrant + Sentence Transformers retrieval with source metadata.
- Chat history persisted in Supabase tables created by the new migration.

## Configure backend/.env

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY
FRONTEND_ORIGIN=http://localhost:3000
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_PLANNER_MODEL=qwen3:8b
QDRANT_URL=
QDRANT_API_KEY=
QDRANT_COLLECTION=finpilot_financial_knowledge
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
```

Gemini is optional for the local deterministic fallback, but recommended for full natural-language responses. Ollama is optional; without it the workflow uses deterministic intent routing. Qdrant is optional until a trusted corpus is ingested.

## Ollama planner

Install Ollama separately, then:

```powershell
ollama pull qwen3:8b
ollama serve
```

For a low-memory computer, use a smaller Qwen3 model and update `OLLAMA_PLANNER_MODEL`.

## Gemini

Create a Gemini API key in Google AI Studio and add it only to `backend/.env` as `GEMINI_API_KEY`. Never expose it in a `NEXT_PUBLIC_` variable or commit `.env`.

## Qdrant knowledge base

Create a Qdrant Cloud cluster or run Qdrant locally. Set `QDRANT_URL` and optional `QDRANT_API_KEY`. Install optional ingestion packages:

```powershell
pip install sentence-transformers pypdf
```

Ingest permitted, authoritative RBI/SEBI/AMFI educational PDFs or text:

```powershell
python -m app.rag.ingest .\knowledge\source.pdf --organization RBI --url https://www.rbi.org.in/
```

The API only cites chunks actually returned by Qdrant. Until you ingest verified documents, the chatbot explicitly says its verified knowledge base is not configured.

## Database migration

Run `supabase/migrations/20261221100000_create_chat_history.sql` in Supabase SQL Editor. It creates user-owned conversation and message tables with RLS.

## API

`POST /api/chat`

Headers: `Authorization: Bearer <Supabase access token>`

Body:
```json
{
  "message": "How much did I spend this month?",
  "history": [],
  "conversation_id": "optional-id"
}
```

The server derives the user identity from the token. Never accept a browser-supplied user ID as authority.
