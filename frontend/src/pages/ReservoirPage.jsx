import { useState } from 'react'
import { Database, Droplets } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { formatLiters } from '../utils/formatters'

export default function ReservoirPage({ data, thresholds }) {
  const zones = data?.zones || []
  const telemetry = data?.telemetry || []
  const [valveOverrides, setValveOverrides] = useState({})

  const toggleValve = (zoneId) => {
    setValveOverrides((prev) => ({
      ...prev,
      [zoneId]: prev[zoneId] === 'REFILL' ? 'AUTO' : 'REFILL',
    }))
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {zones.map((z) => {
          const t = telemetry.find((item) => item.zone_id === z.zone_id)
          const level = t?.tank_level_pct ?? 0
          const capacity = z.tank_capacity_liters || 300000
          const storedLiters = Math.round((level / 100) * capacity)
          const isLow = level < (thresholds?.lowTankPct ?? 20)
          const valveMode = valveOverrides[z.zone_id] || 'AUTO'

          return (
            <div
              key={z.zone_id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      {z.zone_id} · {z.name}
                    </span>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                      {z.reservoir_name || `${z.name} Tank`}
                    </h3>
                  </div>
                  <StatusBadge variant={isLow ? 'medium' : 'low'}>
                    {isLow ? 'Low Level' : 'Optimal'}
                  </StatusBadge>
                </div>

                {/* Visual Tank Gauge */}
                <div className="mt-4 flex items-center gap-4">
                  <div className="relative h-28 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    <div
                      className={`absolute inset-x-0 bottom-0 transition-all duration-500 ${
                        isLow
                          ? 'bg-amber-500/80'
                          : level > 65
                          ? 'bg-blue-600/85'
                          : 'bg-cyan-500/85'
                      }`}
                      style={{ height: `${Math.min(100, Math.max(4, level))}%` }}
                    />
                    <div className="relative z-10 flex h-full items-center justify-center">
                      <span className="rounded bg-white/85 px-1.5 py-0.5 text-xs font-bold text-slate-900 shadow-xs">
                        {level}%
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Stored Volume</span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatLiters(storedLiters)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Total Capacity</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {formatLiters(capacity)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Inlet / Outlet</span>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {t ? `${t.inlet_flow_lpm} / ${t.outlet_flow_lpm} L/m` : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Valve Mode</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400">{valveMode}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Database className="h-3.5 w-3.5" /> Demo telemetry
                </span>
                <button
                  onClick={() => toggleValve(z.zone_id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    valveMode === 'REFILL'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Droplets className="h-3.5 w-3.5" />
                  {valveMode === 'REFILL' ? 'Refill Active (Demo)' : 'Trigger Refill'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
