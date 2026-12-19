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
import StatusBadge from '../components/StatusBadge'
import { formatLiters, formatNumber } from '../utils/formatters'

export default function AllocationPage({
  data,
  supplyOverrideLiters,
  onChangeSupplyOverride,
  priorityWeighted,
  onChangePriorityWeighted,
}) {
  const zones = data?.zones || []
  const allocation = data?.allocation || {
    total_available_liters: 0,
    total_predicted_demand_liters: 0,
    allocations: [],
  }

  const baseTotalSupply = zones.reduce((s, z) => s + z.available_supply_liters, 0) || 1630000
  const currentSupply =
    supplyOverrideLiters !== null ? supplyOverrideLiters : allocation.total_available_liters

  const totalShortage = allocation.allocations.reduce((s, a) => s + a.shortage_liters, 0)

  const chartData = allocation.allocations.map((a) => ({
    zone: a.zone_id,
    demand_kl: Math.round(a.predicted_demand_liters / 1000),
    allocated_kl: Math.round(a.recommended_allocation_liters / 1000),
    shortage_kl: Math.round(a.shortage_liters / 1000),
  }))

  return (
    <div className="space-y-6">
      {/* What-If Allocation Simulator */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Smart Allocation Simulator (Recommendation Only)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust total available municipal supply and priority weighting to preview zone-wise
              distribution
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={priorityWeighted}
                onChange={(e) => onChangePriorityWeighted(e.target.checked)}
                className="accent-blue-600"
              />
              Prioritize Residential & Peripheral (P1)
            </label>
            {supplyOverrideLiters !== null && (
              <button
                onClick={() => onChangeSupplyOverride(null)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-300">
                Available Daily Supply Pool
              </span>
              <span className="text-blue-600 dark:text-blue-400">
                {formatLiters(currentSupply)}
              </span>
            </div>
            <input
              type="range"
              min={Math.round(baseTotalSupply * 0.4)}
              max={Math.round(baseTotalSupply * 1.35)}
              step={25000}
              value={currentSupply}
              onChange={(e) => onChangeSupplyOverride(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>40% Drought ({formatLiters(baseTotalSupply * 0.4)})</span>
              <span>100% Baseline ({formatLiters(baseTotalSupply)})</span>
              <span>135% Surplus</span>
            </div>
          </div>

          <div className="flex flex-col justify-center rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <p className="text-xs text-slate-500 dark:text-slate-400">Net Network Balance</p>
            <p
              className={`mt-1 text-lg font-bold ${
                totalShortage > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {totalShortage > 0 ? `-${formatLiters(totalShortage)} Shortage` : 'Fully Met'}
            </p>
          </div>
        </div>
      </div>

      {/* Chart + Table */}
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Demand vs. Recommended Allocation
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            In kiloliters (kL) per illustrative zone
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
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <h3 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
            Zone-wise Allocation Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-2.5 font-semibold">Zone</th>
                  <th className="pb-2.5 font-semibold">Predicted</th>
                  <th className="pb-2.5 font-semibold">Allocated</th>
                  <th className="pb-2.5 font-semibold">Shortage</th>
                  <th className="pb-2.5 font-semibold">Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allocation.allocations.map((a) => {
                  const pct = a.predicted_demand_liters
                    ? Math.round((a.recommended_allocation_liters / a.predicted_demand_liters) * 100)
                    : 100
                  return (
                    <tr key={a.zone_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-medium text-slate-900 dark:text-white">
                        <span className="mr-1.5 font-bold text-blue-600 dark:text-blue-400">
                          {a.zone_id}
                        </span>
                        {a.zone_name}
                      </td>
                      <td className="py-3">{formatNumber(a.predicted_demand_liters)} L</td>
                      <td className="py-3 font-semibold text-blue-600 dark:text-blue-400">
                        {formatNumber(a.recommended_allocation_liters)} L
                      </td>
                      <td className="py-3">
                        {a.shortage_liters > 0 ? (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            {formatNumber(a.shortage_liters)} L
                          </span>
                        ) : (
                          <span className="text-slate-400">0 L</span>
                        )}
                      </td>
                      <td className="py-3">
                        <StatusBadge variant={pct < 85 ? 'medium' : 'low'}>{pct}%</StatusBadge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
