from fastapi import APIRouter, HTTPException
from app.data.zones import ZONES
from app.simulation.simulator import get_latest_readings, set_scenario
from app.services.anomaly import detect_alerts
from app.services.allocation import recommend_allocation
from app.ml.predict import forecast_all_zones

router = APIRouter()

@router.get("/health")
def health():
    return {"status": "ok"}

@router.get("/zones")
def zones():
    return ZONES

@router.get("/telemetry/latest")
def telemetry():
    return get_latest_readings()

@router.post("/simulation/scenario/{scenario}")
def scenario(scenario: str):
    allowed = {"normal", "high_demand", "leakage", "low_supply"}
    if scenario not in allowed:
        raise HTTPException(status_code=400, detail=f"Use one of: {sorted(allowed)}")
    set_scenario(scenario)
    return {"scenario": scenario, "status": "updated"}

@router.get("/alerts")
def alerts():
    return detect_alerts(get_latest_readings())

@router.get("/forecast")
def forecast():
    return forecast_all_zones()

@router.get("/allocation")
def allocation():
    forecasts = forecast_all_zones()
    available = sum(z["available_supply_liters"] for z in ZONES)
    return recommend_allocation(forecasts, available)
