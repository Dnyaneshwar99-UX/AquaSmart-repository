import {
  Activity,
  AlertTriangle,
  Droplets,
  Gauge,
  TrendingUp,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import KpiCard from '../components/KpiCard'
import StatusBadge from '../components/StatusBadge'
import { formatLiters, formatNumber, formatScenarioLabel } from '../utils/formatters'

export default function OverviewPage({ data, history24h, scenario, onNavigate }) {
  const telemetry = data?.telemetry || []
  const alerts = data?.alerts || []
  const forecast = data?.forecast || []
  const allocation = data?.allocation || { allocations: [] }

  const totalInlet = telemetry.reduce((sum, t) => sum + t.inlet_flow_lpm, 0)
  const totalOutlet = telemetry.reduce((sum, t) => sum + t.outlet_flow_lpm, 0)
  const avgPressure = telemetry.length
    ? telemetry.reduce((sum, t) => sum + t.pressure_bar, 0) / telemetry.length
    : 0
  const avgTank = telemetry.length
    ? telemetry.reduce((sum, t) => sum + t.tank_level_pct, 0) / telemetry.length
    : 0
  const totalForecastDemand = forecast.reduce((sum, f) => sum + f.predicted_demand_liters, 0)
  const totalShortage = (allocation.allocations || []).reduce(
    (sum, a) => sum + a.shortage_liters,
    0
  )

  const zoneComparisonData = telemetry.map((t) => {
    const fc = forecast.find((f) => f.zone_id === t.zone_id)
    return {
      zone: t.zone_id,
      name: t.zone_name,
      inlet_lpm: t.inlet_flow_lpm,
      outlet_lpm: t.outlet_flow_lpm,
      forecast_kl: fc ? Math.round(fc.predicted_demand_liters / 1000) : 0,
    }
  })

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Total Network Inflow"
          value={formatNumber(totalInlet, 1)}
          unit="L/min"
          subtitle={`Accounted outlet: ${formatNumber(totalOutlet, 1)} L/min`}
          trend={formatScenarioLabel(scenario)}
          icon={Droplets}
          accent="blue"
        />
        <KpiCard
          title="Avg Distribution Pressure"
          value={avgPressure.toFixed(2)}
          unit="bar"
          subtitle={`Avg tank level: ${avgTank.toFixed(1)}%`}
          trend={avgPressure < 1.8 ? 'Low pressure' : 'Nominal'}
          icon={Gauge}
          accent={avgPressure < 1.8 ? 'amber' : 'cyan'}
        />
        <KpiCard
          title="Next-Day AI Forecast"
          value={formatLiters(totalForecastDemand)}
          subtitle={
            totalShortage > 0
              ? `Est. shortage: ${formatLiters(totalShortage)}`
              : 'Supply meets predicted demand'
          }
          trend="5 demo zones"
          icon={TrendingUp}
          accent={totalShortage > 0 ? 'amber' : 'emerald'}
        />
        <KpiCard
          title="Active Anomalies & Alerts"
          value={alerts.length}
          unit={alerts.length === 1 ? 'alert' : 'alerts'}
          subtitle={
            alerts.length > 0
              ? 'Requires operator review'
              : 'All monitored zones nominal'
          }
          trend="Heuristic + Tank"
          icon={AlertTriangle}
          accent={alerts.length > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Main Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                24-Hour Diurnal Flow Profile (Demo)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Aggregate inlet vs. accounted outlet flow across 5 illustrative zones
              </p>
            </div>
            <button
              onClick={() => onNavigate('monitoring')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Open Live Monitoring →
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history24h} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="inletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="outletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #cbd5e1',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="inlet_lpm"
                  name="Inlet Flow (L/min)"
                  stroke="#2563eb"
                  strokeWidth={2.2}
                  fill="url(#inletGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="outlet_lpm"
                  name="Outlet Flow (L/min)"
                  stroke="#06b6d4"
                  strokeWidth={2.2}
                  fill="url(#outletGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Alerts Preview */}
        <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Active System Alerts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time anomaly & tank checks
              </p>
            </div>
            <button
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Manage →
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <Activity className="h-8 w-8 text-emerald-500" />
                <p className="mt-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  No Active Alerts
                </p>
                <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                  Switch scenario to Leakage or Low Supply in the top bar to test detection.
                </p>
              </div>
            ) : (
              alerts.map((a, idx) => (
                <div
                  key={a.id || idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {a.zone_id} · {a.zone_name}
                    </span>
                    <StatusBadge variant={a.severity}>{a.severity.toUpperCase()}</StatusBadge>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{a.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Zone Snapshot & Bar Comparison */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Zone Flow Comparison
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Inlet vs. Outlet L/min across illustrative zones
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneComparisonData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="zone" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="inlet_lpm" name="Inlet (L/min)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outlet_lpm" name="Outlet (L/min)" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5 Zone Cards */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Illustrative Zone Telemetry Summary
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simulated sensor readings — not official Butibori ward measurements
              </p>
            </div>
            <button
              onClick={() => onNavigate('network')}
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              View Network Map →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">Zone</th>
                  <th className="pb-2.5 font-semibold">Inlet</th>
                  <th className="pb-2.5 font-semibold">Outlet</th>
                  <th className="pb-2.5 font-semibold">Pressure</th>
                  <th className="pb-2.5 font-semibold">Tank</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {telemetry.map((t) => {
                  const hasAlert = alerts.some((a) => a.zone_id === t.zone_id)
                  return (
                    <tr key={t.zone_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-medium text-slate-900 dark:text-white">
                        <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                          {t.zone_id}
                        </span>
                        {t.zone_name}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.inlet_flow_lpm} L/min
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.outlet_flow_lpm} L/min
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.pressure_bar} bar
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-300">
                        {t.tank_level_pct}%
                      </td>
                      <td className="py-3">
                        <StatusBadge variant={hasAlert ? 'high' : 'low'}>
                          {hasAlert ? 'Attention' : 'Normal'}
                        </StatusBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
