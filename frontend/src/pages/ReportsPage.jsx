import { useEffect, useState } from 'react'
import { Database, Download, FileSpreadsheet, Info, Search } from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { exportToCsv, parseCsvPreview } from '../utils/csvExport'

const LIVE_DATASETS = [
  { id: 'telemetry', label: 'Live Telemetry Snapshot', category: 'live' },
  { id: 'forecast', label: 'AI Demand Forecast', category: 'live' },
  { id: 'allocation', label: 'Smart Water Allocation', category: 'live' },
  { id: 'alerts', label: 'Active Alerts Log', category: 'live' },
]

const ARCHIVE_CSV_DATASETS = [
  { id: '01_zones.csv', label: '01 Â· Zones Master Data', grain: '6 zones', desc: 'Population, ESR capacity, priority weight, baseline loss' },
  { id: '02_wards.csv', label: '02 Â· Wards Mapping', grain: '17 wards', desc: 'Ward-to-zone mapping & household counts' },
  { id: '03_assets.csv', label: '03 Â· Infrastructure Assets', grain: '~40 assets', desc: 'Sources, ESRs, bulk meters, pumps, valves' },
  { id: '04_daily_weather_calendar.csv', label: '04 Â· Daily Weather & Calendar', grain: '718 days', desc: 'Temperature, rainfall, festival & weekday demand drivers' },
  { id: '05_hourly_sensor_readings.csv', label: '05 Â· Hourly Sensor Readings', grain: '103k rows', desc: 'Inflow, consumption, ESR level, pressure, chlorine, pump' },
  { id: '06_daily_zone_balance.csv', label: '06 Â· Daily Zone Water Balance', grain: '4,302 rows', desc: 'Supplied, delivered, losses, unserved demand, NRW %' },
  { id: '07_leakage_events.csv', label: '07 Â· Leakage & Burst Events', grain: '~80 events', desc: 'Leakage incidents with estimated water loss' },
  { id: '08_consumer_connections.csv', label: '08 Â· Consumer Connections', grain: '4,800 rows', desc: 'Consumer category, metered flag, ward' },
  { id: '09_monthly_billing.csv', label: '09 Â· Monthly Billing Ledger', grain: '~100k rows', desc: 'Metered kL, billing amount (INR), payment status' },
  { id: '10_complaints.csv', label: '10 Â· Citizen Complaints Log', grain: '~13.7k rows', desc: 'Complaint type, channel, resolution hours' },
  { id: '11_pump_log.csv', label: '11 Â· Pump Operations Log', grain: '2,872 rows', desc: 'Pump run hours, energy usage, breakdown flag' },
  { id: '12_water_quality_samples.csv', label: '12 Â· Water Quality Samples', grain: '~2.1k rows', desc: 'pH, turbidity, residual chlorine, coliform, TDS' },
  { id: '13_tanker_deployments.csv', label: '13 Â· Tanker Deployments', grain: '~900 rows', desc: 'Emergency tanker trips on shortage days' },
]

import Localize, { localize } from '../utils/localize'

export default function ReportsPage({ data, scenario, language = 'en' }) {
  const [sourceTab, setSourceTab] = useState('archive') // 'archive' | 'live'
  const [liveDataset, setLiveDataset] = useState('telemetry')
  const [archiveFile, setArchiveFile] = useState('01_zones.csv')
  const [zoneFilter, setZoneFilter] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')
  const [exportStatus, setExportStatus] = useState('')

  const [csvPreview, setCsvPreview] = useState({ headers: [], rows: [], totalRows: 0 })
  const [loadingCsv, setLoadingCsv] = useState(false)
  const [csvError, setCsvError] = useState('')

  useEffect(() => {
    if (sourceTab !== 'archive') return undefined
    let cancelled = false
    setLoadingCsv(true)
    setCsvError('')

    fetch(`/butibori_data/${archiveFile}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.text()
      })
      .then((text) => {
        if (cancelled) return
        setCsvPreview(parseCsvPreview(text, 100))
        setLoadingCsv(false)
      })
      .catch((err) => {
        if (cancelled) return
        setCsvError(`Could not load ${archiveFile}: ${err.message}`)
        setLoadingCsv(false)
      })

    return () => {
      cancelled = true
    }
  }, [sourceTab, archiveFile])

  const getLiveRows = () => {
    let rows = []
    if (liveDataset === 'telemetry') {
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
    } else if (liveDataset === 'forecast') {
      rows = (data?.forecast || []).map((f) => ({
        zone_id: f.zone_id,
        zone_name: f.zone_name,
        predicted_demand_liters: f.predicted_demand_liters,
        confidence_pct: f.confidence_pct ?? 90,
        scenario,
      }))
    } else if (liveDataset === 'allocation') {
      rows = (data?.allocation?.allocations || []).map((a) => ({
        zone_id: a.zone_id,
        zone_name: a.zone_name,
        predicted_demand_liters: a.predicted_demand_liters,
        recommended_allocation_liters: a.recommended_allocation_liters,
        shortage_liters: a.shortage_liters,
      }))
    } else if (liveDataset === 'alerts') {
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

  const activeArchiveMeta = ARCHIVE_CSV_DATASETS.find((d) => d.id === archiveFile)

  const rawRows = sourceTab === 'archive' ? csvPreview.rows : getLiveRows()
  const filteredRows = searchQuery.trim()
    ? rawRows.filter((row) =>
        Object.values(row).some((val) =>
          String(val).toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
      )
    : rawRows

  const columns =
    sourceTab === 'archive'
      ? csvPreview.headers
      : filteredRows.length
      ? Object.keys(filteredRows[0])
      : []

  const handleDownload = () => {
    if (sourceTab === 'archive') {
      const link = document.createElement('a')
      link.href = `/butibori_data/${archiveFile}`
      link.setAttribute('download', archiveFile)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setExportStatus(`Downloading full dataset: ${archiveFile} (${csvPreview.totalRows} rows)`)
      return
    }

    if (!filteredRows.length) {
      setExportStatus('No rows available to export for the current filter.')
      return
    }
    const filename = `aquasmart_${liveDataset}_${scenario}_${new Date().toISOString().slice(0, 10)}.csv`
    exportToCsv(filename, filteredRows)
    setExportStatus(`Exported ${filteredRows.length} rows to ${filename}`)
  }

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Dataset Origin Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <span className="font-bold">Butibori Synthetic Water Dataset (DEMO DATA):</span> The 13
          CSV datasets (2025-01-01 to 2026-12-18) are computer-generated synthetic records for
          dashboard prototyping, forecasting, and optimization â€” not official SCADA, billing, or
          census data of Butibori Nagar Parishad.
        </div>
      </div>

      {/* Mode Tabs + Controls */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => {
                setSourceTab('archive')
                setExportStatus('')
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                sourceTab === 'archive'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Database className="h-3.5 w-3.5" /> Butibori CSV Repository (13 Files)
            </button>
            <button
              onClick={() => {
                setSourceTab('live')
                setExportStatus('')
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                sourceTab === 'live'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Live Command Snapshots
            </button>
          </div>

          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            {sourceTab === 'archive' ? `Download Full ${archiveFile}` : 'Download CSV Report'}
          </button>
        </div>

        {/* Selectors & Search */}
        <div className="flex flex-wrap items-center gap-3">
          {sourceTab === 'archive' ? (
            <select
              value={archiveFile}
              onChange={(e) => {
                setArchiveFile(e.target.value)
                setSearchQuery('')
                setExportStatus('')
              }}
              className="min-w-[260px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {ARCHIVE_CSV_DATASETS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label} ({d.grain})
                </option>
              ))}
            </select>
          ) : (
            <>
              <select
                value={liveDataset}
                onChange={(e) => {
                  setLiveDataset(e.target.value)
                  setExportStatus('')
                }}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {LIVE_DATASETS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>

              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="ALL">All Zones (Z1â€“Z5)</option>
                {(data?.zones || []).map((z) => (
                  <option key={z.zone_id} value={z.zone_id}>
                    {z.zone_id} Â· {z.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter preview rows..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            />
          </div>
        </div>

        {sourceTab === 'archive' && activeArchiveMeta && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs dark:bg-slate-800/60">
            <span className="text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">{activeArchiveMeta.label}:</strong>{' '}
              {activeArchiveMeta.desc}
            </span>
            <StatusBadge variant="info">
              {csvPreview.totalRows.toLocaleString()} total rows
            </StatusBadge>
          </div>
        )}
      </div>

      {exportStatus && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
          {exportStatus}
        </div>
      )}

      {csvError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {csvError}
        </div>
      )}

      {/* Data Table Preview */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            {sourceTab === 'archive'
              ? `CSV Preview: ${archiveFile}`
              : 'Live Snapshot Preview (DEMO DATA)'}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Showing {filteredRows.length}
            {sourceTab === 'archive' && csvPreview.totalRows > 100
              ? ` of ${csvPreview.totalRows.toLocaleString()} rows (first 100 previewed)`
              : ' records'}
          </span>
        </div>

        {loadingCsv ? (
          <p className="py-10 text-center text-sm text-slate-500">Loading CSV dataset...</p>
        ) : filteredRows.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No records match the current filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  {columns.map((col) => (
                    <th key={col} className="whitespace-nowrap pb-2.5 pr-4 font-semibold">
                      {localize(col.replace(/_/g, ' '), language)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="whitespace-nowrap py-2.5 pr-4 text-slate-700 dark:text-slate-300"
                      >
                        {String(row[col] ?? '')}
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
    </Localize>
  )
}
