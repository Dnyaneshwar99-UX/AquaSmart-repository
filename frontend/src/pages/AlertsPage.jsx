import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Search, ShieldCheck } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { formatTime } from '../utils/formatters'

import Localize from '../utils/localize'

export default function AlertsPage({
  data,
  acknowledgedIds,
  onAcknowledge,
  onClearAcknowledgements,
  onChangeScenario,
  language = 'en',
}) {
  const [severityFilter, setSeverityFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('open')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [query, setQuery] = useState('')
  const alerts = data?.alerts || []
  const telemetry = data?.telemetry || []

  const counts = useMemo(() => ({
    high: alerts.filter((a) => a.severity === 'high').length,
    medium: alerts.filter((a) => a.severity === 'medium').length,
    open: alerts.filter((a) => !acknowledgedIds.includes(a.id || `${a.zone_id}-${a.type}`)).length,
  }), [alerts, acknowledgedIds])

  const filtered = alerts.filter((a) => {
    const alertKey = a.id || `${a.zone_id}-${a.type}`
    const acknowledged = acknowledgedIds.includes(alertKey)
    const matchesSeverity = severityFilter === 'ALL' || a.severity === severityFilter
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'open' ? !acknowledged : acknowledged)
    const matchesZone = zoneFilter === 'ALL' || a.zone_id === zoneFilter
    const searchable = `${a.zone_id} ${a.zone_name} ${a.type} ${a.message}`.toLowerCase()
    return matchesSeverity && matchesStatus && matchesZone && searchable.includes(query.trim().toLowerCase())
  })

  return (
    <Localize language={language}>
      <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Open alerts', value: counts.open, tone: 'text-red-600 dark:text-red-400', hint: 'Need operator review' },
          { label: 'High severity', value: counts.high, tone: 'text-red-600 dark:text-red-400', hint: 'Potential leakage' },
          { label: 'Medium severity', value: counts.medium, tone: 'text-amber-600 dark:text-amber-400', hint: 'Tank level warning' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{item.label}</p>
            <div className="mt-1 flex items-end justify-between"><span className={`text-2xl font-bold ${item.tone}`}>{item.value}</span><span className="text-xs text-slate-500">{item.hint}</span></div>
          </div>
        ))}
      </div>

      {/* Filter & Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Severity:
          </span>
          {['ALL', 'high', 'medium'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                severityFilter === sev
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {sev === 'ALL' ? `All (${alerts.length})` : `${sev} (${counts[sev]})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search alerts" aria-label="Search alerts" className="w-40 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs text-slate-700 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200" />
          </label>
          <select value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)} aria-label="Filter alerts by zone" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="ALL">All zones</option>
            {telemetry.map((zone) => <option key={zone.zone_id} value={zone.zone_id}>{zone.zone_id}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter alert status" className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <option value="open">Open ({counts.open})</option><option value="acknowledged">Acknowledged</option><option value="all">All status</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {acknowledgedIds.length > 0 && (
            <button
              onClick={onClearAcknowledgements}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Reset Acknowledged ({acknowledgedIds.length})
            </button>
          )}
          <button
            onClick={() => onChangeScenario('leakage')}
            className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300"
          >
            Simulate Z3 Leakage
          </button>
        </div>
      </div>

      {/* Alert List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/50 p-10 text-center dark:border-emerald-900/50 dark:bg-emerald-950/20">
            <ShieldCheck className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              {alerts.length === 0 ? 'No Active Leakage or Tank Alerts' : 'No alerts match these filters'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {alerts.length === 0 ? 'All monitored zones are currently within heuristic flow, pressure, and tank thresholds.' : 'Try changing the severity, status, zone, or search filters.'}
            </p>
          </div>
        ) : (
          filtered.map((a) => {
            const alertKey = a.id || `${a.zone_id}-${a.type}`
            const isAck = acknowledgedIds.includes(alertKey)
            return (
              <div
                key={alertKey}
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 shadow-sm sm:flex-row sm:items-center ${
                  isAck
                    ? 'border-slate-200 bg-slate-50/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/60'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      a.severity === 'high'
                        ? 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400'
                        : 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                    }`}
                  >
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {a.zone_id} Â· {a.zone_name}
                      </span>
                      <StatusBadge variant={a.severity}>{a.severity.toUpperCase()}</StatusBadge>
                      <StatusBadge variant="neutral">{a.type.replace('_', ' ')}</StatusBadge>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{a.message}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Detected at {formatTime(a.timestamp || new Date().toISOString())}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => onAcknowledge(alertKey)}
                  disabled={isAck}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    isAck
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-slate-900 text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isAck ? 'Acknowledged' : 'Acknowledge'}
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Heuristic Explanation */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 text-xs text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
        <p className="font-bold text-slate-900 dark:text-white">
          Prototype Detection Rules (aligned with backend/app/services/anomaly.py)
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>Possible Leakage (High):</strong> Triggered when{' '}
            <code>(inlet_flow - outlet_flow) &gt; max(15, inlet_flow Ã— 0.25)</code> and line
            pressure drops below threshold (default 1.8 bar).
          </li>
          <li>
            <strong>Low Tank Level (Medium):</strong> Triggered when reservoir tank level falls below
            threshold (default 20%).
          </li>
        </ul>
      </div>
    </div>
    </Localize>
  )
}
