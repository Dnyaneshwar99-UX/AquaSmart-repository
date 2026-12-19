import { useState } from 'react'
import {
  Activity,
  AlertCircle,
  Box,
  Compass,
  Crosshair,
  Database,
  Droplets,
  Home,
  Info,
  Layers,
  MapPin,
  Maximize2,
  Minimize2,
  Orbit,
  RefreshCw,
  Waves,
} from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import WaterNetwork3D from '../components/WaterNetwork3D'
import { formatLiters, formatNumber } from '../utils/formatters'

const FLOW_CYCLE_STEPS = [
  { label: 'WTP Intake', icon: Droplets },
  { label: '3D Trunk Main', icon: Waves },
  { label: 'Elevated ESR / OHT', icon: Database },
  { label: 'Smart DMA Node', icon: Activity },
  { label: 'Household AMR', icon: Home },
]

export default function NetworkMapPage({ data, onRefresh }) {
  const zones = data?.zones || []
  const telemetry = data?.telemetry || []
  const alerts = data?.alerts || []

  const [selectedZoneId, setSelectedZoneId] = useState('Z1')
  const [cameraPreset, setCameraPreset] = useState('iso')
  const [cameraTrigger, setCameraTrigger] = useState(0)
  const [autoRotate, setAutoRotate] = useState(false)
  const [mapOpacity, setMapOpacity] = useState(0.92)
  const [expanded, setExpanded] = useState(false)

  const selectedZone = zones.find((z) => z.zone_id === selectedZoneId) || zones[0]
  const selectedTelemetry = telemetry.find((t) => t.zone_id === selectedZoneId)
  const selectedAlerts = alerts.filter((a) => a.zone_id === selectedZoneId)

  const totalInflow = telemetry.reduce((s, t) => s + t.inlet_flow_lpm, 0)
  const avgPressure = telemetry.length
    ? telemetry.reduce((s, t) => s + t.pressure_bar, 0) / telemetry.length
    : 0

  const triggerPreset = (preset) => {
    setCameraPreset(preset)
    setCameraTrigger((n) => n + 1)
  }

  return (
    <div className="space-y-4">
      {/* Compact Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" /> Camera:
          </span>
          {[
            { id: 'iso', label: '3D Isometric', icon: Box },
            { id: 'low', label: 'Low Angle', icon: Box },
            { id: 'top', label: 'Top-Down', icon: Box },
            { id: 'focus', label: `Focus ${selectedZoneId}`, icon: Crosshair },
          ].map((preset) => {
            const Icon = preset.icon
            return (
              <button
                key={preset.id}
                onClick={() => triggerPreset(preset.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  cameraPreset === preset.id
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {preset.label}
              </button>
            )
          })}

          <button
            onClick={() => setAutoRotate((r) => !r)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              autoRotate
                ? 'border-cyan-400 bg-cyan-50 text-cyan-700 dark:border-cyan-500/50 dark:bg-cyan-950/60 dark:text-cyan-300'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Orbit className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
            {autoRotate ? 'Orbiting' : 'Auto Orbit'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>Map Opacity</span>
            <input
              type="range"
              min="0.35"
              max="1"
              step="0.05"
              value={mapOpacity}
              onChange={(e) => setMapOpacity(Number(e.target.value))}
              className="w-24 accent-blue-600"
            />
          </label>
          <button
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-600 hover:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {expanded ? 'Show Inspector' : 'Expand Map'}
          </button>
        </div>
      </div>

      {/* Main 3D Viewport Grid */}
      <div className={`grid gap-5 ${expanded ? 'grid-cols-1' : 'xl:grid-cols-12'}`}>
        {/* Three.js 3D WebGL Viewport — 9/12 columns (75%) or Full Width */}
        <div
          className={`relative overflow-hidden rounded-2xl border border-slate-800 bg-[#051020] text-slate-100 shadow-2xl ${
            expanded ? 'col-span-1' : 'xl:col-span-9'
          }`}
        >
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#08172d] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xs font-bold tracking-wider text-white sm:text-sm">
                BUTIBORI NAGAR PARISHAD — 3D WEBGL WATER NETWORK
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                  ● NORMAL
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-300">
                  ● WARNING
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-red-300">
                  ● CRITICAL
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {onRefresh && (
                <button
                  onClick={onRefresh}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh
                </button>
              )}
              <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                DEMO DATA
              </span>
            </div>
          </div>

          <div className="relative">
            <WaterNetwork3D
              zones={zones}
              telemetry={telemetry}
              alerts={alerts}
              selectedZoneId={selectedZoneId}
              onSelectZone={setSelectedZoneId}
              cameraPreset={cameraPreset}
              cameraTrigger={cameraTrigger}
              autoRotate={autoRotate}
              mapOpacity={mapOpacity}
              expanded={expanded}
            />

            {/* Floating Glass 3D HUD Telemetry Strip */}
            <div className="glass-hud pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-4 rounded-xl px-3.5 py-2 text-[11px] text-slate-200 shadow-lg">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Total Inflow
                </span>
                <p className="font-bold text-cyan-300">{formatNumber(totalInflow, 1)} L/min</p>
              </div>
              <div className="h-6 w-px bg-white/15" />
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Avg Pressure
                </span>
                <p className="font-bold text-white">{avgPressure.toFixed(2)} bar</p>
              </div>
              <div className="h-6 w-px bg-white/15" />
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                  Alerts
                </span>
                <p className={`font-bold ${alerts.length ? 'text-red-400' : 'text-emerald-400'}`}>
                  {alerts.length ? `${alerts.length} Active` : 'Nominal'}
                </p>
              </div>
            </div>

            {/* Subtle Interaction Hint */}
            <div className="glass-hud pointer-events-none absolute right-3 bottom-3 hidden rounded-lg px-2.5 py-1.5 text-[10px] font-medium text-slate-300 sm:block">
              Drag: Orbit · Scroll: Zoom · Click Tank: Inspect
            </div>
          </div>

          {/* Smart Household Water Flow Cycle Bar */}
          <div className="border-t border-slate-800/90 bg-[#08172d] px-4 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                3D Supply Hierarchy
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-200">
                {FLOW_CYCLE_STEPS.map((step, idx) => {
                  const Icon = step.icon
                  return (
                    <div key={step.label} className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1">
                        <Icon className="h-3.5 w-3.5 text-cyan-400" />
                        {step.label}
                      </span>
                      {idx < FLOW_CYCLE_STEPS.length - 1 && (
                        <span className="text-slate-500">›</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Zone Inspector Panel — 3/12 columns */}
        {!expanded && (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
            {selectedZone ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      <MapPin className="h-3.5 w-3.5" /> Zone {selectedZone.zone_id}
                    </span>
                    <h3 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
                      {selectedZone.name}
                    </h3>
                    <p className="text-xs capitalize text-slate-500 dark:text-slate-400">
                      {selectedZone.type} · Priority {selectedZone.priority}
                    </p>
                  </div>
                  <StatusBadge variant={selectedAlerts.length ? 'high' : 'low'}>
                    {selectedAlerts.length ? 'Alert' : 'Healthy'}
                  </StatusBadge>
                </div>

                {/* Zone Selector Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {zones.map((z) => (
                    <button
                      key={z.zone_id}
                      onClick={() => setSelectedZoneId(z.zone_id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                        selectedZoneId === z.zone_id
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {z.zone_id}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Inlet Flow</p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {selectedTelemetry?.inlet_flow_lpm ?? '—'} L/m
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Outlet Flow</p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {selectedTelemetry?.outlet_flow_lpm ?? '—'} L/m
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Pressure</p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {selectedTelemetry?.pressure_bar ?? '—'} bar
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Tank Level</p>
                    <p className="mt-1 font-bold text-slate-900 dark:text-white">
                      {selectedTelemetry?.tank_level_pct ?? '—'}%
                    </p>
                  </div>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Pump Status</span>
                    <StatusBadge
                      variant={selectedTelemetry?.pump_status === 'OFF' ? 'medium' : 'low'}
                    >
                      {selectedTelemetry?.pump_status || 'ON'}
                    </StatusBadge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Population</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatNumber(selectedZone.population)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Daily Supply</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {formatLiters(selectedZone.available_supply_liters)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Pipe Diameter</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {selectedZone.pipe_diameter_mm} mm
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => triggerPreset('focus')}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Crosshair className="h-3.5 w-3.5" /> Zoom 3D Camera to {selectedZone.zone_id}
                </button>

                {selectedAlerts.length > 0 ? (
                  <div className="space-y-2">
                    {selectedAlerts.map((a, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/50 dark:text-red-300"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{a.message}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                    <Layers className="h-4 w-4 shrink-0" />
                    <span>3D node &amp; pressure within thresholds.</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Select a 3D tank or DMA zone on the map.</p>
            )}
          </div>
        )}
      </div>

      {/* Subtle footer note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-blue-200/70 bg-blue-50/50 px-4 py-2.5 text-[11px] text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
        <span>
          <strong>DEMO DATA:</strong> 3D tanks, flow pulses, and pipe paths overlaid on the Butibori
          map are illustrative visualizations only — not official municipal GIS records.
        </span>
      </div>
    </div>
  )
}
