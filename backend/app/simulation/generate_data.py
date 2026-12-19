"""Generate synthetic daily water consumption data for AquaSmart ML training.

Writes backend/data/water_consumption.csv with the exact columns documented
in docs/DATA_DICTIONARY.md and expected by backend/app/ml/train.py.

Run from backend/ with:
    python -m app.simulation.generate_data
"""

import csv
from datetime import date, timedelta
from pathlib import Path
import random

from app.data.zones import ZONES

DATA_FILE = Path(__file__).resolve().parents[2] / "data" / "water_consumption.csv"

CSV_HEADERS = [
    "date",
    "zone_id",
    "population",
    "temperature_c",
    "rainfall_mm",
    "day_of_week",
    "consumption_liters",
]

# Base daily consumption (liters/day at ~29 C, dry weekday) aligned with the
# initial illustrative rows in backend/data/water_consumption.csv.
ZONE_BASELINES = {
    "Z1": {"base_liters": 425000, "sat_mult": 1.05, "sun_mult": 1.03},
    "Z2": {"base_liters": 352000, "sat_mult": 1.05, "sun_mult": 1.03},
    "Z3": {"base_liters": 525000, "sat_mult": 1.02, "sun_mult": 0.92},
    "Z4": {"base_liters": 195000, "sat_mult": 1.06, "sun_mult": 0.90},
    "Z5": {"base_liters": 250000, "sat_mult": 1.04, "sun_mult": 1.02},
}


def generate_consumption_csv(
    output_path: Path = DATA_FILE,
    start_date: date = date(2026, 1, 1),
    days: int = 90,
    seed: int = 42,
) -> int:
    """Create a reproducible synthetic water consumption CSV file.

    Returns the number of data rows written (excluding the header).
    """
    rng = random.Random(seed)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    rows_written = 0

    with output_path.open("w", newline="", encoding="utf-8") as csvfile:
        writer = csv.writer(csvfile)
        writer.writerow(CSV_HEADERS)

        for day_offset in range(days):
            current_date = start_date + timedelta(days=day_offset)
            day_name = current_date.strftime("%A")

            # Gentle seasonal warming trend (Jan -> Mar) plus daily weather variation
            seasonal_temp = 29.0 + (day_offset / max(1, days - 1)) * 7.0
            temperature_c = round(seasonal_temp + rng.uniform(-2.0, 2.0))

            # Mostly dry with occasional rain events that slightly cool demand
            if rng.random() < 0.14:
                rainfall_mm = rng.choice([2, 3, 5, 8, 12, 15])
                temperature_c = max(22, temperature_c - 2)
            else:
                rainfall_mm = 0

            for zone in ZONES:
                zone_id = zone["zone_id"]
                profile = ZONE_BASELINES[zone_id]
                base = profile["base_liters"]

                if day_name == "Saturday":
                    day_mult = profile["sat_mult"]
                elif day_name == "Sunday":
                    day_mult = profile["sun_mult"]
                else:
                    day_mult = 1.0

                temp_mult = 1.0 + (temperature_c - 29.0) * 0.018
                rain_mult = max(0.88, 1.0 - rainfall_mm * 0.008)
                noise_mult = rng.uniform(0.97, 1.03)

                consumption = round(base * day_mult * temp_mult * rain_mult * noise_mult)

                writer.writerow([
                    current_date.isoformat(),
                    zone_id,
                    zone["population"],
                    temperature_c,
                    rainfall_mm,
                    day_name,
                    consumption,
                ])
                rows_written += 1

    return rows_written


if __name__ == "__main__":
    count = generate_consumption_csv()
    print(f"Generated {count} synthetic rows in {DATA_FILE}")
