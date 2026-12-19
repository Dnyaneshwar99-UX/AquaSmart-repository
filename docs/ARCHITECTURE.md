# System architecture

## Data flow

1. Simulator creates telemetry for each demo zone: inlet flow, outlet flow, pressure, and tank level.
2. FastAPI validates and exposes telemetry through REST endpoints.
3. Forecast service loads the trained model and predicts demand from zone attributes, weather, and historical consumption features.
4. Anomaly service flags unusual inlet/outlet differences and pressure drops.
5. Allocation service compares total available supply with predicted zone demand and computes a transparent recommended allocation.
6. React dashboard displays KPIs, charts, zone status, forecast, allocation, and alerts.

## Suggested deployment boundary

For the hackathon, run frontend and backend locally. CSV is sufficient as the first data store. Add MongoDB only after the core flow works.
