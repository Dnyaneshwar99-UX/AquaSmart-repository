# API contract (initial)

Base URL: `http://127.0.0.1:8000`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Backend health |
| GET | `/api/v1/zones` | List configured municipal zones |
| GET | `/api/v1/telemetry/latest` | Latest simulated readings |
| POST | `/api/v1/simulation/scenario/{scenario}` | Disabled until a live telemetry source is connected |
| GET | `/api/v1/forecast` | Next-day demand predictions |
| GET | `/api/v1/alerts` | Current anomaly/shortage alerts |
| GET | `/api/v1/allocation` | Recommended zone allocation |

All values in the initial prototype are simulated. Keep response schemas consistent and coordinate changes with the frontend owner.
