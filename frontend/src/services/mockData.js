/**
 * Illustrative DEMO DATA for AquaSmart (Butibori Nagar Parishad prototype).
 * Zone names, population figures, telemetry, reservoir capacities, and forecasts
 * are synthetic examples aligned with backend/app/data/zones.py.
 * They are NOT official municipal measurements or actual pipeline locations.
 */

export const DEMO_ZONES = [
  {
    zone_id: 'Z1',
    name: 'Residential North',
    type: 'residential',
    population: 5000,
    available_supply_liters: 400000,
    priority: 1,
    tank_capacity_liters: 450000,
    reservoir_name: 'North OHT-1 (Demo)',
    pipe_diameter_mm: 250,
    map_pos: { x: 240, y: 115 },
  },
  {
    zone_id: 'Z2',
    name: 'Residential South',
    type: 'residential',
    population: 4200,
    available_supply_liters: 330000,
    priority: 1,
    tank_capacity_liters: 380000,
    reservoir_name: 'South OHT-2 (Demo)',
    pipe_diameter_mm: 220,
    map_pos: { x: 240, y: 315 },
  },
  {
    zone_id: 'Z3',
    name: 'Industrial Area',
    type: 'industrial',
    population: 2500,
    available_supply_liters: 500000,
    priority: 2,
    tank_capacity_liters: 600000,
    reservoir_name: 'Industrial ESR-3 (Demo)',
    pipe_diameter_mm: 350,
    map_pos: { x: 560, y: 115 },
  },
  {
    zone_id: 'Z4',
    name: 'Commercial Area',
    type: 'commercial',
    population: 1800,
    available_supply_liters: 180000,
    priority: 2,
    tank_capacity_liters: 220000,
    reservoir_name: 'Market OHT-4 (Demo)',
    pipe_diameter_mm: 180,
    map_pos: { x: 560, y: 315 },
  },
  {
    zone_id: 'Z5',
    name: 'Peripheral Area',
    type: 'peripheral',
    population: 3000,
    available_supply_liters: 220000,
    priority: 1,
    tank_capacity_liters: 260000,
    reservoir_name: 'Peripheral GSR-5 (Demo)',
    pipe_diameter_mm: 200,
    map_pos: { x: 745, y: 215 },
  },
]

function jitter(range) {
  return (Math.random() - 0.5) * 2 * range
}

export function generateMockTelemetry(scenario = 'normal') {
  const now = new Date().toISOString()

  return DEMO_ZONES.map((zone, i) => {
    let inlet = 70 + i * 12 + jitter(1.8)
    let outlet = inlet - 5 + jitter(1.2)
    let pressure = 2.6 - i * 0.12 + jitter(0.04)
    let tank = 80 - i * 6 + jitter(0.8)

    if (scenario === 'high_demand') {
      inlet = inlet * 1.08
      outlet = inlet * 1.15
      pressure = Math.max(1.5, pressure - 0.25)
      tank = Math.max(25, tank - 12)
    } else if (scenario === 'leakage' && zone.zone_id === 'Z3') {
      outlet = inlet * 0.55
      pressure = 1.0 + jitter(0.05)
      tank = Math.max(28, tank - 18)
    } else if (scenario === 'low_supply') {
      inlet = inlet * 0.72
      outlet = inlet * 0.96
      pressure = Math.max(1.3, pressure - 0.4)
      tank = 18 + jitter(1.5)
    }

    return {
      timestamp: now,
      zone_id: zone.zone_id,
      zone_name: zone.name,
      inlet_flow_lpm: Number(inlet.toFixed(2)),
      outlet_flow_lpm: Number(outlet.toFixed(2)),
      pressure_bar: Number(pressure.toFixed(2)),
      tank_level_pct: Number(Math.max(5, Math.min(100, tank)).toFixed(1)),
      scenario,
    }
  })
}

export function generateMockForecast(scenario = 'normal', weatherParams = { temperature_c: 30, rainfall_mm: 0, day_of_week_num: 1 }) {
  const scenarioMultiplier =
    scenario === 'high_demand' ? 1.22 : scenario === 'low_supply' ? 0.96 : 1.0
  const tempFactor = 1 + (weatherParams.temperature_c - 30) * 0.014
  const rainFactor = Math.max(0.82, 1 - weatherParams.rainfall_mm * 0.008)
  const weekendFactor = weatherParams.day_of_week_num >= 6 ? 1.06 : 1.0

  return DEMO_ZONES.map((z) => {
    const base = z.population * 85
    const typeBoost = z.type === 'industrial' ? 1.75 : z.type === 'commercial' ? 1.15 : 1.0
    const predicted = Math.max(0, base * typeBoost * scenarioMultiplier * tempFactor * rainFactor * weekendFactor)
    return {
      zone_id: z.zone_id,
      zone_name: z.name,
      predicted_demand_liters: Math.round(predicted),
      baseline_demand_liters: Math.round(base * typeBoost),
      confidence_pct: scenario === 'normal' ? 92 : 86,
    }
  })
}

export function detectMockAlerts(readings, thresholds = { lowTankPct: 20, minPressureBar: 1.8 }) {
  const alerts = []
  readings.forEach((item) => {
    const gap = item.inlet_flow_lpm - item.outlet_flow_lpm
    if (gap > Math.max(15, item.inlet_flow_lpm * 0.25) && item.pressure_bar < thresholds.minPressureBar) {
      alerts.push({
        id: `leak-${item.zone_id}`,
        zone_id: item.zone_id,
        zone_name: item.zone_name,
        severity: 'high',
        type: 'possible_leakage',
        title: 'Abnormal Flow Gap & Pressure Drop',
        message: `Inlet (${item.inlet_flow_lpm} L/min) exceeds accounted outlet (${item.outlet_flow_lpm} L/min) by ${gap.toFixed(1)} L/min with pressure at ${item.pressure_bar} bar. Inspect pipeline.`,
        timestamp: item.timestamp,
      })
    }
    if (item.tank_level_pct < thresholds.lowTankPct) {
      alerts.push({
        id: `tank-${item.zone_id}`,
        zone_id: item.zone_id,
        zone_name: item.zone_name,
        severity: 'medium',
        type: 'low_tank_level',
        title: 'Low Reservoir Tank Level',
        message: `Tank level at ${item.tank_level_pct}% (below ${thresholds.lowTankPct}% threshold). Review supply and allocation.`,
        timestamp: item.timestamp,
      })
    }
  })
  return alerts
}

export function computeMockAllocation(forecasts, totalAvailableLiters, priorityWeighted = false) {
  const totalDemand = forecasts.reduce((acc, item) => acc + item.predicted_demand_liters, 0)
  if (totalDemand <= 0) {
    return {
      total_available_liters: totalAvailableLiters,
      total_predicted_demand_liters: 0,
      allocations: [],
    }
  }

  const zoneMap = Object.fromEntries(DEMO_ZONES.map((z) => [z.zone_id, z]))
  const weightedTotal = forecasts.reduce((acc, item) => {
    const z = zoneMap[item.zone_id]
    const weight = priorityWeighted ? (z?.priority === 1 ? 1.2 : 0.85) : 1
    return acc + item.predicted_demand_liters * weight
  }, 0)

  const allocations = forecasts.map((item) => {
    const z = zoneMap[item.zone_id]
    const weight = priorityWeighted ? (z?.priority === 1 ? 1.2 : 0.85) : 1
    const share = (item.predicted_demand_liters * weight) / weightedTotal
    const allocated = Math.min(item.predicted_demand_liters, totalAvailableLiters * share)
    return {
      zone_id: item.zone_id,
      zone_name: item.zone_name,
      priority: z?.priority || 1,
      predicted_demand_liters: item.predicted_demand_liters,
      recommended_allocation_liters: Math.round(allocated),
      shortage_liters: Math.round(Math.max(0, item.predicted_demand_liters - allocated)),
    }
  })

  return {
    total_available_liters: totalAvailableLiters,
    total_predicted_demand_liters: totalDemand,
    allocations,
  }
}

export function generate24HourHistory(scenario = 'normal') {
  const hours = []
  for (let h = 0; h < 24; h += 2) {
    const label = `${String(h).padStart(2, '0')}:00`
    // Diurnal municipal curve: morning peak (6-10) & evening peak (18-21)
    const diurnal =
      h >= 6 && h <= 10
        ? 1.28
        : h >= 18 && h <= 20
        ? 1.22
        : h >= 0 && h <= 4
        ? 0.65
        : 0.95
    const mult = scenario === 'high_demand' ? 1.22 : scenario === 'low_supply' ? 0.78 : 1.0
    const baseInlet = 470 * diurnal * mult
    const baseOutlet =
      scenario === 'leakage'
        ? baseInlet * 0.84
        : scenario === 'high_demand'
        ? baseInlet * 1.08
        : baseInlet * 0.95

    hours.push({
      time: label,
      inlet_lpm: Math.round(baseInlet + jitter(10)),
      outlet_lpm: Math.round(baseOutlet + jitter(8)),
      avg_pressure_bar: Number(
        (scenario === 'leakage' ? 1.85 : scenario === 'low_supply' ? 1.75 : 2.35 - (diurnal - 1) * 0.3).toFixed(2)
      ),
    })
  }
  return hours
}

export function generate7DayForecastSeries(scenario = 'normal', weatherParams) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const baseForecast = generateMockForecast(scenario, weatherParams)
  const totalBase = baseForecast.reduce((acc, f) => acc + f.predicted_demand_liters, 0)

  return days.map((day, idx) => {
    const weekendBoost = idx >= 5 ? 1.06 : 1.0
    const variance = 1 + Math.sin(idx * 1.1) * 0.04
    const predicted = Math.round(totalBase * weekendBoost * variance)
    const historicalAvg = Math.round((totalBase / (scenario === 'high_demand' ? 1.22 : 1)) * weekendBoost * 0.97)
    return {
      day,
      predicted_liters: predicted,
      historical_avg_liters: historicalAvg,
      upper_bound_liters: Math.round(predicted * 1.07),
      lower_bound_liters: Math.round(predicted * 0.93),
    }
  })
}

/**
 * Illustrative Pipeline Structure metadata (DEMO DATA only — not actual Butibori pipeline GIS).
 */
export const DEMO_PIPELINES = [
  {
    pipe_id: 'P-Z1',
    zone_id: 'Z1',
    name: 'North Trunk Main',
    route: 'Main WTP Hub → Residential North OHT-1',
    material: 'DI K-9',
    material_full: 'Ductile Iron (Cement Mortar Lined)',
    diameter_mm: 250,
    wall_thickness_mm: 6.8,
    length_km: 2.4,
    age_years: 6,
    rated_pressure_bar: 16,
    c_factor: 135,
    elevation_start_m: 282,
    elevation_end_m: 294,
    joints: 'Tyton Push-On',
  },
  {
    pipe_id: 'P-Z2',
    zone_id: 'Z2',
    name: 'South Distribution Main',
    route: 'Main WTP Hub → Residential South OHT-2',
    material: 'DI K-9',
    material_full: 'Ductile Iron (Cement Mortar Lined)',
    diameter_mm: 220,
    wall_thickness_mm: 6.3,
    length_km: 2.1,
    age_years: 8,
    rated_pressure_bar: 16,
    c_factor: 130,
    elevation_start_m: 282,
    elevation_end_m: 288,
    joints: 'Tyton Push-On',
  },
  {
    pipe_id: 'P-Z3',
    zone_id: 'Z3',
    name: 'Industrial Feeder Trunk',
    route: 'Main WTP Hub → Industrial ESR-3',
    material: 'MS',
    material_full: 'Mild Steel (Epoxy Coated)',
    diameter_mm: 350,
    wall_thickness_mm: 8.0,
    length_km: 3.8,
    age_years: 11,
    rated_pressure_bar: 20,
    c_factor: 120,
    elevation_start_m: 282,
    elevation_end_m: 279,
    joints: 'Butt-Welded',
  },
  {
    pipe_id: 'P-Z4',
    zone_id: 'Z4',
    name: 'Commercial Loop Line',
    route: 'Main WTP Hub → Commercial Market OHT-4',
    material: 'HDPE',
    material_full: 'HDPE PE-100 (SDR 11)',
    diameter_mm: 180,
    wall_thickness_mm: 16.4,
    length_km: 1.6,
    age_years: 4,
    rated_pressure_bar: 12.5,
    c_factor: 150,
    elevation_start_m: 282,
    elevation_end_m: 286,
    joints: 'Electrofusion',
  },
  {
    pipe_id: 'P-Z5',
    zone_id: 'Z5',
    name: 'Peripheral Ring Extension',
    route: 'Industrial/Commercial Ring → Peripheral GSR-5',
    material: 'HDPE',
    material_full: 'HDPE PE-100 (SDR 11)',
    diameter_mm: 200,
    wall_thickness_mm: 18.2,
    length_km: 3.1,
    age_years: 3,
    rated_pressure_bar: 12.5,
    c_factor: 150,
    elevation_start_m: 279,
    elevation_end_m: 291,
    joints: 'Butt-Fusion',
  },
]

export function computePipelineDiagnostics(telemetry = [], scenario = 'normal') {
  return DEMO_PIPELINES.map((pipe) => {
    const t = telemetry.find((item) => item.zone_id === pipe.zone_id)
    const flowLpm = t?.inlet_flow_lpm ?? 80
    const outletLpm = t?.outlet_flow_lpm ?? 75
    const pressureBar = t?.pressure_bar ?? 2.3

    // Flow velocity v = Q / A (m/s)
    const qM3s = flowLpm / 60000
    const radiusM = pipe.diameter_mm / 2000
    const areaM2 = Math.PI * radiusM * radiusM
    const velocityMs = areaM2 > 0 ? qM3s / areaM2 : 0

    // Illustrative Hazen-Williams head loss (m/km)
    const dM = pipe.diameter_mm / 1000
    const headLossMPerKm =
      10.67 * Math.pow(Math.max(qM3s, 0.0001) / pipe.c_factor, 1.852) * Math.pow(dM, -4.87) * 1000

    const flowLossPct = flowLpm > 0 ? Math.max(0, ((flowLpm - outletLpm) / flowLpm) * 100) : 0
    const pressureUtilPct = Math.min(100, (pressureBar / pipe.rated_pressure_bar) * 100)

    const isLeakAffected = scenario === 'leakage' && pipe.zone_id === 'Z3'
    const isLowPressure = pressureBar < 1.8

    let healthScore = Math.max(45, 98 - pipe.age_years * 1.4 - flowLossPct * 0.9)
    if (isLeakAffected) healthScore = 42
    else if (isLowPressure) healthScore = Math.min(healthScore, 68)

    const condition =
      healthScore < 55 ? 'Critical' : healthScore < 78 ? 'Watch' : 'Optimal'

    return {
      ...pipe,
      flow_lpm: Number(flowLpm.toFixed(1)),
      outlet_lpm: Number(outletLpm.toFixed(1)),
      flow_loss_pct: Number(flowLossPct.toFixed(1)),
      pressure_bar: Number(pressureBar.toFixed(2)),
      pressure_util_pct: Number(pressureUtilPct.toFixed(1)),
      velocity_ms: Number(velocityMs.toFixed(3)),
      head_loss_m_km: Number(headLossMPerKm.toFixed(2)),
      health_score: Math.round(healthScore),
      condition,
      flow_regime: velocityMs > 0.6 ? 'Turbulent' : velocityMs > 0.15 ? 'Transitional' : 'Laminar',
    }
  })
}
