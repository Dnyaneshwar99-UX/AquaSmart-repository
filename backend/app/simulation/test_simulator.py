"""Automated test suite for the AquaSmart IoT sensor simulator.

Uses Python's built-in `unittest` module so it runs without extra packages
and is also discoverable by `pytest`.

Run from backend/ with:
    python -m unittest app.simulation.test_simulator -v
"""

import csv
from datetime import datetime
from pathlib import Path
import tempfile
import unittest

from app.data.zones import ZONES
from app.services.anomaly import detect_alerts
from app.simulation.scenarios import LEAKAGE_ZONE_ID, VALID_PUMP_STATUSES, VALID_SCENARIOS
from app.simulation.simulator import (
    HISTORICAL_CSV_HEADERS,
    HISTORICAL_CSV_PATH,
    generate_historical_readings_csv,
    generate_telemetry_batch,
    get_latest_readings,
    get_pump_statuses,
    get_scenario,
    reset_simulation,
    save_readings_to_csv,
    set_scenario,
)

REQUIRED_READING_KEYS = {
    "timestamp",
    "zone_id",
    "zone_name",
    "inlet_flow_lpm",
    "outlet_flow_lpm",
    "pressure_bar",
    "tank_level_pct",
    "pump_status",
    "scenario",
    "is_simulated",
}

SENSOR_KEYS = (
    "zone_id",
    "zone_name",
    "inlet_flow_lpm",
    "outlet_flow_lpm",
    "pressure_bar",
    "tank_level_pct",
    "pump_status",
    "scenario",
    "is_simulated",
)


class TestIoTSensorSimulator(unittest.TestCase):
    def setUp(self) -> None:
        reset_simulation("normal", seed=123)

    def tearDown(self) -> None:
        reset_simulation("normal")

    def test_five_zones_generated(self) -> None:
        readings = get_latest_readings()
        self.assertEqual(len(readings), 5)
        expected_ids = {z["zone_id"] for z in ZONES}
        actual_ids = {r["zone_id"] for r in readings}
        self.assertEqual(actual_ids, expected_ids)

    def test_all_required_fields_and_simulation_flag(self) -> None:
        for scenario in VALID_SCENARIOS:
            reset_simulation(scenario, seed=7)
            for reading in get_latest_readings():
                self.assertEqual(set(reading.keys()), REQUIRED_READING_KEYS)
                self.assertIs(reading["is_simulated"], True)
                self.assertEqual(reading["scenario"], scenario)
                # Ensure ISO 8601 timestamp parses cleanly
                datetime.fromisoformat(reading["timestamp"])

    def test_valid_sensor_ranges_across_all_scenarios(self) -> None:
        for scenario in VALID_SCENARIOS:
            batch = generate_telemetry_batch(steps=10, scenario=scenario, seed=99)
            self.assertEqual(len(batch), 50)
            for item in batch:
                self.assertGreater(item["inlet_flow_lpm"], 0)
                self.assertGreaterEqual(item["outlet_flow_lpm"], 0)
                self.assertGreater(item["pressure_bar"], 0)
                self.assertGreaterEqual(item["tank_level_pct"], 0)
                self.assertLessEqual(item["tank_level_pct"], 100)
                self.assertIn(item["pump_status"], VALID_PUMP_STATUSES)
                self.assertIs(item["is_simulated"], True)

    def test_all_four_scenarios_and_invalid_rejected(self) -> None:
        for scenario in VALID_SCENARIOS:
            result = set_scenario(scenario)
            self.assertEqual(result, scenario)
            self.assertEqual(get_scenario(), scenario)
        with self.assertRaises(ValueError):
            set_scenario("unknown_scenario")

    def test_normal_scenario_has_no_alerts(self) -> None:
        reset_simulation("normal", seed=1)
        for _ in range(50):
            readings = get_latest_readings()
            self.assertEqual(detect_alerts(readings), [])

    def test_leakage_produces_abnormal_flow_gap_and_pressure_drop(self) -> None:
        reset_simulation("leakage", seed=42)
        for _ in range(50):
            readings = get_latest_readings()
            leak_item = next(r for r in readings if r["zone_id"] == LEAKAGE_ZONE_ID)
            gap = leak_item["inlet_flow_lpm"] - leak_item["outlet_flow_lpm"]
            threshold = max(15, leak_item["inlet_flow_lpm"] * 0.25)
            self.assertGreater(gap, threshold)
            self.assertLess(leak_item["pressure_bar"], 1.8)

            alerts = detect_alerts(readings)
            self.assertEqual(len(alerts), 1)
            self.assertEqual(alerts[0]["type"], "possible_leakage")
            self.assertEqual(alerts[0]["zone_id"], LEAKAGE_ZONE_ID)

    def test_high_demand_increases_consumption_without_false_alerts(self) -> None:
        normal_batch = generate_telemetry_batch(steps=30, scenario="normal", seed=10)
        high_batch = generate_telemetry_batch(steps=30, scenario="high_demand", seed=10)

        avg_normal_outlet = sum(r["outlet_flow_lpm"] for r in normal_batch) / len(normal_batch)
        avg_high_outlet = sum(r["outlet_flow_lpm"] for r in high_batch) / len(high_batch)
        self.assertGreater(avg_high_outlet, avg_normal_outlet * 1.25)

        reset_simulation("high_demand", seed=10)
        for _ in range(30):
            self.assertEqual(detect_alerts(get_latest_readings()), [])

    def test_low_supply_decreases_tank_levels_over_successive_readings(self) -> None:
        reset_simulation("low_supply", seed=2026)
        history = [get_latest_readings() for _ in range(6)]

        for step_readings in history:
            alerts = detect_alerts(step_readings)
            self.assertEqual(len(alerts), 5)
            self.assertTrue(all(a["type"] == "low_tank_level" for a in alerts))

        for zone in ZONES:
            zid = zone["zone_id"]
            levels = [
                next(r["tank_level_pct"] for r in step_readings if r["zone_id"] == zid)
                for step_readings in history
            ]
            # Every successive reading must be strictly lower than the previous one
            for earlier, later in zip(levels, levels[1:]):
                self.assertLess(later, earlier, f"Tank did not decrease for {zid}: {levels}")

    def test_low_supply_batch_also_decreases_without_mutating_state(self) -> None:
        reset_simulation("normal", seed=5)
        batch = generate_telemetry_batch(steps=5, scenario="low_supply", seed=55)
        self.assertEqual(get_scenario(), "normal")
        for zone in ZONES:
            zid = zone["zone_id"]
            levels = [r["tank_level_pct"] for r in batch if r["zone_id"] == zid]
            self.assertEqual(len(levels), 5)
            for earlier, later in zip(levels, levels[1:]):
                self.assertLess(later, earlier, f"Batch tank did not decrease for {zid}: {levels}")

    def test_pump_statuses_helper(self) -> None:
        statuses = get_pump_statuses(seed=42)
        self.assertEqual(len(statuses), 5)
        for value in statuses.values():
            self.assertIn(value, VALID_PUMP_STATUSES)

    def test_random_seed_produces_repeatable_readings(self) -> None:
        for scenario in VALID_SCENARIOS:
            reset_simulation(scenario, seed=2025)
            run1_step1 = get_latest_readings()
            run1_step2 = get_latest_readings()

            reset_simulation(scenario, seed=2025)
            run2_step1 = get_latest_readings()
            run2_step2 = get_latest_readings()

            for a, b in zip(run1_step1 + run1_step2, run2_step1 + run2_step2):
                self.assertEqual(
                    {k: a[k] for k in SENSOR_KEYS},
                    {k: b[k] for k in SENSOR_KEYS},
                )

        # Also verify batch seed repeatability
        batch1 = generate_telemetry_batch(steps=4, scenario="low_supply", seed=321)
        batch2 = generate_telemetry_batch(steps=4, scenario="low_supply", seed=321)
        for a, b in zip(batch1, batch2):
            self.assertEqual(
                {k: a[k] for k in SENSOR_KEYS},
                {k: b[k] for k in SENSOR_KEYS},
            )

    def test_csv_storage_write_and_append(self) -> None:
        with tempfile.TemporaryDirectory() as tmpdir:
            csv_path = Path(tmpdir) / "historical_readings.csv"

            # First write creates file with header + 5 rows
            readings1 = get_latest_readings(persist=True, seed=1, output_path=csv_path)
            self.assertTrue(csv_path.exists())
            self.assertEqual(len(readings1), 5)

            # Second write appends 5 rows without duplicating header
            save_readings_to_csv(get_latest_readings(seed=2), output_path=csv_path, append=True)

            with csv_path.open("r", encoding="utf-8", newline="") as f:
                rows = list(csv.DictReader(f))
                f.seek(0)
                header = next(csv.reader(f))

            self.assertEqual(header, HISTORICAL_CSV_HEADERS)
            self.assertEqual(len(rows), 10)
            for row in rows:
                self.assertIn(row["pump_status"], VALID_PUMP_STATUSES)
                self.assertEqual(row["is_simulated"], "true")

            # Verify helper generator works with overwrite mode
            written = generate_historical_readings_csv(
                output_path=csv_path, steps_per_scenario=2, seed=42
            )
            self.assertEqual(written, 40)

    def test_repository_historical_csv_exists_and_is_valid(self) -> None:
        self.assertTrue(HISTORICAL_CSV_PATH.exists(), f"Missing {HISTORICAL_CSV_PATH}")
        with HISTORICAL_CSV_PATH.open("r", encoding="utf-8", newline="") as f:
            reader = csv.DictReader(f)
            self.assertEqual(reader.fieldnames, HISTORICAL_CSV_HEADERS)
            rows = list(reader)

        self.assertGreaterEqual(len(rows), 20)
        seen_scenarios = {r["scenario"] for r in rows}
        self.assertEqual(seen_scenarios, set(VALID_SCENARIOS))
        for row in rows:
            datetime.fromisoformat(row["timestamp"])
            self.assertIn(row["pump_status"], VALID_PUMP_STATUSES)
            self.assertEqual(row["is_simulated"], "true")
            self.assertGreater(float(row["inlet_flow_lpm"]), 0)
            self.assertGreaterEqual(float(row["tank_level_pct"]), 0)
            self.assertLessEqual(float(row["tank_level_pct"]), 100)


if __name__ == "__main__":
    unittest.main(verbosity=2)
