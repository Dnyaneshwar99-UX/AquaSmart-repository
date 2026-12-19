import { useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatusBadge from '../components/StatusBadge'
import { formatTime } from '../utils/formatters'

import Localize from '../utils/localize'

export default function MonitoringPage({ data, liveBuffer, history24h, language = 'en' }) {
  const [selectedZone, setSelectedZone] = useState('ALL')
  const [viewWindow, setViewWindow] = useState('live') // 'live' | '24h'

  const telemetry = data?.telemetry || []
  const filteredTelemetry =
    selectedZone === 'ALL'
      ? telemetry
      : telemetry.filter((t) => t.zone_id === selectedZone)

  const chartData = viewWindow === 'live' && liveBuffer.length > 1 ? liveBuffer : history24h

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Zone Filter:
          </span>
          {['ALL', ...telemetry.map((t) => t.zone_id)].map((zId) => (
            <button
              key={zId}
              onClick={() => setSelectedZone(zId)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedZone === zId
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {zId === 'ALL' ? 'All Zones' : zId}
            </button>
          ))}
        </div>

        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            onClick={() => setViewWindow('live')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
              viewWindow === 'live'
                ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Live Stream
          </button>
          <button
            onClick={() => setViewWindow('24h')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
              viewWindow === '24h'
                ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-900 dark:text-blue-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            24h Profile
          </button>
        </div>
      </div>

      {/* Live Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Inlet vs. Accounted Outlet Flow
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Total network flow (L/min) â€” divergence indicates potential leakage or surge
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="inlet_lpm"
                  name="Inlet (L/min)"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="outlet_lpm"
                  name="Outlet (L/min)"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Average Network Pressure (bar)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Target operating range: 1.80 â€“ 2.80 bar (illustrative)
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 5, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 11 }} stroke="#64748b" />
                <YAxis domain={[0.5, 3.2]} tick={{ fontSize: 11 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="avg_pressure_bar"
                  name="Avg Pressure (bar)"
                  stroke="#0ea5e9"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Telemetry Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
          Live Zone Sensor Feed (Demo Telemetry)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 font-semibold">Zone</th>
                <th className="pb-2.5 font-semibold">Inlet (L/min)</th>
                <th className="pb-2.5 font-semibold">Outlet (L/min)</th>
                <th className="pb-2.5 font-semibold">Flow Gap</th>
                <th className="pb-2.5 font-semibold">Pressure (bar)</th>
                <th className="pb-2.5 font-semibold">Tank (%)</th>
                <th className="pb-2.5 font-semibold">Pump</th>
                <th className="pb-2.5 font-semibold">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTelemetry.map((t) => {
                const gap = Number((t.inlet_flow_lpm - t.outlet_flow_lpm).toFixed(2))
                return (
                  <tr key={t.zone_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-medium text-slate-900 dark:text-white">
                      <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                        {t.zone_id}
                      </span>
                      {t.zone_name}
                    </td>
                    <td className="py-3">{t.inlet_flow_lpm}</td>
                    <td className="py-3">{t.outlet_flow_lpm}</td>
                    <td className="py-3">
                      <StatusBadge variant={gap > 20 ? 'high' : gap < 0 ? 'medium' : 'neutral'}>
                        {gap > 0 ? `+${gap}` : gap} L/min
                      </StatusBadge>
                    </td>
                    <td className="py-3">
                      <span
                        className={`font-semibold ${
                          t.pressure_bar < 1.8 ? 'text-red-600 dark:text-red-400' : ''
                        }`}
                      >
                        {t.pressure_bar}
                      </span>
                    </td>
                    <td className="py-3">{t.tank_level_pct}%</td>
                    <td className="py-3">
                      {t.pump_status ? (
                        <StatusBadge variant={t.pump_status === 'ON' ? 'low' : 'medium'}>
                          {t.pump_status}
                        </StatusBadge>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 text-xs text-slate-500 dark:text-slate-400">
                      {formatTime(t.timestamp)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </Localize>
  )
}
