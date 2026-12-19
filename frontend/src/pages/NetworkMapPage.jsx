import { useState } from 'react'
import {
  Activity,
  AlertCircle,
  Box,
  Compass,
  Database,
  Droplets,
  Home,
  Info,
  Layers,
  MapPin,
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

import Localize from '../utils/localize'

export default function NetworkMapPage({ data, onRefresh, language = 'en' }) {
  const zones = data?.zones || []
  const telemetry = data?.telemetry || []
  const alerts = data?.alerts || []

  const [selectedZoneId, setSelectedZoneId] = useState('Z1')
  const [cameraPreset, setCameraPreset] = useState('iso')
  const [mapOpacity, setMapOpacity] = useState(0.9)

  const selectedZone = zones.find((z) => z.zone_id === selectedZoneId) || zones[0]
  const selectedTelemetry = telemetry.find((t) => t.zone_id === selectedZoneId)
  const selectedAlerts = alerts.filter((a) => a.zone_id === selectedZoneId)

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* Disclaimer banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <span className="font-bold">Interactive 3D Water Network Map (DEMO DATA):</span> Drag to
          rotate 360Â°, scroll to zoom, and click any 3D elevated tank to inspect live telemetry.
          Tank positions and 3D pipelines overlaid on the Butibori map are illustrative simulation
          visuals, not official pipeline locations or municipal GIS records.
        </div>
      </div>

      {/* 3D Camera & Map Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" /> 3D Camera:
          </span>
          {[
            { id: 'iso', label: '3D Isometric' },
            { id: 'low', label: 'Low Angle' },
            { id: 'top', label: 'Top-Down Map' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => setCameraPreset(preset.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                cameraPreset === preset.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> {preset.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>Map Layer Opacity</span>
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
      </div>

      <div className="grid gap-6 xl:grid-cols-4">
        {/* Three.js 3D WebGL Viewport */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#061224] text-slate-100 shadow-xl xl:col-span-3">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0a1a31] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xs font-bold tracking-wider text-white sm:text-sm">
                BUTIBORI NAGAR PARISHAD â€” 3D WEBGL WATER NETWORK MAP
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-300">
                  â— NORMAL
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-300">
                  â— WARNING
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-red-300">
                  â— CRITICAL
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

          <WaterNetwork3D
            zones={zones}
            telemetry={telemetry}
            alerts={alerts}
            selectedZoneId={selectedZoneId}
            onSelectZone={setSelectedZoneId}
            cameraPreset={cameraPreset}
            mapOpacity={mapOpacity}
          />

          {/* Smart Household Water Flow Cycle Bar */}
          <div className="border-t border-slate-800 bg-[#0a1a31] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                3D Water Supply Structure Hierarchy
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
                        <span className="text-slate-500">â€º</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Inspector Panel */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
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
                    {selectedZone.type} Â· Priority {selectedZone.priority}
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
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {z.zone_id}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Inlet Flow</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.inlet_flow_lpm ?? 'â€”'} L/min
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Outlet Flow</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.outlet_flow_lpm ?? 'â€”'} L/min
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Line Pressure</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.pressure_bar ?? 'â€”'} bar
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">3D Tank Level</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.tank_level_pct ?? 'â€”'}%
                  </p>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Illustrative Population</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatNumber(selectedZone.population)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Daily Supply Pool</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {formatLiters(selectedZone.available_supply_liters)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Demo Pipe Diameter</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedZone.pipe_diameter_mm} mm
                  </span>
                </div>
              </div>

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
                  <span>3D network node &amp; pressure within demo thresholds.</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Select a 3D tank or DMA zone on the map.</p>
          )}
        </div>
      </div>
    </div>
    </Localize>
  )
}
