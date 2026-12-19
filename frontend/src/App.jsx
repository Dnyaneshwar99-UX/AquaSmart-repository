import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import TopBar from './components/TopBar'
import { useAquaData } from './hooks/useAquaData'
import AlertsPage from './pages/AlertsPage'
import AllocationPage from './pages/AllocationPage'
import ForecastPage from './pages/ForecastPage'
import MonitoringPage from './pages/MonitoringPage'
import NetworkMapPage from './pages/NetworkMapPage'
import OverviewPage from './pages/OverviewPage'
import PipelineStructurePage from './pages/PipelineStructurePage'
import ReportsPage from './pages/ReportsPage'
import ReservoirPage from './pages/ReservoirPage'
import SettingsPage from './pages/SettingsPage'
import Localize from './utils/localize'

const PAGE_META = {
  overview: {
    title: 'Municipal Command Overview',
    subtitle: 'Butibori Nagar Parishad · Smart Water Supply Telemetry & KPIs',
  },
  network: {
    title: 'Water Network Map',
    subtitle: 'Illustrative 5-zone distribution topology (Schematic Demo)',
  },
  pipeline: {
    title: 'Pipeline Structure & Hydraulics',
    subtitle: 'Hydraulic grade profile, cross-section specs, and valve controls (Demo)',
  },
  monitoring: {
    title: 'Live Flow & Pressure Monitoring',
    subtitle: 'Real-time inlet/outlet flow rates and distribution pressure',
  },
  forecast: {
    title: 'AI Water Demand Forecasting',
    subtitle: 'Next-day & 7-day demand predictions (RandomForestRegressor Demo)',
  },
  alerts: {
    title: 'Leakage Detection & Alerts',
    subtitle: 'Heuristic flow-gap, low-pressure, and tank-level anomaly monitor',
  },
  allocation: {
    title: 'Smart Water Allocation',
    subtitle: 'Supply-demand balancing and zone-wise allocation recommendations',
  },
  reservoirs: {
    title: 'Reservoir & Tank Management',
    subtitle: 'Zone storage levels, capacities, and refill controls',
  },
  reports: {
    title: 'Reports & CSV Export',
    subtitle: 'Filterable municipal demo datasets with instant CSV download',
  },
  settings: {
    title: 'Settings & Theme',
    subtitle: 'Theme preference, FastAPI backend connection, and alert thresholds',
  },
}

const SUPPORTED_LANGUAGES = ['en', 'hi', 'mr']
const LANGUAGE_STORAGE_KEY = 'aquasmart-language'

export default function App() {
  const [activePage, setActivePage] = useState('overview')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [theme, setTheme] = useState('light')
  const [language, setLanguage] = useState(() => {
    const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return SUPPORTED_LANGUAGES.includes(savedLanguage) ? savedLanguage : 'en'
  })

  const {
    mode,
    setMode,
    baseUrl,
    setBaseUrl,
    scenario,
    changeScenario,
    pollingMs,
    setPollingMs,
    isPolling,
    setIsPolling,
    data,
    history24h,
    liveBuffer,
    error,
    testBackend,
    refresh,
    weatherParams,
    setWeatherParams,
    thresholds,
    setThresholds,
    supplyOverrideLiters,
    setSupplyOverrideLiters,
    priorityWeighted,
    setPriorityWeighted,
    acknowledgedAlertIds,
    acknowledgeAlert,
    clearAcknowledgements,
  } = useAquaData()

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  }, [language])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  const meta = PAGE_META[activePage] || PAGE_META.overview
  const alertCount = data?.alerts?.length || 0

  return (
    <Localize language={language}>
    <div className="flex min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        alertCount={alertCount}
        language={language}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          pageTitle={meta.title}
          pageSubtitle={meta.subtitle}
          scenario={scenario}
          onChangeScenario={changeScenario}
          mode={mode}
          isPolling={isPolling}
          onTogglePolling={() => setIsPolling((p) => !p)}
          onRefresh={refresh}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenMobile={() => setMobileOpen(true)}
          language={language}
          onChangeLanguage={setLanguage}
          showLanguage={activePage !== 'overview'}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {error && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
              <span>{error}</span>
              <button
                onClick={() => setMode('demo')}
                className="rounded-lg bg-red-700 px-3 py-1 font-semibold text-white hover:bg-red-800"
              >
                Switch to Demo Mode
              </button>
            </div>
          )}

          {!data ? (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              Initializing AquaSmart telemetry...
            </div>
          ) : (
            <>
              {activePage === 'overview' && (
                <OverviewPage
                  data={data}
                  history24h={history24h}
                  liveBuffer={liveBuffer}
                  scenario={scenario}
                  onChangeScenario={changeScenario}
                  onNavigate={setActivePage}
                  language={language}
                  onChangeLanguage={setLanguage}
                />
              )}
              {activePage === 'network' && (
                <NetworkMapPage data={data} onRefresh={refresh} language={language} />
              )}
              {activePage === 'pipeline' && (
                <PipelineStructurePage data={data} scenario={scenario} language={language} />
              )}
              {activePage === 'monitoring' && (
                <MonitoringPage data={data} liveBuffer={liveBuffer} history24h={history24h} language={language} />
              )}
              {activePage === 'forecast' && (
                <ForecastPage
                  data={data}
                  scenario={scenario}
                  weatherParams={weatherParams}
                  onChangeWeatherParams={setWeatherParams}
                  language={language}
                />
              )}
              {activePage === 'alerts' && (
                <AlertsPage
                  data={data}
                  acknowledgedIds={acknowledgedAlertIds}
                  onAcknowledge={acknowledgeAlert}
                  onClearAcknowledgements={clearAcknowledgements}
                  onChangeScenario={changeScenario}
                  language={language}
                />
              )}
              {activePage === 'allocation' && (
                <AllocationPage
                  data={data}
                  supplyOverrideLiters={supplyOverrideLiters}
                  onChangeSupplyOverride={setSupplyOverrideLiters}
                  priorityWeighted={priorityWeighted}
                  onChangePriorityWeighted={setPriorityWeighted}
                  language={language}
                />
              )}
              {activePage === 'reservoirs' && (
                <ReservoirPage data={data} thresholds={thresholds} language={language} />
              )}
              {activePage === 'reports' && <ReportsPage data={data} scenario={scenario} language={language} />}
              {activePage === 'settings' && (
                <SettingsPage
                  theme={theme}
                  onToggleTheme={toggleTheme}
                  mode={mode}
                  onChangeMode={setMode}
                  baseUrl={baseUrl}
                  onChangeBaseUrl={setBaseUrl}
                  pollingMs={pollingMs}
                  onChangePollingMs={setPollingMs}
                  thresholds={thresholds}
                  onChangeThresholds={setThresholds}
                  onTestBackend={testBackend}
                  language={language}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-slate-200/80 px-6 py-3 text-center text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          AquaSmart Prototype · Butibori Nagar Parishad · All zones, sensor readings, and forecasts
          are illustrative DEMO DATA, not official municipal statistics or pipeline locations.
        </footer>
      </div>
    </div>
    </Localize>
  )
}
