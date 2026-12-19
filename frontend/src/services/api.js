const BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
export async function getDashboardData() {
  const [zones, telemetry, forecast, alerts, allocation] = await Promise.all([
    fetch(`${BASE}/zones`), fetch(`${BASE}/telemetry/latest`), fetch(`${BASE}/forecast`),
    fetch(`${BASE}/alerts`), fetch(`${BASE}/allocation`)
  ])
  for (const response of [zones, telemetry, forecast, alerts, allocation]) {
    if (!response.ok) throw new Error('Backend request failed. Is FastAPI running?')
  }
  return {
    zones: await zones.json(), telemetry: await telemetry.json(),
    forecast: await forecast.json(), alerts: await alerts.json(),
    allocation: await allocation.json()
  }
}
export async function setScenario(scenario) {
  const response = await fetch(`${BASE}/simulation/scenario/${scenario}`, { method: 'POST' })
  if (!response.ok) throw new Error('Could not change simulation scenario')
  return response.json()
}
