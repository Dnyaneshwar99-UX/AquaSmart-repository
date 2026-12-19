import { useState } from 'react'
import { CheckCircle2, Moon, Server, Sun, XCircle } from 'lucide-react'

import Localize from '../utils/localize'

export default function SettingsPage({
  theme,
  onToggleTheme,
  mode,
  onChangeMode,
  baseUrl,
  onChangeBaseUrl,
  pollingMs,
  onChangePollingMs,
  thresholds,
  onChangeThresholds,
  onTestBackend,
  language = 'en',
}) {
  const [healthStatus, setHealthStatus] = useState(null)

  const handleTest = async () => {
    setHealthStatus('checking')
    const ok = await onTestBackend(baseUrl)
    setHealthStatus(ok ? 'online' : 'offline')
  }

  return (
    <Localize language={language}>
      <div className="grid gap-6 lg:grid-cols-2">
      {/* Appearance & Theme */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          Interface Theme & Polling
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Customize dashboard appearance and telemetry refresh interval
        </p>

        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Color Theme</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clean municipal light mode or low-glare dark mode
              </p>
            </div>
            <button
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-4 w-4" /> Switch to Dark
                </>
              ) : (
                <>
                  <Sun className="h-4 w-4 text-amber-300" /> Switch to Light
                </>
              )}
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Telemetry Polling Interval
            </label>
            <select
              value={pollingMs}
              onChange={(e) => onChangePollingMs(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value={2000}>Every 2 seconds (Fast)</option>
              <option value={3500}>Every 3.5 seconds (Default)</option>
              <option value={10000}>Every 10 seconds (Eco)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Low Tank Alert (%)
              </label>
              <input
                type="number"
                min={5}
                max={60}
                value={thresholds.lowTankPct}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, lowTankPct: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Min Pressure Alert (bar)
              </label>
              <input
                type="number"
                step={0.1}
                min={0.5}
                max={3.0}
                value={thresholds.minPressureBar}
                onChange={(e) =>
                  onChangeThresholds({ ...thresholds, minPressureBar: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Backend API Integration */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Python FastAPI & ML Backend Integration
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Switch between standalone Demo Simulation and live FastAPI endpoints
        </p>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              onClick={() => onChangeMode('demo')}
              className={`rounded-lg py-2 text-xs font-semibold ${
                mode === 'demo'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Demo Simulation Mode
            </button>
            <button
              onClick={() => onChangeMode('live')}
              className={`rounded-lg py-2 text-xs font-semibold ${
                mode === 'live'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Live FastAPI Backend
            </button>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              FastAPI Base URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => onChangeBaseUrl(e.target.value)}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                onClick={handleTest}
                className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-600 dark:bg-blue-600"
              >
                Test /health
              </button>
            </div>
            {healthStatus === 'online' && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> FastAPI backend is reachable!
              </p>
            )}
            {healthStatus === 'offline' && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                <XCircle className="h-4 w-4" /> Backend unreachable. Start uvicorn or use Demo Mode.
              </p>
            )}
          </div>

          <div className="rounded-xl bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
            <p className="font-bold">Butibori Nagar Parishad Prototype Notice</p>
            <p className="mt-1">
              All included zones (Z1â€“Z5), population figures, telemetry readings, and forecasts are
              illustrative DEMO DATA. Do not use for operational municipal decisions without
              calibrated sensors and verified municipal records.
            </p>
          </div>
        </div>
      </div>
    </div>
    </Localize>
  )
}
