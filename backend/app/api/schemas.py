from typing import List, Literal
from pydantic import BaseModel, Field

ScenarioName = Literal["normal", "high_demand", "leakage", "low_supply"]
ALLOWED_SCENARIOS: tuple[str, ...] = ("normal", "high_demand", "leakage", "low_supply")


class HealthResponse(BaseModel):
    status: Literal["ok"] = Field(..., description="API health status")
    service: str = Field(default="AquaSmart API", description="Service identifier")
    version: str = Field(default="0.1.0", description="API version")


class ZoneResponse(BaseModel):
    zone_id: str
    name: str
    type: str
    population: int = Field(..., ge=0)
    available_supply_liters: float = Field(..., ge=0)
    priority: int = Field(..., ge=1)


class TelemetryReading(BaseModel):
    timestamp: str
    zone_id: str
    zone_name: str
    inlet_flow_lpm: float
    outlet_flow_lpm: float
    pressure_bar: float
    tank_level_pct: float
    pump_status: Literal["ON", "OFF"] = "ON"
    scenario: str
    is_simulated: bool = True


class ScenarioResponse(BaseModel):
    scenario: ScenarioName
    status: Literal["updated"] = "updated"


class ForecastItem(BaseModel):
    zone_id: str
    zone_name: str
    predicted_demand_liters: float = Field(..., ge=0)


class AlertItem(BaseModel):
    zone_id: str
    zone_name: str
    severity: str
    type: str
    message: str


class AllocationItem(BaseModel):
    zone_id: str
    zone_name: str
    predicted_demand_liters: float = Field(..., ge=0)
    recommended_allocation_liters: float = Field(..., ge=0)
    shortage_liters: float = Field(..., ge=0)


class AllocationResponse(BaseModel):
    total_available_liters: float = Field(..., ge=0)
    total_predicted_demand_liters: float = Field(..., ge=0)
    allocations: List[AllocationItem]


class ErrorResponse(BaseModel):
    status_code: int
    detail: str
