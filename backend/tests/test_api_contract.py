from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_forecast_requires_auth():
    response = client.post("/api/forecast/expenses", json={"transactions": [], "period": "30d"})
    assert response.status_code == 401

def test_risk_requires_auth():
    response = client.post("/api/risk/financial-health", json={"transactions": [], "budgets": [], "goals": []})
    assert response.status_code == 401
