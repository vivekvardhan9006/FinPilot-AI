# Decision on the two supplied model ZIPs

## Prophet ZIP
The notebook trains Prophet on the included generic personal-finance CSV. A fitted Prophet object is tied to that series and is not a universal model that can simply be applied to every user's transactions. The application therefore fits Prophet on the authenticated user's own expense history at inference time. The supplied CSV and notebook are retained as training/reference material. The pickle is not loaded.

## XGBoost ZIP
The `financial_risk.pkl` notebook target is `loan_status` and its features are borrower/loan details. It is a credit-default classifier, not a predictor over the FINPILOT health metrics. It cannot accept `monthly_income`, `savings_rate`, `budget_utilization`, etc.

The separate `finpilot_xgboost_test_dataset_1000.csv` has the eight FINPILOT metrics and a `health_score` target. A separate XGBRegressor has been trained against that schema and saved in XGBoost JSON format. The dataset's target provenance is undocumented; therefore the model is provisional and the UI explicitly calls it experimental. Do not present it as a validated financial-risk prediction.

## What is required for a production-grade risk model
Collect representative, consented and independently labelled financial-health observations; define the score/label methodology; avoid target leakage; split by person/time where applicable; evaluate on a genuinely held-out cohort; calibrate the output; document bias and limitations; then retrain and version the model.
