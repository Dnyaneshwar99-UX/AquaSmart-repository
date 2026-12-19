import {
  DEMO_ZONES,
  computeMockAllocation,
  detectMockAlerts,
  generateMockForecast,
  generateMockTelemetry,
} from './mockData'

const DEFAULT_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1'

let localScenario = 'normal'

async function fetchJson(url, options = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

export async function checkBackendHealth(baseUrl = DEFAULT_BASE_URL) {
  try {
    const res = await fetchJson(`${baseUrl}/health`)
    return res?.status === 'ok'
  } catch {
    return false
  }
}

/**
 * Fetches dashboard bundle either from the Python FastAPI backend ('live')
 * or from the deterministic local simulation engine ('demo').
 */
export async function getDashboardData({
  mode = 'demo',
  baseUrl = DEFAULT_BASE_URL,
  scenario = localScenario,
  weatherParams = { temperature_c: 30, rainfall_mm: 0, day_of_week_num: 1 },
  thresholds = { lowTankPct: 20, minPressureBar: 1.8 },
  supplyOverrideLiters = null,
  priorityWeighted = false,
} = {}) {
  if (mode === 'live') {
    const [zones, telemetry, forecast, alerts, allocation] = await Promise.all([
      fetchJson(`${baseUrl}/zones`),
      fetchJson(`${baseUrl}/telemetry/latest`),
      fetchJson(`${baseUrl}/forecast`),
      fetchJson(`${baseUrl}/alerts`),
      fetchJson(`${baseUrl}/allocation`),
    ])

    // Enrich backend zones with UI schematic metadata when matching Z1-Z5
    const enrichedZones = zones.map((z) => {
      const demoMatch = DEMO_ZONES.find((d) => d.zone_id === z.zone_id)
      return demoMatch ? { ...demoMatch, ...z } : z
    })

    return {
      source: 'live',
      zones: enrichedZones,
      telemetry,
      forecast,
      alerts,
      allocation,
    }
  }

  // Demo simulation mode (standalone frontend)
  const telemetry = generateMockTelemetry(scenario)
  const forecast = generateMockForecast(scenario, weatherParams)
  const alerts = detectMockAlerts(telemetry, thresholds)

  const baseAvailable = DEMO_ZONES.reduce((sum, z) => sum + z.available_supply_liters, 0)
  const effectiveAvailable =
    supplyOverrideLiters !== null
      ? supplyOverrideLiters
      : scenario === 'low_supply'
      ? Math.round(baseAvailable * 0.65)
      : baseAvailable

  const allocation = computeMockAllocation(forecast, effectiveAvailable, priorityWeighted)

  return {
    source: 'demo',
    zones: DEMO_ZONES,
    telemetry,
    forecast,
    alerts,
    allocation,
  }
}

export async function setSimulationScenario(scenario, { mode = 'demo', baseUrl = DEFAULT_BASE_URL } = {}) {
  localScenario = scenario
  if (mode === 'live') {
    return fetchJson(`${baseUrl}/simulation/scenario/${scenario}`, { method: 'POST' })
  }
  return { scenario, status: 'updated', source: 'demo' }
}
