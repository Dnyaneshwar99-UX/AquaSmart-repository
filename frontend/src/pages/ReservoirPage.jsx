import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Clock,
  Database,
  Droplets,
  FlaskConical,
  Waves,
} from 'lucide-react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { formatLiters } from '../utils/formatters'

const ZONE_COLORS = {
  Z1: '#2563eb',
  Z2: '#06b6d4',
  Z3: '#ef4444',
  Z4: '#8b5cf6',
  Z5: '#10b981',
}

import Localize, { localize } from '../utils/localize'

export default function ReservoirPage({ data, thresholds, language = 'en' }) {
  const zones = data?.zones || []
  const telemetry = data?.telemetry || []

  const [valveOverrides, setValveOverrides] = useState({})
  const [targetSetpoints, setTargetSetpoints] = useState({})
  const [qualityFilter, setQualityFilter] = useState('ALL')

  const lowThreshold = thresholds?.lowTankPct ?? 20

  const setValveMode = (zoneId, mode) => {
    setValveOverrides((prev) => ({ ...prev, [zoneId]: mode }))
  }

  // Aggregate reservoir KPIs
  const totalCapacity = zones.reduce((s, z) => s + (z.tank_capacity_liters || 300000), 0)
  const totalStored = zones.reduce((s, z) => {
    const t = telemetry.find((item) => item.zone_id === z.zone_id)
    const pct = t?.tank_level_pct ?? 0
    return s + ((pct / 100) * (z.tank_capacity_liters || 300000))
  }, 0)
  const aggregateFillPct = totalCapacity ? Math.round((totalStored / totalCapacity) * 100) : 0
  const netBalanceLpm = telemetry.reduce(
    (s, t) => s + (t.inlet_flow_lpm - t.outlet_flow_lpm),
    0
  )
  const lowTankCount = telemetry.filter((t) => t.tank_level_pct < lowThreshold).length

  // 24-hour projected tank trajectory based on current levels & valve modes
  const trajectoryData = useMemo(() => {
    const hours = ['Now', '+4h', '+8h', '+12h', '+16h', '+20h', '+24h']
    return hours.map((label, stepIdx) => {
      const point = { hour: localize(label, language) }
      zones.forEach((z) => {
        const t = telemetry.find((item) => item.zone_id === z.zone_id)
        const baseLevel = t?.tank_level_pct ?? 70
        const mode = valveOverrides[z.zone_id] || 'AUTO'
        const netLpm = (t?.inlet_flow_lpm ?? 80) - (t?.outlet_flow_lpm ?? 75)
        const capLiters = z.tank_capacity_liters || 300000

        let deltaPerStep = ((netLpm * 240) / capLiters) * 100 // 4h step
        if (mode === 'REFILL') deltaPerStep = Math.abs(deltaPerStep) + 6.5
        if (mode === 'ISOLATE') deltaPerStep = -5.5

        const projected = Math.max(5, Math.min(98, baseLevel + deltaPerStep * stepIdx))
        point[z.zone_id] = Number(projected.toFixed(1))
      })
      return point
    })
  }, [zones, telemetry, valveOverrides, language])

  const filteredZones = zones.filter((z) => {
    if (qualityFilter === 'LOW') {
      const t = telemetry.find((item) => item.zone_id === z.zone_id)
      return (t?.tank_level_pct ?? 100) < lowThreshold
    }
    return true
  })

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Reservoir KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Stored Volume"
          value={formatLiters(totalStored)}
          subtitle={`Capacity: ${formatLiters(totalCapacity)}`}
          trend={`${aggregateFillPct}% full`}
          icon={Database}
          accent="blue"
        />
        <KpiCard
          title="Net Inflow / Outflow"
          value={`${netBalanceLpm >= 0 ? '+' : ''}${netBalanceLpm.toFixed(1)}`}
          unit="L/min"
          subtitle={netBalanceLpm >= 0 ? 'Net filling across ESRs' : 'Net drawdown'}
          trend="Live balance"
          icon={Waves}
          accent={netBalanceLpm >= 0 ? 'emerald' : 'amber'}
        />
        <KpiCard
          title="Low-Level Tanks"
          value={lowTankCount}
          unit={lowTankCount === 1 ? 'tank' : 'tanks'}
          subtitle={`Below ${lowThreshold}% threshold`}
          trend={lowTankCount > 0 ? 'Refill needed' : 'Nominal'}
          icon={AlertTriangle}
          accent={lowTankCount > 0 ? 'red' : 'emerald'}
        />
        <KpiCard
          title="Water Quality (Demo)"
          value="0.42"
          unit="mg/L Clâ‚‚"
          subtitle="Avg residual chlorine Â· pH 7.3"
          trend="Potable"
          icon={FlaskConical}
          accent="cyan"
        />
      </div>

      {/* 24-Hour Projected Tank Trajectory Chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              24-Hour Projected Reservoir Storage Trajectory (Demo)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates dynamically when you switch any tank between AUTO, REFILL, or ISOLATE below
            </p>
          </div>
          <div className="flex items-center gap-2">
            {['ALL', 'LOW'].map((f) => (
              <button
                key={f}
                onClick={() => setQualityFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  qualityFilter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f === 'ALL' ? 'All Tanks (5)' : `Low Level (${lowTankCount})`}
              </button>
            ))}
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trajectoryData} margin={{ top: 5, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
              <XAxis dataKey="hour" tick={{ fontSize: 12 }} stroke="#64748b" />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} stroke="#64748b" unit="%" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <ReferenceLine
                y={lowThreshold}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{ value: localize(`Min ${lowThreshold}%`, language), fill: '#ef4444', fontSize: 11 }}
              />
              {zones.map((z) => (
                <Line
                  key={z.zone_id}
                  type="monotone"
                  dataKey={z.zone_id}
                  name={localize(`${z.zone_id} (${z.name})`, language)}
                  stroke={ZONE_COLORS[z.zone_id] || '#2563eb'}
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Advanced Tank Cards */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filteredZones.map((z, idx) => {
          const t = telemetry.find((item) => item.zone_id === z.zone_id)
          const level = t?.tank_level_pct ?? 0
          const capacity = z.tank_capacity_liters || 300000
          const storedLiters = Math.round((level / 100) * capacity)
          const isLow = level < lowThreshold
          const isOverflowRisk = level > 92
          const valveMode = valveOverrides[z.zone_id] || 'AUTO'
          const setpoint = targetSetpoints[z.zone_id] ?? 85

          const netLpm = (t?.inlet_flow_lpm ?? 80) - (t?.outlet_flow_lpm ?? 75)
          const effectiveNet =
            valveMode === 'REFILL' ? Math.abs(netLpm) + 35 : valveMode === 'ISOLATE' ? -60 : netLpm
          const etaHours =
            effectiveNet < -0.5
              ? `${Math.max(0.5, ((storedLiters - capacity * 0.15) / (Math.abs(effectiveNet) * 60))).toFixed(1)}h to reserve`
              : effectiveNet > 0.5
              ? `${Math.max(0.5, ((capacity * (setpoint / 100) - storedLiters) / (effectiveNet * 60))).toFixed(1)}h to target`
              : 'Balanced'

          // Illustrative demo water quality metrics
          const chlorine = (0.38 + idx * 0.03).toFixed(2)
          const ph = (7.2 + (idx % 3) * 0.1).toFixed(1)

          return (
            <div
              key={z.zone_id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {z.zone_id} Â· {z.name}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      {z.reservoir_name || `${z.name} Tank`}
                    </h3>
                  </div>
                  <StatusBadge variant={isLow ? 'high' : isOverflowRisk ? 'medium' : 'low'}>
                    {isLow ? 'Critical Low' : isOverflowRisk ? 'Near Full' : 'Optimal'}
                  </StatusBadge>
                </div>

                {/* 3D Glass Tank Cylinder Gauge with Dead Storage, Animated Wave & Setpoint */}
                <div className="mt-4 flex items-center gap-4">
                  <div className="tank-3d-cylinder relative h-36 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-slate-300/80 bg-gradient-to-b from-slate-100 to-slate-200 dark:border-slate-600/70 dark:from-slate-800 dark:to-slate-900">
                    {/* Subtle specular vertical glass reflection */}
                    <div className="pointer-events-none absolute inset-y-0 left-2 z-30 w-2 bg-gradient-to-r from-white/45 to-transparent blur-[1px]" />
                    {/* Dead storage zone marker (bottom 15%) */}
                    <div
                      className="absolute inset-x-0 bottom-0 z-10 border-t border-dashed border-red-400/70 bg-red-500/10"
                      style={{ height: '15%' }}
                    />
                    {/* Target setpoint line */}
                    <div
                      className="absolute inset-x-0 z-20 border-t-2 border-dashed border-emerald-400"
                      style={{ bottom: `${setpoint}%` }}
                    />
                    {/* 3D Liquid column with animated wave crest */}
                    <div
                      className={`tank-liquid-gloss absolute inset-x-0 bottom-0 transition-all duration-700 ${
                        isLow
                          ? 'bg-gradient-to-t from-red-600 via-red-500 to-rose-400'
                          : level > 65
                          ? 'bg-gradient-to-t from-blue-700 via-blue-500 to-cyan-400'
                          : 'bg-gradient-to-t from-cyan-600 via-cyan-500 to-sky-300'
                      }`}
                      style={{ height: `${Math.min(100, Math.max(6, level))}%` }}
                    >
                      <div className="pointer-events-none absolute -top-2 left-0 flex h-3 w-[200%] animate-water-wave">
                        <svg viewBox="0 0 120 16" className="h-3 w-1/2" preserveAspectRatio="none">
                          <path
                            d="M0,8 C20,0 40,16 60,8 C80,0 100,16 120,8 L120,16 L0,16 Z"
                            fill="rgba(255,255,255,0.4)"
                          />
                        </svg>
                        <svg viewBox="0 0 120 16" className="h-3 w-1/2" preserveAspectRatio="none">
                          <path
                            d="M0,8 C20,0 40,16 60,8 C80,0 100,16 120,8 L120,16 L0,16 Z"
                            fill="rgba(255,255,255,0.4)"
                          />
                        </svg>
                      </div>
                    </div>
                    <div className="relative z-30 flex h-full items-center justify-center">
                      <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-extrabold text-slate-900 shadow-sm backdrop-blur-xs">
                        {level}%
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Stored / Cap</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatLiters(storedLiters)} / {formatLiters(capacity)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">In / Out</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {t ? `${t.inlet_flow_lpm} / ${t.outlet_flow_lpm} L/m` : 'â€”'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" /> Forecast ETA
                      </span>
                      <span className="font-semibold text-blue-600 dark:text-blue-400">
                        {localize(etaHours, language)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Quality (Demo)</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {chlorine} mg/L Â· pH {ph}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Target Setpoint Slider */}
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Target Fill Setpoint</span>
                    <span className="text-emerald-600 dark:text-emerald-400">{setpoint}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={95}
                    value={setpoint}
                    onChange={(e) =>
                      setTargetSetpoints((prev) => ({
                        ...prev,
                        [z.zone_id]: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              </div>

              {/* Valve / Pump Actuator Controls */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  <Activity className="h-3.5 w-3.5" /> Valve:
                </span>
                <div className="flex items-center gap-1">
                  {[
                    { id: 'AUTO', label: 'Auto' },
                    { id: 'REFILL', label: 'Refill' },
                    { id: 'ISOLATE', label: 'Isolate' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setValveMode(z.zone_id, m.id)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                        valveMode === m.id
                          ? m.id === 'ISOLATE'
                            ? 'bg-red-600 text-white'
                            : m.id === 'REFILL'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-900 text-white dark:bg-emerald-600'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {m.id === 'REFILL' && <Droplets className="h-3 w-3" />}
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
    </Localize>
  )
}
