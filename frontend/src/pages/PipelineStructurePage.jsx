import { useMemo, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Gauge,
  Info,
  Layers,
  Ruler,
  ShieldCheck,
  Sliders,
} from 'lucide-react'
import {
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
import { computePipelineDiagnostics } from '../services/mockData'

import Localize from '../utils/localize'

export default function PipelineStructurePage({ data, scenario, language = 'en' }) {
  const telemetry = data?.telemetry || []
  const pipelines = useMemo(
    () => computePipelineDiagnostics(telemetry, scenario),
    [telemetry, scenario]
  )

  const [selectedPipeId, setSelectedPipeId] = useState('P-Z1')
  const [materialFilter, setMaterialFilter] = useState('ALL')
  const [conditionFilter, setConditionFilter] = useState('ALL')
  const [valveStates, setValveStates] = useState({})

  const filteredPipes = pipelines.filter((p) => {
    const matOk = materialFilter === 'ALL' || p.material === materialFilter
    const condOk = conditionFilter === 'ALL' || p.condition === conditionFilter
    return matOk && condOk
  })

  const selectedPipe =
    pipelines.find((p) => p.pipe_id === selectedPipeId) || filteredPipes[0] || pipelines[0]

  const totalLengthKm = pipelines.reduce((s, p) => s + p.length_km, 0)
  const avgHealth = pipelines.length
    ? Math.round(pipelines.reduce((s, p) => s + p.health_score, 0) / pipelines.length)
    : 0
  const maxVelocity = Math.max(...pipelines.map((p) => p.velocity_ms), 0)
  const criticalCount = pipelines.filter((p) => p.condition === 'Critical').length

  const currentValve = valveStates[selectedPipe?.pipe_id] || 'OPEN'
  const cycleValve = (pipeId, nextState) => {
    setValveStates((prev) => ({ ...prev, [pipeId]: nextState }))
  }

  // Hydraulic grade points for SVG profile
  const hglDrop = selectedPipe
    ? Math.min(36, Math.max(8, selectedPipe.head_loss_m_km * selectedPipe.length_km * 4 + (selectedPipe.condition === 'Critical' ? 22 : 0)))
    : 12

  const chartData = pipelines.map((p) => ({
    pipe: p.pipe_id,
    velocity_ms: p.velocity_ms,
    head_loss: p.head_loss_m_km,
    health: p.health_score,
  }))

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Prototype disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <span className="font-bold">Illustrative Pipeline Engineering Model (DEMO DATA):</span>{' '}
          Pipe materials, diameters, wall thicknesses, Hazen-Williams C-factors, and elevations are
          synthetic engineering examples for Butibori Nagar Parishad demonstration, not actual
          underground GIS or municipal asset records.
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Modeled Trunk Length"
          value={totalLengthKm.toFixed(1)}
          unit="km"
          subtitle="5 primary demo segments"
          trend="DI Â· HDPE Â· MS"
          icon={Ruler}
          accent="blue"
        />
        <KpiCard
          title="Avg Structural Health"
          value={`${avgHealth}%`}
          subtitle="Age, pressure & loss index"
          trend={avgHealth >= 80 ? 'Good' : 'Inspect'}
          icon={ShieldCheck}
          accent={avgHealth >= 80 ? 'emerald' : 'amber'}
        />
        <KpiCard
          title="Peak Flow Velocity"
          value={maxVelocity.toFixed(3)}
          unit="m/s"
          subtitle="Calculated from live flow & ID"
          trend="Hazen-Williams"
          icon={Gauge}
          accent="cyan"
        />
        <KpiCard
          title="Critical Segments"
          value={criticalCount}
          unit={criticalCount === 1 ? 'segment' : 'segments'}
          subtitle={criticalCount > 0 ? 'Anomaly / pressure drop' : 'All mains nominal'}
          trend="Live diagnostics"
          icon={AlertTriangle}
          accent={criticalCount > 0 ? 'red' : 'emerald'}
        />
      </div>

      {/* Interactive Hydraulic Grade Profile + Pipe Cross-Section */}
      {selectedPipe && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Hydraulic Grade Line & Elevation Profile */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    {selectedPipe.pipe_id}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedPipe.name} â€” Hydraulic Grade & Elevation Profile
                  </h3>
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {selectedPipe.route} Â· {selectedPipe.length_km} km Â· {selectedPipe.material_full}
                </p>
              </div>
              <StatusBadge
                variant={
                  selectedPipe.condition === 'Critical'
                    ? 'high'
                    : selectedPipe.condition === 'Watch'
                    ? 'medium'
                    : 'low'
                }
              >
                {selectedPipe.condition} ({selectedPipe.health_score}/100)
              </StatusBadge>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <svg viewBox="0 0 680 230" className="h-auto w-full select-none">
                {/* Ground/Elevation contour */}
                <path
                  d={`M 45 185 L 220 170 L 440 ${
                    selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 145 : 178
                  } L 635 ${
                    selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 138 : 175
                  } L 635 215 L 45 215 Z`}
                  className="fill-slate-200/70 dark:fill-slate-800/70"
                />

                {/* Buried Pipe Line */}
                <line
                  x1="60"
                  y1="175"
                  x2="620"
                  y2={selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 132 : 168}
                  stroke={
                    currentValve === 'ISOLATED'
                      ? '#94a3b8'
                      : selectedPipe.condition === 'Critical'
                      ? '#ef4444'
                      : '#1d4ed8'
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                />

                {/* Hydraulic Grade Line (HGL) */}
                <line
                  x1="60"
                  y1="65"
                  x2="620"
                  y2={65 + hglDrop}
                  stroke="#0ea5e9"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />

                {/* Pressure Head vertical connectors */}
                <line x1="60" y1="65" x2="60" y2="175" stroke="#94a3b8" strokeDasharray="3 3" />
                <line
                  x1="620"
                  y1={65 + hglDrop}
                  x2="620"
                  y2={selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 132 : 168}
                  stroke="#94a3b8"
                  strokeDasharray="3 3"
                />

                {/* Mid-span Valve / PRV node */}
                <circle
                  cx="340"
                  cy={selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 153 : 171}
                  r="11"
                  fill={
                    currentValve === 'ISOLATED'
                      ? '#ef4444'
                      : currentValve === 'THROTTLED'
                      ? '#f59e0b'
                      : '#10b981'
                  }
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  x="340"
                  y={selectedPipe.elevation_end_m > selectedPipe.elevation_start_m ? 133 : 151}
                  textAnchor="middle"
                  className="fill-slate-700 text-[10px] font-bold dark:fill-slate-300"
                >
                  PRV / Valve: {currentValve}
                </text>

                {/* Leakage indicator if Critical */}
                {selectedPipe.condition === 'Critical' && (
                  <g>
                    <circle cx="465" cy="164" r="14" fill="#ef4444" fillOpacity="0.22" />
                    <circle cx="465" cy="164" r="6" fill="#ef4444" />
                    <text
                      x="465"
                      y="144"
                      textAnchor="middle"
                      className="fill-red-600 text-[10px] font-bold"
                    >
                      âš  Suspected Loss ({selectedPipe.flow_loss_pct}%)
                    </text>
                  </g>
                )}

                {/* Labels */}
                <text x="60" y="52" textAnchor="start" className="fill-sky-600 text-[11px] font-bold">
                  HGL Start ({selectedPipe.elevation_start_m}m elev)
                </text>
                <text x="620" y={52 + hglDrop} textAnchor="end" className="fill-sky-600 text-[11px] font-bold">
                  HGL End Â· {selectedPipe.pressure_bar} bar ({selectedPipe.elevation_end_m}m elev)
                </text>
                <text x="60" y="203" className="fill-slate-500 text-[10px] font-semibold">
                  WTP Intake
                </text>
                <text x="620" y="203" textAnchor="end" className="fill-slate-500 text-[10px] font-semibold">
                  Zone {selectedPipe.zone_id} Reservoir
                </text>
              </svg>
            </div>

            {/* Valve & Actuator Controls */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center gap-2 text-xs">
                <Sliders className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Segment Actuator Control (Demo):
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {['OPEN', 'THROTTLED', 'ISOLATED'].map((state) => (
                  <button
                    key={state}
                    onClick={() => cycleValve(selectedPipe.pipe_id, state)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors ${
                      currentValve === state
                        ? state === 'ISOLATED'
                          ? 'bg-red-600 text-white'
                          : state === 'THROTTLED'
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                        : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {state}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pipe Cross-Section & Engineering Specs */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center gap-2">
              <Layers className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Cross-Section & Specs
              </h3>
            </div>

            {/* Concentric Pipe Cross-Section SVG */}
            <div className="flex items-center justify-center rounded-xl bg-slate-50 py-4 dark:bg-slate-950">
              <svg viewBox="0 0 180 140" className="h-32 w-44">
                {/* Outer Wall */}
                <circle cx="90" cy="70" r="54" fill="#334155" />
                {/* Inner Cement/Epoxy Lining */}
                <circle cx="90" cy="70" r="46" fill="#94a3b8" />
                {/* Water Bore */}
                <circle
                  cx="90"
                  cy="70"
                  r="42"
                  fill={currentValve === 'ISOLATED' ? '#cbd5e1' : '#2563eb'}
                  fillOpacity={currentValve === 'ISOLATED' ? 0.5 : 0.85}
                />
                <text x="90" y="67" textAnchor="middle" className="fill-white text-[12px] font-bold">
                  Ã˜ {selectedPipe.diameter_mm} mm
                </text>
                <text x="90" y="83" textAnchor="middle" className="fill-blue-100 text-[10px]">
                  {selectedPipe.velocity_ms} m/s
                </text>
              </svg>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Material & Lining</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedPipe.material}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Wall Thickness / Joint</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedPipe.wall_thickness_mm} mm Â· {selectedPipe.joints}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Hazen-Williams C</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedPipe.c_factor} ({selectedPipe.flow_regime})
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Head Loss</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedPipe.head_loss_m_km} m/km
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Pressure Utilization</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {selectedPipe.pressure_bar} / {selectedPipe.rated_pressure_bar} bar (
                  {selectedPipe.pressure_util_pct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Asset Age</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {selectedPipe.age_years} years (Demo)
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hydraulic Chart + Registry Table */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Segment Health & Velocity
            </h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="pipe" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="health" name="Health Score (%)" fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Pipeline Segment Registry
            </h3>
            <div className="flex flex-wrap gap-2">
              <select
                value={materialFilter}
                onChange={(e) => setMaterialFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Materials</option>
                <option value="DI K-9">DI K-9</option>
                <option value="HDPE">HDPE</option>
                <option value="MS">MS</option>
              </select>
              <select
                value={conditionFilter}
                onChange={(e) => setConditionFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="ALL">All Conditions</option>
                <option value="Optimal">Optimal</option>
                <option value="Watch">Watch</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">Segment</th>
                  <th className="pb-2.5 font-semibold">Material</th>
                  <th className="pb-2.5 font-semibold">Dia / Len</th>
                  <th className="pb-2.5 font-semibold">Velocity</th>
                  <th className="pb-2.5 font-semibold">Health</th>
                  <th className="pb-2.5 font-semibold">Condition</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPipes.map((p) => (
                  <tr
                    key={p.pipe_id}
                    onClick={() => setSelectedPipeId(p.pipe_id)}
                    className={`cursor-pointer transition-colors ${
                      selectedPipe?.pipe_id === p.pipe_id
                        ? 'bg-blue-50/80 dark:bg-blue-950/30'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 font-medium text-slate-900 dark:text-white">
                      <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                        {p.pipe_id}
                      </span>
                      {p.name}
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{p.material}</td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">
                      {p.diameter_mm}mm Â· {p.length_km}km
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{p.velocity_ms} m/s</td>
                    <td className="py-3 font-semibold">{p.health_score}%</td>
                    <td className="py-3">
                      <StatusBadge
                        variant={
                          p.condition === 'Critical'
                            ? 'high'
                            : p.condition === 'Watch'
                            ? 'medium'
                            : 'low'
                        }
                      >
                        {p.condition}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
    </Localize>
  )
}
