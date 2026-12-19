# AquaSmart – Smart City Water Supply System
**Hackathon prototype | PS 1.2 – Butibori Nagar Parishad**

A software-first prototype for municipal water monitoring, demand forecasting, anomaly/leakage alerts, and zone-wise allocation. It includes synthetic sample records and a local simulation for development. Replace them with verified municipal data before operational use.

## Proposed architecture

```text
React + Tailwind dashboard
        |
        | HTTP / REST (polling initially)
        v
FastAPI backend
  |-- /api/v1/zones       zone configuration
  |-- /api/v1/telemetry   configured sensor readings
  |-- /api/v1/forecast    next-day demand prediction
  |-- /api/v1/alerts      anomaly and shortage alerts
  |-- /api/v1/allocation recommended zone allocation
        |
        +--> Python simulator (dummy data) or configured live telemetry source
        +--> ML model (Scikit-learn RandomForestRegressor)
        +--> Rule-based anomaly detection
        +--> Allocation logic
        +--> CSV data initially; MongoDB optional later
```

## Team collaboration – suggested ownership

| Workstream | Suggested owner | Main folders |
|---|---|---|
| Frontend dashboard | Member 1 | `frontend/` |
| Backend/API + integration | Member 2 | `backend/app/api/`, `backend/app/schemas/` |
| Telemetry integration + data | Member 3 | `backend/app/simulation/`, `backend/data/` |
| ML + allocation + testing | Member 4 | `backend/app/ml/`, `backend/app/services/`, `backend/tests/` |

If there are fewer members, combine simulator/data with ML, or backend/API with integration.

## Folder guide

- `frontend/` – React user interface, charts, zone map, API client.
- `backend/app/api/` – HTTP endpoints.
- `backend/app/simulation/` – generates dummy sensor readings for development; connect an approved telemetry source for live operation.
- `backend/app/ml/` – model training and prediction.
- `backend/app/services/` – leakage/anomaly checks, allocation, alert logic.
- `backend/data/` – synthetic development CSVs; replace with approved verified records for real use.
- `backend/models/` – saved trained model (generated locally; not committed).
- `docs/` – architecture, API contract, scenario definitions, data dictionary.
- `scripts/` – helper scripts for generating data and training.
- `tests/` – backend tests.

## Quick start

### Backend (Python 3.10+ recommended)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API docs: `http://127.0.0.1:8000/docs`

### Frontend (Node.js LTS)

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite usually serves the app at `http://localhost:5173`.

### Configure and train the demand model

From the `backend/` directory with the virtual environment active:

```bash
python -m app.ml.train
```

The included `backend/data/water_consumption.csv` is synthetic training data. Run this command to train and save a local model under `backend/models/`. Replace the CSV with approved historical data before operational use.

## Operational workflow

1. Start the backend and frontend using Quick Start. The dashboard defaults to local dummy data and works without a backend.
2. Switch to Live FastAPI in Settings to request zones, telemetry, forecasts, alerts, and allocations from the backend.
3. For real operation, replace the illustrative zones and synthetic training CSV with approved municipal records, connect an authorized telemetry source, then train and validate the model.
4. Have operations staff review alerts and allocation recommendations; validate the outputs locally before use.

## Important prototype assumptions

1. Included zone, telemetry, and consumption records are synthetic examples, not official municipal records or validated network assets.
2. Leakage alerts are heuristic indicators. A real deployment needs calibrated sensors, pressure/flow network modelling, and field verification.
3. Allocation is a recommendation only. Actual municipal allocation requires validated supply, demand, legal, operational, and public-health constraints.
4. Keep real API keys and credentials in `.env`; never commit them.

## Git collaboration

1. Create one GitHub repository and push this project.
2. Add collaborators through **Settings → Collaborators**.
3. Ask each member to clone the repository.
4. Each member should work on a separate branch, e.g. `feature/frontend`, `feature/simulator`, `feature/ml`.
5. Merge through pull requests; avoid editing the same files simultaneously.
