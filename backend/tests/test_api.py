from fastapi.testclient import TestClient

from app.api import routes
from app.main import app
from app.simulation.simulator import set_scenario

client = TestClient(app)


def setup_function():
    set_scenario("normal")


def test_root_and_docs():
    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["docs"] == "/docs"

    docs = client.get("/docs")
    assert docs.status_code == 200

    schema = client.get("/openapi.json")
    assert schema.status_code == 200
    paths = schema.json()["paths"]
    for endpoint in [
        "/api/v1/health",
        "/api/v1/zones",
        "/api/v1/telemetry/latest",
        "/api/v1/simulation/scenario/{scenario}",
        "/api/v1/forecast",
        "/api/v1/alerts",
        "/api/v1/allocation",
    ]:
        assert endpoint in paths


def test_health():
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "AquaSmart API"
    assert "version" in body


def test_zones():
    res = client.get("/api/v1/zones")
    assert res.status_code == 200
    zones = res.json()
    assert isinstance(zones, list)
    assert len(zones) == 5
    assert {"zone_id", "name", "type", "population", "available_supply_liters", "priority"}.issubset(
        zones[0].keys()
    )


def test_telemetry_latest():
    res = client.get("/api/v1/telemetry/latest")
    assert res.status_code == 200
    readings = res.json()
    assert len(readings) == 5
    assert all(r["scenario"] == "normal" for r in readings)
    assert all(r["pump_status"] in ("ON", "OFF") for r in readings)
    assert all(r["is_simulated"] is True for r in readings)


def test_scenarios_and_alerts():
    for scenario in ("normal", "high_demand", "leakage", "low_supply"):
        res = client.post(f"/api/v1/simulation/scenario/{scenario}")
        assert res.status_code == 200
        assert res.json() == {"scenario": scenario, "status": "updated"}

        telemetry = client.get("/api/v1/telemetry/latest")
        assert telemetry.status_code == 200
        assert all(r["scenario"] == scenario for r in telemetry.json())

        alerts = client.get("/api/v1/alerts")
        assert alerts.status_code == 200
        alert_list = alerts.json()
        assert isinstance(alert_list, list)
        if scenario == "normal":
            assert alert_list == []
        elif scenario == "leakage":
            assert any(a["type"] == "possible_leakage" and a["zone_id"] == "Z3" for a in alert_list)
        elif scenario == "low_supply":
            assert any(a["type"] == "low_tank_level" for a in alert_list)


def test_invalid_scenario():
    res = client.post("/api/v1/simulation/scenario/invalid_mode")
    assert res.status_code == 400
    body = res.json()
    assert body["status_code"] == 400
    assert "Invalid scenario" in body["detail"]


def test_forecast():
    res = client.get("/api/v1/forecast")
    assert res.status_code == 200
    forecasts = res.json()
    assert len(forecasts) == 5
    assert all(f["predicted_demand_liters"] >= 0 for f in forecasts)


def test_allocation():
    res = client.get("/api/v1/allocation")
    assert res.status_code == 200
    body = res.json()
    assert "total_available_liters" in body
    assert "total_predicted_demand_liters" in body
    assert len(body["allocations"]) == 5


def test_cors_header_for_react_frontend():
    res = client.get(
        "/api/v1/health",
        headers={"Origin": "http://localhost:5173"},
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_missing_telemetry_returns_503(monkeypatch):
    monkeypatch.setattr(routes, "get_latest_readings", lambda: [])
    res = client.get("/api/v1/telemetry/latest")
    assert res.status_code == 503
    assert res.json()["status_code"] == 503


def test_missing_forecast_returns_503(monkeypatch):
    monkeypatch.setattr(routes, "forecast_all_zones", lambda: [])
    res = client.get("/api/v1/forecast")
    assert res.status_code == 503
    assert res.json()["status_code"] == 503


def test_zero_demand_allocation_normalized(monkeypatch):
    monkeypatch.setattr(
        routes,
        "forecast_all_zones",
        lambda: [{"zone_id": "Z1", "zone_name": "Residential North", "predicted_demand_liters": 0}],
    )
    res = client.get("/api/v1/allocation")
    assert res.status_code == 200
    body = res.json()
    assert body["total_predicted_demand_liters"] == 0
    assert body["allocations"] == []
