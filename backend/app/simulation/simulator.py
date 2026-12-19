"""IoT water sensor telemetry simulator for AquaSmart (SIMULATED prototype data).

Public API imported by backend/app/api/routes.py (Member 2):
- set_scenario(name: str)
- get_latest_readings()

Additional compatible helpers inside this module:
- get_scenario()
- set_seed(seed: Optional[int])
- reset_simulation(scenario: str = "normal", seed: Optional[int] = None)
- get_pump_statuses()
- save_readings_to_csv(readings, output_path=HISTORICAL_CSV_PATH, append=True)
- generate_telemetry_batch(steps=10, interval_seconds=60, scenario=None, seed=None, save_csv=False)

Compatibility note:
Every generated reading includes all 8 existing keys (`timestamp`, `zone_id`,
`zone_name`, `inlet_flow_lpm`, `outlet_flow_lpm`, `pressure_bar`,
`tank_level_pct`, `scenario`) plus two additive fields (`pump_status` and
`is_simulated`). Because `routes.py` has no strict Pydantic response_model and
`anomaly.py` / `App.jsx` read only named keys, existing integrations continue
to work without modification. All readings are clearly marked as simulated.
"""

import csv
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import random
from typing import Any, Dict, List, Optional

from app.data.zones import ZONES
from app.simulation.scenarios import SCENARIO_CONFIGS, VALID_SCENARIOS, validate_scenario

HISTORICAL_CSV_PATH = Path(__file__).resolve().parents[2] / "data" / "historical_readings.csv"

HISTORICAL_CSV_HEADERS = [
    "timestamp",
    "zone_id",
    "inlet_flow_lpm",
    "outlet_flow_lpm",
    "pressure_bar",
    "tank_level_pct",
    "pump_status",
    "scenario",
    "is_simulated",
]

_CURRENT_SCENARIO = "normal"
_RNG = random.Random()
_TANK_LEVELS: Dict[str, float] = {}


def _clamp(value: float, low: float, high: float) -> float:
    """Keep a number within [low, high]."""
    return max(low, min(high, value))


def _determine_pump_status(scenario: str, tank_level_pct: float) -> str:
    """Return 'ON' or 'OFF' based on tank level and scenario rules."""
    if scenario == "low_supply":
        cutoff = SCENARIO_CONFIGS["low_supply"]["pump_off_below_pct"]
        return "OFF" if tank_level_pct < cutoff else "ON"
    return "OFF" if tank_level_pct >= 95.0 else "ON"


def set_seed(seed: Optional[int]) -> None:
    """Seed the simulator's random number generator for repeatable readings.

    Pass `None` to return to non-deterministic random behavior.
    """
    global _RNG
    _RNG = random.Random(seed)


def set_scenario(name: str) -> str:
    """Set the active simulation scenario and reset per-zone tank state.

    Valid values: 'normal', 'high_demand', 'leakage', 'low_supply'.
    """
    global _CURRENT_SCENARIO
    _CURRENT_SCENARIO = validate_scenario(name)
    _TANK_LEVELS.clear()
    return _CURRENT_SCENARIO


def reset_simulation(scenario: str = "normal", seed: Optional[int] = None) -> None:
    """Reset scenario, RNG seed, and tracked tank levels in one call."""
    set_seed(seed)
    set_scenario(scenario)


def get_scenario() -> str:
    """Return the currently active simulation scenario."""
    return _CURRENT_SCENARIO


def _build_zone_reading(
    index: int,
    zone: Dict[str, Any],
    scenario: str,
    timestamp: str,
    rng: random.Random,
    tank_state: Dict[str, float],
) -> Dict[str, Any]:
    """Generate one simulated telemetry object matching the API/data contract."""
    config = SCENARIO_CONFIGS[scenario]
    zone_id = zone["zone_id"]
    base_inlet = 70.0 + index * 12.0
    base_pressure = 2.60 - index * 0.12
    base_tank = 80.0 - index * 6.0

    leak_zone = config.get("leak_zone")
    is_leak_target = leak_zone is not None and zone_id == leak_zone["zone_id"]

    if is_leak_target:
        inlet = base_inlet * rng.uniform(*leak_zone["inlet_multiplier"])
        outlet = inlet * rng.uniform(*leak_zone["outlet_ratio"])
        pressure = rng.uniform(*leak_zone["pressure_bar"])
        tank_low, tank_high = leak_zone["tank_range"]
        tank = _clamp(base_tank + rng.uniform(*leak_zone["tank_offset"]), tank_low, tank_high)
    else:
        inlet = base_inlet * rng.uniform(*config["inlet_multiplier"])
        outlet = inlet * rng.uniform(*config["outlet_ratio"])
        pressure = max(
            config["pressure_min"],
            base_pressure + rng.uniform(*config["pressure_offset"]),
        )
        if scenario == "low_supply":
            if zone_id not in tank_state:
                tank = rng.uniform(*config["tank_start_range"])
            else:
                drop = rng.uniform(*config["tank_drop_step"])
                tank = max(config["tank_min"], tank_state[zone_id] - drop)
            tank_state[zone_id] = tank
        else:
            tank_low, tank_high = config["tank_range"]
            tank = _clamp(base_tank + rng.uniform(*config["tank_offset"]), tank_low, tank_high)
            tank_state[zone_id] = tank

    rounded_tank = round(tank, 1)
    pump_status = _determine_pump_status(scenario, rounded_tank)

    return {
        "timestamp": timestamp,
        "zone_id": zone_id,
        "zone_name": zone["name"],
        "inlet_flow_lpm": round(inlet, 2),
        "outlet_flow_lpm": round(outlet, 2),
        "pressure_bar": round(pressure, 2),
        "tank_level_pct": rounded_tank,
        "pump_status": pump_status,
        "scenario": scenario,
        "is_simulated": True,
    }


def save_readings_to_csv(
    readings: List[Dict[str, Any]],
    output_path: Path = HISTORICAL_CSV_PATH,
    append: bool = True,
) -> int:
    """Save generated telemetry readings to historical_readings.csv.

    Creates parent directories and writes the header row automatically when
    creating a new/empty file or overwriting (`append=False`).
    Returns the number of rows written.
    """
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    mode = "a" if append else "w"
    write_header = (not append) or (not output_path.exists()) or (output_path.stat().st_size == 0)

    rows_written = 0
    with output_path.open(mode, newline="", encoding="utf-8") as csvfile:
        writer = csv.DictWriter(csvfile, fieldnames=HISTORICAL_CSV_HEADERS)
        if write_header:
            writer.writeheader()
        for item in readings:
            writer.writerow({
                "timestamp": item["timestamp"],
                "zone_id": item["zone_id"],
                "inlet_flow_lpm": item["inlet_flow_lpm"],
                "outlet_flow_lpm": item["outlet_flow_lpm"],
                "pressure_bar": item["pressure_bar"],
                "tank_level_pct": item["tank_level_pct"],
                "pump_status": item["pump_status"],
                "scenario": item["scenario"],
                "is_simulated": str(bool(item["is_simulated"])).lower(),
            })
            rows_written += 1

    return rows_written


def get_latest_readings(
    persist: bool = False,
    seed: Optional[int] = None,
    output_path: Path = HISTORICAL_CSV_PATH,
) -> List[Dict[str, Any]]:
    """Return the latest simulated sensor reading for every configured zone.

    Args:
        persist: When True, appends generated readings to `output_path`.
                 Defaults to False so repeated API polling does not grow disk files unexpectedly.
        seed: Optional one-off seed for reproducible output without mutating module RNG.
        output_path: CSV path used when `persist=True`.
    """
    timestamp = datetime.now(timezone.utc).isoformat()
    rng = _RNG if seed is None else random.Random(seed)
    readings = [
        _build_zone_reading(i, zone, _CURRENT_SCENARIO, timestamp, rng, _TANK_LEVELS)
        for i, zone in enumerate(ZONES)
    ]
    if persist:
        save_readings_to_csv(readings, output_path=output_path, append=True)
    return readings


def get_pump_statuses(seed: Optional[int] = None) -> Dict[str, str]:
    """Return a {zone_id: 'ON'|'OFF'} map from the latest simulated readings."""
    return {item["zone_id"]: item["pump_status"] for item in get_latest_readings(seed=seed)}


def generate_telemetry_batch(
    steps: int = 10,
    interval_seconds: int = 60,
    scenario: Optional[str] = None,
    seed: Optional[int] = None,
    save_csv: bool = False,
    output_path: Path = HISTORICAL_CSV_PATH,
    append_csv: bool = True,
) -> List[Dict[str, Any]]:
    """Generate a sequence of simulated readings without changing active state.

    When `scenario='low_supply'`, tank levels decrease realistically step by step.
    """
    if steps < 1:
        raise ValueError("steps must be at least 1")
    active = _CURRENT_SCENARIO if scenario is None else validate_scenario(scenario)
    rng = random.Random(seed)
    local_tanks: Dict[str, float] = {}
    start_time = datetime.now(timezone.utc) - timedelta(seconds=interval_seconds * (steps - 1))

    batch: List[Dict[str, Any]] = []
    for step in range(steps):
        ts = (start_time + timedelta(seconds=interval_seconds * step)).isoformat()
        for i, zone in enumerate(ZONES):
            batch.append(_build_zone_reading(i, zone, active, ts, rng, local_tanks))

    if save_csv:
        save_readings_to_csv(batch, output_path=output_path, append=append_csv)
    return batch


def generate_historical_readings_csv(
    output_path: Path = HISTORICAL_CSV_PATH,
    steps_per_scenario: int = 5,
    interval_seconds: int = 60,
    seed: int = 42,
) -> int:
    """Create a reproducible sample historical_readings.csv across all 4 scenarios."""
    rng = random.Random(seed)
    total_steps = steps_per_scenario * len(VALID_SCENARIOS)
    start_time = datetime.now(timezone.utc) - timedelta(seconds=interval_seconds * (total_steps - 1))

    all_readings: List[Dict[str, Any]] = []
    step_index = 0
    for scenario_name in VALID_SCENARIOS:
        local_tanks: Dict[str, float] = {}
        for _ in range(steps_per_scenario):
            ts = (start_time + timedelta(seconds=interval_seconds * step_index)).isoformat()
            for i, zone in enumerate(ZONES):
                all_readings.append(
                    _build_zone_reading(i, zone, scenario_name, ts, rng, local_tanks)
                )
            step_index += 1

    return save_readings_to_csv(all_readings, output_path=output_path, append=False)


if __name__ == "__main__":
    # Run from backend/ with: python -m app.simulation.simulator
    rows = generate_historical_readings_csv()
    print(f"Saved {rows} simulated telemetry rows to {HISTORICAL_CSV_PATH}")
    for scenario_name in VALID_SCENARIOS:
        reset_simulation(scenario_name, seed=42)
        print(f"\n=== Scenario: {scenario_name} ===")
        print(json.dumps(get_latest_readings(), indent=2))
    reset_simulation("normal")
