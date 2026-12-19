import { BrainCircuit, CloudRain, Thermometer } from 'lucide-react'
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
import { generate7DayForecastSeries } from '../services/mockData'
import { formatLiters, formatNumber } from '../utils/formatters'

import Localize, { localize } from '../utils/localize'

export default function ForecastPage({ data, scenario, weatherParams, onChangeWeatherParams, language = 'en' }) {
  const forecast = data?.forecast || []
  const weekSeries = generate7DayForecastSeries(scenario, weatherParams).map((point) => ({
    ...point,
    day: localize(point.day, language),
  }))
  const totalPredicted = forecast.reduce((s, f) => s + f.predicted_demand_liters, 0)

  const zoneChartData = forecast.map((f) => ({
    zone: f.zone_id,
    name: f.zone_name,
    predicted_kl: Math.round(f.predicted_demand_liters / 1000),
    baseline_kl: Math.round((f.baseline_demand_liters || f.predicted_demand_liters) / 1000),
  }))

  return (
    <Localize language={language}>
      <div className="space-y-6">
      {/* ML Feature Simulator Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                AI Demand Forecast Parameters (RandomForestRegressor Demo)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Adjust weather & day features to simulate next-day municipal water demand
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-blue-50 px-4 py-2 text-right dark:bg-blue-950/50">
            <p className="text-[11px] font-semibold uppercase text-blue-700 dark:text-blue-300">
              Predicted Total Next-Day Demand
            </p>
            <p className="text-lg font-bold text-blue-900 dark:text-white">
              {formatLiters(totalPredicted)}
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <Thermometer className="h-4 w-4 text-amber-500" /> Temperature
              </span>
              <span className="text-blue-600 dark:text-blue-400">{weatherParams.temperature_c}Â°C</span>
            </div>
            <input
              type="range"
              min="18"
              max="46"
              value={weatherParams.temperature_c}
              onChange={(e) =>
                onChangeWeatherParams({ ...weatherParams, temperature_c: Number(e.target.value) })
              }
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <CloudRain className="h-4 w-4 text-cyan-500" /> Rainfall
              </span>
              <span className="text-blue-600 dark:text-blue-400">{weatherParams.rainfall_mm} mm</span>
            </div>
            <input
              type="range"
              min="0"
              max="60"
              value={weatherParams.rainfall_mm}
              onChange={(e) =>
                onChangeWeatherParams({ ...weatherParams, rainfall_mm: Number(e.target.value) })
              }
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Day Type
            </label>
            <select
              value={weatherParams.day_of_week_num}
              onChange={(e) =>
                onChangeWeatherParams({
                  ...weatherParams,
                  day_of_week_num: Number(e.target.value),
                })
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value={1}>Weekday (Monâ€“Fri)</option>
              <option value={6}>Weekend (Satâ€“Sun)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            7-Day Demand Forecast Trajectory (Demo)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Predicted daily demand vs. synthetic historical baseline (Liters)
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weekSeries} margin={{ top: 5, right: 12, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis
                  tick={{ fontSize: 11 }}
                  stroke="#64748b"
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(val) => `${formatNumber(val)} L`} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="predicted_liters"
                  name="Predicted Demand"
                  stroke="#2563eb"
                  fill="#2563eb"
                  fillOpacity={0.18}
                  strokeWidth={2.4}
                />
                <Area
                  type="monotone"
                  dataKey="historical_avg_liters"
                  name="Historical Avg"
                  stroke="#64748b"
                  fill="#94a3b8"
                  fillOpacity={0.08}
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Zone-wise Next-Day Forecast (kL)
          </h3>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Predicted vs. baseline demand in kiloliters across illustrative zones
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneChartData} margin={{ top: 5, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.6} />
                <XAxis dataKey="zone" tick={{ fontSize: 12 }} stroke="#64748b" />
                <YAxis tick={{ fontSize: 12 }} stroke="#64748b" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="predicted_kl" name="Predicted (kL)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="baseline_kl" name="Baseline (kL)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
    </Localize>
  )
}
