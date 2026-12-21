# FINPILOT AI chatbot implementation

## Implemented workflow
1. Authenticate request by validating Supabase access token.
2. Optionally ask local Qwen3 via Ollama to classify intent and select specialist agents.
3. Otherwise route using deterministic intent rules.
4. Fetch the user's transactions, budgets, goals and profile from Supabase REST using the same bearer token. Supabase RLS scopes rows.
5. Run relevant specialist calculations (expenses, budgets, goals, behavioural comparisons, savings simulation, recurring-payment candidates, Prophet forecast, XGBoost indicator).
6. Optionally retrieve trusted knowledge chunks from Qdrant.
7. Generate a natural-language answer using Gemini, with deterministic account-data fallback if Gemini is not configured.
8. Persist messages in Supabase chat tables with user-scoped RLS.

## Current limits
- Qwen3/Ollama, Gemini and Qdrant require user-side installation/credentials.
- Qdrant starts empty; ingest authorised official financial-literacy resources before claiming citations.
- No streaming response in this first implementation.
- Chat history migration must be applied manually in Supabase.
- Specialist outputs are based on available account data; forecasting and health scoring retain their model-specific data sufficiency and experimental limitations.
