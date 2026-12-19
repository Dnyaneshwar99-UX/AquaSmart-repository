from app.services.anomaly import detect_alerts
from app.services.allocation import recommend_allocation

def test_leak_alert():
    readings = [{"zone_id":"Z1","zone_name":"Test","inlet_flow_lpm":100,
                 "outlet_flow_lpm":50,"pressure_bar":1.0,"tank_level_pct":80}]
    assert detect_alerts(readings)[0]["type"] == "possible_leakage"

def test_allocation_does_not_exceed_demand():
    forecasts = [{"zone_id":"Z1","zone_name":"A","predicted_demand_liters":100}]
    result = recommend_allocation(forecasts, 200)
    assert result["allocations"][0]["recommended_allocation_liters"] == 100
