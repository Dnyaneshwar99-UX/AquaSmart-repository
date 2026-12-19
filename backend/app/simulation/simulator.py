from datetime import datetime, timezone
from app.data.zones import ZONES

_CURRENT_SCENARIO = "normal"

def set_scenario(name: str):
    global _CURRENT_SCENARIO
    _CURRENT_SCENARIO = name

def get_latest_readings():
    readings = []
    for i, zone in enumerate(ZONES):
        inlet = 70 + i * 12
        outlet = inlet - 5
        pressure = 2.6 - i * 0.12
        tank = 80 - i * 6

        if _CURRENT_SCENARIO == "high_demand":
            outlet = inlet * 1.15
        elif _CURRENT_SCENARIO == "leakage" and zone["zone_id"] == "Z3":
            outlet = inlet * 0.55
            pressure = 1.0
        elif _CURRENT_SCENARIO == "low_supply":
            tank = 18

        readings.append({
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "zone_id": zone["zone_id"],
            "zone_name": zone["name"],
            "inlet_flow_lpm": round(inlet, 2),
            "outlet_flow_lpm": round(outlet, 2),
            "pressure_bar": round(pressure, 2),
            "tank_level_pct": tank,
            "scenario": _CURRENT_SCENARIO,
        })
    return readings
