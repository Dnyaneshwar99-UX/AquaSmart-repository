import { useState } from 'react'
import {
  Activity,
  AlertCircle,
  Box,
  Database,
  Droplets,
  Eye,
  Gauge,
  Home,
  Info,
  Layers,
  MapPin,
  RefreshCw,
  RotateCcw,
  Waves,
  Zap,
} from 'lucide-react'
import StatusBadge from '../components/StatusBadge'
import { formatLiters, formatNumber } from '../utils/formatters'

// Illustrative demo coordinates overlaid on /butibori-map.jpg (not actual pipeline GIS)
const MAP_ZONES = {
  Z1: { x: 430, y: 155, poly: '315,95 535,95 555,215 325,215', label: 'Z1 · Residential North (Demo)' },
  Z4: { x: 540, y: 270, poly: '475,220 620,220 605,340 465,335', label: 'Z4 · Commercial Area (Demo)' },
  Z2: { x: 345, y: 365, poly: '235,310 440,315 430,425 225,420', label: 'Z2 · Residential South (Demo)' },
  Z3: { x: 695, y: 350, poly: '620,285 815,285 825,415 615,415', label: 'Z3 · Industrial Area (Demo)' },
  Z5: { x: 225, y: 225, poly: '130,175 305,175 300,295 125,295', label: 'Z5 · Peripheral Area (Demo)' },
}

const WTP_POS = { x: 165, y: 115 }
const BOOSTER_POS = { x: 500, y: 310 }

const FLOW_CYCLE_STEPS = [
  { label: 'WTP Intake', icon: Droplets },
  { label: '3D Trunk Main', icon: Waves },
  { label: 'Elevated ESR / OHT', icon: Database },
  { label: 'Smart DMA Node', icon: Activity },
  { label: 'Household AMR', icon: Home },
]

/**
 * Renders an isometric 3D cylindrical water tank / reservoir SVG group at (x, y).
 */
function Tank3D({ x, y, levelPct = 75, color = '#2563eb', alert = false, label, sublabel, onClick, selected }) {
  const tankH = 44
  const fillH = Math.max(6, Math.round((levelPct / 100) * (tankH - 8)))
  const strokeCol = alert ? '#ef4444' : selected ? '#38bdf8' : color

  return (
    <g onClick={onClick} className="cursor-pointer" style={{ filter: 'drop-shadow(0px 8px 10px rgba(2,6,23,0.65))' }}>
      {/* Selection / Alert pulse ring */}
      {(selected || alert) && (
        <ellipse
          cx={x}
          cy={y + 8}
          rx="32"
          ry="13"
          fill="none"
          stroke={alert ? '#ef4444' : '#38bdf8'}
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      )}

      {/* 3D Support legs / tower base */}
      <line x1={x - 14} y1={y - 6} x2={x - 16} y2={y + 8} stroke="#64748b" strokeWidth="2.5" />
      <line x1={x + 14} y1={y - 6} x2={x + 16} y2={y + 8} stroke="#64748b" strokeWidth="2.5" />
      <line x1={x} y1={y - 4} x2={x} y2={y + 10} stroke="#475569" strokeWidth="2.5" />

      {/* Tank outer cylinder body */}
      <path
        d={`M ${x - 20} ${y - tankH} L ${x - 20} ${y - 8} A 20 8 0 0 0 ${x + 20} ${y - 8} L ${x + 20} ${y - tankH} Z`}
        fill="#0f172a"
        fillOpacity="0.9"
        stroke={strokeCol}
        strokeWidth="1.8"
      />

      {/* Inner water column */}
      <path
        d={`M ${x - 17} ${y - 8 - fillH} L ${x - 17} ${y - 9} A 17 6.5 0 0 0 ${x + 17} ${y - 9} L ${x + 17} ${y - 8 - fillH} Z`}
        fill={alert ? '#ef4444' : '#0ea5e9'}
        fillOpacity="0.82"
      />
      <ellipse
        cx={x}
        cy={y - 8 - fillH}
        rx="17"
        ry="6.5"
        fill={alert ? '#fca5a5' : '#7dd3fc'}
        fillOpacity="0.9"
      />

      {/* Tank roof ellipse */}
      <ellipse
        cx={x}
        cy={y - tankH}
        rx="20"
        ry="8"
        fill="#1e293b"
        stroke={strokeCol}
        strokeWidth="1.8"
      />

      {/* Floating badge */}
      <rect
        x={x - 52}
        y={y - tankH - 36}
        width="104"
        height="26"
        rx="6"
        fill="#071426"
        fillOpacity="0.92"
        stroke={strokeCol}
        strokeWidth="1.2"
      />
      <text x={x} y={y - tankH - 24} textAnchor="middle" className="fill-white text-[9px] font-bold">
        {label}
      </text>
      <text
        x={x}
        y={y - tankH - 14}
        textAnchor="middle"
        className={`text-[8.5px] font-semibold ${alert ? 'fill-red-400' : 'fill-cyan-300'}`}
      >
        {sublabel}
      </text>
    </g>
  )
}

export default function NetworkMapPage({ data, onRefresh }) {
  const zones = data?.zones || []
  const telemetry = data?.telemetry || []
  const alerts = data?.alerts || []

  const [selectedZoneId, setSelectedZoneId] = useState('Z1')
  const [view3D, setView3D] = useState(true)
  const [tiltDeg, setTiltDeg] = useState(32)
  const [rotateDeg, setRotateDeg] = useState(-8)
  const [mapOpacity, setMapOpacity] = useState(0.88)

  const selectedZone = zones.find((z) => z.zone_id === selectedZoneId) || zones[0]
  const selectedTelemetry = telemetry.find((t) => t.zone_id === selectedZoneId)
  const selectedAlerts = alerts.filter((a) => a.zone_id === selectedZoneId)

  const getZoneRisk = (zoneId) => {
    const zAlerts = alerts.filter((a) => a.zone_id === zoneId)
    if (zAlerts.some((a) => a.severity === 'high')) return 'critical'
    if (zAlerts.some((a) => a.severity === 'medium')) return 'warning'
    return 'normal'
  }

  const totalInletLpm = telemetry.reduce((s, t) => s + t.inlet_flow_lpm, 0)

  const resetCamera = () => {
    setTiltDeg(32)
    setRotateDeg(-8)
    setView3D(true)
  }

  return (
    <div className="space-y-6">
      {/* Disclaimer banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <div>
          <span className="font-bold">Butibori Map + 3D Water Structure Overlay (DEMO DATA):</span>{' '}
          The 3D overhead tanks, pipelines, and DMA zone polygons overlaid on the Butibori map
          are illustrative simulation visuals for the five demo zones (Z1–Z5), not official
          pipeline locations or municipal GIS records.
        </div>
      </div>

      {/* 3D & Map Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setView3D(false)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              !view3D
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Eye className="h-4 w-4" /> 2D Map Overlay
          </button>
          <button
            onClick={() => setView3D(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
              view3D
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <Box className="h-4 w-4" /> 3D Water Structure
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {view3D && (
            <>
              <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
                <span>3D Tilt: {tiltDeg}°</span>
                <input
                  type="range"
                  min="10"
                  max="52"
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Number(e.target.value))}
                  className="w-24 accent-blue-600"
                />
              </label>
              <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
                <span>Rotate: {rotateDeg}°</span>
                <input
                  type="range"
                  min="-30"
                  max="30"
                  value={rotateDeg}
                  onChange={(e) => setRotateDeg(Number(e.target.value))}
                  className="w-24 accent-blue-600"
                />
              </label>
            </>
          )}
          <label className="flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300">
            <span>Map Contrast</span>
            <input
              type="range"
              min="0.35"
              max="1"
              step="0.05"
              value={mapOpacity}
              onChange={(e) => setMapOpacity(Number(e.target.value))}
              className="w-20 accent-blue-600"
            />
          </label>
          {view3D && (
            <button
              onClick={resetCamera}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset 3D
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-4">
        {/* Main Map + 3D Structure Viewport */}
        <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#071426] text-slate-100 shadow-xl xl:col-span-3">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#0a1a31] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="text-xs font-bold tracking-wider text-white sm:text-sm">
                BUTIBORI NAGAR PARISHAD — 3D WATER NETWORK &amp; DMA MAP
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

          {/* 3D Perspective Stage */}
          <div
            className="relative overflow-hidden bg-gradient-to-b from-[#071426] via-[#0b1f3b] to-[#071426] p-3 sm:p-5"
            style={{ perspective: '1200px' }}
          >
            <div
              className="relative mx-auto overflow-hidden rounded-xl border border-cyan-500/30 shadow-2xl transition-transform duration-300"
              style={
                view3D
                  ? {
                      transform: `rotateX(${tiltDeg}deg) rotateZ(${rotateDeg}deg) scale(0.94)`,
                      transformStyle: 'preserve-3d',
                      boxShadow: '0 28px 60px rgba(0, 0, 0, 0.75)',
                    }
                  : { transform: 'none' }
              }
            >
              {/* Base Butibori Map Image + 3D SVG Network Overlay */}
              <svg viewBox="0 0 900 480" className="h-auto w-full select-none">
                <defs>
                  <filter id="pipeGlow" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feComposite in="SourceGraphic" in2="blur" operator="over" />
                  </filter>
                </defs>

                {/* Real Butibori Map Base Image */}
                <image
                  href="/butibori-map.jpg"
                  x="0"
                  y="0"
                  width="900"
                  height="480"
                  preserveAspectRatio="xMidYMid slice"
                  opacity={mapOpacity}
                />

                {/* Subtle dark vignette for crisp 3D contrast */}
                <rect width="900" height="480" fill="#071426" fillOpacity="0.28" />

                {/* Illustrative DMA Zone Polygons */}
                {zones.map((z) => {
                  const cfg = MAP_ZONES[z.zone_id]
                  if (!cfg) return null
                  const risk = getZoneRisk(z.zone_id)
                  const isSelected = selectedZoneId === z.zone_id
                  const strokeCol =
                    risk === 'critical'
                      ? '#ef4444'
                      : risk === 'warning'
                      ? '#f59e0b'
                      : '#0ea5e9'
                  const fillCol =
                    risk === 'critical'
                      ? 'rgba(239, 68, 68, 0.20)'
                      : risk === 'warning'
                      ? 'rgba(245, 158, 11, 0.16)'
                      : 'rgba(14, 165, 233, 0.12)'

                  return (
                    <g
                      key={`dma-${z.zone_id}`}
                      onClick={() => setSelectedZoneId(z.zone_id)}
                      className="cursor-pointer"
                    >
                      <polygon
                        points={cfg.poly}
                        fill={fillCol}
                        stroke={strokeCol}
                        strokeWidth={isSelected ? 3 : 1.6}
                        strokeDasharray="7 4"
                      />
                    </g>
                  )
                })}

                {/* 3D-Shaded Elevated Trunk & Distribution Pipelines */}
                {zones.map((z) => {
                  const cfg = MAP_ZONES[z.zone_id]
                  if (!cfg) return null
                  const risk = getZoneRisk(z.zone_id)
                  const start = z.zone_id === 'Z3' || z.zone_id === 'Z4' ? BOOSTER_POS : WTP_POS
                  const pipeColor =
                    risk === 'critical' ? '#ef4444' : risk === 'warning' ? '#f59e0b' : '#38bdf8'

                  return (
                    <g key={`pipe3d-${z.zone_id}`}>
                      {/* Pipe shadow on ground */}
                      <path
                        d={`M ${start.x} ${start.y + 8} Q ${(start.x + cfg.x) / 2} ${
                          (start.y + cfg.y) / 2 + 24
                        } ${cfg.x} ${cfg.y + 8}`}
                        fill="none"
                        stroke="#020617"
                        strokeWidth="7"
                        strokeOpacity="0.45"
                      />
                      {/* Pipe casing */}
                      <path
                        d={`M ${start.x} ${start.y} Q ${(start.x + cfg.x) / 2} ${
                          (start.y + cfg.y) / 2 + 12
                        } ${cfg.x} ${cfg.y}`}
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                      />
                      {/* Animated glowing water flow core */}
                      <path
                        d={`M ${start.x} ${start.y} Q ${(start.x + cfg.x) / 2} ${
                          (start.y + cfg.y) / 2 + 12
                        } ${cfg.x} ${cfg.y}`}
                        fill="none"
                        stroke={pipeColor}
                        strokeWidth="3.2"
                        strokeDasharray="9 6"
                        className="animate-flow-dash"
                        filter="url(#pipeGlow)"
                      />
                    </g>
                  )
                })}

                {/* Main WTP to Booster Trunk */}
                <path
                  d={`M ${WTP_POS.x} ${WTP_POS.y} L ${BOOSTER_POS.x} ${BOOSTER_POS.y}`}
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="8"
                />
                <path
                  d={`M ${WTP_POS.x} ${WTP_POS.y} L ${BOOSTER_POS.x} ${BOOSTER_POS.y}`}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="4"
                  strokeDasharray="10 6"
                  className="animate-flow-dash"
                  filter="url(#pipeGlow)"
                />

                {/* 3D Main Water Treatment Plant Hub */}
                <Tank3D
                  x={WTP_POS.x}
                  y={WTP_POS.y}
                  levelPct={88}
                  color="#10b981"
                  label="MAIN WTP HUB"
                  sublabel={`${totalInletLpm.toFixed(0)} L/min (Demo)`}
                  onClick={() => setSelectedZoneId('Z1')}
                />

                {/* 3D Booster Pump Station */}
                <g
                  onClick={() => setSelectedZoneId('Z4')}
                  className="cursor-pointer"
                  style={{ filter: 'drop-shadow(0px 6px 8px rgba(0,0,0,0.65))' }}
                >
                  <rect
                    x={BOOSTER_POS.x - 20}
                    y={BOOSTER_POS.y - 22}
                    width="40"
                    height="26"
                    rx="6"
                    fill="#1e293b"
                    stroke="#f59e0b"
                    strokeWidth="2"
                  />
                  <Zap x={BOOSTER_POS.x - 8} y={BOOSTER_POS.y - 17} width="16" height="16" className="text-amber-400" />
                  <rect
                    x={BOOSTER_POS.x - 46}
                    y={BOOSTER_POS.y + 8}
                    width="92"
                    height="20"
                    rx="5"
                    fill="#071426"
                    fillOpacity="0.92"
                    stroke="#f59e0b"
                  />
                  <text
                    x={BOOSTER_POS.x}
                    y={BOOSTER_POS.y + 21}
                    textAnchor="middle"
                    className="fill-amber-300 text-[8.5px] font-bold"
                  >
                    BOOSTER PUMP #2
                  </text>
                </g>

                {/* 3D Elevated Tanks for all 5 Zones */}
                {zones.map((z) => {
                  const cfg = MAP_ZONES[z.zone_id]
                  if (!cfg) return null
                  const t = telemetry.find((item) => item.zone_id === z.zone_id)
                  const risk = getZoneRisk(z.zone_id)
                  return (
                    <Tank3D
                      key={`tank3d-${z.zone_id}`}
                      x={cfg.x}
                      y={cfg.y}
                      levelPct={t?.tank_level_pct ?? 70}
                      alert={risk === 'critical'}
                      color={risk === 'warning' ? '#f59e0b' : '#2563eb'}
                      selected={selectedZoneId === z.zone_id}
                      label={`${z.zone_id}: ${z.name}`}
                      sublabel={`${t?.pressure_bar ?? '—'} bar · ${t?.tank_level_pct ?? '—'}%`}
                      onClick={() => setSelectedZoneId(z.zone_id)}
                    />
                  )
                })}
              </svg>
            </div>
          </div>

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
                        <span className="text-slate-500">›</span>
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
                    {selectedTelemetry?.inlet_flow_lpm ?? '—'} L/min
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Outlet Flow</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.outlet_flow_lpm ?? '—'} L/min
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Line Pressure</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.pressure_bar ?? '—'} bar
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">3D Tank Level</p>
                  <p className="mt-1 font-bold text-slate-900 dark:text-white">
                    {selectedTelemetry?.tank_level_pct ?? '—'}%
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
  )
}
