# Data dictionary

## water_consumption.csv
- `date`: date of observation (YYYY-MM-DD)
- `zone_id`: configured municipal zone identifier
- `population`: illustrative population
- `temperature_c`: illustrative daily temperature
- `rainfall_mm`: illustrative rainfall
- `day_of_week`: weekday name
- `consumption_liters`: observed daily consumption from an approved source

## Telemetry object
- `timestamp`: ISO timestamp
- `zone_id`: zone identifier
- `inlet_flow_lpm`: inlet flow, litres/minute
- `outlet_flow_lpm`: accounted outlet flow, litres/minute
- `pressure_bar`: illustrative pressure
- `tank_level_pct`: illustrative reservoir/tank level

## Zone configuration
Zone names and population values in this scaffold are placeholders. Replace them only with sourced/verified local data, or label them clearly as simulated.
