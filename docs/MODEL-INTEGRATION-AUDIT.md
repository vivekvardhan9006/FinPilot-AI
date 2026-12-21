# FINPILOT AI — Model integration audit

## Project-document mapping

The finalized project document describes Prophet and XGBoost/LightGBM as candidate methods in the forecasting and risk layer. It requires observed user data, data sufficiency safeguards, uncertainty communication, and MAE/RMSE reporting. It does not prescribe a credit-default classifier as the personal-finance risk model.

## Uploaded model archive findings

### Prophet archive
- `expense_forecast_prophet.pkl`: fitted against the included generic Personal_Finance_Dataset.csv, not a specific signed-in user's transactions.
- `Personal_Finance_Dataset.csv`: 1,500 rows; 1,222 expense rows and 278 income rows; date span 2020-01-02 to 2024-12-29; 885 distinct expense dates.
- Notebook aggregates daily expense amounts and fits Prophet, then forecasts 180 days.
- The notebook saves `expense_forecast.pkl` while the archive contains `expense_forecast_prophet.pkl`.
- The saved pickle is not loaded by the integration because it is not user-personalized and pickle loading can execute code. The API instead fits Prophet from the current user's authenticated transaction history.

### XGBoost archive
- `financial_risk.pkl` notebook target is `loan_status`; input features are borrower and loan attributes from `credit_risk_dataset.csv` (32,581 rows).
- This is a credit-default classifier, not a personal financial-health model. Its feature schema is incompatible with the nine columns in the separate FINPILOT test CSV.
- `finpilot_xgboost_test_dataset_1000.csv` contains 1,000 rows with eight financial metrics and a `health_score` column.
- Because the label provenance is undocumented and the file name says test dataset, the health-score regressor is explicitly provisional/experimental.

## XGBoost integration benchmark

A separate XGBRegressor was trained with an 80/20 random split (random_state=42) on the supplied 1,000-row dataset:
- MAE: 1.0129
- RMSE: 1.3041
- R²: 0.9881

These are reproducibility metrics on the supplied dataset only. They do not prove generalization or financial validity. The UI labels the score experimental and displays limitations.

## Implemented integration

- FastAPI backend in `backend/`.
- Supabase access token verification via Supabase Auth `/auth/v1/user`.
- Prophet endpoint: `POST /api/forecast/expenses`.
- XGBoost endpoint: `POST /api/risk/financial-health`.
- Frontend forecasting page now calls the Prophet endpoint rather than the local moving-average demo.
- Analytics page includes an XGBoost financial-health card.
- 30 distinct expense dates required before Prophet runs; otherwise returns `INSUFFICIENT_DATA`.
- XGBoost requires at least three calendar months of transaction history, at least one budget and at least one savings goal.
- No uploaded pickle file is loaded.

## Important limitations

- Actual Supabase login and data calls require the user's own Supabase URL/key and a signed-in session.
- Prophet must be installed in the backend environment; model fit occurs per request and may take several seconds.
- XGBoost score is research/demo-grade until the label-generation method and representative training data are documented and independently validated.
- This archive continues using the existing Supabase frontend data layer. It does not silently migrate to Neon/Drizzle/Better Auth.
