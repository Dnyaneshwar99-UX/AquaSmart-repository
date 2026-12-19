import { useState } from 'react'
import { Download, FileSpreadsheet } from 'lucide-react'
import { exportToCsv } from '../utils/csvExport'

const DATASETS = [
  { id: 'telemetry', label: 'Live Telemetry Snapshot' },
  { id: 'forecast', label: 'AI Demand Forecast' },
  { id: 'allocation', label: 'Smart Water Allocation' },
  { id: 'alerts', label: 'Active Alerts Log' },
]

export default function ReportsPage({ data, scenario }) {
  const [dataset, setDataset] = useState('telemetry')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [exportStatus, setExportStatus] = useState('')

  const getRows = () => {
    let rows = []
    if (dataset === 'telemetry') {
      rows = (data?.telemetry || []).map((t) => ({
        zone_id: t.zone_id,
        zone_name: t.zone_name,
        inlet_flow_lpm: t.inlet_flow_lpm,
        outlet_flow_lpm: t.outlet_flow_lpm,
        pressure_bar: t.pressure_bar,
        tank_level_pct: t.tank_level_pct,
        scenario: t.scenario || scenario,
        timestamp: t.timestamp,
      }))
    } else if (dataset === 'forecast') {
      rows = (data?.forecast || []).map((f) => ({
        zone_id: f.zone_id,
        zone_name: f.zone_name,
        predicted_demand_liters: f.predicted_demand_liters,
        confidence_pct: f.confidence_pct ?? 90,
        scenario,
      }))
    } else if (dataset === 'allocation') {
      rows = (data?.allocation?.allocations || []).map((a) => ({
        zone_id: a.zone_id,
        zone_name: a.zone_name,
        predicted_demand_liters: a.predicted_demand_liters,
        recommended_allocation_liters: a.recommended_allocation_liters,
        shortage_liters: a.shortage_liters,
      }))
    } else if (dataset === 'alerts') {
      rows = (data?.alerts || []).map((a) => ({
        zone_id: a.zone_id,
        zone_name: a.zone_name,
        severity: a.severity,
        type: a.type,
        message: a.message,
      }))
    }

    if (zoneFilter !== 'ALL') {
      rows = rows.filter((r) => r.zone_id === zoneFilter)
    }
    return rows
  }

  const rows = getRows()
  const columns = rows.length ? Object.keys(rows[0]) : []

  const handleExport = () => {
    if (!rows.length) {
      setExportStatus('No rows available to export for the current filter.')
      return
    }
    const filename = `aquasmart_${dataset}_${scenario}_${new Date().toISOString().slice(0, 10)}.csv`
    exportToCsv(filename, rows)
    setExportStatus(`Exported ${rows.length} rows to ${filename}`)
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <select
              value={dataset}
              onChange={(e) => {
                setDataset(e.target.value)
                setExportStatus('')
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {DATASETS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <select
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Zones (Z1–Z5)</option>
            {(data?.zones || []).map((z) => (
              <option key={z.zone_id} value={z.zone_id}>
                {z.zone_id} · {z.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Download CSV Report
        </button>
      </div>

      {exportStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {exportStatus}
        </div>
      )}

      {/* Preview Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Report Preview (DEMO DATA)
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {rows.length} {rows.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No records match the selected dataset and zone filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {columns.map((col) => (
                    <th key={col} className="pb-2.5 pr-4 font-semibold">
                      {col.replace(/_/g, ' ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    {columns.map((col) => (
                      <td key={col} className="py-2.5 pr-4 text-slate-700 dark:text-slate-300">
                        {String(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
