import logging
from typing import List

from fastapi import APIRouter, HTTPException, Path

from app.api.schemas import (
    ALLOWED_SCENARIOS,
    AlertItem,
    AllocationResponse,
    ErrorResponse,
    ForecastItem,
    HealthResponse,
    ScenarioResponse,
    TelemetryReading,
    ZoneResponse,
)
from app.data.zones import ZONES
from app.ml.predict import forecast_all_zones
from app.services.allocation import recommend_allocation
from app.services.anomaly import detect_alerts
from app.simulation.simulator import get_latest_readings, set_scenario

logger = logging.getLogger(__name__)

router = APIRouter()


def _fetch_zones():
    if not ZONES:
        raise HTTPException(
            status_code=404,
            detail="Zone configuration is missing or empty.",
        )
    return ZONES


def _fetch_telemetry():
    try:
        readings = get_latest_readings()
    except Exception as exc:
        logger.exception("Failed to fetch telemetry readings from simulator.")
        raise HTTPException(
            status_code=503,
            detail="Telemetry simulator is unavailable.",
        ) from exc

    if not readings:
        raise HTTPException(
            status_code=503,
            detail="No telemetry readings available.",
        )
    return readings


def _fetch_forecasts():
    try:
        forecasts = forecast_all_zones()
    except Exception as exc:
        logger.exception("Failed to generate demand forecasts.")
        raise HTTPException(
            status_code=503,
            detail="Demand forecasting service is unavailable.",
        ) from exc

    if not forecasts:
        raise HTTPException(
            status_code=503,
            detail="No forecast data available.",
        )
    return forecasts


@router.get(
    "/health",
    response_model=HealthResponse,
    tags=["Health"],
    summary="Backend health check",
)
def health() -> HealthResponse:
    return HealthResponse(status="ok")


@router.get(
    "/zones",
    response_model=List[ZoneResponse],
    responses={404: {"model": ErrorResponse}},
    tags=["Zones"],
    summary="List configured demo zones",
)
def zones():
    return _fetch_zones()


@router.get(
    "/telemetry/latest",
    response_model=List[TelemetryReading],
    responses={503: {"model": ErrorResponse}},
    tags=["Telemetry"],
    summary="Get latest simulated sensor readings",
)
def telemetry():
    return _fetch_telemetry()


@router.post(
    "/simulation/scenario/{scenario}",
    response_model=ScenarioResponse,
    responses={
        400: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    tags=["Simulation"],
    summary="Switch the active simulation scenario",
)
def update_scenario(
    scenario: str = Path(
        ...,
        description=f"Scenario name. Allowed values: {', '.join(ALLOWED_SCENARIOS)}",
    ),
):
    if scenario not in ALLOWED_SCENARIOS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid scenario '{scenario}'. Use one of: {list(ALLOWED_SCENARIOS)}",
        )
    try:
        set_scenario(scenario)
    except Exception as exc:
        logger.exception("Failed to update simulation scenario to %s.", scenario)
        raise HTTPException(
            status_code=503,
            detail="Failed to update simulation scenario.",
        ) from exc

    return ScenarioResponse(scenario=scenario, status="updated")


@router.get(
    "/forecast",
    response_model=List[ForecastItem],
    responses={503: {"model": ErrorResponse}},
    tags=["Forecast"],
    summary="Get next-day demand forecast per zone",
)
def forecast():
    return _fetch_forecasts()


@router.get(
    "/alerts",
    response_model=List[AlertItem],
    responses={503: {"model": ErrorResponse}},
    tags=["Alerts"],
    summary="Detect current anomaly and shortage alerts",
)
def alerts():
    readings = _fetch_telemetry()
    try:
        detected = detect_alerts(readings)
    except Exception as exc:
        logger.exception("Failed to run anomaly detection on telemetry readings.")
        raise HTTPException(
            status_code=503,
            detail="Anomaly detection service is unavailable.",
        ) from exc

    return detected if detected is not None else []


@router.get(
    "/allocation",
    response_model=AllocationResponse,
    responses={
        404: {"model": ErrorResponse},
        503: {"model": ErrorResponse},
    },
    tags=["Allocation"],
    summary="Get recommended zone-wise water allocation",
)
def allocation():
    zone_list = _fetch_zones()
    forecasts = _fetch_forecasts()

    try:
        available = sum(max(0, z.get("available_supply_liters", 0)) for z in zone_list)
        result = recommend_allocation(forecasts, available)
    except (KeyError, TypeError, ValueError) as exc:
        logger.exception("Invalid data encountered during water allocation calculation.")
        raise HTTPException(
            status_code=503,
            detail="Allocation calculation failed due to invalid input data.",
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected error during water allocation calculation.")
        raise HTTPException(
            status_code=503,
            detail="Water allocation service is unavailable.",
        ) from exc

    if not isinstance(result, dict):
        raise HTTPException(
            status_code=503,
            detail="Allocation service returned an invalid response.",
        )

    return {
        "total_available_liters": result.get("total_available_liters", available),
        "total_predicted_demand_liters": result.get("total_predicted_demand_liters", 0.0),
        "allocations": result.get("allocations", []),
    }
