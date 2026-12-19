def recommend_allocation(forecasts, total_available_liters):
    # Simple proportional recommendation for the demo.
    total_demand = sum(item["predicted_demand_liters"] for item in forecasts)
    if total_demand <= 0:
        return {"total_available_liters": total_available_liters, "allocations": []}

    allocations = []
    for item in forecasts:
        share = item["predicted_demand_liters"] / total_demand
        allocated = min(item["predicted_demand_liters"], total_available_liters * share)
        allocations.append({
            "zone_id": item["zone_id"],
            "zone_name": item["zone_name"],
            "predicted_demand_liters": item["predicted_demand_liters"],
            "recommended_allocation_liters": round(allocated, 2),
            "shortage_liters": round(max(0, item["predicted_demand_liters"] - allocated), 2),
        })
    return {
        "total_available_liters": total_available_liters,
        "total_predicted_demand_liters": total_demand,
        "allocations": allocations,
    }
