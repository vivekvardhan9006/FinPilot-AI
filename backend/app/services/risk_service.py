
from datetime import date, timedelta
from pathlib import Path
import os

import numpy as np
import pandas as pd
from fastapi import HTTPException

FEATURES = [
    "monthly_income",
    "monthly_expense",
    "monthly_savings",
    "savings_rate",
    "budget_utilization",
    "goal_progress",
    "income_stability",
    "expense_stability",
]

_model = None


def _load_model():
    """Load XGBoost only when financial-health scoring is requested."""
    global _model

    if _model is None:
        try:
            import xgboost as xgb

            model_path = Path(
                os.getenv(
                    "XGBOOST_MODEL_PATH",
                    "models/financial_health_xgb.json"
                )
            )

            if not model_path.is_absolute():
                model_path = Path(__file__).resolve().parents[2] / model_path

            if not model_path.exists():
                raise HTTPException(
                    status_code=503,
                    detail="Financial-health XGBoost model is not installed."
                )

            _model = xgb.XGBRegressor()
            _model.load_model(str(model_path))

        except HTTPException:
            raise
        except (ImportError, OSError) as exc:
            raise HTTPException(
                status_code=503,
                detail=(
                    "XGBoost is unavailable on this Windows system. "
                    "Financial-health scoring is temporarily unavailable."
                )
            ) from exc

    return _model


def _stability(values: list[float]) -> float:
    arr = np.asarray(values, dtype=float)

    if len(arr) < 3:
        raise ValueError("At least three monthly observations are required.")

    mean = float(np.mean(np.abs(arr)))

    if mean <= 0:
        return 0.0

    cv = float(np.std(arr, ddof=0) / mean)

    return float(np.clip(100.0 / (1.0 + cv), 0.0, 100.0))


def build_financial_health_score(
    transactions: list[dict],
    budgets: list[dict],
    goals: list[dict]
) -> dict:
    """
    Compute the model's eight input features from
    the signed-in user's financial records.
    """

    today = date.today()
    start = today - timedelta(days=92)

    tx = pd.DataFrame(transactions)

    if tx.empty:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "Add at least three months of real transactions first."
        }

    tx["date"] = pd.to_datetime(tx["date"], errors="coerce")
    tx["amount"] = pd.to_numeric(tx["amount"], errors="coerce")

    tx = tx.dropna(subset=["date", "amount"])

    tx = tx[
        (tx["date"].dt.date >= start) &
        (tx["date"].dt.date <= today)
    ]

    if tx.empty:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "No transactions were recorded in the last three months."
        }

    tx["month"] = tx["date"].dt.to_period("M").astype(str)

    months = sorted(tx["month"].unique())[-3:]

    if len(months) < 3:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "At least three calendar months of transaction history are required."
        }

    monthly_income = []
    monthly_expense = []

    for month in months:
        month_tx = tx[tx["month"] == month]

        monthly_income.append(
            float(
                month_tx.loc[
                    month_tx["type"] == "income", "amount"
                ].sum()
            )
        )

        monthly_expense.append(
            float(
                month_tx.loc[
                    month_tx["type"] == "expense", "amount"
                ].sum()
            )
        )

    if sum(monthly_income) <= 0:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "Income records are required to calculate a meaningful financial-health score."
        }

    if not budgets:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "Create at least one budget so budget utilisation can be calculated."
        }

    if not goals:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "Create at least one savings goal so goal progress can be calculated."
        }

    income_avg = float(np.mean(monthly_income))
    expense_avg = float(np.mean(monthly_expense))

    savings_avg = income_avg - expense_avg

    savings_rate = (
        savings_avg / income_avg * 100.0
        if income_avg else 0.0
    )

    total_budget = sum(
        float(b.get("limit", 0))
        for b in budgets
        if float(b.get("limit", 0)) > 0
    )

    last_30 = today - timedelta(days=30)

    recent_expense = float(
        tx.loc[
            (tx["type"] == "expense") &
            (tx["date"].dt.date >= last_30),
            "amount"
        ].sum()
    )

    budget_utilization = (
        recent_expense / total_budget * 100.0
        if total_budget else 0.0
    )

    goal_progress_values = [
        min(
            100.0,
            max(
                0.0,
                float(g.get("savedAmount", 0)) /
                float(g["targetAmount"]) * 100.0
            )
        )
        for g in goals
        if float(g.get("targetAmount", 0)) > 0
    ]

    if not goal_progress_values:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": "Valid savings-goal targets are required."
        }

    try:
        income_stability = _stability(monthly_income)
        expense_stability = _stability(monthly_expense)

    except ValueError as exc:
        return {
            "status": "INSUFFICIENT_DATA",
            "message": str(exc)
        }

    features = {
        "monthly_income": income_avg,
        "monthly_expense": expense_avg,
        "monthly_savings": savings_avg,
        "savings_rate": savings_rate,
        "budget_utilization": budget_utilization,
        "goal_progress": float(np.mean(goal_progress_values)),
        "income_stability": income_stability,
        "expense_stability": expense_stability,
    }

    # XGBoost is loaded only when this scoring function is called.
    model = _load_model()

    frame = pd.DataFrame(
        [[features[k] for k in FEATURES]],
        columns=FEATURES
    )

    score = float(
        np.clip(model.predict(frame)[0], 0.0, 100.0)
    )

    return {
        "status": "OK",
        "model": "XGBoost financial-health regressor",
        "experimental": True,
        "score": round(score, 1),
        "features": {
            k: round(float(v), 2)
            for k, v in features.items()
        },
        "interpretation": (
            "Experimental indicator only. The supplied 1,000-row "
            "health_score dataset has undocumented label provenance "
            "and is not clinically or financially validated."
        ),
        "model_limitations": [
            "The training labels in the supplied dataset are not documented.",
            "This score is not a credit decision, investment recommendation, or guarantee.",
            "Validate with representative, consented, independently labelled data before production use.",
        ],
    }
