from datetime import timedelta
import logging
import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)
MIN_OBSERVED_DAYS = 30


def build_expense_forecast(transactions: list[dict], period: str) -> dict:
    """Fit Prophet on this authenticated user's own expense history.

    The uploaded Prophet pickle was trained on a separate generic dataset.
    It is intentionally not loaded for user predictions: Prophet must be
    fitted to the current user's observed history to produce a personalized
    forecast.
    """
    try:
        from prophet import Prophet
    except ImportError as exc:
        raise RuntimeError("Prophet is not installed. Install backend/requirements.txt.") from exc

    tx = pd.DataFrame(transactions)
    if tx.empty:
        return {"status": "INSUFFICIENT_DATA", "data_points": 0, "required": MIN_OBSERVED_DAYS}

    tx = tx[tx["type"] == "expense"].copy()
    if tx.empty:
        return {"status": "INSUFFICIENT_DATA", "data_points": 0, "required": MIN_OBSERVED_DAYS}

    tx["date"] = pd.to_datetime(tx["date"], errors="coerce")
    tx["amount"] = pd.to_numeric(tx["amount"], errors="coerce")
    tx = tx.dropna(subset=["date", "amount"])
    tx = tx[tx["amount"] >= 0]
    if tx.empty:
        return {"status": "INSUFFICIENT_DATA", "data_points": 0, "required": MIN_OBSERVED_DAYS}

    daily_observed = tx.groupby(tx["date"].dt.normalize())["amount"].sum().sort_index()
    observed_days = int(daily_observed.index.nunique())
    if observed_days < MIN_OBSERVED_DAYS:
        return {
            "status": "INSUFFICIENT_DATA",
            "data_points": observed_days,
            "required": MIN_OBSERVED_DAYS,
            "message": "At least 30 distinct observed expense dates are required. No synthetic history is added.",
        }

    # Calendarize gaps as zero-spend days only between the user's first and last
    # observed transaction date. This is not synthetic transaction generation.
    calendar = pd.date_range(daily_observed.index.min(), daily_observed.index.max(), freq="D")
    series = daily_observed.reindex(calendar, fill_value=0.0)
    frame = pd.DataFrame({"ds": series.index, "y": series.values.astype(float)})

    horizon = {"7d": 7, "30d": 30, "3m": 90}[period]
    metrics = None

    # Chronological holdout evaluation; never shuffle time-series observations.
    holdout = max(7, int(round(len(frame) * 0.2)))
    if len(frame) - holdout >= 30 and len(frame) > holdout:
        train_frame = frame.iloc[:-holdout]
        test_frame = frame.iloc[-holdout:]
        eval_model = Prophet(
            weekly_seasonality=True,
            yearly_seasonality=len(train_frame) >= 730,
            daily_seasonality=False,
            interval_width=0.80,
        )
        eval_model.fit(train_frame)
        eval_future = eval_model.make_future_dataframe(periods=holdout, freq="D")
        eval_forecast = eval_model.predict(eval_future).tail(holdout)
        actual = test_frame["y"].to_numpy()
        predicted = eval_forecast["yhat"].to_numpy()
        metrics = {
            "mae": round(float(np.mean(np.abs(actual - predicted))), 2),
            "rmse": round(float(np.sqrt(np.mean((actual - predicted) ** 2))), 2),
            "holdout_days": int(holdout),
        }

    model = Prophet(
        weekly_seasonality=True,
        yearly_seasonality=len(frame) >= 730,
        daily_seasonality=False,
        interval_width=0.80,
    )
    model.fit(frame)
    future = model.make_future_dataframe(periods=horizon, freq="D")
    forecast = model.predict(future)

    historical = forecast.tail(horizon + min(30, len(frame))).head(min(30, len(frame)))
    future_rows = forecast.tail(horizon)
    points = []
    for _, row in historical.iterrows():
        points.append({
            "date": row["ds"].date().isoformat(),
            "historical": round(float(row["yhat"]), 2) if False else round(float(frame.loc[frame["ds"] == row["ds"], "y"].iloc[0]), 2),
            "predicted": None,
            "lower": None,
            "upper": None,
        })
    for _, row in future_rows.iterrows():
        points.append({
            "date": row["ds"].date().isoformat(),
            "historical": None,
            "predicted": round(max(0.0, float(row["yhat"])), 2),
            "lower": round(max(0.0, float(row["yhat_lower"])), 2),
            "upper": round(max(0.0, float(row["yhat_upper"])), 2),
        })

    predicted_values = [p["predicted"] for p in points if p["predicted"] is not None]
    return {
        "status": "OK",
        "model": "Prophet",
        "data_points": observed_days,
        "calendar_days_used": int(len(frame)),
        "period": period,
        "horizon_days": horizon,
        "total_predicted": round(float(sum(predicted_values)), 2),
        "average_daily": round(float(np.mean(predicted_values)), 2) if predicted_values else 0.0,
        "evaluation": metrics,
        "evaluation_note": "Chronological holdout metrics are estimates on this user's historical series, not a guarantee of future accuracy.",
        "points": points,
    }
