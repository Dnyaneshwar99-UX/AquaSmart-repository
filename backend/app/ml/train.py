from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "water_consumption.csv"
MODEL_DIR = ROOT / "models"
MODEL_DIR.mkdir(exist_ok=True)
MODEL_PATH = MODEL_DIR / "water_demand_model.joblib"

def main():
    df = pd.read_csv(DATA)
    df["day_of_week_num"] = pd.to_datetime(df["date"]).dt.dayofweek
    features = ["population", "temperature_c", "rainfall_mm", "day_of_week_num"]
    model = RandomForestRegressor(n_estimators=100, random_state=42)
    model.fit(df[features], df["consumption_liters"])
    joblib.dump({"model": model, "features": features}, MODEL_PATH)
    print(f"Saved model: {MODEL_PATH}")

if __name__ == "__main__":
    main()
