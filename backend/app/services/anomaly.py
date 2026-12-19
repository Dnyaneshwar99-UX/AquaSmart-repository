def detect_alerts(readings):
    alerts = []
    for item in readings:
        gap = item["inlet_flow_lpm"] - item["outlet_flow_lpm"]
        if gap > max(15, item["inlet_flow_lpm"] * 0.25) and item["pressure_bar"] < 1.8:
            alerts.append({
                "zone_id": item["zone_id"],
                "zone_name": item["zone_name"],
                "severity": "high",
                "type": "possible_leakage",
                "message": "Abnormal inlet/outlet flow gap with low pressure. Inspect this zone.",
            })
        if item["tank_level_pct"] < 20:
            alerts.append({
                "zone_id": item["zone_id"],
                "zone_name": item["zone_name"],
                "severity": "medium",
                "type": "low_tank_level",
                "message": "Tank level is low. Review supply and allocation.",
            })
    return alerts
