"""Scenario definitions for the AquaSmart IoT water sensor simulator.

All values are synthetic and illustrative for hackathon demonstration only.
Alert thresholds in app/services/anomaly.py are respected so each demo
scenario behaves predictably:
- normal:      no alerts
- high_demand: elevated flow/consumption, no false leakage or tank alerts
- leakage:     possible_leakage alert triggered on Z3 (Industrial Area)
- low_supply:  tank levels start below 20% and decrease over successive readings
"""

from typing import Any, Dict

# Zone targeted by the simulated pipe leakage scenario
LEAKAGE_ZONE_ID = "Z3"

# Allowed scenario names (must match backend/app/api/routes.py)
VALID_SCENARIOS = ("normal", "high_demand", "leakage", "low_supply")

# Allowed pump status values
VALID_PUMP_STATUSES = ("ON", "OFF")

SCENARIO_CONFIGS: Dict[str, Dict[str, Any]] = {
    "normal": {
        "description": "Normal operating ranges with minor realistic fluctuations; no alerts.",
        "inlet_multiplier": (0.97, 1.03),
        "outlet_ratio": (0.93, 0.97),       # Small 3-7% unaccounted loss (safe)
        "pressure_offset": (-0.08, 0.08),
        "pressure_min": 2.0,
        "tank_offset": (-2.0, 2.0),
        "tank_range": (25.0, 98.0),
    },
    "high_demand": {
        "description": "High consumption surge; elevated flow without false leakage or low-tank alerts.",
        "inlet_multiplier": (1.18, 1.28),
        "outlet_ratio": (1.05, 1.16),       # High demand drawing down slightly from tank
        "pressure_offset": (-0.25, -0.10),
        "pressure_min": 1.85,               # Kept >= 1.8 to avoid false leakage alert
        "tank_offset": (-14.0, -8.0),
        "tank_range": (25.0, 85.0),         # Kept >= 20 to avoid false low_tank_level alert
    },
    "leakage": {
        "description": "Simulated pipe leak in Z3 with large inlet/outlet gap and low pressure.",
        "inlet_multiplier": (0.97, 1.03),
        "outlet_ratio": (0.93, 0.97),
        "pressure_offset": (-0.08, 0.08),
        "pressure_min": 2.0,
        "tank_offset": (-2.0, 2.0),
        "tank_range": (25.0, 98.0),
        "leak_zone": {
            "zone_id": LEAKAGE_ZONE_ID,
            "inlet_multiplier": (1.05, 1.15),
            "outlet_ratio": (0.50, 0.62),   # 38-50% water loss (> 25% threshold)
            "pressure_bar": (0.90, 1.25),   # Clearly < 1.8 bar threshold
            "tank_offset": (-18.0, -12.0),
            "tank_range": (25.0, 70.0),     # Kept >= 20 so only leakage alert fires
        },
    },
    "low_supply": {
        "description": "Reduced reservoir availability with declining low tank levels across all zones.",
        "inlet_multiplier": (0.65, 0.78),
        "outlet_ratio": (0.90, 0.96),       # Small flow gap to avoid false leakage alert
        "pressure_offset": (-0.40, -0.25),
        "pressure_min": 1.85,               # Kept >= 1.8 to avoid false leakage alert
        "tank_start_range": (16.0, 19.0),   # Starts < 20% to trigger low_tank_level immediately
        "tank_drop_step": (0.5, 1.3),       # Decreases each successive reading
        "tank_min": 2.0,                    # Floor so tank never goes negative
        "pump_off_below_pct": 14.0,         # Dry-run protection shuts pump OFF below 14%
    },
}


def validate_scenario(name: str) -> str:
    """Validate and normalize a scenario name."""
    normalized = name.strip().lower()
    if normalized not in VALID_SCENARIOS:
        raise ValueError(
            f"Invalid scenario '{name}'. Use one of: {', '.join(VALID_SCENARIOS)}"
        )
    return normalized
