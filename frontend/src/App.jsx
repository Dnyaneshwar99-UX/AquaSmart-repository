import { useEffect, useState } from 'react'
import { getDashboardData, setScenario } from './services/api'

export default function App() {
  const [data, setData] = useState(null)
  const [scenario, setScenarioState] = useState('normal')
  const [error, setError] = useState('')
  async function refresh() {
    try { setData(await getDashboardData()); setError('') }
    catch (e) { setError(e.message) }
  }
  useEffect(() => { refresh(); const id = setInterval(refresh, 3000); return () => clearInterval(id) }, [])
  async function changeScenario(value) {
    await setScenario(value); setScenarioState(value); await refresh()
  }
  return <main className="mx-auto max-w-7xl p-6">
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-semibold uppercase tracking-widest text-cyan-700">Municipal command centre</p>
        <h1 className="text-3xl font-bold">AquaSmart</h1><p className="text-slate-500">Smart City Water Supply · Demonstration data</p></div>
      <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-800">SIMULATION MODE</span>
    </header>
    <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="font-bold">Scenario controls</h2><span className="text-sm text-slate-500">Current: {scenario.replace('_',' ')}</span></div>
      <div className="flex flex-wrap gap-2">{['normal','high_demand','leakage','low_supply'].map(s =>
        <button key={s} onClick={() => changeScenario(s)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm text-white hover:bg-cyan-800">{s.replace('_',' ')}</button>)}</div>
    </section>
    {error && <p className="mb-4 rounded-xl bg-red-100 p-4 text-red-800">{error}</p>}
    {!data ? <p>Connecting to simulation backend…</p> : <>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {data.telemetry.map(t => <article key={t.zone_id} className="rounded-2xl bg-white p-4 shadow-sm">
          <p className="text-sm text-slate-500">{t.zone_name}</p><p className="mt-2 text-2xl font-bold">{t.inlet_flow_lpm} <small className="text-sm font-normal">L/min</small></p>
          <p className="mt-2 text-sm">Pressure: {t.pressure_bar} bar</p><p className="text-sm">Tank: {t.tank_level_pct}%</p>
        </article>)}
      </section>
      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Next-day demand forecast</h2>
          {data.forecast.map(f => <div key={f.zone_id} className="flex justify-between border-b py-2 text-sm"><span>{f.zone_name}</span><strong>{Number(f.predicted_demand_liters).toLocaleString()} L</strong></div>)}</article>
        <article className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Alerts</h2>
          {data.alerts.length ? data.alerts.map((a,i) => <p key={i} className="mb-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">{a.zone_name}: {a.message}</p>) : <p className="text-sm text-emerald-700">No active alerts in this scenario.</p>}</article>
      </section>
      <article className="mt-6 rounded-2xl bg-white p-5 shadow-sm"><h2 className="mb-3 text-lg font-bold">Recommended water allocation</h2>
        {data.allocation.allocations.map(a => <div key={a.zone_id} className="grid grid-cols-3 gap-2 border-b py-3 text-sm"><span>{a.zone_name}</span><span>{Number(a.recommended_allocation_liters).toLocaleString()} L allocated</span><strong>{Number(a.shortage_liters).toLocaleString()} L shortage</strong></div>)}</article>
    </>}
    <p className="mt-8 text-xs text-slate-500">Prototype only. Zone names, sensor values, consumption records and forecasts are illustrative simulated data, not official municipal measurements.</p>
  </main>
}
