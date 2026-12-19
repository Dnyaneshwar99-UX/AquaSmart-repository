# Butibori Nagar Parishad – Synthetic Water Management Dataset

**IMPORTANT: This dataset is SYNTHETIC (computer-generated).** It is NOT real SCADA, billing or census data of Butibori Nagar Parishad. It was built from a simulation using realistic patterns (Nagpur seasonal temperatures, monsoon, festivals, daily demand profile, tank/pump dynamics) so you can prototype dashboards, forecasting and optimisation. Zone names, populations, tank sizes and loss rates are assumptions. Replace with real data before any decision-making.

Period: 2025-01-01 to 2026-12-18 (718 days). Zones: 6. Wards: 17. Units: kL = kilolitre (1 m3); MLD = million litres/day.

## Files
| File | Rows (approx) | Grain | Use |
|---|---|---|---|
| 01_zones.csv | 6 | zone | master data: population, ESR capacity, priority weight, baseline loss |
| 02_wards.csv | 17 | ward | ward -> zone mapping, households |
| 03_assets.csv | ~40 | asset | source, ESRs, meters, pumps, valves |
| 04_daily_weather_calendar.csv | 718 | day | temperature, rainfall, festival, weekday (demand drivers) |
| 05_hourly_sensor_readings.csv | 103,248 | hour x zone | inflow, metered consumption, ESR level, pressure, chlorine, pump status (with ~1% missing/outlier values, see quality_flag) |
| 06_daily_zone_balance.csv | 4,302 | day x zone | supplied, delivered, losses, unserved demand, NRW % |
| 07_leakage_events.csv | ~80 | event | burst/leak events with estimated loss |
| 08_consumer_connections.csv | 4,800 | connection | category, metered flag, ward |
| 09_monthly_billing.csv | ~100k | connection x month | metered kL, amount (INR), paid flag |
| 10_complaints.csv | ~13,700 | complaint | type, channel, resolution hours (rise when tanks run low) |
| 11_pump_log.csv | 2,872 | day x pump | run hours, energy, breakdown flag |
| 12_water_quality_samples.csv | ~2,100 | sample | pH, turbidity, chlorine, coliform, TDS |
| 13_tanker_deployments.csv | ~900 | day x zone | tanker trips on shortage days |

## Key columns (05_hourly_sensor_readings.csv)
timestamp, zone_id, inflow_kl (water entering zone), metered_consumption_kl (delivered to consumers), esr_level_pct, pressure_bar, residual_chlorine_mgl, pump_on (0/1), quality_flag (ok/missing).

## Built-in patterns worth finding
- Demand rises ~1.2% per degC above 30 C, +10% on festival days, -6% on rain days, weekend uplift.
- Hourly peaks at 6-9 am and 5-8 pm; pumping runs 4-11 am and 3-9 pm.
- Summer (Mar-Jun) source yield drops ~16%: tanks empty, unserved demand and complaints spike, Zone 5 (low-income wards, old pipes) suffers most.
- Leakage events raise losses and lower pressure for several days.
- Zone 6 (MIDC-side) has fast population growth and high floating population.

## Suggested tasks
1. Forecast daily/hourly demand per zone (features: 04 weather + calendar).
2. Detect anomalies/leaks from night flow and pressure drops (05 + 07 labels).
3. Optimise allocation per zone under summer shortage (06 unserved demand, 01 priority weights).
4. Predict complaint volume from tank levels (10 vs 05).
