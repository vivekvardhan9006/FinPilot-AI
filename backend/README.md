# FINPILOT AI ML backend

This is a separate FastAPI service for model inference. The Next.js frontend remains in `../frontend`.

## Model responsibilities

- **Prophet:** personal expense forecasting. The uploaded Prophet pickle was fitted on a generic sample dataset, so it is not loaded for user predictions. The service fits Prophet on the authenticated user's own transaction history at request time. It requires at least 30 distinct observed expense dates and returns `INSUFFICIENT_DATA` otherwise.
- **XGBoost:** provisional financial-health score using the eight features in `training/source_data/finpilot_xgboost_test_dataset_1000.csv`. The target label's provenance is undocumented; its score and metrics are experimental and must not be presented as validated financial advice.
- The uploaded `financial_risk.pkl` was trained for credit-default prediction (`loan_status`) with borrower/loan features. It is not compatible with the personal-finance feature schema and is intentionally not wired into the financial-health endpoint.

## Run on Windows

Use Python 3.11 (recommended; Prophet has platform-specific dependencies).

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` with your Supabase project URL and anon/publishable key. Do not use a service-role key.

Start the API:

```powershell
python run.py
```

API health: http://127.0.0.1:8000/health  
Interactive docs: http://127.0.0.1:8000/docs

## Frontend setup

In `frontend/.env.local`, add:

```env
NEXT_PUBLIC_ML_API_URL=http://127.0.0.1:8000
```

Run the frontend separately:

```powershell
cd frontend
npm install
npm run dev
```

## Security

- Model endpoints require a Supabase access token in `Authorization: Bearer ...`.
- The backend verifies the token with Supabase Auth. It never accepts a browser-supplied user ID as identity.
- Browser data is already scoped by Supabase RLS in the current app and is posted only for the current authenticated session.
- Keep secrets in backend `.env`, not `NEXT_PUBLIC_*` variables.
- Restrict CORS to your actual frontend origin before deployment.

## Model training and evaluation

Prophet is refitted on a user's own history, with chronological holdout MAE/RMSE included when enough calendar history exists.

Rebuild the provisional XGBoost artifact:

```powershell
python training/train_financial_health_xgb.py
```

The provided 1,000-row CSV is called a test dataset and its `health_score` label-generation method is not documented. Reported MAE/RMSE/R² are only a reproducibility check, not evidence of real-world validity. Replace it with consented, representative and independently labelled data before production use.


## Agentic chatbot

See `CHATBOT_SETUP.md`. The chatbot is exposed at `POST /api/chat` and uses the existing Supabase Auth session. It loads financial data server-side through Supabase REST with the user's bearer token, so RLS remains enforced. LangGraph coordinates specialist agents. Qwen3/Ollama is an optional local planner; Gemini is the recommended natural-language response provider; Qdrant and Sentence Transformers are optional until the trusted knowledge corpus is ingested.

Apply `supabase/migrations/20261221100000_create_chat_history.sql` to enable persistent, user-isolated conversation history.
