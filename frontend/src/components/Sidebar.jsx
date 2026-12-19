import {
  Activity,
  AlertTriangle,
  BrainCircuit,
  Database,
  Droplets,
  FileSpreadsheet,
  GitBranch,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Settings,
  X,
} from 'lucide-react'
import { localize } from '../utils/localize'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'network', label: 'Water Network Map', icon: MapIcon },
  { id: 'pipeline', label: 'Pipeline Structure', icon: Layers },
  { id: 'monitoring', label: 'Flow & Pressure', icon: Activity },
  { id: 'forecast', label: 'AI Demand Forecast', icon: BrainCircuit },
  { id: 'alerts', label: 'Leakage & Alerts', icon: AlertTriangle, showAlerts: true },
  { id: 'allocation', label: 'Smart Allocation', icon: GitBranch },
  { id: 'reservoirs', label: 'Reservoirs & Tanks', icon: Database },
  { id: 'reports', label: 'Reports & CSV Export', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings & Theme', icon: Settings },
]

export default function Sidebar({
  activePage,
  onSelectPage,
  alertCount = 0,
  mobileOpen,
  onCloseMobile,
  language = 'en',
}) {
  const handleSelect = (id) => {
    onSelectPage(id)
    onCloseMobile?.()
  }

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col bg-[#0B1E3B] text-slate-100 shadow-xl transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-400 ring-1 ring-blue-400/30">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">AquaSmart</h1>
              <p className="text-[11px] font-medium text-blue-200/80">
                Butibori Nagar Parishad
              </p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 lg:hidden"
            aria-label={localize('Close navigation', language)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-blue-300/60">
            {localize('Command Center', language)}
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activePage === item.id
            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-4.5 w-4.5 ${active ? 'text-white' : 'text-blue-300/80'}`} />
                  {localize(item.label, language)}
                </span>
                {item.showAlerts && alertCount > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Prototype disclaimer footer */}
        <div className="border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 p-3 text-[11px] leading-relaxed text-blue-100/75">
            <p className="font-semibold text-blue-300">{localize('PROTOTYPE · DEMO DATA', language)}</p>
            <p className="mt-1">
              {localize('5 illustrative zones. Not official Butibori ward boundaries or pipeline GIS.', language)}
            </p>
          </div>
        </div>
      </aside>
    </>
  )
}
