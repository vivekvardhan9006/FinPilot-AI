import os
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from app.schemas.ml import ForecastRequest, RiskRequest
from app.services.auth import require_user
from app.services.prophet_service import build_expense_forecast
from app.services.risk_service import build_financial_health_score
from app.api.chat import router as chat_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield


app = FastAPI(
    title="FINPILOT AI Model API",
    version="1.0.0",
    description="Authenticated expense forecasting and experimental financial-health scoring.",
    lifespan=lifespan,
)

origins = [item.strip() for item in os.getenv("FRONTEND_ORIGIN", "http://localhost:3000").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health")
async def health():
    return {"status": "ok", "service": "finpilot-ml-api"}


@app.post("/api/forecast/expenses")
async def forecast_expenses(payload: ForecastRequest, user: dict = Depends(require_user)):
    try:
        # user identity is validated by Supabase Auth. The client sends only
        # the signed-in user's RLS-filtered records from its active store.
        transactions = [item.model_dump() for item in payload.transactions]
        result = build_expense_forecast(transactions, payload.period)
        result["user_id"] = user["id"]
        return result
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Forecast generation failed. Check backend logs.") from exc


@app.post("/api/risk/financial-health")
async def financial_health(payload: RiskRequest, user: dict = Depends(require_user)):
    try:
        result = build_financial_health_score(
            [item.model_dump() for item in payload.transactions],
            [item.model_dump() for item in payload.budgets],
            [item.model_dump() for item in payload.goals],
        )
        result["user_id"] = user["id"]
        return result
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Financial-health analysis failed. Check backend logs.") from exc

app.include_router(chat_router)
