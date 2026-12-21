"""Train the provisional FINPILOT financial-health score model.

The supplied CSV is a 1,000-row file named as a test dataset. Its health_score
label provenance is undocumented. This script is for reproducible integration
testing only until representative, independently labelled training data exists.
"""
from pathlib import Path
import json
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from xgboost import XGBRegressor

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "training" / "source_data" / "finpilot_xgboost_test_dataset_1000.csv"
MODEL = ROOT / "models" / "financial_health_xgb.json"
REPORT = ROOT / "training" / "reports" / "xgboost_evaluation.json"
FEATURES = [
    "monthly_income", "monthly_expense", "monthly_savings", "savings_rate",
    "budget_utilization", "goal_progress", "income_stability", "expense_stability",
]

def main():
    df = pd.read_csv(DATA)
    required = FEATURES + ["health_score"]
    missing = [column for column in required if column not in df.columns]
    if missing:
        raise ValueError(f"Missing columns: {missing}")
    df = df[required].dropna()
    x_train, x_test, y_train, y_test = train_test_split(
        df[FEATURES], df["health_score"], test_size=0.2, random_state=42
    )
    model = XGBRegressor(
        n_estimators=250, max_depth=3, learning_rate=0.04,
        subsample=0.85, colsample_bytree=0.85, reg_lambda=2,
        objective="reg:squarederror", random_state=42, n_jobs=2,
    )
    model.fit(x_train, y_train)
    prediction = model.predict(x_test)
    MODEL.parent.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    model.save_model(MODEL)
    report = {
        "rows": int(len(df)),
        "features": FEATURES,
        "target": "health_score",
        "mae": float(mean_absolute_error(y_test, prediction)),
        "rmse": float(mean_squared_error(y_test, prediction) ** 0.5),
        "r2": float(r2_score(y_test, prediction)),
        "status": "PROVISIONAL_UNVERIFIED_LABELS",
    }
    REPORT.write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))

if __name__ == "__main__":
    main()
