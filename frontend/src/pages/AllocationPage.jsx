import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Download,
  Droplets,
  Gauge,
  GitBranch,
  ShieldCheck,
  Truck,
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
import { exportToCsv } from '../utils/csvExport'
import { formatLiters, formatNumber } from '../utils/formatters'

const STRATEGIES = [
  { id: 'proportional', label: 'Proportional Share' },
  { id: 'priority', label: 'Priority-Weighted (P1 First)' },
  { id: 'equity', label: 'Equity & Loss-Adjusted' },
]

import Localize from '../utils/localize'

export default function AllocationPage({
  data,
  supplyOverrideLiters,
  onChangeSupplyOverride,
  priorityWeighted,
  onChangePriorityWeighted,
  language = 'en',
}) {
  const zones = data?.zones || []
  const baseAllocation = data?.allocation || {
    total_available_liters: 0,
    total_predicted_demand_liters: 0,
    allocations: [],
  }

  const [strategy, setStrategy] = useState(priorityWeighted ? 'priority' : 'proportional')
  const [reserveBufferPct, setReserveBufferPct] = useState(5)
  const [zoneBoosts, setZoneBoosts] = useState({}) // { Z1: 1.0, ... }

  const baseTotalSupply = zones.reduce((s, z) => s + z.available_supply_liters, 0) || 1630000
  const grossSupply =
    supplyOverrideLiters !== null ? supplyOverrideLiters : baseAllocation.total_available_liters
  const effectivePool = Math.round(grossSupply * (1 - reserveBufferPct / 100))

  // Compute strategy-aware allocations locally on top of backend/demo forecasts
  const computedAllocations = useMemo(() => {
    const items = baseAllocation.allocations || []
    if (!items.length) return []

    const zoneMap = Object.fromEntries(zones.map((z) => [z.zone_id, z]))
    const weights = items.map((item) => {
      const z = zoneMap[item.zone_id]
      const boost = zoneBoosts[item.zone_id] ?? 1.0
      let stratWeight = 1.0
      if (strategy === 'priority') {
        stratWeight = z?.priority === 1 ? 1.3 : 0.75
      } else if (strategy === 'equity') {
        stratWeight = z?.type === 'peripheral' || z?.type === 'residential' ? 1.2 : 0.85
      }
      return {
        item,
        z,
        weight: item.predicted_demand_liters * stratWeight * boost,
      }
    })

    const totalWeight = weights.reduce((s, w) => s + w.weight, 0) || 1

    return weights.map(({ item, z, weight }) => {
      const share = weight / totalWeight
      const allocated = Math.min(item.predicted_demand_liters, effectivePool * share)
      const shortage = Math.max(0, item.predicted_demand_liters - allocated)
      const coveragePct = item.predicted_demand_liters
        ? Math.round((allocated / item.predicted_demand_liters) * 100)
        : 100
      const valveOpeningPct = Math.min(100, Math.max(25, Math.round(coveragePct * 0.95)))
      const tankerTrips = shortage > 0 ? Math.ceil(shortage / 10000) : 0 // 10 kL per tanker

      return {
        ...item,
        priority: z?.priority || 1,
        recommended_allocation_liters: Math.round(allocated),
        shortage_liters: Math.round(shortage),
        coverage_pct: coveragePct,
        valve_opening_pct: valveOpeningPct,
        tanker_trips: tankerTrips,
      }
    })
  }, [baseAllocation.allocations, zones, effectivePool, strategy, zoneBoosts])

  const totalDemand = baseAllocation.total_predicted_demand_liters || 0
  const totalAllocated = computedAllocations.reduce((s, a) => s + a.recommended_allocation_liters, 0)
  const totalShortage = computedAllocations.reduce((s, a) => s + a.shortage_liters, 0)
  const totalTankers = computedAllocations.reduce((s, a) => s + a.tanker_trips, 0)
  const netCoveragePct = totalDemand ? Math.round((totalAllocated / totalDemand) * 100) : 100

  const chartData = computedAllocations.map((a) => ({
    zone: a.zone_id,
    demand_kl: Math.round(a.predicted_demand_liters / 1000),
    allocated_kl: Math.round(a.recommended_allocation_liters / 1000),
    shortage_kl: Math.round(a.shortage_liters / 1000),
  }))

  // 24h Distribution Schedule Curve (Morning 6-10 AM, Evening 5-9 PM)
  const scheduleData = useMemo(() => {
    const slots = [
      { slot: '00:00', factor: 0.03 },
      { slot: '04:00', factor: 0.06 },
      { slot: '06:00', factor: 0.16 },
      { slot: '08:00', factor: 0.19 },
      { slot: '10:00', factor: 0.11 },
      { slot: '13:00', factor: 0.07 },
      { slot: '17:00', factor: 0.15 },
      { slot: '19:00', factor: 0.16 },
      { slot: '22:00', factor: 0.07 },
    ]
    return slots.map((s) => ({
      time: s.slot,
      allocated_kl: Math.round((totalAllocated / 1000) * s.factor),
      demand_kl: Math.round((totalDemand / 1000) * s.factor),
    }))
  }, [totalAllocated, totalDemand])

  const handleStrategyChange = (next) => {
    setStrategy(next)
    onChangePriorityWeighted(next === 'priority')
  }

  const adjustZoneBoost = (zoneId, delta) => {
    setZoneBoosts((prev) => {
      const curr = prev[zoneId] ?? 1.0
      const next = Math.min(1.4, Math.max(0.6, Number((curr + delta).toFixed(2))))
      return { ...prev, [zoneId]: next }
    })
  }

  const handleExportPlan = () => {
    exportToCsv(
      `aquasmart_allocation_plan_${strategy}_${new Date().toISOString().slice(0, 10)}.csv`,
      computedAllocations.map((a) => ({
        zone_id: a.zone_id,
        zone_name: a.zone_name,
        priority: `P${a.priority}`,
        strategy,
        predicted_demand_liters: a.predicted_demand_liters,
        allocated_liters: a.recommended_allocation_liters,
        shortage_liters: a.shortage_liters,
        coverage_pct: `${a.coverage_pct}%`,
        valve_opening_pct: `${a.valve_opening_pct}%`,
        est_tanker_trips_10kl: a.tanker_trips,
      }))
    )
  }

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Allocable Supply Pool"
          value={formatLiters(effectivePool)}
          subtitle={`${reserveBufferPct}% emergency buffer held`}
          trend="Demo pool"
          icon={Droplets}
          accent="blue"
        />
        <KpiCard
          title="Network Demand Coverage"
          value={`${netCoveragePct}%`}
          subtitle={`Demand: ${formatLiters(totalDemand)}`}
          trend={netCoveragePct >= 95 ? 'Optimal' : 'Constrained'}
          icon={ShieldCheck}
          accent={netCoveragePct >= 95 ? 'emerald' : 'amber'}
        />
        <KpiCard
          title="Projected Net Deficit"
          value={totalShortage > 0 ? formatLiters(totalShortage) : '0 L'}
          subtitle={totalShortage > 0 ? 'Across constrained zones' : 'All zone demand met'}
          trend={strategy.toUpperCase()}
          icon={AlertTriangle}
          accent={totalShortage > 0 ? 'red' : 'emerald'}
        />
        <KpiCard
          title="Est. Emergency Tankers"
          value={totalTankers}
          unit="trips (10 kL)"
          subtitle="Recommended drought dispatch"
          trend="Contingency"
          icon={Truck}
          accent={totalTankers > 0 ? 'amber' : 'cyan'}
        />
      </div>

      {/* Multi-Strategy Optimization Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <GitBranch className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Multi-Strategy Allocation Engine (Recommendation Only)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Simulate drought supply cuts, reserve buffers, and priority optimization rules
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportPlan}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-3.5 w-3.5" /> Export Plan CSV
            </button>
            {(supplyOverrideLiters !== null || Object.keys(zoneBoosts).length > 0) && (
              <button
                onClick={() => {
                  onChangeSupplyOverride(null)
                  setZoneBoosts({})
                  setReserveBufferPct(5)
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Reset Overrides
              </button>
            )}
          </div>
        </div>

        {/* Strategy Tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {STRATEGIES.map((s) => (
            <button
              key={s.id}
              onClick={() => handleStrategyChange(s.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                strategy === s.id
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">Gross Daily Supply Pool</span>
              <span className="text-blue-600 dark:text-blue-400">{formatLiters(grossSupply)}</span>
            </div>
            <input
              type="range"
              min={Math.round(baseTotalSupply * 0.4)}
              max={Math.round(baseTotalSupply * 1.35)}
              step={25000}
              value={grossSupply}
              onChange={(e) => onChangeSupplyOverride(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>40% Severe Drought</span>
              <span>100% Baseline</span>
              <span>135% Surplus</span>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">
                Emergency ESR Reserve Buffer
              </span>
              <span className="text-blue-600 dark:text-blue-400">{reserveBufferPct}% held</span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={reserveBufferPct}
              onChange={(e) => setReserveBufferPct(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>0% (No Buffer)</span>
              <span>10% Standard</span>
              <span>25% Fire/Emergency Reserve</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Zone Demand vs. Allocated Supply (kL)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Includes active strategy weighting and manual zone quota adjustments
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="zone" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="demand_kl" name="Predicted Demand (kL)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="allocated_kl" name="Allocated (kL)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="shortage_kl" name="Shortage (kL)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            24-Hour Distribution Release Schedule (kL)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Planned morning (6â€“10 AM) and evening (5â€“9 PM) supply windows
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scheduleData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="demand_kl"
                  name="Demand Profile (kL)"
                  stroke="#94a3b8"
                  fill="#94a3b8"
                  fillOpacity={0.12}
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="allocated_kl"
                  name="Scheduled Release (kL)"
                  stroke="#2563eb"
                  fill="#2563eb"
                  fillOpacity={0.22}
                  strokeWidth={2.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Zone Allocation & Valve Control Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Zone Allocation, Valve Targets &amp; Tanker Contingency
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Use Â±10% quota buttons to fine-tune zone weights
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="pb-2.5 font-semibold">Zone</th>
                <th className="pb-2.5 font-semibold">Priority</th>
                <th className="pb-2.5 font-semibold">Demand</th>
                <th className="pb-2.5 font-semibold">Allocated</th>
                <th className="pb-2.5 font-semibold">Coverage</th>
                <th className="pb-2.5 font-semibold">Valve Target</th>
                <th className="pb-2.5 font-semibold">Tankers</th>
                <th className="pb-2.5 font-semibold">Quota Tune</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {computedAllocations.map((a) => {
                const boost = zoneBoosts[a.zone_id] ?? 1.0
                return (
                  <tr key={a.zone_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 font-medium text-slate-900 dark:text-white">
                      <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                        {a.zone_id}
                      </span>
                      {a.zone_name}
                    </td>
                    <td className="py-3">
                      <StatusBadge variant={a.priority === 1 ? 'info' : 'neutral'}>
                        P{a.priority}
                      </StatusBadge>
                    </td>
                    <td className="py-3">{formatNumber(a.predicted_demand_liters)} L</td>
                    <td className="py-3 font-semibold text-blue-600 dark:text-blue-400">
                      {formatNumber(a.recommended_allocation_liters)} L
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div
                            className={`h-full rounded-full ${
                              a.coverage_pct < 80
                                ? 'bg-red-500'
                                : a.coverage_pct < 95
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                            }`}
                            style={{ width: `${Math.min(100, a.coverage_pct)}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold">{a.coverage_pct}%</span>
                      </div>
                    </td>
                    <td className="py-3 font-semibold text-slate-700 dark:text-slate-300">
                      {a.valve_opening_pct}% Open
                    </td>
                    <td className="py-3">
                      {a.tanker_trips > 0 ? (
                        <StatusBadge variant="medium">{a.tanker_trips} trips</StatusBadge>
                      ) : (
                        <span className="text-xs text-slate-400">0</span>
                      )}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => adjustZoneBoost(a.zone_id, -0.1)}
                          className="rounded border border-slate-200 px-2 py-0.5 text-xs font-bold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          -10%
                        </button>
                        <span className="w-10 text-center text-xs font-semibold">
                          {Math.round(boost * 100)}%
                        </span>
                        <button
                          onClick={() => adjustZoneBoost(a.zone_id, 0.1)}
                          className="rounded border border-slate-200 px-2 py-0.5 text-xs font-bold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          +10%
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    </Localize>
  )
}
