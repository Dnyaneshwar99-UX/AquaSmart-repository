import {
  DEMO_ZONES,
  computeMockAllocation,
  detectMockAlerts,
  generateMockForecast,
  generateMockTelemetry,
} from './mockData'
const DEFAULT_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'
).replace(/\/+$/, '')

let localScenario = 'normal'

function normalizeBaseUrl(url) {
  return (url || DEFAULT_BASE_URL).trim().replace(/\/+$/, '')
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    if (!res.ok) {
      let detail = `HTTP ${res.status}`
      try {
        const errBody = await res.json()
        if (errBody?.detail) detail = errBody.detail
      } catch {
        // Keep HTTP status message when response body is not JSON
      }
      throw new Error(detail)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function checkBackendHealth(baseUrl = DEFAULT_BASE_URL) {
  const apiBase = normalizeBaseUrl(baseUrl)
  try {
    const res = await fetchJson(`${apiBase}/health`)
    return res?.status === 'ok'
  } catch {
    return false
  }
}

/**
 * Fetches dashboard data from FastAPI or uses local dummy records in demo mode.
 */
export async function getDashboardData({
  mode = 'live',
  baseUrl = DEFAULT_BASE_URL,
  scenario = localScenario,
  weatherParams = { temperature_c: 30, rainfall_mm: 0, day_of_week_num: 1 },
  thresholds = { lowTankPct: 20, minPressureBar: 1.8 },
  supplyOverrideLiters = null,
  priorityWeighted = false,
} = {}) {
  if (mode === 'live') {
    const apiBase = normalizeBaseUrl(baseUrl)
    const [zones, telemetry, forecast, alerts, allocation] = await Promise.all([
      fetchJson(`${apiBase}/zones`),
      fetchJson(`${apiBase}/telemetry/latest`),
      fetchJson(`${apiBase}/forecast`),
      fetchJson(`${apiBase}/alerts`),
      fetchJson(`${apiBase}/allocation`),
    ])

    // Give backend alerts stable IDs and matching telemetry timestamps for UI acknowledgement
    const telemetryByZone = Object.fromEntries(telemetry.map((t) => [t.zone_id, t]))
    const enrichedAlerts = (alerts || []).map((a) => ({
      ...a,
      id: a.id || `${a.type}-${a.zone_id}`,
      timestamp: a.timestamp || telemetryByZone[a.zone_id]?.timestamp || new Date().toISOString(),
    }))

    return {
      source: 'live',
      scenario: telemetry[0]?.scenario || scenario,
      zones,
      telemetry,
      forecast,
      alerts: enrichedAlerts,
      allocation,
    }
  }

  const telemetry = generateMockTelemetry(scenario)
  const forecast = generateMockForecast(scenario, weatherParams)
  const alerts = detectMockAlerts(telemetry, thresholds)
  const totalSupply = DEMO_ZONES.reduce((sum, zone) => sum + zone.available_supply_liters, 0)
  const availableSupply = supplyOverrideLiters ?? (scenario === 'low_supply' ? totalSupply * 0.65 : totalSupply)

  return {
    source: 'demo',
    scenario,
    zones: DEMO_ZONES,
    telemetry,
    forecast,
    alerts,
    allocation: computeMockAllocation(forecast, availableSupply, priorityWeighted),
  }

}

export async function setSimulationScenario(
  scenario,
  { mode = 'live', baseUrl = DEFAULT_BASE_URL } = {}
) {
  localScenario = scenario
  if (mode === 'live') {
    const apiBase = normalizeBaseUrl(baseUrl)
    return fetchJson(`${apiBase}/simulation/scenario/${encodeURIComponent(scenario)}`, {
      method: 'POST',
    })
  }
  return { scenario, status: 'updated', source: 'demo' }
}
