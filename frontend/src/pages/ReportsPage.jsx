import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { exportToCsv } from '../utils/csvExport'

const DATASETS = ['telemetry', 'forecast', 'allocation', 'alerts']

export default function ReportsPage({ data }) {
  const [dataset, setDataset] = useState('telemetry')
  const [zone, setZone] = useState('ALL')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const rows = useMemo(() => {
    const source = data?.[dataset]
    const records = Array.isArray(source) ? source : source ? [source] : []
    return records.filter((row) => {
      const zoneMatch = zone === 'ALL' || row.zone_id === zone
      const textMatch = JSON.stringify(row).toLowerCase().includes(search.toLowerCase())
      return zoneMatch && textMatch
    })
  }, [data, dataset, zone, search])
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]

  const download = () => {
    if (!rows.length) {
      setStatus('No API records available to export.')
      return
    }
    const filename = `aquasmart_${dataset}_${new Date().toISOString().slice(0, 10)}.csv`
    exportToCsv(filename, rows)
    setStatus(`Exported ${rows.length} API records to ${filename}`)
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold">API data exports</h2>
        <p className="mt-1 text-xs text-slate-500">Export the latest records returned by the configured backend.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <select value={dataset} onChange={(e) => setDataset(e.target.value)} className="rounded-xl border bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
            {DATASETS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={zone} onChange={(e) => setZone(e.target.value)} className="rounded-xl border bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800">
            <option value="ALL">All configured zones</option>
            {(data?.zones || []).map((item) => <option key={item.zone_id} value={item.zone_id}>{item.zone_id} · {item.name}</option>)}
          </select>
          <div className="relative min-w-48 flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter records" className="w-full rounded-xl border bg-slate-50 py-2 pl-8 pr-3 text-xs dark:bg-slate-800" />
          </div>
          <button onClick={download} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"><Download className="h-4 w-4" /> Export CSV</button>
        </div>
        {status && <p className="mt-3 text-xs text-emerald-700">{status}</p>}
      </section>
      <section className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="mb-3 text-sm font-bold">Current {dataset} response · {rows.length} records</h3>
        {!rows.length ? <p className="py-8 text-center text-sm text-slate-500">No records returned by the backend.</p> : <table className="w-full text-left text-xs"><thead><tr className="border-b uppercase text-slate-500">{columns.map((key) => <th key={key} className="pb-2 pr-4">{key.replace(/_/g, ' ')}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={index} className="border-b border-slate-100 dark:border-slate-800">{columns.map((key) => <td key={key} className="whitespace-nowrap py-2 pr-4">{String(row[key] ?? '')}</td>)}</tr>)}</tbody></table>}
      </section>
    </div>
  )
}
