import { Menu, Moon, Pause, Play, RefreshCw, Sun } from 'lucide-react'
import { localize } from '../utils/localize'

const SCENARIOS = [
  { id: 'normal', label: 'Normal' },
  { id: 'high_demand', label: 'High Demand' },
  { id: 'leakage', label: 'Leakage (Z3)' },
  { id: 'low_supply', label: 'Low Supply' },
]

export default function TopBar({
  pageTitle,
  pageSubtitle,
  scenario,
  onChangeScenario,
  mode,
  isPolling,
  onTogglePolling,
  onRefresh,
  theme,
  onToggleTheme,
  onOpenMobile,
  language = 'en',
  onChangeLanguage,
  showLanguage = true,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenMobile}
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            aria-label={localize('Open navigation', language)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                {localize(pageTitle, language)}
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                {localize('DEMO DATA', language)}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  mode === 'live'
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300'
                }`}
              >
                {localize(mode === 'live' ? 'FastAPI Live' : 'Local Simulation', language)}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">{localize(pageSubtitle, language)}</p>
          </div>
        </div>

        {/* Scenario & controls */}
        <div className="flex flex-wrap items-center gap-2">
          {showLanguage && (
            <label className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <span>{localize('Language', language)}</span>
              <select aria-label={localize('Language', language)} value={language} onChange={(event) => onChangeLanguage(event.target.value)} className="bg-transparent text-slate-900 outline-none dark:text-white">
                <option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option>
              </select>
            </label>
          )}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
            {SCENARIOS.map((s) => (
              <button
                key={s.id}
                onClick={() => onChangeScenario(s.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                  scenario === s.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {localize(s.label, language)}
              </button>
            ))}
          </div>

          <button
            onClick={onTogglePolling}
            title={localize(isPolling ? 'Pause live updates' : 'Resume live updates', language)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {isPolling ? <Pause className="h-3.5 w-3.5 text-blue-600" /> : <Play className="h-3.5 w-3.5 text-emerald-600" />}
            <span className="hidden sm:inline">{localize(isPolling ? 'Live' : 'Paused', language)}</span>
          </button>

          <button
            onClick={onRefresh}
            title={localize('Refresh telemetry', language)}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          <button
            onClick={onToggleTheme}
            title={localize(`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`, language)}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-400" />}
          </button>
        </div>
      </div>
    </header>
  )
}
