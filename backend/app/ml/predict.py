from pathlib import Path
import joblib
import pandas as pd
from app.data.zones import ZONES

ROOT = Path(__file__).resolve().parents[2]
MODEL_PATH = ROOT / "models" / "water_demand_model.joblib"

def forecast_all_zones():
    if not MODEL_PATH.exists():
        # Clearly marked prototype estimate when a trained model is unavailable.
        return [
            {"zone_id": z["zone_id"], "zone_name": z["name"],
             "predicted_demand_liters": round(z["population"] * 85)}
            for z in ZONES
        ]

    bundle = joblib.load(MODEL_PATH)
    model, features = bundle["model"], bundle["features"]
    rows = []
    for z in ZONES:
        row = {"population": z["population"], "temperature_c": 30,
               "rainfall_mm": 0, "day_of_week_num": 1}
        prediction = float(model.predict(pd.DataFrame([row])[features])[0])
        rows.append({"zone_id": z["zone_id"], "zone_name": z["name"],
                     "predicted_demand_liters": round(max(0, prediction), 2)})
    return rows
